import { COMMUNITIES, COMMUNITY_IDS } from '@/businesses/community/config';
import { isPromptbookBillingPagePath } from '@/businesses/new/siteConfig';
import { ONLINE_WORKSHOP_PARTICIPANT_PATH } from '@/businesses/online-workshop/config';
import { STORY_ROOM_API_PATH, STORY_ROOM_PATH } from '@/lib/workshops/storyRoomPaths';

/** Public sender page on both personal domains (and its internal routes) plus its API: never tracked or recorded. */
export const SECRETS_TRACKING_EXCLUDED_PATHS = ['/secrets', '/cs/pavol/secrets', '/en/pavol/secrets', '/api/secrets'] as const;
const TRACKING_EXCLUDED_PATH_PREFIXES = [
    '/admin', '/messages', '/cs/pavol/messages', '/api/messages', '/api/promptbook-billing', STORY_ROOM_PATH, STORY_ROOM_API_PATH,
    ...SECRETS_TRACKING_EXCLUDED_PATHS,
] as const;
const SENSITIVE_TRACKING_QUERY_PARAMETERS = ['email', 'fullname', 'token'] as const;

function isWorkshopParticipantPath(pathname: string): boolean {
    return pathname === ONLINE_WORKSHOP_PARTICIPANT_PATH || pathname.startsWith(`${ONLINE_WORKSHOP_PARTICIPANT_PATH}/`) ||
        COMMUNITY_IDS.some((id) => pathname.replace(/\/+$/, '') === COMMUNITIES[id].path);
}

function isCommunityArticlePath(pathname: string): boolean {
    return COMMUNITY_IDS.some((id) => isPathExcluded(pathname, [`${COMMUNITIES[id].path}/clanky`]));
}

function isPathExcluded(pathname: string, excludedPathPrefixes: readonly string[]): boolean {
    return excludedPathPrefixes.some(
        (excludedPrefix) => pathname === excludedPrefix || pathname.startsWith(`${excludedPrefix}/`),
    );
}

/**
 * Admin URLs carry a bearer token and the participant URL can carry personal
 * data. Neither page may receive normal page tracking or session recording.
 */
export function isThirdPartyTrackingAllowed(pathname: string): boolean {
    return isGoogleAnalyticsAllowed(pathname) && !isWorkshopParticipantPath(pathname);
}

/**
 * The participant room sends only explicit anonymized interaction events to
 * Google Analytics. It never sends its URL as a page view because that URL can
 * temporarily contain a prefilled e-mail address or full name.
 */
export function isGoogleAnalyticsAllowed(pathname: string): boolean {
    return !/^\/[a-z0-9-]+-[A-Za-z0-9]{8}(?:\/opengraph-image)?\/?$/.test(pathname) &&
        !isPathExcluded(pathname, TRACKING_EXCLUDED_PATH_PREFIXES) && !isCommunityArticlePath(pathname) &&
        !isPromptbookBillingPagePath(pathname);
}

export function isGoogleAnalyticsPageViewAllowed(pathname: string): boolean {
    return isGoogleAnalyticsAllowed(pathname) && !isWorkshopParticipantPath(pathname);
}

/**
 * Defense in depth for any URL recorded before a page-level exclusion takes
 * effect, including same-origin API calls.
 */
export function removeSensitiveTrackingParameters(url: string): string {
    try {
        const parsedUrl = new URL(
            url,
            typeof window === 'undefined' ? 'https://www.promptbook.studio' : window.location.origin,
        );
        // A capability is in the path, not a query parameter. Never disclose it to third-party collectors.
        if (/^\/[a-z0-9-]+-[A-Za-z0-9]{8}(?:\/opengraph-image)?\/?$/.test(parsedUrl.pathname)) parsedUrl.pathname = '/[unlisted]';
        parsedUrl.pathname = parsedUrl.pathname.replace(/(\/(?:cs\/pavol\/|api\/)?messages)\/[^/]+/g, '$1/[private]');
        if (isPathExcluded(parsedUrl.pathname, [STORY_ROOM_PATH])) parsedUrl.hash = '';
        // A Secrets request link carries its capability in the fragment.
        if (isPathExcluded(parsedUrl.pathname, SECRETS_TRACKING_EXCLUDED_PATHS)) { parsedUrl.search = ''; parsedUrl.hash = ''; }
        if (isPromptbookBillingPagePath(parsedUrl.pathname) || isPathExcluded(parsedUrl.pathname, ['/api/promptbook-billing'])) {
            parsedUrl.search = '';
            parsedUrl.hash = '';
        }
        SENSITIVE_TRACKING_QUERY_PARAMETERS.forEach((parameterName) => parsedUrl.searchParams.delete(parameterName));
        return parsedUrl.toString();
    } catch {
        return url;
    }
}
