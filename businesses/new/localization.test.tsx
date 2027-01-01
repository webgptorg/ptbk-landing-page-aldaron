// @vitest-environment jsdom
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';
import type { ReactNode } from 'react';
import { SiteLocaleProvider } from './LocaleProvider';
import { LeadCaptureProvider } from './LeadCapture';
import { NewLandingPage } from './NewLandingPage';
import { AutomationLandingPage } from './AutomationLandingPage';
import { DiscoveryCall } from './DiscoveryCall';
import { automationCopy } from './automationCopy';
import { conferences, hackathons } from './communityEvents';
import { heroStories } from './story-hero/stories';
import OriginalHero from './story-hero/OriginalHero';
import { getLegalDocumentLinks } from '@/lib/legal/legalLinks';
import { getOperatorIdentification } from '@/lib/legal/legalOperator';
import { OpenSourcePage } from './OpenSourcePage';
import { AgendaPage, ComparisonsPage, ComparisonPage, PricingPage, SecurityPage, FaqPage } from './InformationPages';
import { NewLegalPage } from './NewLegalPage';
import { ComparisonTable } from './ComparisonTable';
import { EconomicsCalculator } from './EconomicsCalculator';
import { createCalculationPdfDefinition } from './calculationPdf';
import { FEATURED_COMPARISONS, FEATURED_COMPARISON_SLUGS, OTHER_SHEET_COMPARISONS, SHEET_COMPARISONS, SHEET_FEATURES, MISSING_DIFFERENCE } from './sheetComparisonData';
import { NewSiteShell } from './NewSiteShell';
import { SCENARIOS, calculateEconomics, type ScenarioId } from './economics';
import { calculationShareUrl, defaultCalculatorState, parseCalculatorState } from './calculatorState';
import { localizedPath, localeFromPath, licencePrice, type SiteLocale } from './localization';
import { displayFieldValue, storedFieldValue } from './localizedCalculator';
vi.mock('next/image', () => ({ default: ({ priority: _priority, unoptimized: _unoptimized, ...props }: Record<string, unknown>) => <img {...props}/> }));
vi.mock('./typography', () => ({
    promptbookHeading: { variable: 'font-promptbook-heading' },
    promptbookBody: { variable: 'font-promptbook-body' },
}));
vi.mock('./TechnologyIncubation', () => ({ TechnologyIncubation: () => null }));
vi.mock('next/navigation', () => ({ useSearchParams: () => new URLSearchParams(), usePathname: () => '/en' }));
function html(node: ReactNode, locale: SiteLocale = 'en') {
    return renderToStaticMarkup(<SiteLocaleProvider locale={locale}><LeadCaptureProvider>{node}</LeadCaptureProvider></SiteLocaleProvider>);
}
function text(node: ReactNode) { const element = document.createElement('div'); element.innerHTML = html(node); return element.textContent ?? ''; }
// Keep proper names and talk titles intact while checking the surrounding copy.
const properNames = [
    'Jiří Jahn', 'Pavol Hejný', 'Jiří', 'Tomáš Studeník', 'Jan Šedo', 'VŠEM', 'Šimon Podhajský', 'Šimon',
    'Lucie Benešová', 'ŠP', 'Alina Matějová', 'Košice', 'Plzeň', 'Životní masochismus',
    ...[...hackathons, ...conferences].map(event => event.name),
];
const remainingCzech = (value: string) => properNames.reduce((text, name) => text.replaceAll(name, ''), value)
    .match(/[^.!?\n]*[čďěňřšťůž][^.!?\n]*/gi) ?? [];
