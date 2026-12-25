import 'server-only';
import { resolve4 } from 'node:dns/promises';
import { request as httpRequest } from 'node:http';
import { request as httpsRequest } from 'node:https';
import { isIP } from 'node:net';
import { isEmailAddressValid } from '@/lib/isEmailAddressValid';
import { extractPublicWebPagePreview } from '@/lib/network/publicWebPagePreview';

const MAX_BYTES = 500_000;
export function getProjectUrl(input: string): string | null {
    const candidate = input.match(/https?:\/\/[^\s<>"']+/i)?.[0]
        ?? (/^(?:github\.com\/|[a-z0-9.-]+\.[a-z]{2,}(?:[/:]|$))/i.test(input.trim()) ? 'https://' + input.trim().split(/\s/)[0] : null);
    if (!candidate) return null;
    try {
        const url = new URL(candidate.replace(/[),.;]+$/, ''));
        if (!['http:', 'https:'].includes(url.protocol) || url.username || url.password || url.port || isIP(url.hostname.replace(/[\[\]]/g,'')) || !url.hostname.includes('.')) return null;
        // Never forward query credentials or fragments to a remote site.
        url.search = ''; url.hash = '';
        return url.href;
    } catch { return null; }
}
export function isPublicIpv4(address: string): boolean {
    if (isIP(address) !== 4) return false;
    const [a,b] = address.split('.').map(Number);
    return !(a === 0 || a === 10 || a === 127 || a >= 224 ||
        (a === 100 && b >= 64 && b <= 127) || (a === 169 && b === 254) ||
        (a === 172 && b >= 16 && b <= 31) || (a === 192 && (b === 168 || b === 0 || b === 88)) ||
        (a === 198 && (b === 18 || b === 19 || b === 51)) || (a === 203 && b === 0));
}
/** Pin the checked IPv4 address to the actual connection. Follow only checked public redirects. */
async function fetchPage(url: string, deadline: number, redirects = 0): Promise<{html:string; url:string}> {
    const parsed = new URL(url);
    const remaining = deadline - Date.now();
    if (remaining <= 0 || redirects > 3 || !getProjectUrl(url)) throw new Error('Public page unavailable');
    let timer: ReturnType<typeof setTimeout> | undefined;
    const addresses = await Promise.race([resolve4(parsed.hostname), new Promise<never>((_, reject) => {
        timer = setTimeout(() => reject(new Error('DNS timed out')), remaining);
    })]).finally(() => clearTimeout(timer));
    if (!addresses.length || addresses.some(address => !isPublicIpv4(address))) throw new Error('Non-public destination');
    const address = addresses[0];
    const response = await new Promise<{html?:string;redirect?:string}>((resolve,reject) => {
        const requester = parsed.protocol === 'https:' ? httpsRequest : httpRequest;
        const req = requester(parsed, {
            method:'GET', family:4, agent:false,
            lookup: (_hostname, _options, callback) => callback(null, address, 4),
            headers: { Accept:'text/html,application/xhtml+xml,text/plain', 'User-Agent':'Promptbook Project Planner/1.0' },
        }, res => {
            if (res.statusCode && res.statusCode >= 300 && res.statusCode < 400 && res.headers.location) {
                res.destroy(); resolve({redirect:res.headers.location}); return;
            }
            if (res.statusCode !== 200 || !/text\/html|application\/xhtml\+xml|text\/plain/i.test(res.headers['content-type'] ?? '')) {
                res.destroy(); reject(new Error('Unsupported or inaccessible page')); return;
            }
            const chunks:Buffer[] = []; let bytes = 0;
            res.on('data', (chunk:Buffer) => {
                bytes += chunk.length;
                if (bytes > MAX_BYTES) { res.destroy(); reject(new Error('Page too large')); }
                else chunks.push(chunk);
            });
            res.on('end', () => resolve({html:Buffer.concat(chunks).toString('utf8')}));
            res.on('error', reject);
        });
        const timeout = setTimeout(() => req.destroy(new Error('Page timed out')), Math.max(1,deadline-Date.now()));
        req.on('close', () => clearTimeout(timeout)); req.on('error',reject); req.end();
    });
    if (response.redirect) {
        const target = getProjectUrl(new URL(response.redirect,url).href);
        if (!target) throw new Error('Disallowed redirect');
        return fetchPage(target,deadline,redirects+1);
    }
    return { html:response.html ?? '',url };
}
const decode = (text:string) => text.replace(/&amp;/gi,'&').replace(/&nbsp;/gi,' ').replace(/&#64;|&#x40;/gi,'@').replace(/&quot;/gi,'"').replace(/&#39;/gi,"'");
export function extractProjectEvidence(html:string, url:string) {
    const preview = extractPublicWebPagePreview(html,url);
    const visible = decode(html.replace(/<(script|style|svg|noscript)\b[^>]*>[\s\S]*?<\/\1>/gi,' ').replace(/<!--[^]*?-->/g,' ').replace(/<[^>]*>/g,' ')).replace(/\s+/g,' ').trim();
    const mailtos = Array.from(html.matchAll(/href\s*=\s*["']mailto:([^?"'\s]+)/gi), match => decode(match[1]));
    const mails = [...mailtos,...(visible.match(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/gi) ?? [])].map(x => x.toLowerCase());
    const suggestedEmail = mails.find(mail => mail.length <= 254 && isEmailAddressValid(mail)) ?? null;
    const suggestedPhone = html.match(/href\s*=\s*["']tel:([+\d ().-]{7,30})["']/i)?.[1] ?? null;
    return { title:preview.title, description:preview.description, text:visible.slice(0,12000), suggestedEmail, suggestedPhone };
}
export async function inspectProject(input:string) {
    const url = getProjectUrl(input);
    if (!url) return { url:null, evidence:null, status:'description-only' };
    try {
        const page = await fetchPage(url,Date.now()+7000);
        return {url:page.url,evidence:extractProjectEvidence(page.html,page.url),status:'public-page'};
    } catch {
        return {url,evidence:null,status:'unavailable'};
    }
}
