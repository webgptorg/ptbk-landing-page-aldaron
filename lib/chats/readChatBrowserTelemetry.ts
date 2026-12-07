import { getPublicRequestHostname, normalizeHostname } from '@/lib/domains/publicDomainRouting';
import { CHAT_BROWSER_ID, CHAT_BROWSER_LANGUAGE, CHAT_VIEWPORTS, type ChatBrowserSignal, type ChatBrowserTelemetry } from './chatBrowserTelemetry';

export type RecordedChatBrowser = { browserId: string | null; telemetry: ChatBrowserTelemetry | null };

/** Reduce request/browser hints to an allowlist. Raw UA, IP, referrer, URL, and headers are never returned or stored here. */
export function readChatBrowserTelemetry(request: Request, raw: unknown): RecordedChatBrowser {
    const input = raw && typeof raw === 'object' && !Array.isArray(raw) ? raw as Record<string, unknown> : {};
    const telemetry: ChatBrowserTelemetry = {};
    const host = normalizeHostname(getPublicRequestHostname(request.headers, new URL(request.url).hostname));
    if (host === 'pavolhejny.cz' || host === 'pavolhejny.com') telemetry.host = host;
    if (typeof input.language === 'string' && CHAT_BROWSER_LANGUAGE.test(input.language)) telemetry.language = input.language;
    if (CHAT_VIEWPORTS.some(viewport => viewport === input.viewport)) telemetry.viewport = input.viewport as ChatBrowserSignal['viewport'];

    const ua = (request.headers.get('user-agent') ?? '').slice(0, 512);
    const families = [
        ['Edge', /\bEdg(?:A|iOS)?\/(\d{1,4})\./],
        ['Opera', /\b(?:OPR|OPiOS)\/(\d{1,4})\./],
        ['Samsung Internet', /\bSamsungBrowser\/(\d{1,4})\./],
        ['Firefox', /\b(?:Firefox|FxiOS)\/(\d{1,4})\./],
        ['Chrome', /\b(?:Chrome|CriOS)\/(\d{1,4})\./],
        ['Safari', /\bVersion\/(\d{1,4})\..*\bSafari\//],
    ] as const;
    for (const [family, pattern] of families) {
        const match = pattern.exec(ua);
        if (match) {
            telemetry.browser = family;
            telemetry.browserMajor = Number(match[1]);
            break;
        }
    }
    if (/iPad/.test(ua)) { telemetry.platform = 'iPadOS'; telemetry.device = 'tablet'; }
    else if (/iPhone|iPod/.test(ua)) { telemetry.platform = 'iOS'; telemetry.device = 'mobile'; }
    else if (/Android/.test(ua)) { telemetry.platform = 'Android'; telemetry.device = /Mobile/.test(ua) ? 'mobile' : 'tablet'; }
    else if (/Windows NT/.test(ua)) { telemetry.platform = 'Windows'; telemetry.device = 'desktop'; }
    else if (/Macintosh/.test(ua)) { telemetry.platform = 'macOS'; telemetry.device = 'desktop'; }
    else if (/CrOS/.test(ua)) { telemetry.platform = 'ChromeOS'; telemetry.device = 'desktop'; }
    else if (/X11|Linux/.test(ua)) { telemetry.platform = 'Linux'; telemetry.device = 'desktop'; }

    const browserId = typeof input.id === 'string' && CHAT_BROWSER_ID.test(input.id) ? input.id.toLowerCase() : null;
    return { browserId, telemetry: Object.keys(telemetry).length ? telemetry : null };
}
