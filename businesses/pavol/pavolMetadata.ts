import { PAVOL_BRAND_COPY } from '@/businesses/pavol/pavolBrandCopy';
import { PAVOL_COLORS } from '@/businesses/pavol/layout';
import type { SupportedHomepageLanguage } from '@/lib/homepage-language';
import { PAVOL_CZECH_INTERNAL_PATH, PAVOL_ENGLISH_INTERNAL_PATH } from '@/lib/domains/publicDomainRouting';
import { createPageMetadata } from '@/lib/metadata/create-page-metadata';
import { createSocialPreviewOptions } from '@/lib/metadata/create-social-preview-options';
import type { PageMetadataDefinition } from '@/lib/metadata/page-metadata-definition';
import type { SocialPreviewImageOptions } from '@/lib/metadata/social-preview-image';
import type { SocialPreviewPaletteSeed } from '@/lib/metadata/social-preview-palette';
import { createPersonStructuredData, type StructuredDataNode } from '@/lib/metadata/structured-data';
import type { Metadata, Viewport } from 'next';

/**
 * Name of the person the page is about
 */
const PAVOL_NAME = 'Pavol Hejný';

/**
 * Portrait used in structured data
 */
const PAVOL_IMAGE_PATH = '/people/pavol-hejny-transparent-square.png';

/**
 * Profiles which represent the person elsewhere on the web
 */
const PAVOL_SOCIAL_URLS: readonly string[] = [
    'https://github.com/hejny',
    'https://www.linkedin.com/in/hejny/',
    'https://www.facebook.com/hejny',
    'https://www.youtube.com/@pavolhejny',
];

/**
 * Paths of the personal page in every language it is published in
 */
const PAVOL_LANGUAGE_ALTERNATES: Readonly<Record<SupportedHomepageLanguage, string>> = {
    cs: PAVOL_CZECH_INTERNAL_PATH,
    en: PAVOL_ENGLISH_INTERNAL_PATH,
};

/**
 * The personal brand's espresso ink and Linen accents also identify supporting page previews.
 */
const PAVOL_PALETTE_SEED: SocialPreviewPaletteSeed = {
    backgroundStart: PAVOL_COLORS.DEEP,
    backgroundEnd: PAVOL_COLORS.INK,
    accent: PAVOL_COLORS.HIGHLIGHT,
    accentSoft: PAVOL_COLORS.OFFSET,
};

export const PAVOL_PAGE_DEFINITIONS: Readonly<Record<SupportedHomepageLanguage, PageMetadataDefinition>> = {
    cs: {
        path: PAVOL_LANGUAGE_ALTERNATES.cs,
        language: 'cs',
        brand: { name: PAVOL_NAME },
        title: 'Pavol Hejný | AI, která lidi zbavuje rutiny',
        socialTitle: PAVOL_NAME + ' | ' + PAVOL_BRAND_COPY.cs.claim.replace('\n', ' '),
        description:
            'Pomáhám firmám zavádět AI, která přebírá rutinní práci na pozadí pod lidskou kontrolou. Promptbook, konzultace, workshopy, podcast a články.',
        socialDescription: PAVOL_BRAND_COPY.cs.subtitle,
        socialPreviewImageAlt: 'Pavol Hejný při přednášce – ' + PAVOL_BRAND_COPY.cs.claim.replace('\n', ' '),
        socialPreviewContentVersion: 'linen-2026-12',
        keywords: ['Pavol Hejný', 'AI konzultace', 'AI workshopy', 'přednášky', 'vývoj', 'Promptbook'],
        languageAlternates: PAVOL_LANGUAGE_ALTERNATES,
        openGraphType: 'profile',
        isSocialPreviewImageGenerated: true,
        sitemapPriority: 0.8,
    },
    en: {
        path: PAVOL_LANGUAGE_ALTERNATES.en,
        language: 'en',
        brand: { name: PAVOL_NAME },
        title: 'Pavol Hejný | AI that frees people from routine',
        socialTitle: PAVOL_NAME + ' | ' + PAVOL_BRAND_COPY.en.claim.replace('\n', ' '),
        description:
            'I help companies deploy AI that takes care of routine work in the background, under human control. Promptbook, consulting, workshops, podcasts and articles.',
        socialDescription: PAVOL_BRAND_COPY.en.subtitle,
        socialPreviewImageAlt: 'Pavol Hejný speaking – ' + PAVOL_BRAND_COPY.en.claim.replace('\n', ' '),
        socialPreviewContentVersion: 'linen-2026-12',
        keywords: ['Pavol Hejný', 'AI consulting', 'AI workshops', 'talks', 'development', 'Promptbook'],
        languageAlternates: PAVOL_LANGUAGE_ALTERNATES,
        openGraphType: 'profile',
        isSocialPreviewImageGenerated: true,
        sitemapPriority: 0.8,
    },
};

export const PAVOL_METADATA: Readonly<Record<SupportedHomepageLanguage, Metadata>> = {
    cs: createPageMetadata(PAVOL_PAGE_DEFINITIONS.cs),
    en: createPageMetadata(PAVOL_PAGE_DEFINITIONS.en),
};

/**
 * Personal metadata without the Promptbook manifest or home-screen icon
 */
export const PAVOL_LAYOUT_METADATA: Metadata = {
    manifest: null,
    other: { 'msapplication-TileColor': PAVOL_COLORS.PAPER },
    icons: { apple: [] },
};

export const PAVOL_VIEWPORT: Viewport = { themeColor: PAVOL_COLORS.PAPER, colorScheme: 'light' };

export const PAVOL_SOCIAL_PREVIEW_OPTIONS: Readonly<Record<SupportedHomepageLanguage, SocialPreviewImageOptions>> = {
    cs: createSocialPreviewOptions(PAVOL_PAGE_DEFINITIONS.cs, {
        brandLabel: PAVOL_NAME,
        brandKind: 'personal',
        eyebrow: 'Promptbook · Konzultace · Workshopy · Podcast',
        artwork: 'person',
        paletteSeed: PAVOL_PALETTE_SEED,
    }),
    en: createSocialPreviewOptions(PAVOL_PAGE_DEFINITIONS.en, {
        brandLabel: PAVOL_NAME,
        brandKind: 'personal',
        eyebrow: 'Promptbook · Consulting · Workshops · Podcast',
        artwork: 'person',
        paletteSeed: PAVOL_PALETTE_SEED,
    }),
};

/**
 * Job title presented to search engines in each language
 */
const PAVOL_JOB_TITLE_BY_LANGUAGE: Readonly<Record<SupportedHomepageLanguage, string>> = {
    cs: 'AI konzultant a vývojář',
    en: 'AI consultant and software developer',
};

/**
 * Builds the schema.org description of the person behind the page
 */
export function createPavolStructuredData(language: SupportedHomepageLanguage): StructuredDataNode {
    const definition = PAVOL_PAGE_DEFINITIONS[language];

    return createPersonStructuredData({
        name: PAVOL_NAME,
        jobTitle: PAVOL_JOB_TITLE_BY_LANGUAGE[language],
        description: definition.description,
        path: definition.path,
        imagePath: PAVOL_IMAGE_PATH,
        socialUrls: PAVOL_SOCIAL_URLS,
    });
}
