import { expect, test, type Page } from '@playwright/test';
import { mkdir, readFile } from 'node:fs/promises';
import { heroStories } from '../../businesses/new/story-hero/stories';

const visit = async (page: Page, path: string) => {
    const response = await page.goto(path, {waitUntil:'load'});
    await page.evaluate(() => document.fonts.ready);
    return response;
};

test.beforeEach(async ({page,baseURL}) => {
    page.setDefaultNavigationTimeout(30_000);
    // Verify the site without depending on third-party tracking services.
    await page.route('**/*', route => new URL(route.request().url()).origin === new URL(baseURL!).origin
        ? route.continue() : route.abort());
    // Fail closed for any test which accidentally reaches a real contact endpoint.
    await page.route('**/api/waitlist', route => route.abort());
    await page.addInitScript(() => {
        localStorage.setItem('cookiesAccepted','true');
        localStorage.setItem('cookiePreferences',JSON.stringify({necessary:true,analytics:false,marketing:false}));
    });
});

// Launch options are worker-scoped. Only this pair needs a visible scrollbar.
const scrollbarTest = test.extend({
    launchOptions: [async ({ launchOptions }, use) => {
        await use({ ...launchOptions, ignoreDefaultArgs: ['--hide-scrollbars'] });
    }, { scope: 'worker' }],
});
scrollbarTest.describe('discovery dialog with classic scrollbars', () => {
    for (const locale of ['cs', 'en']) {
        scrollbarTest(`opening and closing keeps the homepage in place in ${locale}`, async ({ page }) => {
            await page.emulateMedia({ reducedMotion: 'reduce' });
            await visit(page, `/${locale}`);
            await page.addStyleTag({ content: 'html::-webkit-scrollbar { width: 16px; }' });
            expect(await page.evaluate(() => window.innerWidth - document.documentElement.clientWidth)).toBeGreaterThan(0);

            await page.evaluate(() => window.scrollTo({ top: 100, behavior: 'instant' }));
            await expect.poll(() => page.evaluate(() => window.scrollY)).toBe(100);

            const trigger = page.locator('main button[aria-describedby="consultation-note"]');
            const dialog = page.getByRole('dialog');
            const measure = () => page.locator('#automation-title').evaluate(heading => {
                const { x, y, width } = heading.getBoundingClientRect();
                const logoX = document.querySelector('header img')!.getBoundingClientRect().x;
                return { x, y, width, logoX, scrollY: window.scrollY };
            });
            const before = await measure();

            await trigger.click();
            await expect(dialog).toBeVisible();
            await expect(page.locator('body')).toHaveAttribute('data-scroll-locked', /\d+/);
            expect(await measure()).toEqual(before);
            expect(await page.evaluate(() => window.innerWidth - document.documentElement.clientWidth)).toBe(0);

            await page.keyboard.press('Escape');
            await expect(dialog).toBeHidden();
            await expect(page.locator('body')).not.toHaveAttribute('data-scroll-locked', /\d+/);
            await expect(trigger).toBeFocused();
            expect(await measure()).toEqual(before);
            expect(await page.evaluate(() => window.innerWidth - document.documentElement.clientWidth)).toBeGreaterThan(0);
        });
    }
});

test.describe('discovery dialog with five workflows on mobile', () => {
    test.use({ viewport: { width: 360, height: 640 }, isMobile: true, hasTouch: true });

    for (const [locale, title, socialContent, other, advice, frequency] of [
        ['cs', 'Co dnes musí někdo ve Vaší firmě pořád hlídat?', 'Tvoříme a publikujeme obsah na sociálních sítích', 'Máme jiný proces, který chceme automatizovat', 'Chceme poradit, kde začít', 'Jak často se to opakuje?'],
        ['en', 'What does someone on your team always have to remember?', 'We create and publish social media content', 'We have another process we want to automate', 'Help us decide where to start', 'How often does this task come up?'],
    ]) {
        test(`the timeline and hero share one call draft and restore focus in ${locale}`, async ({ page }) => {
            await page.emulateMedia({ reducedMotion: 'reduce' });
            await visit(page, `/${locale}`);
            const firstStep = page.locator('#collaboration').getByRole('button', {
                name: locale === 'cs' ? 'Úvodní hovor' : 'Intro call', exact: true,
            });
            const hero = page.locator('main button[aria-describedby="consultation-note"]');
            const dialog = page.getByRole('dialog');
            await firstStep.tap();
            await expect(dialog.getByRole('heading', { name: title, exact: true })).toBeVisible();
            await dialog.getByRole('button', { name: advice, exact: true }).click();
            await dialog.locator('textarea').fill('CRM');
            await page.keyboard.press('Escape');
            await expect(firstStep).toBeFocused();
            await hero.tap();
            await expect(dialog.locator('textarea')).toHaveValue('CRM');
            await page.keyboard.press('Escape');
            await expect(hero).toBeFocused();
        });

        test(`all options are reachable in ${locale}`, async ({ page }) => {
            await page.emulateMedia({ reducedMotion: 'reduce' });
            await visit(page, `/${locale}`);
            await page.locator('main button[aria-describedby="consultation-note"]').click();
            const dialog = page.getByRole('dialog');
            await expect(dialog.getByRole('heading', { name: title, exact: true })).toBeVisible();
            await expect(dialog.locator('button[aria-pressed="false"]')).toHaveCount(5);
            const last = dialog.getByRole('button', { name: advice, exact: true });
            await expect(last).toBeInViewport();
            await expect(page.locator('main h1#automation-title')).toHaveCSS('text-align', 'center');
            await expect(dialog.getByRole('button', { name: other, exact: true })).toBeInViewport();
            await dialog.getByRole('button', { name: socialContent, exact: true }).click();
            await expect(dialog.getByRole('heading', { name: frequency, exact: true })).toBeInViewport();
        });
    }
});

// Contact/PDF writes are intercepted: this suite never submits test leads to production.
test('localized pages retain public metadata and legacy calculation queries', async ({page,request}) => {
    await page.emulateMedia({reducedMotion:'reduce'});
    const legacy = await request.get('/new/kalkulacka?volume=47&mode=partner', {maxRedirects:0});
    expect(legacy.status()).toBe(308);
    const destination = new URL(legacy.headers().location, legacy.url());
    expect(destination.pathname).toBe('/kalkulacka');
    expect(destination.search).toBe('?volume=47&mode=partner');
    const oldPricing = await request.get('/en/cenik?source=partner', {maxRedirects:0});
    expect(oldPricing.status()).toBe(308);
    expect(new URL(oldPricing.headers().location, oldPricing.url()).pathname).toBe('/en/pricing');
    expect(new URL(oldPricing.headers().location, oldPricing.url()).search).toBe('?source=partner');
    for (const [path,language] of [['/cs','cs'],['/en','en']]) {
        const response = await visit(page, path);
        expect(response?.status()).toBe(200);
        await expect(page).toHaveURL(new URL(path, page.url()).toString());
        await expect(page.locator('html')).toHaveAttribute('lang',language);
        await expect(page.locator('link[rel="canonical"]')).toHaveAttribute('href',`https://ptbk.io/${language}`);
        expect(await page.locator('meta[name="robots"]').getAttribute('content')).not.toContain('noindex');
        await expect(page.locator('main h1#automation-title')).toBeVisible();
        await expect(page.locator('main button[aria-describedby="consultation-note"]')).toHaveAccessibleDescription(language === 'cs' ? '30 minut zdarma' : 'Free 30-minute call');
        await expect(page.locator('#faq details[open]')).toHaveCount(0);
        await expect(page.locator('#it dt')).toHaveCount(3);
        await expect(page.locator('section#collaboration ol:first-child')).toBeVisible();
        await expect(page.locator('main details[open]')).toHaveCount(0);
        const poster = page.locator('#examples button[data-film]');
        const video = page.locator('#examples video');
        const heading = page.locator('#automation-title');
        const stories = heroStories(language === 'cs' ? 'cs' : 'en');
        const benefit = page.locator('#story-example > span[aria-hidden="false"]');
        const models = poster.locator('canvas[data-renderer]');
        const action = page.locator('main button[aria-describedby="consultation-note"]');
        const intro = page.locator('#automation-title + p');
        const opening = await intro.innerText();
        // Keyboard focus can scroll the poster into view. Measure the button
        // in document coordinates so that a real layout shift still fails.
        const buttonTop = () => action.evaluate(button => button.getBoundingClientRect().top + window.scrollY);
        const actionTop = await buttonTop();
        const checkPair = async (film: string) => {
            await expect(poster).toHaveAttribute('data-film', film);
            await expect(heading).toHaveText(language === 'cs' ? 'AI pracuje sama ve Vašich systémech' : 'AI works on its own in your existing systems');
            await expect(intro).toHaveText(opening);
            await expect(benefit).toHaveText(stories.find(item => item.film === film)!.benefit);
            await expect(models).toHaveAttribute('data-film', film);
        };
        await expect(video).not.toHaveAttribute('src');
        await expect(models).toBeVisible();
        await expect(models).toHaveAttribute('data-renderer', /^(webgl2|cpu-3d)$/);
        const firstFilm = (await poster.getAttribute('data-film'))!;
        await checkPair(firstFilm);
        const films = [firstFilm];
        for (let i = 1; i < stories.length; i++) {
            await poster.press('ArrowRight');
            const id = await poster.getAttribute('data-film');
            const story = stories.find(item => item.film === id)!;
            await checkPair(story.film);
            expect(Math.abs((await buttonTop()) - actionTop)).toBeLessThan(1);
            await expect(poster).toHaveAccessibleName(story.label);
            films.push(story.film);
        }
        expect(new Set(films).size).toBe(17);
        await expect(video).not.toHaveAttribute('src');
        await poster.press('ArrowRight');
        await checkPair(firstFilm);
        await poster.press('ArrowRight');
        await checkPair(films[1]);
        await poster.press('ArrowLeft');
        await checkPair(firstFilm);
        await poster.press('ArrowLeft');
        await checkPair(films[films.length - 1]);
        await page.locator('header a[href="#examples"]').click();
        const choices = page.locator('#story-list button[data-film]');
        await expect(choices).toHaveCount(17);
        await expect(choices.first()).toBeVisible();
        await page.locator('#story-list [data-film="09"]').click();
        await expect(video).toBeVisible();
        await expect(video).toHaveAttribute('src','/showcase/v1/09.mp4');
        await expect(poster).toHaveAttribute('data-film','09');
        await expect(page.locator('[data-hero-companion]')).toHaveAttribute('data-state', 'chat');
        await expect(page.locator('#promptbook-chat')).toBeHidden();
        await expect(benefit).toHaveText(stories.find(item => item.film === '09')!.benefit);
        if (language === 'en') await expect(video.locator('track')).toHaveAttribute('src','/showcase/v1/09.en.vtt');
        await page.keyboard.press('Escape');
        await expect(video).toBeHidden();
        await checkPair('09');
        await poster.press('ArrowRight');
        await checkPair(films[(films.indexOf('09') + 1) % films.length]);
        await expect(page.locator('#collaboration')).not.toContainText(/jednorázově|roční (služba|platba)|one-time setup|annual service/i);
        await expect(page.locator('#collaboration')).not.toContainText(/CZK|Kč|€|\$|\d[\s,.]*000/i);
        await expect(page.locator('#collaboration ol:first-child > li')).toHaveCount(3);
        await expect(page.locator('#control')).toContainText('Claude');
        await expect(page.locator('#it')).toContainText('CRM');
        await expect(page.locator('#it')).toContainText(language === 'cs' ? 'Pod Vaší kontrolou' : 'Under your control');
        await expect(page.locator(`main section:first-child a[href="/${language}/licence"]`)).toBeVisible();
        await expect(page.locator('main button[aria-describedby="consultation-note"]')).toHaveCount(1);
        await expect(page.locator('#discovery form')).toHaveCount(1);
        await expect(page.locator('[data-plan], #cenik')).toHaveCount(0);
        const other = language === 'cs' ? 'en' : 'cs';
        await expect(page.locator(`header a[hreflang="${other}"]`)).toHaveAttribute('href', `/${other}`);

        const offer = await visit(page, `${path}/licence`);
        expect(offer?.status()).toBe(200);
        await expect(page.locator('link[rel="canonical"]')).toHaveAttribute('href', `https://ptbk.io/${language}/licence`);
        await expect(page.locator('main h1#brand-heading')).toBeVisible();
        await expect(page.locator('#cenik [data-plan]')).toHaveCount(2);
        const switcher = page.getByRole('navigation', { name: 'Language / Jazyk' });
        await expect(switcher.locator(`a[hreflang="${other}"]`)).toHaveAttribute('href', `/${other}/licence`);
    }
});

