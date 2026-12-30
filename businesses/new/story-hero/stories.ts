import { automationCopy } from '../automationCopy';
import { scenes } from '../automationHeadlines';
import type { SiteLocale } from '../localization';

// Film IDs are shared with the existing media, example copy, artwork and gestures.
const sequence = [
    [
        '13',
        'Když se zásilka zdrží, Promptbook najde náhradu v jiném skladu.',
        'If a shipment is late, Promptbook finds stock in another warehouse.',
    ],
    [
        '01',
        'Pro účetní shromáždí doklady z e-mailu, fotek i reklamního účtu.',
        'Promptbook gathers receipts from Gmail, Meta and Google Photos.',
    ],
    [
        '02',
        'Po hovoru zapíše domluvený termín do CRM i kalendáře.',
        'After a call, Promptbook adds the agreed deadline to your CRM and calendar.',
    ],
    [
        '05',
        'Ráno Vám pošle jeden přehled z e-shopu, skladu i podpory.',
        'Promptbook sends one morning report covering sales, shipping and support.',
    ],
    [
        '10',
        'Odpoví, kde je balík, a změnu adresy Vám dá ke schválení.',
        'Promptbook answers tracking emails and asks you to approve address changes.',
    ],
    [
        '09',
        'Upozorní účetní na nové číslo účtu na faktuře od dodavatele.',
        'Promptbook alerts your finance team if a supplier’s bank details change.',
    ],
    [
        '08',
        'Porovná příjemku s objednávkou a upozorní na chybějící zboží.',
        'Promptbook checks deliveries against orders and flags missing items.',
    ],
    [
        '11',
        'Z přílohy doplní dodací adresu do objednávky v ERP.',
        'Promptbook copies the delivery address from an attachment into your ERP.',
    ],
    [
        '17',
        'V CRM spojí stav zásob, cenu materiálu a volné termíny ve výrobě.',
        'Promptbook brings stock levels, prices and production dates into your CRM.',
    ],
    [
        '15',
        'Upozorní, když e-shop hlásí „Vyprodáno“ a zboží je skladem.',
        'Promptbook spots items listed as sold out that are still in stock.',
    ],
    [
        '03',
        'Pohlídá změny v dotační výzvě i termín pro doplnění posudku.',
        'Promptbook flags changes to grant rules and tracks the new deadline.',
    ],
    [
        '12',
        'Upozorní servis, že podle nového návodu má měnit filtr častěji.',
        'Promptbook tells your team when filters need changing more often.',
    ],
    [
        '04',
        'Z inzerátů a webů firem doplní do CRM tipy pro obchodníky.',
        'Promptbook adds leads from job ads and company sites to your CRM.',
    ],
    [
        '14',
        'Podle dohody v CRM připraví nabídku v PDF i koncept e-mailu.',
        'Promptbook drafts an email and PDF quote using the terms in your CRM.',
    ],
    [
        '16',
        'Podle pozice v personálním systému připraví plán na první den.',
        'Promptbook plans a new hire’s first day using their role in your HR system.',
    ],
    [
        '06',
        'Opraví odkaz na katalog a ověří, že se dá znovu stáhnout.',
        'Promptbook fixes a broken catalogue link and tests the download.',
    ],
    [
        '07',
        'K videu doplní kapitoly a načasuje české i anglické titulky.',
        'Promptbook adds video chapters and syncs Czech and English subtitles.',
    ],
] as const satisfies readonly [(typeof scenes)[number]['film'], string, string][];

export function heroStories(locale: SiteLocale) {
    return sequence.map(([film, cs, en]) => {
        const { kind, seconds } = scenes.find((scene) => scene.film === film)!;
        const { title, preview } = automationCopy[locale].examples.find((example) => example.kind === kind)!;
        return {
            film,
            title,
            seconds,
            benefit: locale === 'cs' ? cs : en,
            synopsis: preview,
            label:
                locale === 'cs'
                    ? `Přehrát video — ${title} (${seconds} sekund)`
                    : `Play video — ${title} (${seconds} seconds)`,
            duration: `0:${String(seconds).padStart(2, '0')}`,
        };
    });
}

export type HeroStory = ReturnType<typeof heroStories>[number];
