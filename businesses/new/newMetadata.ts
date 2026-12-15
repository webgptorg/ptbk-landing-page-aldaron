import { PROMPTBOOK_DEPLOYMENT } from '@/lib/promptbook-brand';
import { localizedPath, type SiteLocale } from './localization';
import { createPageMetadata } from '@/lib/metadata/create-page-metadata';
import { createSocialPreviewOptions } from '@/lib/metadata/create-social-preview-options';
import type { PageMetadataDefinition } from '@/lib/metadata/page-metadata-definition';
export const NEW_BLUE_PALETTE = {backgroundStart:'#10152f',backgroundEnd:'#202c64',accent:'#a8bcff',accentSoft:'#c3d5ff'} as const;

/** The installation page's matching Czech and English metadata. */
export const OPEN_SOURCE_PAGE_COPY = {
    cs: ['Instalace Promptbooku', 'Instalace přes AI agenta, npm, Windows EXE nebo jedním příkazem na čisté Ubuntu VPS.'],
    en: ['Install Promptbook', 'Install with your AI agent, npm, the Windows EXE or one command on a fresh Ubuntu VPS.'],
} as const;

/** Search and sharing copy follows each page's visible headline and ownership promise. */
export const LICENCE_PAGE_DEFINITIONS: Record<SiteLocale, PageMetadataDefinition> = {
    cs: {
        path: localizedPath('licence', 'cs'), language: 'cs',
        languageAlternates: { cs: localizedPath('licence', 'cs'), en: localizedPath('licence', 'en') },
        title: 'Promptbook — Dřív jste AI úkolovali. Teď pracuje pro Vás.',
        socialTitle: 'Dřív jste AI úkolovali. Teď pracuje pro Vás.',
        description: `${PROMPTBOOK_DEPLOYMENT.cs} Předáte agendu, nastavíte pravidla a agenti pracují dál.`,
        socialPreviewImageAlt: 'Promptbook — Vaše AI, na Vašem stroji, pod Vaší kontrolou',
        isSocialPreviewImageGenerated: true, isIndexed: true,
    },
    en: {
        path: localizedPath('licence', 'en'), language: 'en',
        languageAlternates: { cs: localizedPath('licence', 'cs'), en: localizedPath('licence', 'en') },
        title: 'Promptbook — You used to give AI tasks. Now it works for you.',
        socialTitle: 'You used to give AI tasks. Now it works for you.',
        description: `${PROMPTBOOK_DEPLOYMENT.en} Hand over ongoing work, set the rules and let agents continue.`,
        socialPreviewImageAlt: 'Promptbook — your AI, on your machine, under your control',
        isSocialPreviewImageGenerated: true, isIndexed: true,
    },
};

/** Partners sell their services and receive the existing fixed licence share. */
export const PARTNERSHIP_PAGE_DEFINITIONS: Record<SiteLocale, PageMetadataDefinition> = {
    cs: {
        ...LICENCE_PAGE_DEFINITIONS.cs,
        path: localizedPath('partnership', 'cs'),
        languageAlternates: { cs: localizedPath('partnership', 'cs'), en: localizedPath('partnership', 'en') },
        title: 'Partnerství s Promptbookem — Vaši klienti. Naše technologie.',
        socialTitle: 'Vaši klienti. Vaše služby. Naše technologie.',
        description: 'Dodávejte klientům vlastní AI engine, aplikaci a podporu. Vydělávejte na implementaci, servisu a 20% podílu ze softwaru včetně příplatků po 24 měsíců. Bez partnerského předplatného.',
        socialPreviewImageAlt: 'Partnerství s Promptbookem — Vaši klienti, Vaše služby, naše technologie',
    },
    en: {
        ...LICENCE_PAGE_DEFINITIONS.en,
        path: localizedPath('partnership', 'en'),
        languageAlternates: { cs: localizedPath('partnership', 'cs'), en: localizedPath('partnership', 'en') },
        title: 'Promptbook partnership — Your clients. Our technology.',
        socialTitle: 'Your clients. Your services. Our technology.',
        description: 'Bring clients their own AI engine, app and support. Earn from implementation, service and a 20% software share including add-ons for 24 months. No partner subscription.',
        socialPreviewImageAlt: 'Promptbook partnership — your clients, your services, our technology',
    },
};
export const LICENCE_PAGE_DEFINITION = LICENCE_PAGE_DEFINITIONS.cs;
export const PARTNERSHIP_PAGE_DEFINITION = PARTNERSHIP_PAGE_DEFINITIONS.cs;
export const LICENCE_METADATA = createPageMetadata({ ...LICENCE_PAGE_DEFINITION, socialPreviewContentVersion: 'offer-1' });
export const PARTNERSHIP_METADATA = createPageMetadata(PARTNERSHIP_PAGE_DEFINITION);
export const LICENCE_EN_METADATA = createPageMetadata({ ...LICENCE_PAGE_DEFINITIONS.en, socialPreviewContentVersion: 'offer-1' });
export const PARTNERSHIP_EN_METADATA = createPageMetadata(PARTNERSHIP_PAGE_DEFINITIONS.en);
export const LICENCE_PREVIEW = createSocialPreviewOptions(LICENCE_PAGE_DEFINITION,{eyebrow:'Promptbook',artwork:'knowledge',paletteSeed:NEW_BLUE_PALETTE});
export const PARTNERSHIP_PREVIEW = createSocialPreviewOptions(PARTNERSHIP_PAGE_DEFINITION,{eyebrow:'Partnerství',artwork:'knowledge',paletteSeed:NEW_BLUE_PALETTE});
export const LICENCE_EN_PREVIEW = createSocialPreviewOptions(LICENCE_PAGE_DEFINITIONS.en,{eyebrow:'Promptbook',artwork:'knowledge',paletteSeed:NEW_BLUE_PALETTE});
export const PARTNERSHIP_EN_PREVIEW = createSocialPreviewOptions(PARTNERSHIP_PAGE_DEFINITIONS.en,{eyebrow:'Partnership',artwork:'knowledge',paletteSeed:NEW_BLUE_PALETTE});

/** Public root website metadata. Query values never enter metadata. */
export function newPageMetadata(path:string,title:string,description:string,locale:SiteLocale = 'cs') {
    const metadata=createPageMetadata({ ...LICENCE_PAGE_DEFINITION,language:locale,languageAlternates:{cs:localizedPath(path,'cs'),en:localizedPath(path,'en')},path:localizedPath(path,locale),title:`${title} | Promptbook`,socialTitle:title,description,isSocialPreviewImageGenerated:false });
    const imageUrl = `https://ptbk.io/${locale}/opengraph-image`;
    return { ...metadata,openGraph:{...metadata.openGraph,images:[{url:imageUrl,width:1200,height:630,alt:'Promptbook'}]},twitter:{...metadata.twitter,images:[imageUrl]} };
}