for (const locale of ['cs', 'en'] as const) {
    test(`playback preserves the hero stage and the page layout in ${locale}`, async ({ page }) => {
        await page.emulateMedia({ reducedMotion: 'reduce' });
        await page.setViewportSize({ width: 359, height: 900 });
        await visit(page, `/${locale}`);
        const stage = page.locator('#examples');
        const poster = stage.locator('button[data-film]');
        const video = stage.locator('video');
        const close = stage.getByRole('button', { name: locale === 'cs' ? 'Zavřít video' : 'Close video' });
        const more = stage.getByRole('button', { name: locale === 'cs' ? 'Další ukázky' : 'More examples' });
        await expect(poster.locator('canvas[data-renderer]')).toBeVisible();

        // Document coordinates distinguish a layout jump from ordinary scrolling.
        const geometry = () => stage.evaluate(element => {
            const box = element.getBoundingClientRect();
            const top = (selector: string) => document.querySelector(selector)!.getBoundingClientRect().top + scrollY;
            return [box.x, box.y + scrollY, box.width, box.height,
                top('#automation-title'), top('button[aria-describedby="consultation-note"]'), top('#it')];
        });
        const unchanged = async (before: number[]) => {
            const after = await geometry();
            after.forEach((value, i) => expect(Math.abs(value - before[i])).toBeLessThan(1));
        };

        for (const width of [320, 359, 390, 412, 647, 1147, 1905]) {
            await page.setViewportSize({ width, height: 900 });
            await stage.scrollIntoViewIfNeeded();
            await poster.evaluate(button => (button as HTMLElement).focus({ preventScroll: true }));
            const before = await geometry();
            const scrollBefore = await page.evaluate(() => scrollY);
            await page.keyboard.press('Enter');
            await expect(video).toBeVisible();
            await video.evaluate(element => (element as HTMLVideoElement).pause());
            await expect(poster).toBeHidden();
            await unchanged(before);
            expect(await page.evaluate(() => scrollY)).toBe(scrollBefore);

            const stageBox = (await stage.boundingBox())!;
            const filmBox = (await video.boundingBox())!;
            const closeBox = (await close.boundingBox())!;
            const moreBox = (await more.boundingBox())!;
            expect(Math.abs(filmBox.x - stageBox.x)).toBeLessThan(1);
            expect(Math.abs(filmBox.y - stageBox.y)).toBeLessThan(1);
            expect(Math.abs(filmBox.width - stageBox.width)).toBeLessThan(1);
            await expect(video).toHaveCSS('object-fit', 'contain');
            await expect(video).toHaveCSS('object-position', '50% 50%');
            await expect(video).toHaveCSS('border-radius', '0px');
            expect(closeBox.x).toBeGreaterThan(filmBox.x);
            expect(closeBox.y).toBeGreaterThan(filmBox.y);
            expect(closeBox.x + closeBox.width).toBeLessThan(filmBox.x + filmBox.width);
            expect(closeBox.y + closeBox.height).toBeLessThan(filmBox.y + filmBox.height);
            expect(closeBox.width).toBeGreaterThanOrEqual(44);
            expect(closeBox.height).toBeGreaterThanOrEqual(44);
            expect(moreBox.y).toBeGreaterThanOrEqual(filmBox.y + filmBox.height);
            expect(moreBox.x + moreBox.width).toBeLessThanOrEqual(stageBox.x + stageBox.width);
            const chat = page.locator('[data-hero-companion] button[aria-controls="promptbook-chat"]');
            await expect(chat).toBeVisible();
            const chatBox = (await chat.boundingBox())!;
            expect(moreBox.x + moreBox.width).toBeLessThanOrEqual(chatBox.x);
            expect(filmBox.y + filmBox.height).toBeLessThanOrEqual(chatBox.y);

            // Selecting a different title must not resize either preview or film.
            await more.click();
            await page.locator('#story-list [data-film="09"]').click();
            await expect(video).toHaveAttribute('src', '/showcase/v1/09.mp4');
            await video.evaluate(element => (element as HTMLVideoElement).pause());
            await unchanged(before);
            await page.keyboard.press('Escape');
            await expect(video).toBeHidden();
            await expect(poster).toBeVisible();
            await unchanged(before);
        }

        // A responsive resize during playback must not leave a stale height.
        await page.setViewportSize({ width: 390, height: 844 });
        await poster.press('Enter');
        await expect(video).toBeVisible();
        await video.evaluate(element => (element as HTMLVideoElement).pause());
        await page.setViewportSize({ width: 900, height: 600 });
        const resized = await geometry();
        await close.click();
        await expect(video).toBeHidden();
        await expect(poster).toBeVisible();
        await unchanged(resized);
    });
}

for (const locale of ['cs', 'en'] as const) {
    test(`the 3D assistant keeps the conversation independent of its position in ${locale}`, async ({page}) => {
        await page.emulateMedia({reducedMotion:'reduce'});
        await page.setViewportSize({width: 1440, height: 900});
        await visit(page, `/${locale}?scene=13`);
        const models = page.locator('#examples canvas[data-renderer][data-film="13"]');
        const video = page.locator('#examples video');
        const companion = page.locator('[data-hero-companion]');
        const chat = page.locator('#promptbook-chat');
        const trigger = page.locator('#examples button[aria-controls="promptbook-chat"]');
        const launcher = companion.locator('button[aria-controls="promptbook-chat"]');
        const open = locale === 'cs' ? 'Otevřít chat s Promptbookem' : 'Open chat with Promptbook';
        await expect(models).toBeVisible();
        await expect(trigger).toHaveAccessibleName(open);
        await expect(companion).toHaveAttribute('data-state', 'home');
        await expect(chat).toBeHidden();

        // The robot's head is on the right of the requested parcel composition.
        // Click the projected mesh, not the keyboard-only equivalent button.
        const box = (await models.boundingBox())!;
        await page.mouse.click(box.x + box.width * .72, box.y + box.height * .38);
        await expect(chat).toBeVisible();
        await expect(video).not.toHaveAttribute('src');
        await expect(trigger).toHaveAttribute('aria-expanded', 'true');
        const sent: { messages: { role: string; content: string }[]; conversationId: string; requestId: string }[] = [];
        await page.route(`**/api/site-agents/homepage/${locale}`, async route => {
            const payload = route.request().postDataJSON() as { action?: string };
            if (payload.action === 'cached-suggestions') { await route.fulfill({ json: { answers: {} } }); return; }
            sent.push(route.request().postDataJSON());
            await route.fulfill({ json: { reply: sent.length === 1 ? 'A model-generated test answer.' : 'A follow-up test answer.' } });
        });
        await expect(chat.getByText(locale === 'cs' ? 'Dobrý den! S jakou agendou by Vám mohl Promptbook ve firmě pomoct? Jsem AI poradce; konverzaci si může přečíst náš tým.' : 'Hello! What recurring work could Promptbook help your company with? I am an AI adviser; our team can read this conversation.', {exact:true})).toBeVisible();
        await expect(chat.getByRole('button', { name: locale === 'cs' ? 'Nový chat' : 'New chat' })).toBeVisible();
        await expect(chat.getByRole('button', { name: locale === 'cs' ? 'Kopírovat konverzaci' : 'Copy conversation' })).toHaveCount(0);
        await expect(chat.getByRole('button', { name: locale === 'cs' ? 'Stáhnout konverzaci' : 'Download conversation' })).toHaveCount(0);
        await chat.getByRole('button', { name: locale === 'cs' ? 'Domluvit úvodní hovor' : 'Book a discovery call' }).click();
        const discovery = page.getByRole('dialog').filter({ has: page.getByRole('progressbar') });
        await expect(discovery).toBeVisible();
        await page.keyboard.press('Escape');
        await expect(discovery).toBeHidden();
        await expect(chat).toBeVisible();
        await chat.getByRole('button', { name: locale === 'cs' ? 'V čem se Promptbook liší od ChatGPT?' : 'How does Promptbook differ from ChatGPT?' }).click();
        const answer = chat.getByText('A model-generated test answer.', {exact:true});
        await expect(answer).toBeVisible();
        const question = locale === 'cs' ? 'A co když používáme OpenAI?' : 'What if we use OpenAI?';
        await chat.getByRole('textbox').fill(question);
        await chat.getByRole('button', { name: locale === 'cs' ? 'Odeslat otázku' : 'Send question' }).click();
        await expect(chat.getByText('A follow-up test answer.', {exact:true})).toBeVisible();
        expect(sent).toHaveLength(2);
        expect(sent[1].conversationId).toBe(sent[0].conversationId);
        expect(sent[1].requestId).not.toBe(sent[0].requestId);
        expect(sent[1].messages).toEqual(expect.arrayContaining([
            expect.objectContaining({ role: 'assistant', content: 'A model-generated test answer.' }),
            expect.objectContaining({ role: 'user', content: question }),
        ]));

        const scroll = async (away: boolean) => {
            await page.evaluate(down => window.scrollTo({top: down ? innerHeight : 0, behavior:'instant'}), away);
            await expect(companion).toHaveAttribute('data-state', away ? 'chat' : 'home');
        };
        await scroll(true);
        await expect(launcher).toBeVisible();
        await expect(answer).toBeVisible();
        await scroll(false);
        await expect(launcher).toBeHidden();
        await expect(answer).toBeVisible();
        await page.keyboard.press('Escape');
        await expect(chat).toBeHidden();
        await scroll(true);
        await expect(chat).toBeHidden();
        await expect(launcher).toHaveAccessibleName(open);
        await launcher.click();
        await expect(chat).toBeVisible();
        await expect(answer).toBeVisible();
        await scroll(false);
        await expect(chat).toBeVisible();
        await page.keyboard.press('Escape');
        await trigger.press('Enter');
        await expect(chat).toBeVisible();
        await expect(video).not.toHaveAttribute('src');
    });
}

