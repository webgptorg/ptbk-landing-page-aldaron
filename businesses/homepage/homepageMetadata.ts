import { automationCopy } from '@/businesses/new/automationCopy';
import type { SupportedHomepageLanguage } from '@/lib/homepage-language';
import { createPageMetadata } from '@/lib/metadata/create-page-metadata';
import { createSocialPreviewOptions } from '@/lib/metadata/create-social-preview-options';
import type { PageMetadataDefinition } from '@/lib/metadata/page-metadata-definition';
import type { SocialPreviewImageOptions } from '@/lib/metadata/social-preview-image';
import { PROMPTBOOK_SOCIAL_PREVIEW_PALETTE } from '@/lib/metadata/social-preview-palette';
import type { Metadata } from 'next';

/**
 * Paths of the homepage in every language it is published in
 */
const HOMEPAGE_LANGUAGE_ALTERNATES: Readonly<Record<SupportedHomepageLanguage, string>> = {
    cs: '/cs',
    en: '/en',
};

function homepageDefinition(language: SupportedHomepageLanguage): PageMetadataDefinition {
    const copy = automationCopy[language];
    const headline = `${copy.heroTitle} ${copy.heroAccent}`;
    return {
        path: HOMEPAGE_LANGUAGE_ALTERNATES[language],
        language,
        title: copy.title,
        description: copy.description,
        socialTitle: headline,
        socialDescription: copy.form.description,
        socialPreviewImageAlt: `Promptbook — ${headline}`,
        languageAlternates: HOMEPAGE_LANGUAGE_ALTERNATES,
        isSocialPreviewImageGenerated: true,
        socialPreviewContentVersion: 'automation-6',
        sitemapPriority: 1,
        sitemapChangeFrequency: 'weekly',
    };
}

export const HOMEPAGE_PAGE_DEFINITIONS = {
    cs: homepageDefinition('cs'),
    en: homepageDefinition('en'),
};

export const HOMEPAGE_METADATA: Readonly<Record<SupportedHomepageLanguage, Metadata>> = {
    cs: { ...createPageMetadata(HOMEPAGE_PAGE_DEFINITIONS.cs), referrer: 'same-origin' },
    en: { ...createPageMetadata(HOMEPAGE_PAGE_DEFINITIONS.en), referrer: 'same-origin' },
};

export const HOMEPAGE_SOCIAL_PREVIEW_OPTIONS: Readonly<Record<SupportedHomepageLanguage, SocialPreviewImageOptions>> = {
    cs: createSocialPreviewOptions(HOMEPAGE_PAGE_DEFINITIONS.cs, {
        eyebrow: 'AI automatizace firemních procesů',
        artwork: 'agenda',
        paletteSeed: PROMPTBOOK_SOCIAL_PREVIEW_PALETTE,
    }),
    en: createSocialPreviewOptions(HOMEPAGE_PAGE_DEFINITIONS.en, {
        eyebrow: 'AI automation for business workflows',
        artwork: 'agenda',
        paletteSeed: PROMPTBOOK_SOCIAL_PREVIEW_PALETTE,
    }),
};

