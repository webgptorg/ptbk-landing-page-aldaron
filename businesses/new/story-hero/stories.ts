import { automationCopy } from '../automationCopy';
import { scenes } from '../automationHeadlines';
import type { SiteLocale } from '../localization';

// Film IDs are shared with the existing media, example copy, artwork and gestures.
const sequence = [
    ['13', 've Vaší logistice', 'in your logistics'],
    ['01', 've Vašem účetnictví', 'in your accounting'],
    ['02', 've Vašich hovorech', 'in your calls'],
    ['05', 've Vašich reportech', 'in your reports'],
    ['10', 've Vašich e-mailech', 'in your inbox'],
    ['09', 've Vašich fakturách', 'in your invoices'],
    ['08', 've Vašem skladu', 'in your warehouse'],
    ['11', 've Vaší expedici', 'in your shipping'],
    ['17', 've Vaší výrobě', 'on your factory floor'],
    ['15', 've Vašem e-shopu', 'in your online store'],
    ['03', 've Vašich žádostech', 'in your applications'],
    ['12', 've Vašem servisu', 'in your maintenance'],
    ['04', 've Vašem CRM', 'in your CRM'],
    ['14', 've Vašich nabídkách', 'in your quotes'],
    ['16', 've Vašem týmu', 'in your team'],
    ['06', 'na Vašem webu', 'on your website'],
    ['07', 've Vašich videích', 'in your videos'],
] as const satisfies readonly [(typeof scenes)[number]['film'], string, string][];

export function heroStories(locale: SiteLocale) {
    return sequence.map(([film, cs, en]) => {
        const { kind, seconds } = scenes.find((scene) => scene.film === film)!;
        const { title, preview } = automationCopy[locale].examples.find((example) => example.kind === kind)!;
        const [preposition, ...words] = (locale === 'cs' ? cs : en).split(' ');
        return {
            film,
            title,
            seconds,
            preposition,
            topic: words.join(' '),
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