test('the control example keeps the decision visible and technical details optional', async ({page}) => {
    await page.emulateMedia({reducedMotion:'reduce'});
    for (const locale of ['cs', 'en']) {
        await visit(page, `/${locale}`);
        const control = page.locator('#control');
        const steps = control.getByRole('listitem');
        await expect(steps).toHaveCount(3);
        await expect(steps.first()).toContainText(locale === 'cs' ? 'Výpis z účtu' : 'Bank statement');
        await expect(steps.last()).toContainText(locale === 'cs' ? 'Vy schválíte' : 'You approve');
        await expect(control.locator('details')).not.toHaveAttribute('open', '');
        await control.locator('summary').press('Enter');
        await expect(control.locator('dl')).toBeVisible();
        await expect(control.locator('dl')).toContainText('Claude');
        await expect(control.locator(`a[href="/${locale}/bezpecnost"]`)).toBeVisible();
    }
});

test('the mobile hero centres the consultation above a smaller licence action', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await visit(page, '/cs');
    const hero = page.locator('section[aria-labelledby="automation-title"]');
    const primary = hero.getByRole('button', { name: 'Probrat automatizaci', exact: true });
    const licence = hero.getByRole('link', { name: 'Chci jen licenci', exact: true });
    await expect(licence).toHaveAttribute('href', '/cs/licence');
    await page.mouse.move(0, 0);
    await expect(licence).toHaveCSS('text-decoration-line', 'underline');
    for (const width of [320, 390, 412, 800]) {
        await page.setViewportSize({ width, height: 900 });
        const [title, intro, call, link] = await Promise.all([
            hero.locator('h1'), hero.locator('#automation-title + p'), primary, licence,
        ].map(element => element.evaluate(node => {
            const { x, y, width, height } = node.getBoundingClientRect();
            return { x, y, width, height, offset: x + width / 2 - document.documentElement.clientWidth / 2 };
        })));
        for (const box of [title, intro, call, link]) expect(Math.abs(box.offset), `${width}px`).toBeLessThan(1);
        expect(title.x).toBeGreaterThan(width * .09);
        expect(link.y).toBeGreaterThanOrEqual(call.y + call.height);
        expect(link.width).toBeLessThan(call.width);
        expect(link.height).toBeGreaterThanOrEqual(44);
    }
});

test('a playing Promptbook video follows the visitor and keeps its position on return', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.setViewportSize({ width: 412, height: 686 });
    await visit(page, '/cs?scene=09');
    const stage = page.locator('#examples');
    const video = stage.locator('video');
    const mini = stage.locator('[data-mini-controls]');
    const scrollPast = () => page.evaluate(() => window.scrollTo({ top: innerHeight + 100, behavior: 'instant' }));
    await expect(stage.locator('canvas[data-film="09"]')).toBeVisible();
    await scrollPast();
    await expect(mini).toBeHidden();
    await page.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' }));
    await stage.locator('button[data-film]').press('Enter');
    await expect(video).toHaveJSProperty('paused', false);
    await expect(mini).toBeHidden();
    await scrollPast();
    await expect(mini).toBeInViewport({ ratio: .99 });
    await expect(video).toHaveJSProperty('controls', false);
    await mini.getByRole('button', { name: 'Pozastavit video' }).click();
    await expect(video).toHaveJSProperty('paused', true);
    const slider = mini.getByRole('slider');
    await expect(slider).toBeEnabled();
    await slider.press('Home');
    await slider.press('ArrowRight');
    const position = () => video.evaluate(element => (element as HTMLVideoElement).currentTime);
    await expect.poll(position).toBeCloseTo(.1, 2);
    await mini.getByRole('button', { name: 'Zvětšit video' }).click();
    await expect(mini).toBeHidden();
    await expect(video).toBeInViewport({ ratio: .99 });
    await expect(video).toHaveAttribute('src', '/showcase/v1/09.mp4');
    await expect(video).toHaveJSProperty('controls', true);
    await expect(video).toHaveJSProperty('paused', true);
    expect(await position()).toBeCloseTo(.1, 2);
    await stage.getByRole('button', { name: 'Další ukázky' }).click({ trial: true });
    await scrollPast();
    await expect(mini).toBeHidden();
});

test('the first screen ends with a complete example or the link to it', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await visit(page, '/cs?scene=09');
    const hero = page.locator('section[aria-labelledby="automation-title"]');
    const next = hero.locator('a[href="#it"]');
    const playRow = hero.locator('#story-example + span');
    for (const [width, height] of [
        [360, 640], [375, 667], [412, 686], [390, 844], [568, 320], [844, 390],
        [768, 1024], [820, 1180], [1024, 768], [1440, 900],
    ]) {
        await page.setViewportSize({ width, height });
        await expect(hero.locator('#story-example')).toBeInViewport({ ratio: .99 });
        await expect(playRow).toBeInViewport({ ratio: .99 });
        await expect(next).toBeInViewport({ ratio: .99 });
        if (width < height) {
            const arrow = (await next.boundingBox())!;
            const bar = (await playRow.boundingBox())!;
            const pauseButton = hero.locator('button[data-pause][data-resume]');
            await expect(pauseButton).toBeVisible();
            const pause = (await pauseButton.boundingBox())!;
            expect(Math.abs(arrow.y + arrow.height / 2 - bar.y - bar.height / 2)).toBeLessThan(1);
            expect(arrow.x).toBeGreaterThanOrEqual(pause.x + pause.width - 1);
            expect(arrow.width).toBeGreaterThanOrEqual(44);
            const layout = await playRow.evaluate(row => {
                const caption = document.getElementById('story-example')!;
                const band = getComputedStyle(row, '::before');
                return {
                    gap: row.getBoundingClientRect().top - caption.getBoundingClientRect().bottom,
                    weight: getComputedStyle(caption).fontWeight,
                    divider: band.borderTopWidth,
                    coversViewport: parseFloat(band.width) >= document.documentElement.clientWidth - 1,
                };
            });
            expect(layout.gap).toBeGreaterThanOrEqual(12);
            expect(layout.weight).toBe('400');
            expect(layout.divider).toBe('1px');
            expect(layout.coversViewport).toBe(true);
        }
        const bottom = await hero.evaluate(section => section.getBoundingClientRect().bottom);
        expect(Math.abs(bottom - height), `${width} × ${height}`).toBeLessThanOrEqual(1);
    }

    await page.setViewportSize({ width: 320, height: 480 });
    const preview = hero.locator('a[href="#story-preview"]');
    await expect(preview).toBeInViewport({ ratio: .99 });
    await expect(hero.locator('#story-preview')).not.toBeInViewport();
    await preview.click();
    await expect(playRow).toBeInViewport({ ratio: .99 });
    await expect(page.locator('#story-list')).not.toBeVisible();
});

for (const { locale, headline, subtitle } of [
    {
        locale: 'cs',
        headline: ['AI pracuje sama', 've Vašich systémech'],
        subtitle: ['Rutinu vyřídí, důležité kroky schválíte Vy', 'Na Vaší infrastruktuře, pod Vaší kontrolou'],
    },
    {
        locale: 'en',
        headline: ['AI works on its own', 'in your existing systems'],
        subtitle: ['It handles routine work – you approve key steps', 'On your own infrastructure, under your control'],
    },
]) {
    test(`the ${locale} headline uses upright Montserrat 700 with balanced lines`, async ({ page }) => {
        await page.emulateMedia({ reducedMotion: 'reduce' });
        await visit(page, `/${locale}`);
        const heading = page.getByRole('heading', { level: 1, name: headline.join(' '), exact: true });
        await expect(heading.locator('em')).toHaveCount(0);
        const lines = heading.locator(':scope > span');
        await expect(lines).toHaveCount(2);
        await expect(lines).toHaveText(headline);
        await page.evaluate(async () => { await document.fonts.ready; });
        await expect(heading).toHaveCSS('font-weight', '700');
        await expect(heading).toHaveCSS('font-style', 'normal');
        await expect(heading).toHaveCSS('font-family', /Promptbook Hero Montserrat/);
        for (const width of [320, 412, 800, 801, 1440, 2560]) {
            await page.setViewportSize({ width, height: 900 });
            const layout = await heading.evaluate(title => {
                const [a, b] = Array.from(title.children, child => child.getBoundingClientRect());
                const parent = title.parentElement!.getBoundingClientRect();
                const style = getComputedStyle(title);
                return {
                    leftOffset: a.left - b.left,
                    rightOffset: a.right - b.right,
                    differentRows: a.bottom <= b.top + 1,
                    withinColumn: Math.min(a.left, b.left) >= parent.left - 1 &&
                        Math.max(a.right, b.right) <= parent.right + 1,
                    consistent: Array.from(title.children).every(child => {
                        const part = getComputedStyle(child);
                        return part.fontStyle === 'normal' && part.fontWeight === '700' &&
                            part.color === style.color && part.fontFamily === style.fontFamily;
                    }),
                    loaded: Array.from(document.fonts).some(face =>
                        face.family.includes('Promptbook Hero Montserrat') && face.status === 'loaded'),
                };
            });
            expect(Math.abs(layout.leftOffset), `${width}px`).toBeLessThan(1);
            expect(Math.abs(layout.rightOffset), `${width}px`).toBeLessThan(1.5);
            expect(layout.differentRows && layout.withinColumn && layout.consistent && layout.loaded).toBe(true);
        }
    });

    test(`both lines of the ${locale} introduction match the width of the headline`, async ({ page }) => {
        await page.emulateMedia({ reducedMotion: 'reduce' });
        await visit(page, `/${locale}`);
        const heading = page.locator('#automation-title');
        const lines = page.locator('#automation-title + p > span');
        await expect(lines).toHaveText(subtitle);
        await expect(lines.first()).toHaveCSS('font-weight', '600');
        await expect(lines.last()).toHaveCSS('font-weight', '400');
        for (const [width, height] of [[320, 640], [412, 686], [768, 1024], [1280, 800], [1920, 1080]]) {
            await page.setViewportSize({ width, height });
            const title = (await heading.boundingBox())!;
            const bounds = await lines.evaluateAll(elements => elements.map(element => {
                const box = element.getBoundingClientRect();
                return { left: box.left, right: box.right, rows: box.height / parseFloat(getComputedStyle(element).lineHeight) };
            }));
            // Allow for the different side bearings of Barlow and Montserrat.
            for (const line of bounds) {
                expect(line.rows).toBeCloseTo(1, 1);
                expect(Math.abs(line.left - title.x)).toBeLessThan(title.width * .01);
                expect(Math.abs(line.right - title.x - title.width)).toBeLessThan(title.width * .01);
            }
        }
    });
}

