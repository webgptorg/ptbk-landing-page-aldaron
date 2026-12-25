import { NextRequest, NextResponse } from 'next/server';
import { getLegacyLegalRedirect } from '@/lib/legal/legalRedirects';
import {
    getBrandedFaviconPath,
    getInternalPathname,
    getPublicRequestHostname,
    getPublicDomainRouteByHostname,
    getPublicDomainRouteByInternalPathname,
    getPublicPathname,
    isPrimarySiteHostname,
    isSharedDeploymentAssetPath,
    PUBLIC_SITE_FAVICON_PATH_HEADER,
    type PublicDomainRoute,
} from './lib/domains/publicDomainRouting';
import { createPublicDomainNotFoundHtml } from './lib/domains/publicDomainNotFound';
import { createPublicDomainRobotsText, createPublicDomainSitemapXml } from './lib/domains/publicDomainMetadata';
import { getPreferredHomepageLanguage } from './lib/homepage-language';
import { isNewSitePublicPath, isPromptbookBillingPagePath } from './businesses/new/siteConfig';
import { getPublicShortcodeLinkOnHostname } from './lib/shortener/shortcodeLinkMiddleware';
import { SHORTCODE_LINK_HOST_HEADER } from './lib/shortener/shortcodeLinkDomains';
import { STORY_ROOM_PATH } from './lib/workshops/storyRoomPaths';
import { COMMUNITIES_PATH, COMMUNITY_PATH, LEGACY_COMMUNITY_PATH } from './businesses/community/config';
import { TERMINAL_TOUR_PATH } from './businesses/terminal-tour/terminalTour';
import { getPavolQuizHost, PAVOL_QUIZ_HEADER, PAVOL_QUIZ_INTERNAL_PATH, PAVOL_QUIZ_PATH } from './businesses/pavol/quiz/quizPaths';

/**
 * Builds a redirect to an independently branded site's public URL while retaining the browser's query parameters.
 */
function createPublicDomainRedirectResponse(request: NextRequest, publicDomainRoute: PublicDomainRoute) {
    const redirectUrl = new URL(getPublicPathname(publicDomainRoute, request.nextUrl.pathname), publicDomainRoute.origin);
    redirectUrl.search = request.nextUrl.search;

    return NextResponse.redirect(redirectUrl, 308);
}

