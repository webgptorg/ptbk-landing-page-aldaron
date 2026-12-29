import { expect, test, type Page } from '@playwright/test';

const visit = async (page: Page, path: string) => {
    await page.goto(path, { waitUntil: 'load' });
    await page.evaluate(() => document.fonts.ready);
};

test.beforeEach(async ({ page, baseURL }) => {
    // Verify the site without third-party services, and never reach a real contact endpoint.
    await page.route('**/*', route => new URL(route.request().url()).origin === new URL(baseURL!).origin
        ? route.continue() : route.abort());
    await page.route('**/api/waitlist', route => route.abort());
});

test('homepage navigation, example strip and approval rules work together', async ({page}) => {
    await page.emulateMedia({reducedMotion:'reduce'});
    for (const locale of ['cs', 'en']) {
        await visit(page, `/${locale}`);
        const strip = page.locator('#examples [data-rail]');
        await expect(strip).toHaveCount(17);
        await page.evaluate(() => window.scrollTo({ top: 350, behavior: 'instant' }));
        const scrollY = await page.evaluate(() => window.scrollY);
        await strip.nth(5).click();
        await expect(page.locator('#automation-title')).toHaveAttribute('data-topic', 'risk');
        await strip.nth(5).press('ArrowRight');
        await expect(page.locator('#automation-title')).toHaveAttribute('data-topic', 'website');
        await expect(strip.nth(6)).toBeFocused();
        await expect(page.locator('video')).toHaveCount(1);
        expect(await page.evaluate(() => window.scrollY)).toBe(scrollY);

        await page.locator('header nav a[href="#discovery"]').click();
        const header = page.locator('header').first();
        await expect.poll(() => header.evaluate(node => Math.round(node.getBoundingClientRect().top))).toBe(0);
        await expect(page.locator('#discovery h2')).toBeInViewport();

        const demo = page.locator('#control [data-control-demo]');
        await expect(demo.locator('li[data-status="waiting"]')).toHaveCount(1);
        await demo.getByRole('button').click();
        await expect(demo.locator('li[data-status="done"]')).toHaveCount(3);
    }
});