test('the logo, hero and every section share one left edge', async ({page}) => {
    await page.emulateMedia({reducedMotion:'reduce'});
    await visit(page, '/cs');
    for (const width of [1024, 1440, 1920, 2560]) {
        await page.setViewportSize({width, height: 1000});
        const edges = await page.evaluate(() => ['#examples', '#it', '#control', '#tym', '#collaboration', '#faq', '#discovery', 'footer']
            .map(selector => {
                const element = document.querySelector(selector)!;
                // The hero scene sits in the second column, so its container carries the edge.
                return Math.round((selector === '#examples' ? element.parentElement! : element).getBoundingClientRect().left);
            }));
        expect(new Set(edges).size, `${width}px: ${edges}`).toBe(1);
        expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBe(0);

        const seam = await page.locator('#examples').evaluate(stage =>
            stage.getBoundingClientRect().left - document.documentElement.clientWidth * (2 - Math.SQRT2));
        expect(Math.abs(seam), `${width}px hero split`).toBeLessThan(1);

        const offsets = await page.locator('#collaboration').evaluate(section => {
            const edge = section.getBoundingClientRect();
            const [first, middle, last] = Array.from(section.querySelectorAll('ol:first-child > li > [aria-hidden]'),
                marker => marker.getBoundingClientRect());
            return [first.left - edge.left, (middle.left + middle.right - edge.left - edge.right) / 2, last.right - edge.right];
        });
        expect(offsets.every(offset => Math.abs(offset) < 1), `${width}px timeline offsets: ${offsets}`).toBe(true);
    }
});

test('project cards open from their marks and keep links inside the disclosure', async ({page}) => {
    await page.emulateMedia({reducedMotion:'reduce'});
    await visit(page, '/cs');
    const cards = page.locator('#reference article');
    await expect(cards).toHaveCount(5);
    const first = cards.first();
    await expect(first.locator('a')).toHaveAttribute('href', /^https:\/\/pasu\.ptbk\.io/);
    for (const width of [1440, 390]) {
        await page.setViewportSize({width, height: 900});
        const rows = await cards.evaluateAll(items => items.map(item => item.getBoundingClientRect().top));
        expect(new Set(rows).size).toBe(width === 1440 ? 2 : 5);
        expect(rows.filter(y => y === rows[0])).toHaveLength(width === 1440 ? 2 : 1);
        await first.scrollIntoViewIfNeeded();
        const mark = (await first.locator('[data-brand="grants"]').boundingBox())!;
        await page.mouse.click(mark.x + mark.width / 2, mark.y + mark.height / 2);
        await expect(first.locator('details p').first()).toBeVisible();
        await first.locator('summary').press('Enter');
        await expect(first.locator('details p').first()).toBeHidden();
    }
});

test('the lid clears the top of the mobile stage and the book crosses the desktop split', async ({ page }) => {
    const { default: sharp } = await import('sharp');
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.setViewportSize({ width: 412, height: 686 });
    await visit(page, '/cs?scene=03&frame=2400');
    await expect(page.locator('#examples canvas[data-film="03"]')).toBeVisible();
    // Measure the composited pixels. The canvas includes transparent space
    // for the hand, reflections and orbit, so its bounds are not the artwork.
    for (const [width, height] of [[412, 686], [390, 844], [844, 390], [1440, 900]]) {
        await page.setViewportSize({ width, height });
        const stage = (await page.locator('#examples').boundingBox())!;
        const png = await page.screenshot({ scale: 'css' });
        const { data, info } = await sharp(png).removeAlpha().raw().toBuffer({ resolveWithObject: true });
        const pixel = (x: number, y: number) => (y * info.width + x) * info.channels;
        if (width < height) {
            let edge = height, lid = height;
            for (let y = Math.ceil(stage.y); y < edge; y++) {
                if (data[pixel(3, y)] < 248) edge = y;
                for (let x = Math.ceil(width / 2); x < width; x++) {
                    if (data[pixel(x, y)] < 100) lid = Math.min(lid, y);
                }
            }
            expect(edge).toBeLessThan(height);
            expect(edge - lid).toBeGreaterThan(6);
            expect(edge - lid).toBeLessThan(32);
        } else {
            const title = (await page.locator('#automation-title').boundingBox())!;
            let left = width;
            for (let y = Math.ceil(stage.y); y < height - 90; y++) {
                for (let x = Math.ceil(title.x + title.width + 4); x < stage.x; x++) {
                    if (data[pixel(x, y)] < 140) left = Math.min(left, x);
                }
            }
            expect(stage.x - left).toBeGreaterThan(8);
            expect(stage.x - left).toBeLessThan(44);
        }
    }
});

test('the mobile hero keeps its opening pose until the first live frame', async ({page}) => {
    await page.setViewportSize({width:390,height:844});
    let resume!: () => void;
    const pending = new Promise<void>(resolve => { resume = resolve; });
    await page.route('**/*.js*', async route => {
        if (route.request().resourceType() === 'script') await pending;
        await route.fallback();
    });
    try {
        await page.goto('/cs', {waitUntil:'commit'});
        const pose = page.locator('#examples button[data-film] img');
        await expect(pose).toBeVisible();
        await expect.poll(() => pose.evaluate(image => (image as HTMLImageElement).naturalWidth)).toBe(560);
        await expect(page.locator('#examples canvas')).toHaveCount(0);
        await page.evaluate(() => {
            const image = document.querySelector('#examples button[data-film] img')!;
            function check() {
                const live = document.querySelector('#examples [data-painted] canvas[data-renderer]');
                if (getComputedStyle(image).visibility === 'visible') requestAnimationFrame(check);
                else document.documentElement.dataset.handoff =
                    live && getComputedStyle(live).visibility === 'visible' ? 'painted' : 'gap';
            }
            check();
        });
    } finally {
        resume();
    }
    await expect(page.locator('html')).toHaveAttribute('data-handoff','painted');
});

for (const phone of [true, false]) {
    test(`the robot starts beside the first example on ${phone ? 'phones' : 'desktop'} and still jumps to chat`, async ({page}) => {
        await page.emulateMedia({reducedMotion:'no-preference'});
        await page.setViewportSize(phone ? {width:390,height:844} : {width:1440,height:900});
        // Record the first interactive frame before navigation finishes, even on a slow runner.
        await page.addInitScript(() => {
            const observer = new MutationObserver(() => {
                const stage = document.querySelector('#examples [data-ready]');
                if (!stage) return;
                const canvas = stage.querySelector('canvas[data-renderer]');
                const film = stage.querySelector('button[data-film]')?.getAttribute('data-film');
                if (film && canvas?.getAttribute('data-film') === film && !stage.hasAttribute('inert')) {
                    document.documentElement.dataset.firstPose = 'beside';
                }
                observer.disconnect();
            });
            observer.observe(document, {subtree:true, attributes:true, attributeFilter:['data-ready']});
        });
        await visit(page, '/cs');
        await expect(page.locator('html')).toHaveAttribute('data-first-pose', 'beside');
        const firstFilm = (await page.locator('#examples button[data-film]').getAttribute('data-film'))!;
        await expect(page.locator('#examples canvas[data-renderer]')).toHaveAttribute('data-film', firstFilm);
        const companion = page.locator('[data-hero-companion]');
        await page.evaluate(() => window.scrollTo({top:innerHeight,behavior:'instant'}));
        await expect(companion).toHaveAttribute('data-state', 'chat');
        await page.evaluate(() => window.scrollTo({top:0,behavior:'instant'}));
        await expect(companion).toHaveAttribute('data-state', 'home');
    });
}

test.describe('homepage on a phone', () => {
    test.use({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });

    test('the product chat fills a phone and keeps history through close and reload', async ({page}) => {
        await page.emulateMedia({reducedMotion:'reduce'});
        let confirm!: () => void;
        const recorded = new Promise<void>(resolve => { confirm = resolve; });
        await page.route('**/api/site-agents/homepage/cs', async route => {
            if (route.request().postDataJSON()?.action === 'cached-suggestions') {
                await route.fulfill({ json: { introduction: 'Dobrý den! S jakou agendou by Vám mohl Promptbook ve firmě pomoct? Jsem AI poradce; konverzaci si může přečíst náš tým.',
                    answers: { 'V čem se Promptbook liší od ChatGPT?': 'Odpověď z cache.' } } });
                return;
            }
            await recorded;
            await route.fulfill({ json: { reply: 'Odpověď z cache.', cached: true } });
        });
        await visit(page, '/cs');
        await page.evaluate(() => window.scrollTo({top:innerHeight,behavior:'instant'}));
        const companion = page.locator('[data-hero-companion]');
        await expect(companion).toHaveAttribute('data-state', 'chat');
        await companion.getByRole('button', { name: 'Otevřít chat s Promptbookem' }).tap();
        const chat = page.locator('#promptbook-chat');
        await expect(chat.getByText('Dobrý den! S jakou agendou by Vám mohl Promptbook ve firmě pomoct? Jsem AI poradce; konverzaci si může přečíst náš tým.', {exact:true})).toBeVisible();
        await expect(chat.getByRole('button', { name: 'Nový chat' })).toBeVisible();
        await expect(chat.getByRole('textbox')).toBeInViewport();
        await expect(chat.getByRole('button', { name: 'Domluvit úvodní hovor' })).toBeInViewport();
        await expect(chat.getByRole('button', { name: 'V čem se Promptbook liší od ChatGPT?' })).toBeInViewport();
        const bounds = (await chat.boundingBox())!;
        expect(bounds.x).toBeCloseTo(0, 0);
        expect(bounds.width).toBeCloseTo(390, 0);
        expect(bounds.y).toBeCloseTo(0, 0);
        expect(bounds.height).toBeCloseTo(844, 0);
        await expect(chat).toHaveAttribute('aria-modal', 'true');
        await chat.getByRole('button', { name: 'V čem se Promptbook liší od ChatGPT?' }).tap();
        await expect(chat.getByText('Odpověď z cache.', { exact:true })).toBeVisible();
        // The text appeared before the actual response and is still being recorded.
        await expect(chat.getByRole('log')).toHaveAttribute('aria-busy', 'true');
        confirm();
        await expect(chat.getByRole('log')).toHaveAttribute('aria-busy', 'false');
        await expect(chat.getByRole('button', { name: /Kopírovat/ })).toHaveCount(0);
        await expect(chat.getByText('AI asistent · Odeslaný chat mohou číst oprávnění správci.')).toHaveCount(0);
        await chat.getByRole('button', { name: 'Zavřít chat', exact:true }).tap();
        await expect(chat).toBeHidden();
        await expect(page.locator('html')).not.toHaveAttribute('data-homepage-chat-fullscreen');
        await companion.getByRole('button', { name: 'Otevřít chat s Promptbookem' }).tap();
        await expect(chat.getByText('Odpověď z cache.', { exact:true })).toBeVisible();
        await page.reload();
        await page.evaluate(() => window.scrollTo({top:innerHeight,behavior:'instant'}));
        await expect(companion).toHaveAttribute('data-state', 'chat');
        await companion.getByRole('button', { name: 'Otevřít chat s Promptbookem' }).tap();
        await expect(chat.getByText('Odpověď z cache.', { exact:true })).toBeVisible();
    });

    test('the header menu reaches every section and closes again', async ({page}) => {
        await page.emulateMedia({reducedMotion:'reduce'});
        await visit(page, '/cs');
        const toggle = page.locator('header button[aria-controls="site-menu"]');
        const contact = page.locator('header a[href="#discovery"]');
        await expect(contact).toBeHidden();
        await toggle.tap();
        await expect(toggle).toHaveAttribute('aria-expanded','true');
        await expect(page.locator('#site-menu a')).toHaveCount(4);
        await expect(page.locator('header a[href="/cs/open-source"]')).toBeVisible();
        await page.keyboard.press('Escape');
        await expect(contact).toBeHidden();
        await expect(toggle).toBeFocused();
        await toggle.tap();
        await contact.tap();
        await expect(contact).toBeHidden();
        await expect(page.locator('#discovery h2')).toBeInViewport();
        await page.evaluate(() => window.scrollTo({top: 0, behavior: 'instant'}));
        await toggle.tap();
        await page.locator('header a[href="#examples"]').tap();
        await expect(page.locator('#story-list')).toBeVisible();
    });

    test('the server and pilot appear on the opposite side on phones', async ({page}) => {
        await page.emulateMedia({reducedMotion:'reduce'});
        await visit(page, '/cs');
        const icons = await page.locator('#it dt svg').evaluateAll(nodes =>
            nodes.map(icon => icon.getBoundingClientRect().left));
        expect(icons[1]).toBeGreaterThan(icons[0]);
        expect(icons[2]).toBe(icons[0]);
        const steps = page.locator('#collaboration ol:first-child > li');
        await expect(steps.nth(1).locator('h3')).toHaveText('Pilot');
        const offsets = await steps.evaluateAll(nodes => nodes.map(step => {
            const marker = step.querySelector('div')!.getBoundingClientRect();
            const heading = step.querySelector('h3')!.getBoundingClientRect();
            return [marker.left + marker.width / 2 - innerWidth / 2, heading.left + heading.width / 2 - innerWidth / 2];
        }));
        expect(offsets.every(([marker]) => Math.abs(marker) < 1)).toBe(true);
        expect(offsets.map(([,label]) => Math.sign(label))).toEqual([1, -1, 1]);
        expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBe(0);
    });
});

