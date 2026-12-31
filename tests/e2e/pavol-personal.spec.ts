import { PAVOL_PAGE_CONTENT } from '@/businesses/pavol/pavolContent';
import { CONTACT_NOTICE_VERSION } from '@/lib/contacts/contactSubmissionPolicy';
import { expect, test } from '@playwright/test';

const LOCAL_SERVER_URL = new URL(process.env.E2E_BASE_URL ?? 'http://127.0.0.1:4009');
const PERSONAL_SITES = [
    { hostname: 'pavolhejny.cz', language: 'cs', otherLanguage: 'English', otherUrl: 'https://pavolhejny.com/' },
    { hostname: 'pavolhejny.com', language: 'en', otherLanguage: 'Čeština', otherUrl: 'https://pavolhejny.cz/' },
] as const;

/** A real recording with byte ranges keeps transport checks independent of publisher availability. */
function createTestRecording(): Buffer {
    const samples = 8000 * 45;
    const audio = Buffer.alloc(44 + samples * 2);
    audio.write('RIFF', 0); audio.writeUInt32LE(audio.length - 8, 4); audio.write('WAVEfmt ', 8);
    audio.writeUInt32LE(16, 16); audio.writeUInt16LE(1, 20); audio.writeUInt16LE(1, 22);
    audio.writeUInt32LE(8000, 24); audio.writeUInt32LE(16000, 28); audio.writeUInt16LE(2, 32); audio.writeUInt16LE(16, 34);
    audio.write('data', 36); audio.writeUInt32LE(samples * 2, 40);
    return audio;
}

test.use({
    launchOptions: {
        args: ['--host-resolver-rules=MAP pavolhejny.cz 127.0.0.1,MAP pavolhejny.com 127.0.0.1', '--no-proxy-server'],
    },
});