describe('bilingual launch site', () => {
    it.each(['cs', 'en'] as const)('retains the original illustration preview in %s', locale => {
        const page = document.createElement('div');
        page.innerHTML = renderToStaticMarkup(
            <SiteLocaleProvider locale={locale}>
                <main>
                    <DiscoveryCall copy={automationCopy[locale].form}>
                        <OriginalHero locale={locale} />
                    </DiscoveryCall>
                </main>
            </SiteLocaleProvider>,
        );
        const examples = page.querySelectorAll('details[name="automation-examples"]');
        expect(examples).toHaveLength(17);
        expect(page.querySelectorAll('main details[open]')).toHaveLength(0);
        const initial = page.querySelector('main')!.cloneNode(true) as HTMLElement;
        for (const hidden of Array.from(initial.querySelectorAll('#examples [hidden], [data-example][aria-hidden="true"]'))) hidden.remove();
        for (const fold of Array.from(initial.querySelectorAll('details'))) {
            fold.replaceChildren(fold.querySelector('summary')!);
        }
        expect(initial.textContent).toContain(locale === 'cs' ? 'Příjem zboží do skladu' : 'Receiving stock');
        expect(initial.textContent).not.toMatch(/Meta Business Manager|Claude|DNS|Barcamp/);
        expect(initial.querySelectorAll('#examples dl')).toHaveLength(0);
        expect(initial.querySelectorAll('#examples > details')).toHaveLength(1);
        expect(initial.querySelector('[data-example]')?.getAttribute('data-example')).toBe('internal');
        expect(initial.querySelectorAll('#examples button[data-move]')).toHaveLength(2);
        expect(initial.querySelector('#examples button[data-playback]')).not.toBeNull();
        expect(initial.querySelector('#automation-title svg')).toBeNull();
        for (const example of Array.from(examples)) {
            const steps = Array.from(example.querySelectorAll('dd'), step => step.textContent?.trim());
            expect(steps).toHaveLength(example.getAttribute('data-detail') === 'accounting' ? 4 : 3);
            expect(steps.every(Boolean)).toBe(true);
            expect(example.querySelector('p')?.textContent?.trim()).toBeTruthy();
        }
        const detail = (kind: string) => page.querySelector(`#examples details[data-detail="${kind}"]`)!;
        expect(detail('accounting').textContent).toContain('Meta Business Manager');
        expect(detail('accounting').textContent).toContain(locale === 'cs' ? '46 dokladů' : '46 receipts');
        expect(detail('accounting').textContent).not.toContain('POHODA');
        expect(detail('accounting').textContent).toContain(locale === 'cs' ? 'o zaúčtování' : 'decides what to post');
        expect(detail('accounting').querySelectorAll('dl > div')).toHaveLength(4);
        const documentIcons = Array.from(detail('accounting').querySelectorAll('dl > div:not(:last-child) dd svg'), icon => icon.innerHTML);
        expect(documentIcons).toHaveLength(2);
        expect(documentIcons[0]).not.toBe(documentIcons[1]);
        expect(detail('order').textContent).toContain(locale === 'cs' ? 'Chybí doručovací adresa' : 'Missing delivery address');
        const intro = page.querySelector('main section p')?.textContent;
        expect(page.querySelector('#automation-title')?.textContent?.trim()).toBe(locale === 'cs' ? 'AI přímo ve Vašich systémech' : 'AI in the systems you already use');
        expect(intro).toContain(locale === 'cs' ? 'na pozadí' : 'in the background');
        expect(intro).toContain(locale === 'cs' ? 'rozhodnout' : 'a decision');
        expect(detail('internal').textContent).toContain(locale === 'cs' ? 'API ani MCP' : 'API or MCP');
        expect(detail('risk').textContent).toContain(locale === 'cs' ? 'Agent platbu neprovádí' : 'agent does not make the payment');
        expect(detail('triage').querySelectorAll('[data-state]')).toHaveLength(3);
        expect(page.querySelector('[data-example="podcast"] h2')?.textContent).toBe(locale === 'cs' ? 'Titulky a kapitoly k videu' : 'Video subtitles and chapters');
        expect(detail('podcast').textContent).toContain(locale === 'cs' ? 'Přehrávač' : 'Video player');
        expect(page.querySelectorAll('#examples [data-example]')).toHaveLength(17);
        expect(page.querySelectorAll('#examples > details[hidden]')).toHaveLength(16);
        expect(page.querySelector('[data-illustration="hub"] [data-promptbook-robot]')).not.toBeNull();
        const hubRoutes = Array.from(page.querySelectorAll('[data-hub-route] path:first-child'), path => path.getAttribute('d') ?? '');
        expect(hubRoutes).toHaveLength(4);
        for (const route of hubRoutes) {
            const match = route.match(/^M([\d.]+) ([\d.]+) L224 188$/);
            expect(match).not.toBeNull();
            expect(Math.abs(Number(match?.[1]) - 224)).toBeCloseTo(140);
            expect(Math.abs(Number(match?.[2]) - 188)).toBeCloseTo(140 / Math.sqrt(3));
        }
        expect(page.querySelectorAll('[data-hub-tool]')).toHaveLength(4);
        expect(page.querySelector('[data-hub-tool="warehouse"]')).not.toBeNull();
        expect(page.querySelector('[data-hub-tool="mail"] [data-mail-volume="inbox"]')).not.toBeNull();
        expect(page.querySelector('[data-illustration="hub"] > [data-promptbook-robot]')).not.toBeNull();
        expect(page.querySelector('[data-hub-worker]')).toBeNull();
    });
    it.each(['cs', 'en'] as const)('renders the requested film before the 3D scene loads in %s', locale => {
        const page = document.createElement('div');
        page.innerHTML = renderToStaticMarkup(<AutomationLandingPage locale={locale} initialFilm="02" />);
        const opening = heroStories(locale).find(story => story.film === '02')!;
        const poster = page.querySelector('#examples button[data-film]')!;
        expect(poster.getAttribute('data-film')).toBe(opening.film);
        expect(poster.getAttribute('aria-label')).toBe(opening.label);
        expect(poster.querySelector('#story-example > [aria-hidden="false"]')?.textContent).toBe(opening.benefit);
    });
    it.each(['cs', 'en'] as const)('shows workflow examples and links to the other homepage in %s', locale => {
        const page = document.createElement('div');
        page.innerHTML = renderToStaticMarkup(<AutomationLandingPage locale={locale} />);
        const poster = page.querySelector('#examples button[data-film]')!;
        const films = Array.from(page.querySelectorAll('#story-list button[data-film]'));
        expect(films.map(item => item.getAttribute('data-film'))).toEqual([
            '13', '01', '02', '05', '10', '09', '08', '11', '17', '15', '03', '12', '04', '14', '16', '06', '07',
        ]);
        const opening = heroStories(locale).find(story => story.film === poster.getAttribute('data-film'))!;
        expect(poster.getAttribute('aria-label')).toBe(opening.label);
        expect(poster.textContent).toContain(opening.duration);
        // All films share the neutral pose. Only the live renderer adds the selected prop.
        const art = poster.querySelector(':scope > span[aria-hidden="true"]');
        expect(art).not.toBeNull();
        expect(art?.querySelector('svg, picture, canvas')).toBeNull();
        const pose = art?.querySelector('img');
        expect(pose?.getAttribute('src')).toMatch(/^\/showcase\/v1\/robot-rest-[a-f0-9]+\.webp$/);
        expect(pose?.getAttribute('loading')).toBe('eager');
        expect(pose?.alt).toBe('');
        expect(page.querySelector('main dialog[open], main video[src], main video[autoplay], #examples [data-move]')).toBeNull();
        expect(page.querySelectorAll('#examples video track[srclang="en"]')).toHaveLength(locale === 'en' ? 1 : 0);
        expect(page.querySelector('header a[href="#examples"]')).not.toBeNull();
        expect(page.querySelector('#automation-title')?.textContent?.trim()).toBe(locale === 'cs' ? 'AI pracuje sama ve Vašich systémech' : 'Your AI Inside Your Systems');
        expect(page.querySelector('#automation-title em')?.textContent).toBe(locale === 'cs' ? undefined : 'AI');
        if (locale === 'cs') {
            expect(Array.from(page.querySelectorAll('#automation-title > span'), span => span.textContent)).toEqual([
                'AI pracuje sama',
                've Vašich systémech',
            ]);
        }
        const intro = page.querySelector('#automation-title + p')!;
        expect(intro.textContent).toBe(locale === 'cs'
            ? 'Propojíme Vaše stávající systémy a společně nastavíme AI tak, abyste ji měli pod kontrolou a nemuseli se učit nový program.'
            : 'We connect your existing tools and work with you to set up AI. You stay in control, and there’s no new software to learn.');
        expect(poster.getAttribute('aria-describedby')).toBe('story-example');
        const benefits = poster.querySelectorAll('#story-example > span');
        expect(benefits).toHaveLength(films.length);
        expect(benefits[0].getAttribute('aria-hidden')).toBe('false');
        expect(benefits[0].textContent).toBe(opening.benefit);
        expect(Array.from(benefits).slice(1).every(item => item.getAttribute('aria-hidden') === 'true')).toBe(true);
        expect(page.querySelector('#collaboration h3')).not.toBeNull();
        expect(page.querySelector(`header a[href="/${locale}/open-source"]`)).not.toBeNull();
        expect(Array.from(page.querySelectorAll('#it dt'), term => term.textContent)).toEqual(locale === 'cs'
            ? ['Vaše systémy', 'Váš server', 'Vaše pravidla']
            : ['Your tools', 'Your server', 'Your rules']);
        expect(page.querySelectorAll('#it dt svg')).toHaveLength(3);
        expect(page.querySelector('#it')?.textContent).toContain('CRM');
        expect(page.querySelector('#it')?.textContent).toContain(locale === 'cs' ? 'Pod Vaší kontrolou' : 'Under your control');
        const flow = page.querySelector('#control')!;
        const control = automationCopy[locale].control;
        expect(Array.from(flow.querySelectorAll('li span, li strong'), item => item.textContent))
            .toEqual([control.inbox, control.statement, control.match, control.approval]);
        expect(flow.querySelector(':scope > p')?.textContent).toBe(control.history);
        expect(flow.querySelector('details[open]')).toBeNull();
        expect(flow.querySelector('details')?.textContent).toContain('GPT');
        expect(flow.querySelector('details')?.textContent).toContain('Claude');
        expect(page.querySelectorAll('section#collaboration ol:first-child > li')).toHaveLength(3);
        expect(page.querySelector('#faq #collaboration')).toBeNull();
        expect(page.querySelector('#collaboration')?.textContent).toContain('Pilot');
        expect(page.querySelector('#collaboration')?.textContent).toContain(locale === 'cs' ? 'přímo poskytovatelům' : 'providers directly');
        // Managed-service pricing belongs in private offers, never in the homepage or shared FAQ.
        expect(page.querySelector('#collaboration')?.textContent).not.toMatch(/CZK|Kč|€|\$|\d[\s,.]*000/i);
        expect(page.querySelector('#faq')?.textContent).toContain(locale === 'cs' ? 'na dálku spravovat' : 'remotely');
        expect(page.querySelector('#collaboration')?.textContent).not.toMatch(/jednorázově|roční (služba|platba)|one-time setup|annual service/i);
        expect(page.querySelectorAll('#collaboration ol:first-child li p')).toHaveLength(1);
        expect(page.querySelector('#projects-heading')?.textContent).toBe(locale === 'cs' ? 'Komu pomáháme' : 'Who we help');
        expect(page.querySelector('#automation-title')?.parentElement?.querySelectorAll('p')).toHaveLength(1);
        expect(page.querySelector(`main section:first-child a[href="/${locale}/licence"]`)?.textContent).toBe(locale === 'cs' ? 'Chci jen licenci' : 'I just want a licence');
        expect(page.querySelector(`#control a[href="/${locale}/bezpecnost"]`)).not.toBeNull();
        expect(page.querySelectorAll('#faq details[open]')).toHaveLength(0);
        const calls = page.querySelectorAll('main button[aria-haspopup="dialog"][aria-describedby="consultation-note"]');
        const label = locale === 'cs' ? 'Probrat automatizaci' : 'Discuss automation';
        const note = locale === 'cs' ? '30 minut zdarma' : 'Free 30-minute call';
        expect(calls).toHaveLength(1);
        expect(calls[0].textContent).toContain(label);
        const firstStep = page.querySelector('#collaboration li:first-child h3 button[aria-haspopup="dialog"]');
        expect(firstStep?.textContent).toBe(locale === 'cs' ? 'Úvodní hovor' : 'Intro call');
        expect(firstStep?.getAttribute('aria-controls')).toBe(calls[0].getAttribute('aria-controls'));
        expect(page.querySelector('#collaboration #call-duration')?.textContent).toBe(note);
        expect(page.querySelector('#consultation-note')?.textContent).toBe(note);
        expect(page.querySelector('main a[href="#discovery"]')).toBeNull();
        expect(page.querySelectorAll('main form')).toHaveLength(1);
        expect(page.querySelector('#discovery form input[type=email][required]')).not.toBeNull();
        expect(page.querySelector('#discovery form textarea')).not.toBeNull();
        expect(page.querySelector('#discovery form button')?.textContent).toBe(locale === 'cs' ? 'Odeslat' : 'Send');
        expect(page.querySelector('[data-plan], a[href*="/pricing"]')).toBeNull();
        const alternate = locale === 'cs' ? 'en' : 'cs';
        expect(page.querySelector(`header a[hreflang="${alternate}"]`)?.getAttribute('href')).toBe(`/${alternate}`);
    });
    it.each(['cs', 'en'] as const)('explains existing software and accounting on both FAQ surfaces in %s', locale => {
        const page = document.createElement('div');
        const question = locale === 'cs' ? 'Potřebujeme nový účetní program nebo jiný software navíc?' : 'Do we need new accounting software or any other tools?';
        for (const content of [<AutomationLandingPage key="landing" locale={locale} />, <FaqPage key="faq" />]) {
            page.innerHTML = html(content, locale);
            const matches = Array.from(page.querySelectorAll('details')).filter(item => item.querySelector('summary')?.textContent === question);
            expect(matches).toHaveLength(1);
            expect(matches[0].open).toBe(false);
            const answer = matches[0].querySelector('p')?.textContent;
            expect(answer).toContain(locale === 'cs' ? 'systémy, které už používáte' : 'systems you already use');
            expect(answer).toContain(locale === 'cs' ? 'Vy nebo Vaše účetní' : 'You or your accountant');
        }
    });
    it.each(['cs', 'en'] as const)('shows the founders and optional comparisons before the contact form in %s', locale => {
        const page = document.createElement('div');
        page.innerHTML = renderToStaticMarkup(<AutomationLandingPage locale={locale} />);
        expect(page.querySelector('#discovery form')).not.toBeNull();
        const founders = page.querySelectorAll('[data-testid="founder-card"]');
        expect(Array.from(founders, card => card.querySelector('h3')?.textContent)).toEqual(['Jiří Jahn', 'Pavol Hejný']);
        expect(Array.from(founders, card => card.querySelector('img')?.getAttribute('src'))).toEqual([
            expect.stringContaining('jiri-jahn-natural.webp'),
            expect.stringContaining('pavol-hejny-natural.webp'),
        ]);
        for (const founder of Array.from(founders)) {
            expect(founder.querySelector('img')?.alt).toBe(founder.querySelector('h3')?.textContent);
            expect(founder.querySelector('a[href^="mailto:"]')).not.toBeNull();
            expect(founder.querySelector('a[href^="tel:"]')).not.toBeNull();
        }
        expect(Array.from(page.querySelectorAll('#faq #vs a'), a => a.getAttribute('href'))).toEqual([`/${locale}/srovnani`]);
        const comparisons = page.querySelector('footer nav[aria-label="Promptbook versus"]')!;
        expect(Array.from(comparisons.querySelectorAll('a'), a => a.getAttribute('href'))).toEqual([
            ...FEATURED_COMPARISON_SLUGS.map(slug => `/${locale}/srovnani/${slug}`),
            `/${locale}/srovnani`,
        ]);
        const openSource = page.querySelector('footer nav[aria-label="Open source"]')!;
        expect(comparisons.nextElementSibling).toBe(openSource);
        expect(Array.from(openSource.querySelectorAll(':scope > a'), link => link.textContent)).toEqual([
            'Open source', 'APT whitepaper', 'GitHub', locale === 'cs' ? 'Data a bezpečnost' : 'Data and security', locale === 'cs' ? 'Logo a značka' : 'Brand kit',
        ]);
        if (locale === 'en') expect(remainingCzech(page.querySelector('main')!.textContent || '')).toEqual([]);
    });
    it.each(['cs', 'en'] as const)('links five distinct projects without personal quotes in %s', locale => {
        const page = document.createElement('div');
        page.innerHTML = renderToStaticMarkup(<AutomationLandingPage locale={locale} />);
        const references = page.querySelector('[aria-labelledby="projects-heading"]')!;
        const projects = references.querySelectorAll('article');
        expect(projects).toHaveLength(5);
        expect(projects[0].textContent).toContain(locale === 'cs' ? 'Slezská univerzita v Opavě' : 'Silesian University in Opava');
        const mark = projects[0].querySelector('[data-brand="grants"]')!;
        expect(mark.textContent).toBe('PASU');
        expect(mark.childElementCount).toBe(0);
        expect(projects[0].querySelector('details p')?.textContent).toContain('PASU');
        const partners = [
            ['CHUTOO', 'Martin Kotek'],
            ['H-Edu', 'Jan Šedo'],
            ['Collboard', ''],
            ['CEE Hacks', 'Tomáš Studeník'],
        ];
        partners.forEach(([organisation, person], i) => {
            const project = projects[i + 1];
            expect(project.querySelector('details a')?.textContent).toBe(organisation);
            if (person) {
                expect(project.querySelector('summary')?.textContent).not.toContain(person);
                expect(project.querySelector('details:not([open]) a + span')?.textContent).toBe(person);
            }
        });
        expect(projects[1].textContent).toContain(locale === 'cs' ? 'nasadili' : 'deployed');
        expect(projects[2].textContent).not.toContain('Collboard');
        expect(projects[4].textContent).toContain('DNS');
        expect(references.textContent).not.toMatch(/prototyp|v plánu|planned|mentor/i);
        expect(references.querySelector('figure, blockquote, a[href*="testimonials"]')).toBeNull();
        expect(references.querySelectorAll('article details:not([open]) > summary')).toHaveLength(5);
        expect(Array.from(references.querySelectorAll('article details a'), link => {
            expect(link.getAttribute('rel')).toContain('noopener');
            return link.getAttribute('href');
        })).toEqual(['https://pasu.ptbk.io/', 'https://chutoo.com/', 'https://www.h-edu.cz/', 'https://collboard.com/', 'https://www.ceehacks.com/']);
        expect(Array.from(references.querySelectorAll('[data-brand]'), mark => mark.getAttribute('data-brand')))
            .toEqual(['grants', 'lessons', 'maintenance', 'whiteboard', 'operations']);
    });
    it.each(['cs', 'en'] as const)('shows the podcast workflow and community links below the projects in %s', locale => {
        const page = document.createElement('div');
        page.innerHTML = renderToStaticMarkup(<AutomationLandingPage locale={locale} />);
        const community = page.querySelector('[aria-labelledby="community-heading"]')!;
        const cards = community.querySelectorAll('details:not([open]) > summary');
        expect(cards).toHaveLength(3);
        expect(cards[1].textContent).toContain(locale === 'cs' ? 'Hackathony' : 'Hackathons');
        expect(cards[2].textContent).toContain(locale === 'cs' ? 'Konference a meetupy' : 'Conferences and meetups');
        expect(community.textContent).not.toMatch(/Weight for the Future|WTF|Potkáte nás|You can also meet us/);
        expect(community.textContent).toContain('Click');
        expect(community.textContent).toContain('AI Tinkerers Prague');
        expect(community.textContent).toContain('AI Horizons Prague');
        [hackathons, conferences].forEach((events, index) => {
            const summary = cards[index + 1];
            const logos = events.filter(event => event.logo);
            expect(logos).toHaveLength(4);
            expect(Array.from(summary.querySelectorAll('img'), img => img.getAttribute('src')))
                .toEqual(logos.map(event => `/brand/events/${event.logo}.webp`));
            expect(summary.textContent).toContain(`+${events.length - logos.length}`);
            const rows = summary.parentElement!.querySelectorAll('li');
            expect(rows).toHaveLength(events.length);
            expect(new Set(events.map(event => event.name)).size).toBe(events.length);
            rows.forEach((row, i) => {
                const event = events[i];
                expect(row.textContent).toContain(event.name);
                expect(row.textContent).toContain(event.years);
                expect(row.textContent).toContain(event[locale]);
                expect(row.querySelector('a')?.getAttribute('href')).toBe(event.href);
            });
        });
        expect(community.querySelector('summary')?.textContent).toContain(locale === 'cs' ? 'Pravidelní hosté' : 'Regular podcast guests');
        expect(community.textContent).not.toMatch(/Náš podcast|Our Czech podcast/);
        expect(community.textContent).toContain('AI ta Krajta');
        expect(community.textContent).toContain('LinkedIn');
        const invitation = community.querySelector('[aria-labelledby="workshops-heading"]')!;
        expect(invitation.closest('details')).toBeNull();
        expect(invitation.textContent).toContain(locale === 'cs' ? 'Komunita' : 'Community');
        expect(invitation.querySelector('time')).toBeNull();
        expect(Array.from(community.querySelectorAll('a'), link => link.getAttribute('href'))).toEqual([
            'https://www.ai-ta-krajta.cz/',
            '/cs/komunity/promptbook/clanky/cs/sprava-podcastu',
            ...[...hackathons, ...conferences].map(event => event.href).filter(Boolean),
            '/cs/komunity',
        ]);
    });

    it.each(['cs', 'en'] as const)('shows the focused homepage links, cookie controls and localized legal catalogue in %s', locale => {
        const page = document.createElement('div');
        page.innerHTML = renderToStaticMarkup(<AutomationLandingPage locale={locale} />);
        const footer = page.querySelector('footer')!;
        expect(footer.textContent).toContain(getOperatorIdentification(locale));
        for (const { href, text } of getLegalDocumentLinks(locale)) {
            expect(footer.querySelector(`a[href="${href}"]`)?.textContent).toBe(text);
        }
        for (const href of [`/${locale}/legal`, '#discovery', '#cookies', 'mailto:legal@ptbk.io', 'mailto:privacy@ptbk.io']) {
            expect(footer.querySelector(`a[href="${href}"]`)).not.toBeNull();
        }
        for (const route of ['srovnani', 'faq', 'partnership', 'bezpecnost', 'branding']) {
            expect(footer.querySelector(`a[href="/${locale}/${route}"]`)).not.toBeNull();
        }
        expect(footer.querySelector('a[href="/cs/komunity/promptbook"]')).not.toBeNull();
        const openSource = footer.querySelector(`a[href="/${locale}/open-source"]`);
        expect(openSource?.textContent).toBe('Open source');
        expect(openSource?.parentElement?.querySelector(`a[href="/${locale}/whitepaper"]`)?.textContent).toBe('APT whitepaper');
        for (const route of ['o-nas', 'agendy', 'doporucovani', 'navody', 'releases']) {
            expect(page.querySelector(`a[href="/${locale}/${route}"]`)).toBeNull();
        }
        for (const anchor of Array.from(footer.querySelectorAll('a[href^="#"]:not([href="#cookies"])'))) {
            expect(page.querySelector(anchor.getAttribute('href')!)).not.toBeNull();
        }
    });
    it('keeps language paths and complete calculation state across language changes', () => {
        expect(localeFromPath('/en/pricing')).toBe('en');
        expect(localeFromPath('/engine')).toBe('cs');
        expect(localizedPath('/en/agendy/social','cs')).toBe('/cs/agendy/social');
        expect(localizedPath('/new/en/agendy/social','cs')).toBe('/cs/agendy/social');
        expect(localizedPath('/','en')).toBe('/en');
        expect(localizedPath('/cs/agendy/email?volume=47#detail','en')).toBe('/en/agendy/email?volume=47#detail');
        expect(localizedPath('/cs/pricing','en')).toBe('/en/pricing');
        expect(localizedPath('/en','cs')).toBe('/cs');
        expect(localizedPath('/new/en/kalkulacka?volume=47#vysledek','cs')).toBe('/cs/kalkulacka?volume=47#vysledek');
        const state=defaultCalculatorState('partner'); state.input.hostingCzk=654; state.input.exchangeRate=24;
        const url=new URL(calculationShareUrl(state,'en'));
        expect(url.pathname).toBe('/en/kalkulacka');
        expect(parseCalculatorState(url.searchParams)).toEqual(state);
    });
    it('shows matching prices and converts editable input units without changing the economic model', () => {
        expect(licencePrice('start','cs').replace(/\s/g,' ')).toBe('399 Kč');
        expect(licencePrice('business','cs').replace(/\s/g,' ')).toBe('1 999 Kč');
        expect(licencePrice('start','en')).toBe('$19');
        expect(licencePrice('business','en')).toBe('$100');
        expect(displayFieldValue('hourlyCost',550,'en',22)).toBe(25);
        expect(storedFieldValue('hourlyCost',25,'en',22)).toBe(550);
        expect(displayFieldValue('inputPriceUsd',3,'cs',22)).toBe(66);
        expect(storedFieldValue('inputPriceUsd',66,'cs',22)).toBe(3);
        expect(displayFieldValue('volume',300,'en',22)).toBe(300);
    });
    it.each(['cs', 'en'] as const)('shares Start and Business while keeping pricing details off the landing pages in %s', locale => {
        for (const [page, full] of [[<NewLandingPage key="home"/>, false], [<NewLandingPage key="partners" partnership/>, false], [<PricingPage key="pricing"/>, true]] as const) {
            const element = document.createElement('div');
            element.innerHTML = html(page, locale);
            const plans = Array.from(element.querySelectorAll('[data-plan]'), card => card.getAttribute('data-plan'));
            expect(plans).toEqual(full ? ['free', 'start', 'business', 'enterprise'] : ['start', 'business']);
            const start = element.querySelector('[data-plan="start"]')!.textContent!;
            const business = element.querySelector('[data-plan="business"]')!.textContent!;
            expect(start).toContain(locale === 'cs' ? '3 aktivovaní odborní agenti' : '3 active specialist agents');
            expect(start).toContain(full ? (locale === 'cs' ? '1 ovládající uživatel' : '1 controlling user') : (locale === 'cs' ? '1 místo v komunitě Promptbook' : '1 Promptbook community seat'));
            expect(business).toContain(locale === 'cs' ? '10 aktivovaných odborných agentů' : '10 active specialist agents');
            expect(business).toContain(full ? (locale === 'cs' ? '5 ovládajících uživatelů' : '5 controlling users') : (locale === 'cs' ? '10 míst v komunitě Promptbook' : '10 Promptbook community seats'));
            const rates = Array.from(element.querySelectorAll('section[aria-labelledby="business-addons-title"] td')).map(cell => cell.textContent);
            expect(rates).toEqual(full ? (locale === 'cs' ? ['99 Kč', '99 Kč', '49 Kč'] : ['99 CZK', '99 CZK', '49 CZK']) : []);
            if (full) {
                const licence = locale === 'cs' ? '/cs/legal/licence' : '/en/legal/engine-license';
                expect(element.querySelector(`a[href="${licence}"]`)).not.toBeNull();
                expect(element.querySelector(`a[href="/${locale}/licence"]`)).toBeNull();
                expect(element.querySelector(`[data-plan="free"] a[href="/${locale}/open-source"]`)).not.toBeNull();
                expect(element.querySelector(`#partners a[href="/${locale}/partnership"]`)).not.toBeNull();
            } else {
                expect(element.querySelector(`#cenik a[href="/${locale}/pricing"]`)).not.toBeNull();
            }
        }
    });
    it.each([
        ['home',<NewLandingPage key="home"/>],['partners',<NewLandingPage key="partners" partnership/>],['open-source',<OpenSourcePage key="open-source"/>],['pricing',<PricingPage key="pricing"/>],['security',<SecurityPage key="security"/>],['FAQ',<FaqPage key="faq"/>],['comparisons',<ComparisonsPage key="comparisons"/>],['calculator',<EconomicsCalculator key="calculator" advanced/>],
        ...Object.keys(SCENARIOS).map(id=>[id,<AgendaPage key={id} scenarioId={id as ScenarioId}/>]),
        ...SHEET_COMPARISONS.map(item=>[item.slug,<ComparisonPage key={item.slug} slug={item.slug}/>]),
    ])('renders %s in English from the initial render', (_name,node) => {
        expect(remainingCzech(text(node)), String(_name)).toEqual([]);
        const element=document.createElement('div'); element.innerHTML=html(node);
        const links=Array.from(element.querySelectorAll('a[href^="/"]'));
        expect(links.filter(link => !(link.getAttribute('href')?.startsWith('/en') || (
            link.getAttribute('hreflang') === 'cs' && (
                (_name === 'open-source' && link.getAttribute('href') === '/cs/terminal') ||
                (_name === 'home' && /^\/cs\/komunity\/promptbook(?:\/clanky\/cs\/[^/]+)?$/.test(link.getAttribute('href') ?? ''))
            )
        ))).map(link => link.getAttribute('href'))).toEqual([]);
    });
    it('retains localized legal documents', () => {
        expect(text(<NewLegalPage kind="privacyPolicy" language="en"/>)).toContain('Privacy');
        for (const kind of ['productTerms', 'partnerTerms', 'engineLicense'] as const) {
            const rendered=text(<NewLegalPage kind={kind} language="en"/>);
            expect(rendered).toContain('Version dated');
            expect(rendered).toContain('2026');
            expect(rendered).not.toContain('Návrh k projednání');
        }
    });
    it.each(['cs', 'en'] as const)('compares the featured products with the same sheet data in %s', locale => {
        const element = document.createElement('div');
        element.innerHTML = html(<ComparisonTable/>, locale);
        const table = element.querySelector('table')!;
        expect(Array.from(table.querySelectorAll('thead th'), cell => cell.textContent)).toEqual([
            locale === 'cs' ? 'Parametr' : 'Feature', 'Promptbook', ...FEATURED_COMPARISONS.map(item => item.name),
        ]);
        const rows = Array.from(table.querySelectorAll('tbody tr'));
        expect(rows).toHaveLength(SHEET_FEATURES.length + 7);
        for (const row of rows) expect(row.querySelectorAll('td')).toHaveLength(FEATURED_COMPARISONS.length + 1);
        expect(element.textContent).toContain(locale === 'cs' ? 'Neověřeno' : 'Not verified');
        expect(element.textContent).toContain('BUSL');
        const licence = Array.from(rows).find(row => row.querySelector('th')?.textContent ===
            (locale === 'cs' ? 'Příklad ceny licence' : 'Example licence price'))?.querySelector('td');
        expect(licence?.textContent).toMatch(/Start.*Business/);
        expect(licence?.textContent?.match(/Kč|CZK/g)).toHaveLength(2);
    });
    it.each(['cs', 'en'] as const)('features five products and exposes all others via more in %s', locale => {
        expect(SHEET_COMPARISONS.length).toBe(65);
        expect(FEATURED_COMPARISONS.length).toBe(5);
        const overview = document.createElement('div');
        overview.innerHTML = html(<ComparisonsPage />, locale);
        for (const { slug } of FEATURED_COMPARISONS) {
            const link = overview.querySelector('a[href="/' + locale + '/srovnani/' + slug + '"]');
            expect(link).not.toBeNull();
            expect(link?.closest('details')).toBeNull();
        }
        for (const { slug } of OTHER_SHEET_COMPARISONS) {
            const link = overview.querySelector('a[href="/' + locale + '/srovnani/' + slug + '"]');
            expect(link).not.toBeNull();
            expect(link?.closest('details')?.hasAttribute('open')).toBe(false);
        }
        expect(overview.querySelector('aside[aria-label]')?.textContent).toContain(locale === 'cs' ? 'Ne všechny nástroje' : 'Not every tool');
    });
    it.each(['cs', 'en'] as const)('mounts the adviser only in the comparison overview in %s', locale => {
        const overview = document.createElement('div'); overview.innerHTML = html(<ComparisonsPage />, locale);
        expect(overview.querySelector('h1')?.textContent).toBe('Promptbook versus');
        const label = locale === 'cs' ? 'Poradit s výběrem AI' : 'Help me choose an AI tool';
        expect(overview.querySelector(`button[aria-label="${label}"]`)).not.toBeNull();
        const detail = document.createElement('div'); detail.innerHTML = html(<ComparisonPage slug="n8n" />, locale);
        expect(detail.querySelector(`button[aria-label="${label}"]`)).toBeNull();
    });
    it('shows featured footer links and sourced details in both languages', () => {
        const shell = document.createElement('div');
        shell.innerHTML = renderToStaticMarkup(<NewSiteShell><div /></NewSiteShell>);
        const nav = shell.querySelector('footer nav[aria-label="Promptbook versus"]');
        expect(Array.from(nav?.querySelectorAll('a') ?? [], link => link.getAttribute('href'))).toEqual([
            '/en/srovnani',
            ...FEATURED_COMPARISONS.map(({ slug }) => '/en/srovnani/' + slug),
            '/en/srovnani/vlastni-reseni',
        ]);
        for (const item of SHEET_COMPARISONS) {
            for (const locale of ['cs', 'en'] as const) {
                const page = document.createElement('div');
                page.innerHTML = html(<ComparisonPage slug={item.slug} />, locale);
                expect(page.querySelector('header a')?.getAttribute('href')).toBe('/' + locale + '/srovnani');
                expect(page.textContent).toContain((item.difference ?? MISSING_DIFFERENCE)[locale]);
                expect(page.textContent).toContain(item.audience[locale]);
                expect(Array.from(page.querySelectorAll('thead th'), cell => cell.textContent)).toEqual([locale === 'cs' ? 'Parametr' : 'Feature', 'Promptbook', item.name]);
                expect(page.querySelectorAll('tbody tr')).toHaveLength(SHEET_FEATURES.length + 6);
                for (const source of item.sources) expect(Array.from(page.querySelectorAll('a')).some(link => link.getAttribute('href') === source)).toBe(true);
            }
        }
    });
    it.each(['cs', 'en'] as const)('names both a personal laptop and a company server in the %s licence page hero', locale => {
        const element = document.createElement('div');
        element.innerHTML = html(<NewLandingPage/>, locale);
        const hero = element.querySelector('[data-landing-hero]')!;
        expect(hero.textContent).toContain(locale === 'cs'
            ? 'Tým agentů si spustíte na vlastním notebooku nebo firemním serveru.'
            : 'Run your team of agents on your own laptop or a company server.');
        expect(hero.textContent).not.toContain('VPS');
    });
    it('exports the same calculation in localized currency, language and share URL', () => {
        const state=defaultCalculatorState();const before=calculateEconomics(state.input);
        const en=JSON.stringify(createCalculationPdfDefinition(state,'en'));
        const cs=JSON.stringify(createCalculationPdfDefinition(state,'cs'));
        expect(en).toContain('/en/kalkulacka?');expect(en).toContain('$100');expect(en).not.toContain(' Kč');
        expect(cs).toContain('1 999');expect(cs).toContain('Kč');
        expect(remainingCzech(en)).toEqual([]);
        expect(calculateEconomics(state.input)).toEqual(before);
    });
});