test('original hero artwork remains accessible as a separate variant', async ({page}) => {
    await page.emulateMedia({reducedMotion:'reduce'});
    await visit(page, '/cs?illustration=original');
    await expect(page.locator('[data-illustration="original"]')).toBeVisible();
    await expect(page.locator('main h1#automation-title')).toHaveText('AI přímo ve Vašich systémech');
    await visit(page, '/cs');
    await expect(page.locator('#examples canvas[data-renderer][data-film]')).toBeVisible();
});

test('licence offer and partnership share a compact keyboard carousel and ungrouped testimonials',async({page})=>{
    await page.emulateMedia({reducedMotion:'reduce'});
    for (const [path,cta] of [['/cs/licence','Chci uvolnit ruce'],['/cs/partnership','Chci nasazovat klientům']]) {
        await visit(page,path);
        const hero = page.getByTestId('brand-hero');
        await expect(hero.getByRole('button')).toHaveCount(1);
        await expect(hero.getByRole('button',{name:cta,exact:true})).toBeVisible();
        await expect(hero.getByRole('link',{name:'Nainstalujte engine u sebe'})).toHaveAttribute('href','/cs/open-source');
        const carousel = page.getByTestId('brand-carousel');
        const choices = carousel.getByRole('tab');
        const article = carousel.locator('article[data-story]');
        await expect(article).toHaveCount(1);
        await expect(choices).toHaveCount(3);
        await choices.first().focus();
        await page.keyboard.press('ArrowRight');
        await expect(choices.nth(1)).toBeFocused();
        await expect(article).toHaveAttribute('data-story','podcast');
        await page.keyboard.press('End');
        await expect(choices.last()).toBeFocused();
        await expect(article).toHaveAttribute('data-story','development');
        await page.keyboard.press('Home');
        await expect(choices.first()).toBeFocused();
        await expect(article).toHaveAttribute('data-story','relationships');
        for (const [index,story] of ['relationships','podcast','development'].map((story,index)=>[index,story] as const)) {
            await choices.nth(index).click();
            await expect(article).toHaveAttribute('data-story',story);
            await expect(article).toHaveAttribute('data-step','3');
            await expect(article.locator('svg[data-bp-variant="light"]')).toHaveCount(1);
            await expect(article.getByRole('button')).toHaveCount(0);
            await expect(article).toBeVisible();
        }
        await expect(carousel.getByRole('button',{name:/Přehrát animaci|Pozastavit animaci/})).toHaveCount(0);
        await expect(page.locator('#your-ai')).toHaveCount(0);
        await expect(page.getByRole('link',{name:/Vaše data i pravidla zůstávají Vaše/})).toHaveAttribute('href','/cs/bezpecnost');
        await expect(hero).not.toContainText('Nezávazně. Ozveme se vám');
        expect((await carousel.boundingBox())!.height).toBeLessThan(1000);
        await expect(page.getByRole('heading',{name:'Zkušenosti se spoluprací s Pavolem',exact:true})).toHaveCount(0);
        await expect(page.getByText('Promptbook nás od sebe neodstřihl. Naopak. Konečně máme čas řešit opravdovou práci, za kterou jsme placeni.',{exact:true})).toBeVisible();
        for (const name of ['Tomáš Studeník','Jan Šedo','Max Kozlov','Bob Kartous','Tereza Texlová']) await expect(page.locator('figcaption').getByText(name,{exact:true})).toBeVisible();
        await expect(page.getByRole('img',{name:'CzechInvest — Technologická inkubace',exact:true})).toBeVisible();
        const text = await page.locator('main').innerText();
        expect(text).not.toMatch(/Praha\s*13/);
        for (const removed of ['Agenda, která pokračuje','O tisíc připomínek méně','Všechno pro její provoz','Za Promptbookem stojíme oba','Kterou agendu předáte jako první','Přepočet při']) expect(text).not.toContain(removed);
    }
    for(const [name,role] of [['Jiří Jahn','obchod'],['Pavol Hejný','technologie']]){
        await expect(page.getByText(`Spoluzakladatel · ${role}`,{exact:true})).toBeVisible();
        await expect(page.getByRole('img',{name,exact:true})).toBeVisible();
    }
    for (const email of ['jiri@ptbk.io','pavol@ptbk.io']) await expect(page.locator(`a[href="mailto:${email}"]`).first()).toBeVisible();
    await expect(page.getByText('Datová schránka: hzuu4yn',{exact:true})).toBeVisible();
    const text=await page.locator('main').innerText();
    for(const forbidden of ['Napíšete knihu','MangoWeb','Současný web','AI zaměstnanci pro vás','Instance je samostatné'])expect(text).not.toContain(forbidden);
});

for (const touch of [true, false]) {
    test.describe(`3D illustration with ${touch ? 'touch' : 'a mouse'}`, () => {
        test.use({
            viewport: touch ? { width: 390, height: 844 } : { width: 1440, height: 900 },
            hasTouch: touch, isMobile: touch, contextOptions: { reducedMotion: 'reduce' },
        });

        test('only an unlocked drag turns the scene and moves the chat target with the head', async ({ page, context }) => {
            await visit(page, '/cs?scene=13&frame=2400');
            const poster = page.locator('#examples button[data-film]');
            const canvas = poster.locator('canvas[data-renderer]');
            const chat = page.locator('#promptbook-chat');
            const video = page.locator('#examples video');
            await expect(canvas).toBeVisible();
            const box = (await canvas.boundingBox())!;
            const x = (fraction: number) => Math.round(box.x + box.width * fraction);
            const y = (fraction: number) => Math.round(box.y + box.height * fraction);
            const tap = (u: number, v: number) => touch
                ? page.touchscreen.tap(x(u), y(v)) : page.mouse.click(x(u), y(v));

            await expect(canvas).toHaveAttribute('data-textured', '');
            const original = await canvas.screenshot();
            // A plain drag from the face must neither rotate nor activate either target.
            if (touch) {
                const session = await context.newCDPSession(page);
                const point = (u: number) => [{ x: x(u), y: y(.34), id: 1 }];
                const drag = async () => {
                    await session.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: point(.72) });
                    await session.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: point(.22) });
                    await session.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
                };
                await drag();
                expect((await canvas.screenshot()).equals(original)).toBe(true);
                await tap(.72, .34);
                await tap(.73, .35);
                await expect(poster).toHaveAttribute('data-touch-orbit', '');
                await drag();
            } else {
                const drag = async (button: 'left' | 'right', end: number) => {
                    await page.mouse.move(x(.72), y(.34));
                    await page.mouse.down({ button });
                    await page.mouse.move(x(end), y(.34), { steps: 4 });
                    await page.mouse.up({ button });
                };
                await page.mouse.click(x(.72), y(.34), { button: 'right' });
                await drag('left', .22);
                expect((await canvas.screenshot()).equals(original)).toBe(true);
                await drag('right', .75);
                await expect(poster).toHaveAttribute('data-mouse-orbit', '');
                expect((await canvas.screenshot()).equals(original)).toBe(false);
                await drag('left', .22);
            }
            await expect(poster).toHaveAttribute('data-film', '13');
            await expect(chat).toBeHidden();
            await expect(video).not.toHaveAttribute('src');

            await tap(.30, .34); // Back of the head, now on the left.
            await expect(chat).toBeVisible();
            await expect(video).not.toHaveAttribute('src');
            const close = chat.getByRole('button', { name: 'Zavřít chat', exact: true });
            if (touch) await close.tap();
            else await close.click();
            await expect(page.locator('#examples [aria-controls="promptbook-chat"]')).toHaveCSS('pointer-events', 'none');
            for (const [u, v] of [[.72, .34], [.30, .63]]) { // Old head position, then the torso.
                await tap(u, v);
                await expect(video).toHaveAttribute('src', '/showcase/v1/13.mp4');
                await expect(chat).toBeHidden();
                await page.keyboard.press('Escape');
                await expect(poster).toBeVisible();
            }
            await page.keyboard.press('Escape');
            await expect(poster).not.toHaveAttribute(touch ? 'data-touch-orbit' : 'data-mouse-orbit');
            await tap(.72, .34); // The head is back in its original position.
            await expect(chat).toBeVisible();
            await expect(video).not.toHaveAttribute('src');
        });
    });
}