for (const SITE of PERSONAL_SITES) {
    const CONTENT = PAVOL_PAGE_CONTENT[SITE.language];
    const SITE_URL = new URL(LOCAL_SERVER_URL);
    SITE_URL.hostname = SITE.hostname;

    test(`${SITE.hostname} shares the lined drop palette across personal subpages`, async ({ page }) => {
        for (const path of ['/articles', '/podcasts', '/projects', '/talks', '/gallery', '/training', '/avatar', '/avatar/full-time', '/avatar/context', '/avatar/legal']) {
            const response = await page.goto(new URL(path, SITE_URL).toString(), { waitUntil: 'domcontentloaded' });
            expect(response?.status(), path).toBe(200);
            await expect(page.locator('body')).toHaveClass(/\bpavol-theme\b/);
            await expect(page.locator('.pavol-site, .article-site[data-publication="personal"]')).toHaveCSS('background-color', 'rgb(239, 230, 220)');
            await expect(page.getByRole('heading', { level: 1, includeHidden: true }).first()).toHaveCSS('font-family', /Pavol Fraunces/);
        }
    });

    test(`${SITE.hostname} shows the lined Linen drop on desktop and mobile`, async ({ page }) => {
        await page.goto(SITE_URL.toString());
        const HERO = page.getByRole('region', { name: CONTENT.hero.title, exact: true });
        const PORTRAIT = HERO.getByRole('img', { name: 'Pavol Hejný', exact: true });
        const FACE = HERO.locator('.pavol-drop-face');
        const HEADING = HERO.getByRole('heading', { level: 1 });
        await expect(HERO).toHaveAttribute('data-pavol-hero-treatment', 'lined-linen-drop');
        await expect(page.locator('header .pavol-wordmark img')).toHaveAttribute('src', '/logo/pavol-hejny-ph.svg');
        await expect(PORTRAIT).toBeVisible();
        await expect(FACE).toHaveCSS('background-color', 'rgb(216, 203, 184)');
        expect(await FACE.evaluate((element) => {
            const style = getComputedStyle(element);
            return {
                clipped: style.clipPath !== 'none',
                lines: ['::before', '::after'].map((pseudo) => getComputedStyle(element, pseudo).borderTopWidth),
            };
        })).toEqual({ clipped: true, lines: ['1px', '1px'] });

        for (const width of [1440, 900, 777, 390, 320]) {
            await page.setViewportSize({ width, height: 900 });
            await expect(HEADING).toHaveCSS('font-family', /Pavol Fraunces/);
            const heading = (await HEADING.boundingBox())!;
            const portrait = (await FACE.boundingBox())!;
            if (width >= 896) expect(portrait.x + portrait.width).toBeLessThan(heading.x);
            else expect(portrait.y).toBeGreaterThan(heading.y);
            expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width);
        }
    });

    test(`${SITE.hostname} supports keyboard navigation on a narrow screen`, async ({ page }) => {
        await page.emulateMedia({ reducedMotion: 'reduce' });
        await page.setViewportSize({ width: 320, height: 740 });
        await page.goto(SITE_URL.toString());
        await expect(page.getByRole('heading', { level: 1 })).toHaveText('Pavol Hejný');
        await expect(page.getByRole('link', { name: CONTENT.hero.avatarAction, exact: true })).toHaveAttribute('href', '/avatar');
        await expect(page.getByRole('link', { name: SITE.otherLanguage, exact: true })).toHaveAttribute(
            'href',
            SITE.otherUrl,
        );
        await page.keyboard.press('Tab');
        await expect(page.getByRole('link', { name: CONTENT.header.skipLinkLabel })).toBeFocused();
        await page.keyboard.press('Enter');
        await expect(page.locator('main')).toBeFocused();

        const MENU = page.locator('header details');
        const TOGGLE = MENU.locator('summary');
        await TOGGLE.focus();
        await page.keyboard.press('Enter');
        await expect(MENU).toHaveAttribute('open', '');
        await page.keyboard.press('Escape');
        await expect(MENU).not.toHaveAttribute('open');
        await expect(TOGGLE).toBeFocused();
        await page.keyboard.press('Enter');
        await MENU.locator('a[href="#projects"]').click();
        await expect(page).toHaveURL(/#projects$/);
        await expect(MENU).not.toHaveAttribute('open');
        await expect
            .poll(() => page.locator('#projects').evaluate((ELEMENT) => ELEMENT.getBoundingClientRect().top))
            .toBeGreaterThanOrEqual(80);

        const HEADER_BOUNDS = await page.locator('header summary').boundingBox();
        expect(HEADER_BOUNDS!.x + HEADER_BOUNDS!.width).toBeLessThanOrEqual(320);
        expect(
            await page.evaluate(() => ({
                isReducedMotion: matchMedia('(prefers-reduced-motion: reduce)').matches,
                scrollBehavior: getComputedStyle(document.documentElement).scrollBehavior,
            })),
        ).toEqual({ isReducedMotion: true, scrollBehavior: 'auto' });
    });

    test(`${SITE.hostname} preserves a custom enquiry through service changes and a failed submission`, async ({
        page,
    }) => {
        const REQUESTS: Record<string, string>[] = [];
        let finishSubmission: (() => void) | undefined;
        await page.route('**/api/waitlist', async (ROUTE) => {
            REQUESTS.push(ROUTE.request().postDataJSON());
            if (REQUESTS.length === 1) {
                await ROUTE.fulfill({ status: 503, json: { error: 'Temporary test failure' } });
                return;
            }
            await new Promise<void>((resolve) => {
                finishSubmission = resolve;
            });
            await ROUTE.fulfill({ status: 200, json: { success: true } });
        });
        await page.goto(SITE_URL.toString());
        const CONTACT = page.locator('#contact');
        const MESSAGE = CONTACT.getByLabel(CONTENT.contact.formMessageLabel, { exact: true });
        const NAME = CONTACT.getByLabel(CONTENT.contact.formNameLabel, { exact: true });
        const EMAIL = CONTACT.getByLabel(CONTENT.contact.formEmailLabel, { exact: true });
        const [CONSULTING, WORKSHOP] = CONTENT.services.items;
        await expect(CONTACT.locator('input')).toHaveCount(2);
        await expect(CONTACT.locator('select')).toHaveCount(0);

        await page.getByRole('link', { name: CONSULTING.buttonLabel, exact: true }).click();
        await expect(MESSAGE).toHaveValue(CONSULTING.prefillMessage);
        await page.getByRole('link', { name: WORKSHOP.buttonLabel, exact: true }).click();
        await expect(MESSAGE).toHaveValue(WORKSHOP.prefillMessage);

        await NAME.fill('  Test Visitor  ');
        await EMAIL.fill('visitor@example.com');
        await MESSAGE.fill('My own description.\nPlease keep this second line.');
        await page.getByRole('link', { name: CONSULTING.buttonLabel, exact: true }).click();
        await expect(NAME).toHaveValue('  Test Visitor  ');
        await expect(MESSAGE).toHaveValue('My own description.\nPlease keep this second line.');

        await CONTACT.getByRole('button', { name: CONTENT.contact.submitLabel }).click();
        await expect(CONTACT.getByRole('alert')).toHaveText(CONTENT.contact.submissionErrorMessage);
        await expect(MESSAGE).toHaveValue('My own description.\nPlease keep this second line.');
        expect(REQUESTS[0]).toMatchObject({
            fullname: 'Test Visitor',
            email: 'visitor@example.com',
            placeName: `PavolPersonalPage-${SITE.language}`,
            noticeVersion: CONTACT_NOTICE_VERSION,
            noticeLanguage: SITE.language,
            marketingConsent: false,
        });
        expect(REQUESTS[0].userNote).toContain(`Selected inquiry: ${CONSULTING.id}`);
        expect(REQUESTS[0].userNote).toContain('Company: (not provided)');
        expect(REQUESTS[0].userNote).toContain('My own description.\nPlease keep this second line.');

        await CONTACT.getByRole('button', { name: CONTENT.contact.submitLabel }).click();
        await expect(NAME).toBeDisabled();
        await expect(EMAIL).toBeDisabled();
        await expect(MESSAGE).toBeDisabled();
        await expect(CONTACT.getByRole('button', { name: CONTENT.contact.submittingLabel })).toBeDisabled();
        await expect.poll(() => REQUESTS.length).toBe(2);
        finishSubmission!();
        await expect(CONTACT.getByRole('status')).toBeFocused();
        await expect(CONTACT.getByRole('heading', { name: CONTENT.contact.successTitle })).toBeVisible();
        await CONTACT.getByRole('button', { name: CONTENT.contact.anotherMessageLabel }).click();
        await expect(NAME).toHaveValue('');
        await expect(NAME).toBeFocused();
        await expect(MESSAGE).toHaveValue('');
    });

    test(`${SITE.hostname} plays a podcast through the article-style player and restores it paused`, async ({ page }) => {
        await page.setViewportSize({ width: 390, height: 844 });
        await page.route('https://www.buzzsprout.com/**/*.mp3*', (route) => {
            const recording = createTestRecording();
            const range = /bytes=(\d+)-(\d*)/.exec(route.request().headers().range ?? '');
            const start = range ? Number(range[1]) : 0;
            const end = range?.[2] ? Math.min(Number(range[2]), recording.length - 1) : recording.length - 1;
            return route.fulfill({ status: range ? 206 : 200, contentType: 'audio/wav',
                headers: { 'Accept-Ranges': 'bytes', ...(range ? { 'Content-Range': `bytes ${start}-${end}/${recording.length}` } : {}) },
                body: recording.subarray(start, end + 1),
            });
        });
        await page.goto(new URL('/podcasts', SITE_URL).toString());
        const CARD = page.locator('.pavol-podcast-card').filter({
            has: page.locator('h2 a[href="https://www.datatalk.cz/podcast/epizoda-157"]'),
        });
        if (SITE.language === 'en') await expect(CARD.getByLabel('Audio in Czech', { exact: true })).toBeVisible();
        await CARD.getByRole('button', { name: /^(Poslechnout|Listen):/ }).click();
        const PLAYER = page.locator('[data-article-player]');
        const AUDIO = page.locator('audio');
        await expect(PLAYER).toBeVisible();
        await expect(page.locator('[data-ai-ta-krajta-mini-player]')).toHaveCount(0);
        await expect.poll(() => AUDIO.evaluate((element: HTMLAudioElement) => element.currentTime)).toBeGreaterThan(0);
        await PLAYER.getByRole('button', { name: SITE.language === 'cs' ? 'Pozastavit' : 'Pause', exact: true }).click();
        const RANGE = PLAYER.getByRole('slider');
        const RANGE_BOUNDS = await RANGE.boundingBox();
        await RANGE.click({ position: { x: RANGE_BOUNDS!.width * 0.3, y: RANGE_BOUNDS!.height / 2 } });
        await expect.poll(() => AUDIO.evaluate((element: HTMLAudioElement) => element.currentTime)).toBeGreaterThan(10);
        const SOURCE = PLAYER.getByRole('link', { name: SITE.language === 'cs' ? /Přejít na zdroj/ : /Go to source/ });
        await expect(SOURCE).toHaveAttribute('href', 'https://www.datatalk.cz/podcast/epizoda-157');
        await expect(SOURCE).toHaveAttribute('target', '_blank');
        await page.reload();
        await expect(PLAYER).toBeVisible();
        await expect(PLAYER.getByRole('button', { name: SITE.language === 'cs' ? 'Přehrát' : 'Play', exact: true })).toBeVisible();
        await expect.poll(() => AUDIO.evaluate((element: HTMLAudioElement) => element.currentTime)).toBeGreaterThan(10);
        expect(await AUDIO.evaluate((element: HTMLAudioElement) => element.paused)).toBe(true);
        await expect(AUDIO).toHaveCount(1);
        const BOUNDS = await PLAYER.boundingBox();
        expect(BOUNDS!.x).toBeGreaterThanOrEqual(0);
        expect(BOUNDS!.x + BOUNDS!.width).toBeLessThanOrEqual(390);
    });

    if (SITE.language === 'cs') test('article source navigation keeps the original audio element playing', async ({ page }) => {
        await page.setViewportSize({ width: 390, height: 844 });
        await page.route('**/article-assets/**/audio/narration.mp3', (route) => {
            const recording = createTestRecording();
            const range = /bytes=(\d+)-(\d*)/.exec(route.request().headers().range ?? '');
            const start = range ? Number(range[1]) : 0;
            const end = range?.[2] ? Math.min(Number(range[2]), recording.length - 1) : recording.length - 1;
            return route.fulfill({ status: range ? 206 : 200, contentType: 'audio/wav',
                headers: { 'Accept-Ranges': 'bytes', ...(range ? { 'Content-Range': `bytes ${start}-${end}/${recording.length}` } : {}) },
                body: recording.subarray(start, end + 1),
            });
        });
        const articleUrl = new URL('/articles/co-prichazi-po-generovani-kodu', SITE_URL);
        // Warm the article's development compilation before starting the finite test recording.
        await page.goto(articleUrl.toString());
        await page.goto(SITE_URL.toString());
        await page.locator('#writing').getByRole('link', { name: 'Všechny články', exact: true }).click();
        await expect(page).toHaveURL(new URL('/articles', SITE_URL).toString());
        const articleCard = page.locator('.article-index-card').filter({
            has: page.locator('h2 a[href="/articles/co-prichazi-po-generovani-kodu"]'),
        });
        await articleCard.getByRole('button', { name: 'Poslechnout článek', exact: true }).click();
        const player = page.locator('[data-article-player]');
        const audio = page.locator('audio');
        await expect.poll(() => audio.evaluate((element: HTMLAudioElement) => element.currentTime)).toBeGreaterThan(0);
        const originalAudio = await audio.elementHandle();
        const source = player.getByRole('link', { name: 'Přejít na zdroj', exact: true });
        await expect(source).not.toHaveAttribute('target', '_blank');
        await expect(player.getByRole('button', { name: 'Sledovat text', exact: true })).toHaveCount(0);
        await source.click();
        await expect(page).toHaveURL(articleUrl.toString());
        await expect(player.getByRole('button', { name: 'Sledovat text', exact: true })).toBeVisible();
        expect(await originalAudio!.evaluate((element) => element.isConnected)).toBe(true);
        expect(await audio.evaluate((element: HTMLAudioElement) => element.paused)).toBe(false);
        await expect(audio).toHaveCount(1);
        await page.getByRole('link', { name: 'Články a myšlenky', exact: true }).click();
        await expect(player.getByRole('link', { name: 'Přejít na zdroj', exact: true })).toBeVisible();
        await expect(player.getByRole('button', { name: 'Sledovat text', exact: true })).toHaveCount(0);
        expect(await originalAudio!.evaluate((element) => element.isConnected)).toBe(true);
        expect(await audio.evaluate((element: HTMLAudioElement) => element.paused)).toBe(false);
    });

    test.describe(`${SITE.hostname} without JavaScript`, () => {
        test.use({ javaScriptEnabled: false });
        test('keeps its content and media archive readable', async ({ page }) => {
            await page.goto(SITE_URL.toString());
            await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
            await expect(page.locator('#testimonials blockquote').first().locator('..')).toHaveCSS('opacity', '1');
            const WRITING = page.locator('#writing');
            await expect(WRITING.getByRole('heading', { level: 2 })).toHaveText(
                SITE.language === 'cs' ? 'Píšu a mluvím' : 'Writing & speaking',
            );
            const PREVIEW_COUNT = await WRITING.locator('article').count();
            expect(PREVIEW_COUNT).toBeGreaterThanOrEqual(2);
            expect(PREVIEW_COUNT).toBeLessThanOrEqual(5);
            const KRAJTA = WRITING.locator('article').nth(0);
            const DATA_TALK = WRITING.locator('article').nth(1);
            await expect(KRAJTA.getByRole('img', { name: 'AI ta Krajta', exact: true })).toBeVisible();
            await expect(DATA_TALK.getByRole('img', { name: 'Data Talk', exact: true })).toBeVisible();
            if (SITE.language === 'en') {
                await expect(KRAJTA.getByLabel('Audio in Czech', { exact: true })).toBeVisible();
                await expect(DATA_TALK.getByLabel('Audio in Czech', { exact: true })).toBeVisible();
            }
            await expect(WRITING.locator('details')).toHaveCount(0);
            await expect(WRITING.locator('a[href*="euro.cz/clanky/"]').first()).toBeVisible();
            expect(await WRITING.evaluate(element => Boolean(element.compareDocumentPosition(document.getElementById('services')!) & Node.DOCUMENT_POSITION_FOLLOWING))).toBe(true);
            for (const ARCHIVE_PATH of ['/articles', '/podcasts', '/talks']) {
                await expect(WRITING.locator(`a[href="${ARCHIVE_PATH}"]`)).toBeVisible();
            }
            const FALLBACK = page.locator('#contact noscript p');
            await expect(FALLBACK).toBeVisible();
            await expect(FALLBACK).toHaveText(CONTENT.contact.javascriptRequiredMessage);
            await expect(
                page.locator('#contact').getByRole('button', { name: CONTENT.contact.submitLabel }),
            ).toBeDisabled();
            await WRITING.locator('a[href="/talks"]').click();
            await expect(page).toHaveURL(new URL('/talks', SITE_URL).toString());
            await expect(page.getByRole('heading', { level: 1 })).toHaveText(
                SITE.language === 'cs' ? 'Akce, přednášky a workshopy' : 'Events, talks and workshops',
            );
            await expect(page.getByRole('heading', { name: /Most interesting browser APIs/ })).toBeVisible();
        });
    });
}
