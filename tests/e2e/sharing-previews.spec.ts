import { expect, test } from '@playwright/test';
import sharp from 'sharp';

const SHARING_PREVIEW_PAGES = [
    { hostname: 'ptbk.io', path: '/cs', title: /Vaše AI uvnitř Vašich systémů$/ },
    { hostname: 'ptbk.io', path: '/en', title: /AI in the systems you already use$/ },
    { hostname: 'ptbk.io', path: '/cs/licence', title: /Dřív jste AI úkolovali/ },
    { hostname: 'ptbk.io', path: '/en/licence', title: /You used to give AI tasks/ },
    { hostname: 'ptbk.io', path: '/cs/whitepaper', title: /Od úkolování AI/ },
    { hostname: 'ptbk.io', path: '/en/whitepaper', title: /From AI tasks/ },
    { hostname: 'ptbk.io', path: '/cs/pro-firmy', title: /Promptbook pro firmy/ },
    { hostname: 'ptbk.io', path: '/contact', title: /Let’s talk/ },
    { hostname: 'ptbk.io', path: '/en/privacy-policy', title: /Privacy Policy/ },
    { hostname: 'ptbk.io', path: '/cs/komunity', title: /Komunity Promptbooku/ },
    { hostname: 'ptbk.io', path: '/cs/komunity/vyvojari/projects', title: /Co tvoří/ },
    { hostname: 'ptbk.io', path: '/cs/online-workshop/participant', title: /Živý online workshop/ },
    { hostname: 'ai-ta-krajta.cz', path: '/media-kit', title: /Spolupráce/ },
    { hostname: 'ai-ta-krajta.cz', path: '/branding', title: /Logo a podklady/ },
    { hostname: 'pavolhejny.cz', path: '/', title: /Pavol Hejný/ },
    { hostname: 'pavolhejny.com', path: '/', title: /Pavol Hejný/ },
] as const;

for (const preview of SHARING_PREVIEW_PAGES) {
    test(`shares the correct PNG and public metadata: ${preview.hostname}${preview.path}`, async ({
        page,
        request,
    }) => {
        // Exercise the production middleware mapping while using the local development server.
        await page.setExtraHTTPHeaders({ 'x-forwarded-host': preview.hostname });
        await page.goto(`${preview.path}?fullname=PrivatePreview&email=preview@example.test`, {
            waitUntil: 'domcontentloaded',
        });

        const contentRevision = preview.path === '/cs' ? '&content=automation-8'
            : preview.path === '/en' ? '&content=automation-7'
            : preview.path.endsWith('/licence') ? '&content=offer-1' : '';
        const expectedImageUrl = `https://${preview.hostname}${preview.path.replace(/\/$/, '')}/opengraph-image?v=2${contentRevision}`;
        await expect(page.locator('meta[property="og:title"]')).toHaveAttribute('content', preview.title);
        await expect(page.locator('meta[property="og:image"]')).toHaveAttribute('content', expectedImageUrl);
        await expect(page.locator('meta[name="twitter:image"]')).toHaveAttribute('content', expectedImageUrl);
        await expect(page.locator('meta[name="twitter:card"]')).toHaveAttribute('content', 'summary_large_image');
        await expect(page.locator('meta[property="og:image:width"]')).toHaveAttribute('content', '1200');
        await expect(page.locator('meta[property="og:image:height"]')).toHaveAttribute('content', '630');
        await expect(page.locator('meta[property="og:image:type"]')).toHaveAttribute('content', 'image/png');
        const socialMetadata = await page
            .locator('meta[property^="og:"], meta[name^="twitter:"]')
            .evaluateAll((elements) => elements.map((element) => element.getAttribute('content')).join(' '));
        expect(socialMetadata).not.toMatch(/PrivatePreview|preview@example/);

        const imageUrl = new URL(expectedImageUrl);
        const imageResponse = await request.get(`${imageUrl.pathname}${imageUrl.search}`, {
            headers: { 'x-forwarded-host': preview.hostname },
            maxRedirects: 0,
        });
        expect(imageResponse.status()).toBe(200);
        expect(imageResponse.headers()['content-type']).toContain('image/png');
        const imageBuffer = await imageResponse.body();
        expect(await sharp(imageBuffer).metadata()).toMatchObject({ format: 'png', width: 1200, height: 630 });
        expect(imageBuffer.length).toBeLessThan(5 * 1024 * 1024);
    });
}