test.describe('touch in the hero', () => {
    test.use({ hasTouch: true, viewport: { width: 390, height: 844 } });

    test('vertical drags scroll over the head before unlocking and after a second double tap', async ({ page, context }) => {
        await page.emulateMedia({ reducedMotion: 'reduce' });
        await visit(page, '/en?scene=05&frame=2400');
        const poster = page.locator('#examples button[data-film]');
        const canvas = poster.locator('canvas[data-renderer]');
        await expect(canvas).toBeVisible();
        const session = await context.newCDPSession(page);
        const box = (await canvas.boundingBox())!;
        const x = box.x + box.width * .72, y = box.y + box.height * .34;
        await expect(canvas).toHaveAttribute('data-textured', '');
        const original = await canvas.screenshot();
        const scroll = async () => {
            await session.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y }] });
            for (const dy of [10, 35, 80]) {
                await session.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x, y: y - dy }] });
            }
            await expect.poll(() => page.evaluate(() => scrollY)).toBeGreaterThan(30);
            // Wait out Chromium's inertial fling before restoring the test position.
            await page.evaluate(() => document.addEventListener('scrollend', () => {
                window.scrollTo({ top: 0, behavior: 'instant' });
            }, { once: true }));
            await session.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
            await expect.poll(() => page.evaluate(() => scrollY)).toBe(0);
            expect((await canvas.screenshot()).equals(original)).toBe(true);
            await expect(page.locator('#promptbook-chat')).toBeHidden();
            await expect(page.locator('#examples video')).not.toHaveAttribute('src');
        };
        await scroll();
        for (const enabled of [true, false]) {
            await page.touchscreen.tap(x, y);
            await page.touchscreen.tap(x, y);
            expect(await poster.getAttribute('data-touch-orbit')).toBe(enabled ? '' : null);
        }
        await scroll();
    });

    test('a double tap off the head unlocks tilt and leaves play bar swipes intact', async ({ page, context }) => {
        await page.emulateMedia({ reducedMotion: 'reduce' });
        await visit(page, '/cs?scene=13&frame=2400');
        const poster = page.locator('#examples button[data-film]');
        const canvas = poster.locator('canvas[data-renderer]');
        await expect(canvas).toBeVisible();
        const box = (await canvas.boundingBox())!;
        const touch = await context.newCDPSession(page);
        const drag = (type: 'touchStart' | 'touchMove', x: number, y: number) =>
            touch.send('Input.dispatchTouchEvent', { type, touchPoints: [{ x, y, id: 1 }] });
        await expect(canvas).toHaveAttribute('data-textured', '');
        const before = await canvas.screenshot();
        await page.touchscreen.tap(box.x + box.width * .3, box.y + box.height * .65);
        await page.touchscreen.tap(box.x + box.width * .3, box.y + box.height * .65);
        await expect(poster).toHaveAttribute('data-touch-orbit', '');
        await drag('touchStart', box.x + box.width * .3, box.y + box.height * .65);
        await drag('touchMove', box.x + box.width * .3, box.y + box.height * .32);
        await touch.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
        expect(await page.evaluate(() => window.scrollY)).toBe(0);
        expect((await canvas.screenshot()).equals(before)).toBe(false);
        await expect(poster).toHaveAttribute('data-film', '13');

        const bar = (await poster.locator('svg').boundingBox())!;
        await drag('touchStart', bar.x + 185, bar.y + bar.height / 2);
        await drag('touchMove', bar.x + 20, bar.y + bar.height / 2);
        await touch.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
        await expect(poster).not.toHaveAttribute('data-film', '13');
        await expect(page.locator('#promptbook-chat')).toBeHidden();
        await expect(page.locator('#examples video')).not.toHaveAttribute('src');
    });

    test('the robot keeps following the finger during native scrolling', async ({ page, context }) => {
        // Freeze the scene clock on a settled parcel, leaving attention and scrolling live.
        await visit(page, '/cs?scene=13&frame=2400');
        const canvas = page.locator('#examples canvas[data-renderer][data-film="13"]');
        await expect(canvas).toBeVisible();
        const { default: sharp } = await import('sharp');
        // Measure the dark face display on the actual composited image, relative to
        // the moving canvas. This works with both WebGL and the software renderer.
        const faceX = async () => {
            const box = (await canvas.boundingBox())!;
            const clip = {
                x: box.x + box.width * .5, y: box.y + box.height * .15,
                width: box.width * .42, height: box.height * .56,
            };
            const png = await page.screenshot({clip, scale: 'css'});
            const {data, info} = await sharp(png).removeAlpha().raw().toBuffer({resolveWithObject: true});
            let sum = 0, count = 0;
            for (let i = 0; i < data.length; i += info.channels) {
                if (data[i] < 40 && data[i + 1] < 40 && data[i + 2] < 50) {
                    sum += (i / info.channels) % info.width;
                    count++;
                }
            }
            expect(count).toBeGreaterThan(300);
            return sum / count;
        };
        const resting = await faceX();
        const touch = await context.newCDPSession(page);
        const drag = (type: 'touchStart' | 'touchMove', x: number, y: number) =>
            touch.send('Input.dispatchTouchEvent', { type, touchPoints: [{ x, y, id: 1 }] });

        await drag('touchStart', 30, 370);
        await expect.poll(faceX).toBeLessThan(resting - 3);
        for (let y = 350; y >= 250; y -= 20) await drag('touchMove', 30, y);
        await expect.poll(() => page.evaluate(() => window.scrollY)).toBeGreaterThan(35);
        await expect.poll(faceX).toBeLessThan(resting - 3);
        await drag('touchMove', 350, 240);
        await expect.poll(faceX).toBeGreaterThan(resting + 10);
        await touch.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
        await expect.poll(async () => Math.abs(await faceX() - resting)).toBeLessThan(5);
        await expect(page.locator('#promptbook-chat')).toBeHidden();
        await expect(page.locator('#examples video')).not.toHaveAttribute('src');
    });

    test('shows separate lights for two touches and honors display preferences', async ({ page, context }) => {
        await visit(page, '/cs/partnership');
        const backdrop = page.getByTestId('hero-backdrop');
        const lights = backdrop.locator('span');
        const touch = await context.newCDPSession(page);
        const left = { x: 85, y: 260, id: 1 };
        const right = { x: 300, y: 305, id: 2 };

        await touch.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [left] });
        await expect(lights).toHaveCount(1);
        await touch.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [left, right] });
        await expect(lights).toHaveCount(2);
        const centers = await lights.evaluateAll(nodes => nodes.map(node => {
            const { x, y, width, height } = node.getBoundingClientRect();
            return { x: Math.round(x + width / 2), y: Math.round(y + height / 2) };
        }));
        expect(centers).toEqual([{ x: left.x, y: left.y }, { x: right.x, y: right.y }]);

        await touch.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
        await expect(lights).toHaveCount(0);
        await touch.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [left] });
        await expect(lights).toHaveCount(1);
        await page.emulateMedia({ reducedMotion: 'reduce' });
        await expect(lights).toHaveCount(0);
        await touch.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });

        await page.emulateMedia({ reducedMotion: 'no-preference' });
        await page.mouse.move(160, 260);
        await expect(lights).toHaveCount(1);
        await page.emulateMedia({ forcedColors: 'active' });
        await expect(backdrop).toBeHidden();
        await expect(lights).toHaveCount(0);
    });
});

test('app location and engine location are independent and the engine continues with the app closed',async({page})=>{
    await page.emulateMedia({reducedMotion:'reduce'});
    await visit(page,'/cs/bezpecnost');
    const architecture = page.locator('#your-ai');
    const appLocations = architecture.getByLabel('Odkud ovládáte aplikaci',{exact:true});
    const engineLocations = architecture.getByLabel('Kde provozujete engine',{exact:true});
    const scene = architecture.locator('svg[data-blueprint="engine"]');
    for (const app of ['0','1','2']) {
        await appLocations.selectOption(app);
        for (const engine of ['0','1','2']) {
            await engineLocations.selectOption(engine);
            await expect(scene).toHaveAttribute('data-app-place',app);
            await expect(scene).toHaveAttribute('data-engine-place',engine);
            await expect(appLocations).toHaveValue(app);
            await expect(engineLocations).toHaveValue(engine);
        }
    }
    await expect(scene).toHaveAttribute('data-asleep','true');
    await architecture.getByRole('button',{name:'Otevřít aplikaci',exact:true}).click();
    await expect(scene).toHaveAttribute('data-asleep','false');
    await architecture.getByRole('button',{name:'Zavřít aplikaci',exact:true}).click();
    await expect(scene).toHaveAttribute('data-asleep','true');
    await expect(architecture.getByRole('status')).toHaveText('Engine pracuje dál');
});

test('desktop scene moves with the page instead of pinning or consuming the scroll',async({page})=>{
    await page.setViewportSize({width:1440,height:900});
    await page.emulateMedia({reducedMotion:'no-preference'});
    await visit(page,'/cs/licence');
    const carousel = page.getByTestId('brand-carousel');
    const story=carousel.locator('article[data-story="relationships"]');
    await carousel.scrollIntoViewIfNeeded();
    expect((await carousel.boundingBox())!.height).toBeLessThan(1000);
    const before = await carousel.evaluate(element=>({top:element.getBoundingClientRect().top,scroll:window.scrollY}));
    await page.mouse.wheel(0,280);
    await expect.poll(()=>page.evaluate(()=>window.scrollY)).toBeGreaterThan(before.scroll+200);
    const after = await carousel.evaluate(element=>({top:element.getBoundingClientRect().top,scroll:window.scrollY}));
    // A native-flow panel moves by the same distance as the document, rather than remaining pinned.
    expect(Math.abs((before.top-after.top)-(after.scroll-before.scroll))).toBeLessThan(3);
    expect(await carousel.evaluate(element=>[element,...Array.from(element.querySelectorAll('*'))].some(node=>['sticky','fixed'].includes(getComputedStyle(node).position)))).toBe(false);
    await expect(carousel.getByRole('button',{name:/Přehrát animaci|Pozastavit animaci/})).toHaveCount(0);
    await expect(story).toBeVisible();
});

test('product interest preserves failed drafts and saves one nonbinding CRM enquiry',async({page})=>{
    let writes=0;const bodies:Record<string,string>[]=[];
    let completeSecondRequest:()=>void = () => {};
    const completion = new Promise<void>(resolve=>{completeSecondRequest=resolve;});
    await page.route('**/api/waitlist',async route=>{
        writes++;bodies.push(route.request().postDataJSON());
        if(writes===2) await completion;
        await route.fulfill({status:writes===1?503:200,contentType:'application/json',body:writes===1?'{"error":"Unavailable"}':'{"success":true}'});
    });
    await visit(page,'/cs/licence');
    const trigger = page.getByTestId('brand-hero').getByRole('button',{name:'Chci uvolnit ruce',exact:true});
    await trigger.click();
    const dialog = page.getByRole('dialog');
    await expect(dialog.getByRole('heading',{name:'Co za Vás má AI převzít?',exact:true})).toBeVisible();
    await dialog.getByLabel('Váš e-mail',{exact:true}).fill('interest-test@example.com');
    await dialog.getByLabel('Jméno').fill('Test User');
    await dialog.getByLabel('S čím chcete pomoci?').fill('Potřebuji pomoci s navazováním na klienty.');
    await dialog.getByRole('button',{name:'Zapsat nezávazný zájem',exact:true}).click();
    await expect(dialog.getByRole('alert')).toBeVisible();
    await expect(dialog.getByLabel('Váš e-mail',{exact:true})).toHaveValue('interest-test@example.com');
    await expect(dialog.getByLabel('Jméno')).toHaveValue('Test User');
    await expect(dialog.getByLabel('S čím chcete pomoci?')).toHaveValue('Potřebuji pomoci s navazováním na klienty.');
    await dialog.getByRole('button',{name:'Zapsat nezávazný zájem',exact:true}).click();
    await expect(dialog.getByRole('button',{name:'Zpracovávám…',exact:true})).toBeDisabled();
    await expect(dialog.getByLabel('Váš e-mail',{exact:true})).toBeDisabled();
    completeSecondRequest();
    await expect(dialog.getByRole('heading',{name:'Děkujeme. Ozveme se Vám.',exact:true})).toBeVisible();
    await expect(dialog).toContainText('Váš zájem jsme zaznamenali. Ozveme se a probereme Vaše potřeby i nasazení první agendy.');
    expect(writes).toBe(2);expect(bodies[1].placeName).toBe('new-website-contact');
    expect(bodies[1].userNote).toContain('Nezávazný zájem o Promptbook');
    expect(bodies[1].userNote).toContain('Potřebuji pomoci s navazováním na klienty.');
    await dialog.getByRole('button',{name:'Hotovo',exact:true}).click();
    await expect(trigger).toBeFocused();
});

