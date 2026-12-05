import { createPageMetadata } from '@/lib/metadata/create-page-metadata';
import { PAVOL_PAGE_DEFINITIONS } from './pavolMetadata';
import type { SupportedHomepageLanguage } from '@/lib/homepage-language';

export function createPavolAvatarMetadata(language: SupportedHomepageLanguage, offerPage?: {
    readonly path: string;
    readonly title: string;
    readonly description: string;
}) {
    const path = offerPage?.path ?? '/avatar';
    return createPageMetadata({
        ...PAVOL_PAGE_DEFINITIONS[language], path: '/' + language + '/pavol' + path, isIndexed: false,
        title: offerPage?.title ? offerPage.title + ' | Pavol Hejný AI' : 'Pavol Hejný AI',
        description: offerPage?.description ?? (language === 'cs' ? 'Rozhovor s digitálním avatarem Pavola Hejného o AI, programování a jeho projektech.' : 'Talk to Pavol Hejný’s digital avatar about AI, programming and his projects.'),
        socialPreviewImagePath: `/${language}/pavol/opengraph-image`,
        languageAlternates: { cs: '/cs/pavol' + path, en: '/en/pavol' + path },
    });
}
