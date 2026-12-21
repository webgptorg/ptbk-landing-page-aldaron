// @vitest-environment jsdom
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';
import type { ReactNode } from 'react';
import { SiteLocaleProvider } from './LocaleProvider';
import { LeadCaptureProvider } from './LeadCapture';
import { NewLandingPage } from './NewLandingPage';
import { AutomationLandingPage } from './AutomationLandingPage';
import { getLegalDocumentLinks } from '@/lib/legal/legalLinks';
import { getOperatorIdentification } from '@/lib/legal/legalOperator';
import { OpenSourcePage } from './OpenSourcePage';
import { AgendaPage, ComparisonsPage, ComparisonPage, PricingPage, SecurityPage, FaqPage } from './InformationPages';
import { NewLegalPage } from './NewLegalPage';
import { ComparisonTable } from './ComparisonTable';
import { EconomicsCalculator } from './EconomicsCalculator';
import { createCalculationPdfDefinition } from './calculationPdf';
import { BUSINESS_COMPARISONS, OTHER_COMPARISONS, COMPARISONS, COMPARISON_ROWS, REBORN_SOURCE } from './comparisons';
import { NewSiteShell } from './NewSiteShell';
import { SCENARIOS, calculateEconomics, type ScenarioId } from './economics';
import { calculationShareUrl, defaultCalculatorState, parseCalculatorState } from './calculatorState';
import { localizedPath, localeFromPath, licencePrice, type SiteLocale } from './localization';
import { displayFieldValue, storedFieldValue } from './localizedCalculator';
vi.mock('next/image', () => ({ default: ({ priority: _priority, ...props }: Record<string, unknown>) => <img {...props}/> }));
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
// People keep their names in either language; only untranslated surrounding prose is a defect.
const remainingCzech = (value: string) => ['Jiří Jahn', 'Pavol Hejný', 'Jiří', 'Tomáš Studeník', 'Jan Šedo', 'Tereza Texlová', 'VŠEM', 'Šimon Podhajský', 'Šimon', 'Lucie Benešová', 'ŠP'].reduce((text, name) => text.replaceAll(name, ''), value).match(/[^.!?\n]*[čďěňřšťůž][^.!?\n]*/gi) ?? [];
describe('bilingual launch site', () => {
    it.each(['cs', 'en'] as const)('shows workflow examples and links to the other homepage in %s', locale => {
        const page = document.createElement('div');
        page.innerHTML = renderToStaticMarkup(<AutomationLandingPage locale={locale} />);
        const examples = page.querySelectorAll('details[name="automation-examples"]');
        expect(examples).toHaveLength(9);
        expect(Array.from(examples).filter(item => item.hasAttribute('open'))).toEqual([examples[0]]);
        for (const example of Array.from(examples)) {
            const steps = Array.from(example.querySelectorAll('dd'), step => step.textContent?.trim());
            expect(steps).toHaveLength(3);
            expect(steps.every(Boolean)).toBe(true);
            expect(example.querySelector('p')?.textContent?.trim()).toBeTruthy();
        }
        expect(examples[0].textContent).toContain(locale === 'cs' ? 'Chybí doručovací adresa' : 'Missing delivery address');
        const intro = page.querySelector('main section p')?.textContent;
        expect(page.querySelector('#automation-title')?.textContent?.trim()).toBe(locale === 'cs' ? 'Váš vlastní AI tým.' : 'Your own AI team.');
        expect(intro).toBe(locale === 'cs' ? 'Nasadíme vám tým agentů, který pracuje ve vašich systémech, na vaší infrastruktuře a pod vaší kontrolou.' : 'We deploy a team of agents that works in your systems, on your infrastructure, under your control.');
        expect(examples[1].textContent).toContain(locale === 'cs' ? 'API ani MCP' : 'API or MCP');
        expect(examples[2].textContent).toContain(locale === 'cs' ? 'Agent platbu neprovádí' : 'agent does not make the payment');
        expect(examples[3].querySelectorAll('[data-state]')).toHaveLength(3);
        expect(examples[8].textContent).toContain(locale === 'cs' ? 'Příspěvky k podcastu' : 'Turning podcast episodes into posts');
        expect(page.querySelector(`header a[href="/${locale}/open-source"]`)).not.toBeNull();
        expect(page.querySelectorAll('#it dt')).toHaveLength(5);
        const moreExamples = page.querySelector('details[data-testid="more-examples"]')!;
        expect(moreExamples.hasAttribute('open')).toBe(false);
        expect(moreExamples.querySelectorAll('details[name="automation-examples"]')).toHaveLength(5);
        expect(page.querySelectorAll('#examples > details[name="automation-examples"]')).toHaveLength(4);
        expect(page.querySelector('#automation-title')?.parentElement?.querySelectorAll('p')).toHaveLength(1);
        expect(page.querySelector(`main section:first-child a[href="/${locale}/licence"]`)?.textContent).toBe(locale === 'cs' ? 'Chci jen licenci' : 'I just want a licence');
        expect(page.querySelector(`#it a[href="/${locale}/bezpecnost"]`)).not.toBeNull();
        expect(page.querySelector('[data-promptbook-robot]')).not.toBeNull();
        const calls = page.querySelectorAll('main button[aria-haspopup="dialog"]');
        const label = locale === 'cs' ? 'Probrat automatizaci zdarma' : 'Discuss automation for free';
        expect(Array.from(calls, button => button.textContent)).toEqual([label]);
        expect(page.querySelector('main a[href="#discovery"]')).toBeNull();
        expect(page.querySelectorAll('main form')).toHaveLength(1);
        expect(page.querySelector('#discovery form input[type=email][required]')).not.toBeNull();
        expect(page.querySelector('#discovery form textarea')).not.toBeNull();
        expect(page.querySelector('#discovery form button')?.textContent).toBe(locale === 'cs' ? 'Odeslat' : 'Send');
        expect(page.querySelector('[data-plan], a[href*="/pricing"]')).toBeNull();
        const alternate = locale === 'cs' ? 'en' : 'cs';
        expect(page.querySelector(`header a[hreflang="${alternate}"]`)?.getAttribute('href')).toBe(`/${alternate}`);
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
            ...['openclaw', 'n8n', 'make', 'microsoft-copilot-studio', 'chatgpt'].map(slug => `/${locale}/srovnani/${slug}`),
            `/${locale}/srovnani`,
        ]);
        if (locale === 'en') expect(remainingCzech(page.querySelector('main')!.textContent || '')).toEqual([]);
    });
    it.each(['cs', 'en'] as const)('links the four branded AI projects without personal quotes in %s', locale => {
        const page = document.createElement('div');
        page.innerHTML = renderToStaticMarkup(<AutomationLandingPage locale={locale} />);
        const references = page.querySelector('[aria-labelledby="projects-heading"]')!;
        const projects = references.querySelectorAll('article');
        expect(projects).toHaveLength(4);
        expect(projects[0].textContent).toContain(locale === 'cs' ? 'Slezská univerzita v Opavě' : 'Silesian University in Opava');
        expect(projects[0].textContent).toContain('PASU');
        expect(projects[1].textContent).toContain('CHUTOO');
        expect(projects[1].textContent).toContain('Martin Kotek');
        expect(projects[1].textContent).toContain(locale === 'cs' ? 'otestovali' : 'tested');
        expect(projects[2].textContent).toContain('H-edu');
        expect(projects[2].textContent).toContain('Jan Šedo');
        expect(projects[2].textContent).toContain(locale === 'cs' ? 'prototyp' : 'prototype');
        expect(projects[3].textContent).toContain('Tomáš Studeník');
        expect(projects[3].textContent).toContain(locale === 'cs' ? 'v plánu' : 'planned');
        for (const project of Array.from(projects)) expect(project.textContent).toContain('AI');
        expect(references.querySelector('details, figure, blockquote, a[href*="testimonials"]')).toBeNull();
        const sites = [
            ['https://pasu.ptbk.io/', '/brand/pasu.png'],
            ['https://chutoo.com/', '/brand/chutoo.svg'],
            ['https://www.h-edu.cz/', '/pavol/projects/h-edu.svg'],
            ['https://www.ceehacks.com/', '/brand/cee-hacks.svg'],
        ];
        expect(Array.from(projects, project => {
            const link = project.querySelector('h3 a')!;
            expect(link.getAttribute('rel')).toContain('noopener');
            return [link.getAttribute('href'), link.querySelector('img')?.getAttribute('src')];
        })).toEqual(sites);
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
        ...COMPARISONS.map(item=>[item.slug,<ComparisonPage key={item.slug} slug={item.slug}/>]),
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
    it.each(['cs', 'en'] as const)('compares both Promptbook variants and every alternative by feature in %s', locale => {
        const element = document.createElement('div');
        element.innerHTML = html(<ComparisonTable/>, locale);
        const table = element.querySelector('table')!;
        const columns = Array.from(table.querySelectorAll('thead th[scope="col"]'), cell => cell.textContent);
        expect(columns).toEqual([
            locale === 'cs' ? 'Parametr' : 'Feature', 'Promptbook App', 'Promptbook Open Source',
            ...COMPARISONS.map(item => item.name),
        ]);
        expect(COMPARISONS.length).toBeGreaterThanOrEqual(13);
        for (const { slug } of COMPARISONS) expect(table.querySelector(`thead a[href="/${locale}/srovnani/${slug}"]`)).not.toBeNull();
        const rows = Array.from(table.querySelectorAll('tbody tr'));
        expect(rows).toHaveLength(15);
        for (const row of rows) {
            expect(row.querySelectorAll('th[scope="row"]')).toHaveLength(1);
            expect(row.querySelectorAll('td')).toHaveLength(COMPARISONS.length + 2);
        }
        const technicalLabels = locale === 'cs'
            ? ['Integrace', 'Hesla a přístupy', 'Trust model', 'Ovládání z mobilu', 'AI nástroje a jejich výběr', 'Kde jsou Vaše data', 'AI modely']
            : ['Integrations', 'Passwords and credentials', 'Trust model', 'Mobile and remote control', 'AI tools and selection', 'Where your data lives', 'AI models'];
        for (const label of technicalLabels) {
            const row = rows.find(row => row.querySelector('th')?.textContent === label)!;
            expect(row, label).toBeDefined();
            expect(Array.from(row.querySelectorAll('td')).every(cell => Boolean(cell.textContent?.trim()))).toBe(true);
        }
        const appText = rows.map(row => row.querySelector('td')?.textContent).join(' ');
        for (const term of ['Claude', 'GPT', 'Gemini', 'Qwen', 'Codex', 'Wallet', 'Zero Trust', 'E2E', 'Git']) expect(appText).toContain(term);
        expect(element.textContent).toContain(locale === 'cs' ? 'Externí AI a služby dostávají povolené vstupy.' : 'External AI and services receive authorized inputs.');
        const price = rows.find(row => row.querySelector('th')?.textContent === (locale === 'cs' ? 'Příklad ceny' : 'Example price'))!;
        const paid = price.querySelector('td:nth-child(2)')!;
        const free = price.querySelector('td:nth-child(3)')!;
        expect(paid.textContent).toContain(locale === 'cs' ? '399 Kč' : '$19');
        expect(free.textContent).toContain(locale === 'cs' ? '0 Kč za povolené použití' : '$0 for permitted use');
        expect(price.querySelectorAll('a')).toHaveLength(0);
        expect(element.querySelectorAll('details a[href^="https://"]')).toHaveLength(COMPARISONS.length);
    });
    it.each(['cs', 'en'] as const)('prioritizes company automation and shows all tools in %s', locale => {
        expect(BUSINESS_COMPARISONS.map(item => item.slug)).toEqual([
            'n8n', 'make', 'microsoft-copilot-studio', 'google-workspace', 'paperclip',
        ]);
        expect(new Set([...BUSINESS_COMPARISONS, ...OTHER_COMPARISONS])).toEqual(new Set(COMPARISONS));
        const overview = document.createElement('div');
        overview.innerHTML = html(<ComparisonsPage />, locale);
        for (const { slug } of BUSINESS_COMPARISONS) {
            const link = overview.querySelector(`a[href="/${locale}/srovnani/${slug}"]`);
            expect(link).not.toBeNull();
            expect(link?.closest('details')).toBeNull();
        }
        for (const { slug } of OTHER_COMPARISONS) {
            const link = overview.querySelector(`a[href="/${locale}/srovnani/${slug}"]`);
            expect(link).not.toBeNull();
            expect(link?.closest('details')).toBeNull();
        }
        expect(overview.querySelector('aside[aria-label]')?.textContent).toContain(locale === 'cs' ? 'Ne všechny nástroje' : 'Not every tool');
        const matrix = document.createElement('div');
        matrix.innerHTML = html(<ComparisonTable items={[...BUSINESS_COMPARISONS, ...OTHER_COMPARISONS]} />, locale);
        expect(matrix.querySelectorAll('thead th')).toHaveLength(COMPARISONS.length + 3);
        expect(matrix.querySelectorAll('details a[href^="https://"]')).toHaveLength(COMPARISONS.length);
        for (const row of Array.from(matrix.querySelectorAll('tbody tr'))) {
            expect(row.querySelectorAll('td')).toHaveLength(COMPARISONS.length + 2);
        }
    });
    it.each(['cs', 'en'] as const)('mounts the adviser only in the comparison overview in %s', locale => {
        const overview = document.createElement('div'); overview.innerHTML = html(<ComparisonsPage />, locale);
        expect(overview.querySelector('h1')?.textContent).toBe('Promptbook versus');
        const label = locale === 'cs' ? 'Poradit s výběrem AI' : 'Help me choose an AI tool';
        expect(overview.querySelector(`button[aria-label="${label}"]`)).not.toBeNull();
        const detail = document.createElement('div'); detail.innerHTML = html(<ComparisonPage slug="n8n" />, locale);
        expect(detail.querySelector(`button[aria-label="${label}"]`)).toBeNull();
    });
    it('shows business comparisons and an overview link in the footer and renders sourced details in both languages', () => {
        const shell = document.createElement('div');
        shell.innerHTML = renderToStaticMarkup(<NewSiteShell><div /></NewSiteShell>);
        const nav = shell.querySelector('footer nav[aria-label="Promptbook versus"]');
        expect(Array.from(nav?.querySelectorAll('a') ?? [], link => link.getAttribute('href'))).toEqual([
            '/en/srovnani',
            ...BUSINESS_COMPARISONS.map(({ slug }) => `/en/srovnani/${slug}`),
            '/en/srovnani/vlastni-reseni',
        ]);
        expect(nav?.querySelector('a[href="/en/srovnani"]')?.textContent).toBe('Promptbook versus');

        for (const item of COMPARISONS) {
            for (const locale of ['cs', 'en'] as const) {
                const page = document.createElement('div');
                page.innerHTML = html(<ComparisonPage slug={item.slug} />, locale);
                expect(page.querySelector('header a')?.getAttribute('href')).toBe(`/${locale}/srovnani`);
                expect(Array.from(page.querySelectorAll('section > p'), paragraph => paragraph.textContent)).toContain(item.advantage[locale]);
                expect(Array.from(page.querySelectorAll('section > p'), paragraph => paragraph.textContent)).toContain(item.rows.fit[locale]);
                expect(Array.from(page.querySelectorAll('thead th'), cell => cell.textContent)).toEqual([
                    locale === 'cs' ? 'Parametr' : 'Feature',
                    'Promptbook',
                    item.name,
                ]);
                for (const row of Array.from(page.querySelectorAll('tbody tr'))) {
                    expect(Array.from(row.querySelectorAll('td')).every(cell => Boolean(cell.textContent?.trim())), item.slug).toBe(true);
                }
                expect(page.textContent).toContain(locale === 'cs' ? 'Lokální šifrovaný Wallet' : 'Local encrypted Wallet');
                expect(page.textContent).toContain('Zero Trust');
                const sameHosting = item.summary.runtime.status === 'yes';
                expect(page.querySelectorAll('tbody th[scope="row"]').length).toBe(COMPARISON_ROWS.length + Number(sameHosting));
                const advantage = page.querySelectorAll('tbody tr[data-comparison-advantage="true"]');
                expect(advantage).toHaveLength(1);
                expect(Array.from(advantage[0].querySelectorAll('[data-status]'), cell => cell.getAttribute('data-status')))
                    .toEqual(['yes', sameHosting ? 'partial' : 'no']);
                expect(page.querySelector(`a[href="${REBORN_SOURCE}"]`)).not.toBeNull();
                for (const [, href] of item.sources) expect(page.querySelector(`a[href="${href}"]`)).not.toBeNull();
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