test('Czech marketing pages and language switching retain the page, calculation and anchor', async ({page}) => {
    for (const path of ['/cs/pricing','/cs/partnership','/cs/agendy/email','/cs/srovnani/chatgpt']) {
        const response = await visit(page,path);
        expect(response?.status()).toBe(200);
        await expect(page.locator('main h1')).toHaveCount(1);
        await expect(page.locator('link[rel="canonical"]')).toHaveAttribute('href',`https://ptbk.io${path}`);
    }
    await visit(page,'/cs/kalkulacka?volume=47');
    await expect(page).toHaveURL(/\/cs\/kalkulacka\?v=2&.*volume=47/);
    await page.evaluate(() => { window.location.hash = 'vysledek'; });
    await page.getByRole('navigation',{name:'Language / Jazyk'}).getByRole('link',{name:/EN$/}).click();
    await expect(page).toHaveURL(/\/en\/kalkulacka\?.*volume=47.*#vysledek$/);
    await page.waitForLoadState('load');
    await page.evaluate(() => document.fonts.ready);
    await expect(page.getByRole('navigation',{name:'Language / Jazyk'})).toBeVisible();
    await page.getByRole('navigation',{name:'Language / Jazyk'}).getByRole('link',{name:'CZ',exact:true}).click();
    await expect(page).toHaveURL(/\/cs\/kalkulacka\?.*volume=47.*#vysledek$/);
    await expect(page.getByLabel('Témat příspěvků za měsíc',{exact:true})).toHaveValue('47');
});

test('quick calculator transfers all assumptions and URL restores edits',async({page})=>{
    await visit(page, '/cs/partnership');
    const scenario = page.getByLabel('Co chcete automatizovat?',{exact:true});
    await expect(scenario).toHaveValue('social');
    await expect(scenario.locator('option').first()).toHaveAttribute('value','social');
    await page.getByLabel('Témat příspěvků za měsíc',{exact:true}).fill('47');
    await expect(page.getByLabel('Interní náklad partnera (Kč/h)')).toHaveCount(0);
    await page.getByRole('link',{name:'Pokročilá kalkulačka',exact:true}).click();
    await expect(page).toHaveURL(/\/kalkulacka\?.*volume=47/);
    await expect(page.getByLabel('Témat příspěvků za měsíc',{exact:true})).toHaveValue('47');
    await page.getByText('AI a externí služby',{exact:true}).click();
    await page.getByLabel('Vstup (Kč / milion tokenů)',{exact:true}).fill('159.5');
    await expect(page).toHaveURL(/inputPriceUsd=7.25/);await page.reload();
    await page.getByText('AI a externí služby',{exact:true}).click();
    await expect(page.getByLabel('Vstup (Kč / milion tokenů)',{exact:true})).toHaveValue('159.5');
    await page.getByRole('tab',{name:'Nasazuji klientům',exact:true}).click();
    await expect(page).toHaveURL(/mode=partner/);
    await page.getByLabel('Počet aktivních klientů',{exact:true}).fill('0');
    await expect(page.getByTestId('partner-revenue')).toHaveText('0 Kč');
    await page.getByRole('button',{name:'Obnovit příklad'}).click();
    await expect(page.getByLabel('Počet aktivních klientů',{exact:true})).toHaveValue('10');
});

test('Start preserves inactive Business inputs without monthly revenue or share overrides',async({page})=>{
    await visit(page, '/cs/kalkulacka?mode=partner&plan=start&horizonMonths=24&instancesPerClient=3&clients=1&commissionPercent=99');
    await expect(page.getByText('Za 30 dní pilotu',{exact:true})).toBeVisible();
    await expect(page.getByText('Start nevytváří opakované měsíční tržby (MRR = 0).',{exact:true})).toBeVisible();
    await expect(page.locator('input[name="commissionPercent"],input[name="partnerSharePercent"]')).toHaveCount(0);
    await expect(page.getByText('20 %',{exact:true})).toBeVisible();
    await expect(page).not.toHaveURL(/commissionPercent/);
    await page.getByRole('combobox',{name:'Licenční plán',exact:true}).selectOption('business');
    await page.getByText('Nasazení, servis a licence',{exact:true}).click();
    await expect(page.getByLabel('Horizont výpočtu (měsíce)',{exact:true})).toHaveValue('24');
    await expect(page.getByLabel('Prostředí na jednoho klienta',{exact:true})).toHaveValue('3');
    await page.getByRole('button',{name:'Sdílet kalkulaci',exact:true}).click();
    const url=await page.getByLabel('Odkaz se všemi parametry',{exact:true}).inputValue();
    expect(url).not.toContain('commissionPercent');expect(url).toContain('horizonMonths=24');
    await visit(page, '/cs/kalkulacka?volume=5');await visit(page, '/cs/kalkulacka?volume=90');await page.goBack();
    await expect(page.getByLabel('Témat příspěvků za měsíc',{exact:true})).toHaveValue('5');
});

test('PDF requires accepted contact and retains failed form entries',async({page})=>{
    let writes=0;const bodies:Record<string,string>[]=[];let downloads=0;
    page.on('download',()=>downloads++);
    await page.route('**/api/waitlist',async route=>{writes++;bodies.push(route.request().postDataJSON());await route.fulfill({status:writes===1?503:200,contentType:'application/json',body:writes===1?'{"error":"Unavailable"}':'{"success":true}'});});
    await visit(page, '/cs/kalkulacka');await page.getByRole('button',{name:'Stáhnout PDF výpočet',exact:true}).click();
    await expect(page.getByRole('dialog')).toBeVisible();expect(downloads).toBe(0);
    await page.getByRole('dialog').getByLabel('Váš e-mail',{exact:true}).fill('calculator-test@example.com');
    await page.getByRole('button',{name:'Uložit e-mail a stáhnout PDF',exact:true}).click();
    await expect(page.getByRole('alert')).toBeVisible();expect(downloads).toBe(0);
    await expect(page.getByRole('dialog').getByLabel('Váš e-mail',{exact:true})).toHaveValue('calculator-test@example.com');
    const pending=page.waitForEvent('download');await page.getByRole('button',{name:'Uložit e-mail a stáhnout PDF',exact:true}).click();
    await (await pending).saveAs('/tmp/ptbk-calculation-company.pdf');
    const data=await readFile('/tmp/ptbk-calculation-company.pdf');expect(data.subarray(0,5).toString()).toBe('%PDF-');expect(data.length).toBeGreaterThan(10000);
    expect(writes).toBe(2);expect(bodies[1].placeName).toBe('new-calculator-pdf');expect(bodies[1].userNote).toContain('/kalkulacka?');
    expect(bodies[1].userNote).not.toContain('calculator-test@example.com');expect(page.url()).not.toContain('calculator-test');
});

test('failed PDF render retries without saving the accepted contact twice',async({page})=>{
    let writes=0;let failFonts=true;
    await page.route('**/api/waitlist',async route=>{writes++;await route.fulfill({status:200,contentType:'application/json',body:'{"success":true}'});});
    await page.route('**/fonts/workshop/*',async route=>{if(failFonts)await route.fulfill({status:503,body:'Unavailable'});else await route.continue();});
    await visit(page, '/cs/kalkulacka?mode=partner&clients=3&horizonMonths=24');
    await page.getByRole('button',{name:'Stáhnout PDF výpočet',exact:true}).click();
    await page.getByLabel('Váš e-mail',{exact:true}).fill('partner-test@example.com');
    await page.getByRole('button',{name:'Uložit e-mail a stáhnout PDF',exact:true}).click();
    await expect(page.getByRole('alert')).toContainText('Kontakt je uložený');expect(writes).toBe(1);failFonts=false;
    const pending=page.waitForEvent('download');await page.getByRole('button',{name:'Znovu připravit PDF',exact:true}).click();
    await (await pending).saveAs('/tmp/ptbk-calculation-partner.pdf');expect(writes).toBe(1);
});

test('founder CTA uses the contact system and restores focus after success',async({page})=>{
    let body:Record<string,string>={};
    await page.route('**/api/waitlist',async route=>{body=route.request().postDataJSON();await route.fulfill({status:200,contentType:'application/json',body:'{"success":true}'});});
    await visit(page, '/cs/licence');await page.getByRole('button',{name:'Probrat technologii',exact:true}).click();
    await page.getByLabel('Váš e-mail',{exact:true}).fill('founder-test@example.com');
    await page.getByRole('button',{name:'Odeslat zprávu',exact:true}).click();
    await expect(page.getByRole('heading',{name:'Děkujeme. Ozveme se Vám.',exact:true})).toBeVisible();
    expect(body.placeName).toBe('new-website-contact');expect(body.userNote).toContain('Pavol Hejný');
    await page.getByRole('button',{name:'Hotovo',exact:true}).click();
    await expect(page.getByRole('button',{name:'Probrat technologii',exact:true})).toBeFocused();
});

test('all information and comparison routes stay within the new website',async({page})=>{
    const paths=['partnership','pricing','agendy','agendy/email','bezpecnost','faq','soukromi','podminky','srovnani',...['claude-code','codex','n8n','make','openclaw','claude-managed-agents'].map(slug=>`srovnani/${slug}`)];
    for(const path of paths){const response=await visit(page, `/cs/${path}`);expect(response?.status(),path).toBe(200);await expect(page.locator('main h1')).toHaveCount(1);
        const links=await page.getByRole('navigation',{name:'Hlavní navigace'}).locator('a').evaluateAll(links=>links.map(a=>a.getAttribute('href')));expect(links.every(href=>href?.startsWith('/'))).toBe(true);}
    await visit(page, '/cs/pricing');await expect(page.getByText('První věcná reakce do 16 pracovních hodin',{exact:true})).toBeVisible();
    expect((await visit(page, '/cs/srovnani/not-a-vendor'))?.status()).toBe(404);
    for (const path of ['/o-nas', '/cs/o-nas', '/en/o-nas']) {
        expect((await visit(page, path))?.status(), path).toBe(404);
    }
});

test('featured and additional comparisons are available in both languages', async ({page}) => {
    for (const locale of ['cs', 'en']) {
        await visit(page, '/' + locale + '/srovnani');
        const cs = locale === 'cs';
        const main = page.locator('main');
        await expect(main.getByRole('complementary', {name: cs ? 'Kontext srovnání' : 'Comparison context'})).toBeVisible();
        await expect(main.locator('a[href="/' + locale + '/srovnani/n8n"]')).toBeVisible();
        await main.locator('summary').filter({ hasText: cs ? 'Více srovnání' : 'More comparisons' }).click();
        for (const slug of ['make', 'openai-dots', 'chatgpt', 'claude-code']) {
            await expect(main.locator('a[href="/' + locale + '/srovnani/' + slug + '"]')).toBeVisible();
        }
        await main.getByRole('button', { name: cs ? 'Podrobná tabulka' : 'Detailed table' }).click();
        const table = main.getByRole('table');
        await expect(table.getByRole('link', {name:'n8n', exact:true})).toBeAttached();
        await expect(table.locator('thead th')).toHaveCount(7);
        await main.getByRole('button', { name: cs ? 'Všech 65 alternativ' : 'All 65 alternatives' }).click();
        await expect(table.getByRole('link', {name:'OpenAI Dots', exact:true})).toBeAttached();
        await expect(table.locator('thead th')).toHaveCount(67);
    }
});

test('mobile comparison headings stay clear of the navigation after a footer link and scroll', async ({page}) => {
    await page.setViewportSize({width:375,height:812});
    for (const locale of ['cs', 'en']) {
        await visit(page, `/${locale}/licence`);
        const footer = page.getByRole('navigation', {name:'Promptbook versus'});
        await footer.getByRole('link', {name:'n8n', exact:true}).click();
        await expect(page).toHaveURL(new RegExp(`/${locale}/srovnani/n8n$`));

        const heading = page.getByRole('heading', {name:'Promptbook versus n8n', exact:true});
        const navigation = page.getByRole('banner');
        const headingTop = async () => (await heading.boundingBox())!.y;
        const navigationBottom = async () => {
            const box = (await navigation.boundingBox())!;
            return box.y + box.height;
        };
        expect(await headingTop()).toBeGreaterThanOrEqual(await navigationBottom());

        await heading.evaluate(element => {
            window.scrollBy({top:element.getBoundingClientRect().top - 12, behavior:'instant'});
        });
        await expect.poll(headingTop).toBeLessThan(16);
        expect(await headingTop()).toBeGreaterThanOrEqual(await navigationBottom());
    }
});

test('mobile pages, keyboard tabs and reduced motion remain usable',async({page})=>{
    await page.emulateMedia({reducedMotion:'reduce'});await page.setViewportSize({width:375,height:812});
    for(const path of ['/cs','/cs/licence','/cs/partnership','/cs/open-source','/en','/en/licence','/en/partnership','/en/open-source','/cs/kalkulacka']){await visit(page, path);await expect(page.locator('main h1')).toBeVisible();expect(await page.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth),path).toBe(true);}
    await visit(page,'/en/open-source');
    await page.getByRole('tab',{name:'npm',exact:true}).focus();await page.keyboard.press('ArrowRight');
    await expect(page.getByRole('tab',{name:'Shell',exact:true})).toBeFocused();
    await page.keyboard.press('End');
    await expect(page.getByRole('tab',{name:'Windows EXE',exact:true})).toHaveAttribute('aria-selected','true');
    await expect(page.getByRole('link',{name:'Choose a Windows EXE',exact:true})).toHaveAttribute('href','https://github.com/webgptorg/promptbook/releases');
    await visit(page, '/cs/licence');
    await expect(page.getByTestId('brand-carousel').locator('article[data-story][data-step="3"]')).toHaveCount(1);
    await page.getByRole('tab',{name:'Nasazuji klientům',exact:true}).focus();await page.keyboard.press('Home');
    await expect(page.getByRole('tab',{name:'Pro mou firmu',exact:true})).toHaveAttribute('aria-selected','true');
});

test('wordmark, pricing controls and mirrored founder cards fit desktop, tablet and phone',async({page})=>{
    await page.emulateMedia({reducedMotion:'reduce'});
    for (const width of [1440,768,375]) {
        await page.setViewportSize({width,height:900});
        for (const path of ['/cs/licence','/en/partnership']) {
            await visit(page,path);
            expect(await page.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth),`${path} at ${width}px`).toBe(true);
            const marks = page.locator('header a,footer a').filter({has:page.locator('img[src*="promptbook-logo"]')});
            await expect(marks).toHaveCount(2);
            for (const mark of await marks.all()) {
                await expect(mark).toHaveText('promptbook');
                const colors=await mark.locator('span>span').evaluateAll(parts=>parts.map(part=>getComputedStyle(part).color));
                expect(colors).toHaveLength(2);
                expect(colors[0]).not.toBe(colors[1]);
            }
            const heading=await page.getByTestId('brand-hero').getByRole('heading',{level:1}).innerText();
            expect(heading).not.toMatch(/\.(?:\s*\n|$)/);
            const reset=page.getByRole('button',{name:path==='/cs/licence'?'Obnovit příklad':'Reset example',exact:true});
            await expect(reset).toBeVisible();
            const geometry=await reset.evaluate(button=>{
                const icon=button.querySelector('svg')!.getBoundingClientRect();
                const label=button.querySelector('span')!;
                const text=label.getBoundingClientRect();
                const range=document.createRange();range.selectNodeContents(label);
                return {centerDiff:Math.abs(icon.y+icon.height/2-text.y-text.height/2),lines:range.getClientRects().length,button:button.getBoundingClientRect().width,content:button.scrollWidth};
            });
            expect(geometry.centerDiff).toBeLessThan(3);
            expect(geometry.lines).toBe(1);
            expect(geometry.content).toBeLessThanOrEqual(Math.ceil(geometry.button));
            const founders=page.getByTestId('founder-card');
            for (const image of await founders.getByRole('img').all()) {
                await image.scrollIntoViewIfNeeded();
                await expect.poll(()=>image.evaluate(element=>(element as HTMLImageElement).naturalWidth)).toBeGreaterThan(0);
            }
            await page.evaluate(()=>{ if(document.activeElement instanceof HTMLElement) document.activeElement.blur(); });
            await mkdir('/tmp/ptbk-qa',{recursive:true});
            const capture=`/tmp/ptbk-qa/${width}-${path==='/cs/licence'?'home-cs':'partner-en'}`;
            const carousel=page.getByTestId('brand-carousel');
            for (const [index,name] of ['podcast','crm','development'].map((name,index)=>[index,name] as const)) {
                await carousel.getByRole('tab').nth(index).click();
                await carousel.screenshot({path: `${capture}-${name}.png`});
            }
            await carousel.getByRole('tab').first().click();
            await carousel.screenshot({path: `${capture}-carousel.png`});
            await page.evaluate(()=>{ if(document.activeElement instanceof HTMLElement) document.activeElement.blur(); });
            await page.locator('#your-ai').screenshot({path: `${capture}-architecture.png`,style:'header[class*=header],a[href="#obsah"]{visibility:hidden}'});
            await page.locator('#kontakt').screenshot({path: `${capture}-contacts.png`});
            await page.screenshot({path: `${capture}-full.png`,fullPage:true});
            await expect(founders).toHaveCount(2);
            for (const [index,card] of (await founders.all()).map((card,index)=>[index,card] as const)) {
                const positions=await card.evaluate(element=>{
                    const card=element.getBoundingClientRect();
                    const portrait=element.querySelector('img')!.getBoundingClientRect();
                    const name=element.querySelector('h3')!.getBoundingClientRect();
                    return {bottom:Math.abs(card.bottom-portrait.bottom),imageX:portrait.x,nameX:name.x};
                });
                expect(positions.bottom).toBeLessThan(2);
                expect(index===0?positions.imageX<positions.nameX:positions.imageX>positions.nameX).toBe(true);
            }
        }
    }
});

