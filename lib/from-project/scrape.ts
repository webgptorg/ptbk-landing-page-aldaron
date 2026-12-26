import 'server-only';
import { resolve4 } from 'node:dns/promises';
import { request as httpRequest, type IncomingHttpHeaders } from 'node:http';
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
/** Respect third-party framing restrictions. A metadata preview is better than a blocked browser frame. */
export function allowsProjectFrame(headers:IncomingHttpHeaders):boolean {
    if(headers['x-frame-options'])return false;
    const csp=headers['content-security-policy'];
    return !csp||!/(?:^|[;,])\s*frame-ancestors\b/i.test(Array.isArray(csp)?csp.join(';'):csp);
}
const accepted={
    page: ['text/html','application/xhtml+xml','text/plain'],
    icon: ['image/png','image/jpeg','image/webp'],
    image: ['image/png','image/jpeg','image/webp','image/svg+xml','image/x-icon','image/vnd.microsoft.icon','image/avif'],
    stylesheet: ['text/css'],
    font: ['font/woff2','font/woff','application/font-woff'],
};
/** Pin the checked IPv4 address to the actual connection. Follow only checked public redirects. */
export async function fetchResource(url:string,deadline:number,kind:keyof typeof accepted='page',redirects=0,origin?:string):
    Promise<{bytes:Buffer;url:string;frameAllowed:boolean;contentType:string}> {
    const parsed=new URL(url);
    const remaining=deadline-Date.now();
    if (remaining<=0 || redirects>3 || getProjectUrl(url)!==url || (origin && parsed.origin!==origin)) throw new Error('Public page unavailable');
    let timer: ReturnType<typeof setTimeout> | undefined;
    const addresses = await Promise.race([resolve4(parsed.hostname), new Promise<never>((_, reject) => {
        timer = setTimeout(() => reject(new Error('DNS timed out')), remaining);
    })]).finally(() => clearTimeout(timer));
    if (!addresses.length || addresses.some(address => !isPublicIpv4(address))) throw new Error('Non-public destination');
    const address = addresses[0];
    const response = await new Promise<{bytes?:Buffer;redirect?:string;frameAllowed?:boolean;contentType?:string}>((resolve,reject) => {
        const requester = parsed.protocol === 'https:' ? httpsRequest : httpRequest;
        const req = requester(parsed, {
            method:'GET', family:4, agent:false,
            lookup: (_hostname, _options, callback) => callback(null, address, 4),
            headers: { Accept:accepted[kind].join(','), 'User-Agent':'Promptbook Project Planner/1.0' },
        }, res => {
            if (res.statusCode && res.statusCode >= 300 && res.statusCode < 400 && res.headers.location) {
                res.destroy(); resolve({redirect:res.headers.location}); return;
            }
            const contentType=(res.headers['content-type']??'').split(';')[0].trim().toLowerCase();
            if (res.statusCode !== 200 || !accepted[kind].includes(contentType)) {
                res.destroy(); reject(new Error('Unsupported or inaccessible page')); return;
            }
            const chunks:Buffer[] = []; let bytes = 0;
            res.on('data', (chunk:Buffer) => {
                bytes += chunk.length;
                if (bytes > MAX_BYTES) { res.destroy(); reject(new Error('Page too large')); }
                else chunks.push(chunk);
            });
            res.on('end', () => resolve({bytes:Buffer.concat(chunks),contentType,frameAllowed:allowsProjectFrame(res.headers)}));
            res.on('error', reject);
        });
        const timeout = setTimeout(() => req.destroy(new Error('Page timed out')), Math.max(1,deadline-Date.now()));
        req.on('close', () => clearTimeout(timeout)); req.on('error',reject); req.end();
    });
    if (response.redirect) {
        const target = getProjectUrl(new URL(response.redirect,url).href);
        if (!target) throw new Error('Disallowed redirect');
        return fetchResource(target,deadline,kind,redirects+1,origin);
    }
    return { bytes:response.bytes ?? Buffer.alloc(0),url,contentType:response.contentType!,frameAllowed:response.frameAllowed??false };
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
/** Choose same-origin icons. The scanner accepts rasters, the isolated artwork renderer also rasterizes SVG and ICO. */
export function extractProjectBrand(html:string,url:string) {
    const tags=html.match(/<link\b[^>]*>/gi)??[];
    const attr=(tag:string,name:string)=>tag.match(new RegExp('(?:^|\\s)'+name+'\\s*=\\s*(?:"([^"]*)"|\'([^\']*)\'|([^\\s>]+))','i'))?.slice(1).find(Boolean);
    let icon:string|null=null;
    const priority=(tag:string)=>/apple-touch-icon/i.test(tag)?2:/\.(png|webp)\b/i.test(tag)?1:0;
    for(const tag of [...tags].sort((a,b)=>priority(b)-priority(a))){
        if(!/\b(?:icon|apple-touch-icon)\b/i.test(attr(tag,'rel')??''))continue;
        const href=attr(tag,'href');
        if(!href)continue;
        try{
            const candidate=new URL(decode(href),url);
            // Do not share path or query-bearing private asset references; resolve only same-origin icons.
            if(candidate.origin===new URL(url).origin&&!candidate.search&&!candidate.hash&&!candidate.username&&!candidate.password){
                icon=getProjectUrl(candidate.href);if(icon)break;
            }
        }catch{}
    }
    const theme=(html.match(/<meta\b[^>]*>/gi)??[]).find(tag=>attr(tag,'name')?.toLowerCase()==='theme-color');
    const accent=theme?attr(theme,'content'):undefined;
    return {icon,accent:accent&&/^#[a-f0-9]{6}$/i.test(accent)?accent:undefined};
}
async function loadProjectLogo(icon:string|null) {
    if(!icon || /\.(svg|ico)$/i.test(icon))return null;
    try{
        const {bytes}=await fetchResource(icon,Date.now()+2500,'icon',0,new URL(icon).origin);
        const {default:sharp}=await import('sharp');
        const image=sharp(bytes,{limitInputPixels:1_000_000,failOn:'error'});
        const metadata=await image.metadata();
        if(!['png','jpeg','webp'].includes(metadata.format??''))return null;
        const png=await image.resize(64,64,{fit:'contain',background:{r:255,g:255,b:255,alpha:0}}).png().toBuffer();
        const logo='data:image/png;base64,'+png.toString('base64');
        return logo.length<=32000?logo:null;
    }catch{return null;}
}
export async function inspectProject(input:string) {
    const url = getProjectUrl(input);
    if (!url) return { url:null, evidence:null, status:'description-only' };
    try {
        const page = await fetchResource(url,Date.now()+6500);
        const html=page.bytes.toString('utf8');
        const evidence=extractProjectEvidence(html,page.url);
        const brand=extractProjectBrand(html,page.url);
        const logo=await loadProjectLogo(brand.icon);
        return {url:page.url,evidence,status:'public-page',logo,accent:brand.accent,frameAllowed:page.frameAllowed};
    } catch {
        return {url,evidence:null,status:'unavailable'};
    }
}
