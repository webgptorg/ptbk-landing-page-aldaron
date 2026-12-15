import { expect, test } from '@playwright/test';

test('Promptbook publishes the root website, the legacy company redirect and independent sitemap entries', async ({
    request,
}) => {
    for (const [locale, preview] of [['cs', '/cs/automatizace'], ['en', '/en/automation']]) {
        const response = await request.get('/?ref=test', {
            headers: { 'x-forwarded-host': 'ptbk.io', 'Accept-Language': locale },
            maxRedirects: 0,
        });
        expect(response.status()).toBe(307);
        const destination = new URL(response.headers().location, response.url());
        expect(destination.pathname + destination.search).toBe(`/${locale}?ref=test`);

        const shared = await request.get(`${preview}?ref=test`, { maxRedirects: 0 });
        expect(shared.status()).toBe(308);
        const home = new URL(shared.headers().location, shared.url());
        expect(home.pathname + home.search).toBe(`/${locale}?ref=test`);

        const legal = locale === 'cs' ? '/cs/legal/licence' : '/en/legal/engine-license';
        expect((await request.get(legal, { maxRedirects: 0 })).status()).toBe(200);
    }
    const companyRedirect = await request.get('/pro-firmy', { maxRedirects: 0 });
    expect(companyRedirect.status()).toBe(301);
    expect(new URL(companyRedirect.headers().location).pathname).toBe('/cs/pro-firmy');
    expect((await request.get('/en/pro-firmy')).status()).toBe(404);
    const sitemap = await request.get('/sitemap.xml', { headers: { 'x-forwarded-host': 'ptbk.io' } });
    expect(sitemap.status()).toBe(200);
    const xml = await sitemap.text();
    for (const path of ['/cs', '/en', '/cs/licence', '/en/licence', '/cs/pricing', '/en/pricing', '/cs/pro-firmy', '/cs/whitepaper', '/en/whitepaper']) {
        expect(xml).toContain(`<loc>https://ptbk.io${path}</loc>`);
    }
    for (const path of ['/en/pro-firmy', '/cs/automatizace', '/en/automation']) {
        expect(xml).not.toContain(`<loc>https://ptbk.io${path}</loc>`);
    }
});