test('inline contact keeps failed drafts and shares the existing CRM without replacing the modal',async({page})=>{
    let writes=0;const bodies:Record<string,string>[]=[];
    let release:()=>void=()=>{};
    const pending=new Promise<void>(resolve=>{release=resolve;});
    await page.route('**/api/waitlist',async route=>{
        writes++;bodies.push(route.request().postDataJSON());
        if(writes===2) await pending;
        await route.fulfill({status:writes===1?503:200,contentType:'application/json',body:writes===1?'{"error":"Unavailable"}':'{"success":true}'});
    });
    await visit(page,'/cs/partnership');
    const form=page.getByTestId('inline-contact-form');
    await expect(form).toBeVisible();
    await form.getByLabel('Váš e-mail',{exact:true}).fill('inline-test@example.com');
    await form.getByLabel('Jméno (nepovinné)',{exact:true}).fill('Test Partner');
    await form.getByRole('textbox',{name:'Zpráva (nepovinné)',exact:true}).fill('Potřebuji nasadit Promptbook klientům.');
    await form.getByRole('button',{name:'Odeslat zprávu',exact:true}).click();
    await expect(form.getByRole('alert')).toBeVisible();
    await expect(form.getByRole('textbox',{name:'Zpráva (nepovinné)',exact:true})).toHaveValue('Potřebuji nasadit Promptbook klientům.');
    await form.getByRole('button',{name:'Odeslat zprávu',exact:true}).click();
    await expect(form.getByRole('button',{name:'Odesílám…',exact:true})).toBeDisabled();
    await expect(form.getByLabel('Váš e-mail',{exact:true})).toBeDisabled();
    await expect(form.getByRole('status')).toHaveCount(0);
    release();
    await expect(form.getByRole('status')).toContainText('Děkujeme. Ozveme se Vám.');
    expect(writes).toBe(2);
    expect(bodies[1].placeName).toBe('new-website-contact');
    expect(bodies[1].userNote).toContain('Partnerství — kontaktní formulář');
    expect(bodies[1].userNote).toContain('Potřebuji nasadit Promptbook klientům.');
    expect(bodies[1].userNote).toContain('Nejde o přihlášení k newsletteru.');
    await page.getByTestId('brand-hero').getByRole('button',{name:'Chci nasazovat klientům',exact:true}).click();
    await expect(page.getByRole('dialog')).toBeVisible();
    await expect(page.getByRole('dialog').getByLabel('Váš e-mail',{exact:true})).toHaveValue('');
});

test('IT page and full comparison fit the mobile visual viewport', async ({ browser, baseURL }) => {
    const context = await browser.newContext({ baseURL, viewport: { width: 360, height: 800 }, isMobile: true, hasTouch: true });
    const page = await context.newPage();
    try {
        for (const locale of ['cs', 'en']) {
            const cs = locale === 'cs';
            await visit(page, `/${locale}`);
            await expect(page.locator('#control details')).not.toHaveAttribute('open', '');
            await page.locator('#control summary').click();
            await page.locator('main a[href="/' + locale + '/it"]').first().click();
            await expect(page).toHaveURL(new RegExp(`/${locale}/it$`));
            await expect(page.getByRole('heading', { name: cs ? 'Promptbook pro IT' : 'Promptbook for IT', exact: true })).toBeVisible();
            await expect(page.getByRole('heading', { name: cs ? 'Pilotní nasazení' : 'Pilot deployment' })).toBeVisible();
            const pdf = await context.request.get(`/docs/promptbook-it-${locale}.pdf`);
            expect(pdf.ok()).toBe(true);
            expect(pdf.headers()['content-type']).toContain('application/pdf');
            for (const route of ['it', 'srovnani', 'branding', 'bezpecnost', 'open-source', 'legal', 'partnership']) {
                await visit(page, `/${locale}/${route}`);
                const fits = () => page.evaluate(() => ({
                    layout: document.documentElement.scrollWidth,
                    visual: window.visualViewport?.width,
                    width: window.innerWidth,
                }));
                await expect.poll(async () => (await fits()).layout, { message: `${locale}/${route} layout` }).toBeLessThanOrEqual(362);
                await expect.poll(async () => (await fits()).visual ?? 0, { message: `${locale}/${route} visual` }).toBeLessThanOrEqual(362);
                if (route === 'srovnani') {
                    await page.locator('main').getByRole('button', { name: cs ? 'Podrobná tabulka' : 'Detailed table' }).click();
                    await expect(page.locator('main table')).toBeVisible();
                    await expect.poll(async () => (await fits()).layout).toBeLessThanOrEqual(362);
                    const scroll = page.locator('main table').locator('..');
                    expect(await scroll.evaluate(el => el.scrollWidth > el.clientWidth)).toBe(true);
                }
            }
        }
    } finally { await context.close(); }
});
