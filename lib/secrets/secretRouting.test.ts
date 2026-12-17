import { NextRequest } from 'next/server';
import { beforeEach, describe, expect, it, vi } from 'vitest';
vi.mock('@/lib/shortener/shortcodeLinkMiddleware', () => ({ getPublicShortcodeLinkOnHostname: vi.fn() }));
import { getPublicShortcodeLinkOnHostname } from '@/lib/shortener/shortcodeLinkMiddleware';
import { middleware } from '@/middleware';
import { isGoogleAnalyticsAllowed, isThirdPartyTrackingAllowed, removeSensitiveTrackingParameters } from '@/lib/tracking/trackingExclusions';
import { createPublicDomainSitemapXml } from '@/lib/domains/publicDomainMetadata';
import { getPublicDomainRouteByHostname } from '@/lib/domains/publicDomainRouting';
import { secretRequestUrl } from './secretModel';

beforeEach(() => vi.mocked(getPublicShortcodeLinkOnHostname).mockResolvedValue(null));

describe('Secrets public page routing and privacy', () => {
    it('serves /secrets on both personal domains as a private page in its own language', async () => {
        for (const [host, language] of [['pavolhejny.cz', 'cs'], ['www.pavolhejny.com', 'en']] as const) {
            const response = await middleware(new NextRequest(`https://${host}/secrets`));
            expect(response.headers.get('x-middleware-rewrite')).toBe(`https://${host}/${language}/pavol/secrets`);
            expect(response.headers.get('x-middleware-request-x-promptbook-private-secrets')).toBe('1');
            expect(response.headers.get('cache-control')).toBe('private, no-store, max-age=0');
            expect(response.headers.get('x-robots-tag')).toContain('noindex');
            expect(response.headers.get('referrer-policy')).toBe('no-referrer');
        }
        // A client cannot spoof the private flag elsewhere, and other brands do not serve the page.
        const spoof = await middleware(new NextRequest('https://pavolhejny.cz/', { headers: { 'x-promptbook-private-secrets': '1' } }));
        expect(spoof.headers.get('x-middleware-request-x-promptbook-private-secrets')).toBe('0');
        const podcast = await middleware(new NextRequest('https://ai-ta-krajta.cz/secrets'));
        expect(podcast.headers.get('x-middleware-rewrite') ?? '').not.toContain('/pavol/secrets');
        expect(podcast.headers.get('x-middleware-request-x-promptbook-private-secrets')).not.toBe('1');
    });

    it('keeps the page out of analytics, session replay, sitemaps and sanitized URLs', () => {
        for (const path of ['/secrets', '/cs/pavol/secrets', '/en/pavol/secrets', '/api/secrets/submit', '/admin/secrets']) {
            expect(isThirdPartyTrackingAllowed(path)).toBe(false);
            expect(isGoogleAnalyticsAllowed(path)).toBe(false);
        }
        const link = secretRequestUrl('cs', 'A'.repeat(43));
        expect(link).toBe(`https://pavolhejny.cz/secrets#request=${'A'.repeat(43)}`);
        expect(removeSensitiveTrackingParameters(link)).toBe('https://pavolhejny.cz/secrets');
        for (const host of ['pavolhejny.cz', 'pavolhejny.com']) {
            expect(createPublicDomainSitemapXml(getPublicDomainRouteByHostname(host)!)).not.toContain('/secrets');
        }
    });
});
