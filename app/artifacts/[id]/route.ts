import { loadArtifactHtml } from '@/lib/artifacts/artifactDatabase';
import { getShortcodeLinkRequestHostname, isShortcodeLinkAvailableOnHostname } from '@/lib/shortener/shortcodeLinkDomains';

const artifactHeaders = {
    'Cache-Control': 'no-store',
    'X-Robots-Tag': 'noindex, nofollow, noarchive',
    'X-Content-Type-Options': 'nosniff',
    'Referrer-Policy': 'no-referrer',
};

const artifactCsp = [
    // The document has an opaque origin, even when opened directly on ptbk.io.
    'sandbox allow-scripts allow-popups allow-popups-to-escape-sandbox',
    "default-src 'none'",
    "script-src 'unsafe-inline'",
    "style-src 'unsafe-inline'",
    'img-src data: blob:',
    'media-src data: blob:',
    'font-src data:',
    "base-uri 'none'",
    "form-action 'none'",
    "frame-ancestors 'none'",
].join('; ');

export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
    const { id } = await params;
    const hostname = getShortcodeLinkRequestHostname(request.headers);
    if (!isShortcodeLinkAvailableOnHostname(['ptbk.io'], hostname) || !/^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(id)) {
        return new Response('Not found', { status: 404, headers: artifactHeaders });
    }

    const html = await loadArtifactHtml(id);
    if (html === undefined) return new Response('Service unavailable', { status: 503, headers: artifactHeaders });
    if (html === null) return new Response('Not found', { status: 404, headers: artifactHeaders });
    return new Response(html, {
        headers: {
            ...artifactHeaders,
            'Content-Type': 'text/html; charset=utf-8',
            'Content-Security-Policy': artifactCsp,
        },
    });
}