export async function middleware(request: NextRequest) {
    // Public OpenAI publisher challenge for the Pavol Hejný AI MCP host only.
    if (request.nextUrl.pathname === '/.well-known/openai-apps-challenge' &&
        getPublicRequestHostname(request.headers, request.nextUrl.hostname) === 'pavolhejny.com' &&
        ['GET', 'HEAD'].includes(request.method)) {
        return new NextResponse(request.method === 'HEAD' ? null : 'RI0VWuvbeIHALpXdDcqtL3OqtFPB1czarqTV88xqn3Q', {
            headers: { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'no-store' },
        });
    }
    // Protocol discovery must bypass page localization and domain rewrites.
    if (['/.well-known/oauth-protected-resource/api/pavol-avatar/mcp',
         '/.well-known/oauth-authorization-server/api/pavol-avatar/oauth'].includes(request.nextUrl.pathname)) {
        return NextResponse.next();
    }
    const requestHostname = getPublicRequestHostname(request.headers, request.nextUrl.hostname);
    const requestHeaders = new Headers(request.headers);
    // Never accept a client-supplied scope header. Preserve the original host across Next's internal rewrites.
    requestHeaders.set(SHORTCODE_LINK_HOST_HEADER, requestHostname);
    requestHeaders.set('x-promptbook-private-message', '0');
    requestHeaders.set('x-promptbook-private-story', '0');
    requestHeaders.set('x-promptbook-private-billing', '0');
    requestHeaders.set('x-promptbook-private-avatar', '0');
    requestHeaders.set('x-promptbook-private-secrets', '0');
    requestHeaders.set('x-promptbook-private-from-project','0');
    requestHeaders.delete(PAVOL_QUIZ_HEADER);
    const publicDomainRoute = getPublicDomainRouteByHostname(requestHostname);
    requestHeaders.set(PUBLIC_SITE_FAVICON_PATH_HEADER, getBrandedFaviconPath(publicDomainRoute, request.nextUrl.pathname) ?? '');

    // Both personal domains serve the same independent Czech quiz. Other paths keep their normal routing.
    if (request.nextUrl.pathname.replace(/\/+$/, '') === PAVOL_QUIZ_PATH &&
        getPavolQuizHost(request.headers, request.nextUrl.hostname)) {
        requestHeaders.set(PAVOL_QUIZ_HEADER, '1');
        const url = request.nextUrl.clone();
        url.pathname = PAVOL_QUIZ_INTERNAL_PATH;
        return NextResponse.rewrite(url, { request: { headers: requestHeaders } });
    }

    // Browsers and crawlers can ask for the conventional ICO without reading the HTML.
    if (request.nextUrl.pathname === '/favicon.ico') {
        const rewriteUrl = request.nextUrl.clone();
        rewriteUrl.pathname = `/api/site-favicon/${publicDomainRoute?.notFound.appearance ?? 'promptbook'}`;
        return NextResponse.rewrite(rewriteUrl);
    }

    // A custom domain keeps its concise public path in the address bar while Next renders the existing nested route.
    if (publicDomainRoute) {
        if (request.nextUrl.pathname === '/robots.txt') {
            return new NextResponse(createPublicDomainRobotsText(publicDomainRoute), {
                headers: { 'Content-Type': 'text/plain; charset=utf-8' },
            });
        }

        if (request.nextUrl.pathname === '/sitemap.xml' && publicDomainRoute.notFound.appearance !== 'personal') {
            return new NextResponse(createPublicDomainSitemapXml(publicDomainRoute), {
                headers: { 'Content-Type': 'application/xml; charset=utf-8' },
            });
        }

        const internalPathname = getInternalPathname(publicDomainRoute, request.nextUrl.pathname);

        if (internalPathname) {
            const rewriteUrl = request.nextUrl.clone();
            rewriteUrl.pathname = internalPathname;
            const isSecretsPage = publicDomainRoute.notFound.appearance === 'personal' && /\/secrets$/.test(internalPathname);
            if (isSecretsPage || (publicDomainRoute.notFound.appearance === 'personal' && /\/avatar(?:\/|$)/.test(internalPathname))) {
                requestHeaders.set(isSecretsPage ? 'x-promptbook-private-secrets' : 'x-promptbook-private-avatar', '1');
                const response = NextResponse.rewrite(rewriteUrl, { request: { headers: requestHeaders } });
                response.headers.set('Cache-Control', 'private, no-store, max-age=0');
                response.headers.set('X-Robots-Tag', 'noindex, nofollow, noarchive');
                response.headers.set('Referrer-Policy', 'no-referrer');
                return response;
            }
            return NextResponse.rewrite(rewriteUrl, { request: { headers: requestHeaders } });
        }

        const legacyDomainRoute = getPublicDomainRouteByInternalPathname(request.nextUrl.pathname);

        // Old nested links to this same site normalize to its public path. An old path owned by a different site
        // must never become a cross-site redirect when requested on this domain.
        if (legacyDomainRoute?.hostname === publicDomainRoute.hostname) {
            return createPublicDomainRedirectResponse(request, publicDomainRoute);
        }

        if (isSharedDeploymentAssetPath(request.nextUrl.pathname)) {
            return NextResponse.next({ request: { headers: requestHeaders } });
        }

        const shortcodePath = request.nextUrl.pathname.match(/^\/([A-Za-z0-9-]+)(\/opengraph-image)?\/?$/);
        const shortLink = shortcodePath ? await getPublicShortcodeLinkOnHostname(shortcodePath[1]!, requestHostname) : null;
        if (shortcodePath && shortLink) {
            requestHeaders.set('x-promptbook-private-message', shortLink.isMessage ? '1' : '0');
            const rewriteUrl = request.nextUrl.clone();
            rewriteUrl.pathname = `/short-links/${shortcodePath[1]}${shortcodePath[2] ?? ''}`;
            const response = NextResponse.rewrite(rewriteUrl, { request: { headers: requestHeaders } });
            if (shortLink.isMessage) {
                response.headers.set('Cache-Control', 'private, no-store, max-age=0');
                response.headers.set('X-Robots-Tag', 'noindex, nofollow, noarchive');
                response.headers.set('Referrer-Policy', 'no-referrer');
            }
            return response;
        }

        return new NextResponse(createPublicDomainNotFoundHtml(publicDomainRoute), {
            status: 404,
            headers: {
                'Content-Type': 'text/html; charset=utf-8',
                'Cache-Control': 'no-store',
                'X-Robots-Tag': 'noindex, nofollow',
            },
        });
    }

    if (isPrimarySiteHostname(requestHostname)) {
        const legacyDomainRoute = getPublicDomainRouteByInternalPathname(request.nextUrl.pathname);

        if (legacyDomainRoute) {
            return createPublicDomainRedirectResponse(request, legacyDomainRoute);
        }
    }

    const communityPath = request.nextUrl.pathname.replace(/\/+$/, '');
    if (
        (communityPath === LEGACY_COMMUNITY_PATH || communityPath.startsWith(`${LEGACY_COMMUNITY_PATH}/`)) &&
        communityPath !== `${LEGACY_COMMUNITY_PATH}/calendar.ics`
    ) {
        const redirectUrl = request.nextUrl.clone();
        redirectUrl.pathname = `${COMMUNITY_PATH}${communityPath.slice(LEGACY_COMMUNITY_PATH.length)}`;
        const response = NextResponse.redirect(redirectUrl, 308);
        response.headers.set('Referrer-Policy', 'origin');
        if (redirectUrl.search) {
            response.headers.set('Cache-Control', 'private, no-store');
        }
        return response;
    }

    if (communityPath === TERMINAL_TOUR_PATH || communityPath === COMMUNITIES_PATH || communityPath.startsWith(`${COMMUNITIES_PATH}/`)) {
        requestHeaders.set('x-promptbook-page-language', 'cs');
        return NextResponse.next({ request: { headers: requestHeaders } });
    }

    if (request.nextUrl.pathname === STORY_ROOM_PATH || request.nextUrl.pathname === `${STORY_ROOM_PATH}/`) {
        requestHeaders.set('x-promptbook-page-language', 'cs');
        requestHeaders.set('x-promptbook-private-story', '1');
        return NextResponse.next({ request: { headers: requestHeaders } });
    }

    // Unprefixed kit follows the main website's language selection. Branded domains resolve above.
    const brandingAlias = /^\/branding(\/opengraph-image)?\/?$/.exec(request.nextUrl.pathname);
    if (brandingAlias) {
        const redirectUrl = request.nextUrl.clone();
        const language = getPreferredHomepageLanguage(request.headers.get('accept-language'));
        redirectUrl.pathname = `/${language}/branding${brandingAlias[1] ?? ''}`;
        const response = NextResponse.redirect(redirectUrl, 307);
        response.headers.set('Vary', 'Accept-Language');
        response.headers.set('Cache-Control', 'private, no-store');
        return response;
    }

    if (request.nextUrl.pathname === '/pavol') {
        const language = getPreferredHomepageLanguage(request.headers.get('accept-language'));
        const redirectUrl = request.nextUrl.clone();
        redirectUrl.pathname = `/${language}/pavol`;

        return NextResponse.redirect(redirectUrl);
    }

    if (/^\/new(?:\/|$)/.test(request.nextUrl.pathname)) {
        const redirectUrl = request.nextUrl.clone();
        redirectUrl.pathname = request.nextUrl.pathname.slice('/new'.length) || '/';
        return NextResponse.redirect(redirectUrl, 308);
    }

    const legalDestination = getLegacyLegalRedirect(request.nextUrl.pathname, getPreferredHomepageLanguage(request.headers.get('accept-language')));
    if (legalDestination) {
        const url = request.nextUrl.clone();
        url.pathname = legalDestination;
        const explicitLanguage = /^\/(cs|en)\//.test(request.nextUrl.pathname);
        const response = NextResponse.redirect(url, explicitLanguage ? 308 : 307);
        if (!explicitLanguage) { response.headers.set('Vary', 'Accept-Language'); response.headers.set('Cache-Control', 'private, no-store'); }
        return response;
    }

    const { pathname } = request.nextUrl;
    if (/^\/(cs|en)\/from-project\/?$/.test(pathname)) {
        requestHeaders.set('x-promptbook-page-language', pathname.startsWith('/cs') ? 'cs' : 'en');
        requestHeaders.set('x-promptbook-private-from-project','1');
        const response=NextResponse.next({request:{headers:requestHeaders}});
        response.headers.set('Cache-Control','private, no-store');
        response.headers.set('X-Robots-Tag','noindex, nofollow, noarchive');
        response.headers.set('Referrer-Policy','no-referrer');
        return response;
    }
    // Shared preview links now land on the same language's homepage, retaining the query.
    if (pathname === '/cs/automatizace' || pathname === '/en/automation') {
        const url = request.nextUrl.clone();
        url.pathname = pathname === '/cs/automatizace' ? '/cs' : '/en';
        return NextResponse.redirect(url, 308);
    }

    if (isPromptbookBillingPagePath(pathname)) {
        requestHeaders.set('x-promptbook-page-language', 'cs');
        requestHeaders.set('x-promptbook-private-billing', '1');
        const response = NextResponse.next({ request: { headers: requestHeaders } });
        response.headers.set('Cache-Control', 'private, no-store');
        response.headers.set('X-Robots-Tag', 'noindex, nofollow, noarchive');
        response.headers.set('Referrer-Policy', 'no-referrer');
        return response;
    }

    const legacyPricing = /^\/(?:cs\/|en\/)?cenik\/?$/.test(pathname);
    if (legacyPricing || isNewSitePublicPath(pathname)) {
        const explicitLanguage = /^\/(cs|en)(?:\/|$)/.exec(pathname)?.[1];
        // Explicit locale URLs are stable. Entry pages without a locale follow the browser language;
        // keep the response private because shared caching must not send another visitor to our choice.
        if (legacyPricing || (!explicitLanguage && !pathname.endsWith('/opengraph-image'))) {
            const redirectUrl = request.nextUrl.clone();
            const language = explicitLanguage ?? getPreferredHomepageLanguage(request.headers.get('accept-language'));
            const suffix = legacyPricing ? '/pricing' : pathname;
            redirectUrl.pathname = `/${language}${suffix === '/' ? '' : suffix}`;
            const response = NextResponse.redirect(redirectUrl, explicitLanguage ? 308 : 307);
            if (!explicitLanguage) {
                response.headers.set('Vary', 'Accept-Language');
                response.headers.set('Cache-Control', 'private, no-store');
            }
            return response;
        }
        requestHeaders.set('x-promptbook-page-language', explicitLanguage ?? 'cs');
        return NextResponse.next({ request: { headers: requestHeaders } });
    }

    if (/^\/(cs|en)\/pavol\/avatar(?:\/|$)/.test(request.nextUrl.pathname)) requestHeaders.set('x-promptbook-private-avatar', '1');
    if (/^\/(cs|en)\/pavol\/secrets\/?$/.test(request.nextUrl.pathname)) {
        requestHeaders.set('x-promptbook-private-secrets', '1');
        const response = NextResponse.next({ request: { headers: requestHeaders } });
        response.headers.set('Cache-Control', 'private, no-store, max-age=0');
        response.headers.set('X-Robots-Tag', 'noindex, nofollow, noarchive');
        response.headers.set('Referrer-Policy', 'no-referrer');
        return response;
    }
    return NextResponse.next({ request: { headers: requestHeaders } });
}

export const config = {
    matcher: ['/((?!api(?:/|$)|_next/static|_next/image).*)'],
};
