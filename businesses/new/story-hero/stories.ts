import { automationCopy } from '../automationCopy';
import { scenes } from '../automationHeadlines';
import type { SiteLocale } from '../localization';

// Film IDs are shared with the existing media, example copy, artwork and gestures.
const sequence = [
    [
        '13',
        'Zásilka má zpoždění. Promptbook najde náhradu a Vy rozhodnete, jestli ji poslat.',
        'Shipment delayed? Promptbook finds a replacement. You decide whether to send it.',
    ],
    [
        '01',
        'Promptbook dohledá chybějící doklady. Zaúčtuje je Vaše účetní.',
        'Promptbook tracks down missing receipts. Your accountant records the expenses.',
    ],
    [
        '02',
        'Po hovoru Promptbook zapíše domluvený termín do CRM i kalendáře.',
        'After the call, Promptbook adds the agreed deadline to your CRM and calendar.',
    ],
    [
        '05',
        'Promptbook Vám ráno ukáže, kde se zpozdily zásilky a kolik zákazníků už se ozvalo.',
        'Promptbook’s morning email shows late shipments and how many customers asked about them.',
    ],
    [
        '10',
        'Promptbook zákazníkovi řekne, kde je balík. Změnu adresy schvalujete Vy.',
        'Promptbook tells customers where their parcels are. You approve address changes.',
    ],
    [
        '09',
        'Promptbook odhalí změnu čísla účtu na faktuře. Vy ji ověříte u dodavatele.',
        'Promptbook flags new bank details on an invoice. You check them with the supplier.',
    ],
    [
        '08',
        'Promptbook zapíše přijaté zboží do skladu. Skladník řeší jen to, co nesedí.',
        'Promptbook logs incoming stock. Your warehouse team checks only the discrepancies.',
    ],
    [
        '11',
        'Promptbook najde dodací adresu v příloze. Když chybí, připraví dotaz pro zákazníka.',
        'Promptbook finds the delivery address in an attachment or drafts a request for it.',
    ],
    [
        '17',
        'Promptbook zjistí, kolik materiálu chybí a kdy může dorazit. Nákup schvalujete Vy.',
        'Promptbook checks which materials you need and when they can arrive. You approve the order.',
    ],
    [
        '15',
        'Skladem, ale na webu vyprodáno? Promptbook Vám připraví opravu ke schválení.',
        'In stock but sold out online? Promptbook prepares a correction for you to approve.',
    ],
    [
        '03',
        'V žádosti o dotaci chybí povinný posudek. Promptbook Vám připomene, do kdy ho dodat.',
        'Promptbook alerts you when a grant requires a new document and tells you when it’s due.',
    ],
    [
        '12',
        'Promptbook upozorní servis, že podle nového návodu je potřeba měnit filtr častěji.',
        'Promptbook alerts your service team when the manual calls for more frequent filter changes.',
    ],
    [
        '04',
        'Promptbook najde firmy, které otevírají sklad. Vy vyberete, komu nabídnout regály.',
        'Promptbook finds companies opening warehouses. You decide who to contact about shelving.',
    ],
    [
        '14',
        'Promptbook zkontroluje cenu včetně dopravy. Nabídku zákazníkovi odešlete Vy.',
        'Promptbook checks that the quote includes shipping. You send it to the customer.',
    ],
    [
        '16',
        'Promptbook připraví plán na první den nové kolegyně. Přístupy jí nastaví správce.',
        'Promptbook plans a new hire’s first day. Your administrator sets up their access.',
    ],
    [
        '06',
        'Promptbook opraví odkaz na schválený katalog a ověří, že se dá znovu stáhnout.',
        'Promptbook fixes the link to your approved catalogue and checks that the download works.',
    ],
    [
        '07',
        'Vy natočíte video. Promptbook doplní kapitoly a načasuje české i anglické titulky.',
        'You make the video. Promptbook adds chapters and syncs Czech and English subtitles.',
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
