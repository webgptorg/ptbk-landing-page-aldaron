import { describe, expect, it } from 'vitest';
import { HOMEPAGE_METADATA, HOMEPAGE_PAGE_DEFINITIONS, HOMEPAGE_SOCIAL_PREVIEW_OPTIONS } from './homepageMetadata';
import { LICENCE_METADATA, LICENCE_EN_METADATA } from '@/businesses/new/newMetadata';
import { automationCopy } from '@/businesses/new/automationCopy';
import { PRO_FIRMY_METADATA } from '@/businesses/pro-firmy/proFirmyMetadata';
import { resolveSocialPreviewImagePath } from '@/lib/metadata/social-preview-image-path';
import { INDEXED_PAGE_METADATA_DEFINITIONS } from '@/lib/metadata/page-registry';

describe('automation homepage metadata', () => {
    it.each(['cs', 'en'] as const)(
        'owns localized positioning and a new card while preserving routes (%s)',
        (language) => {
            const definition = HOMEPAGE_PAGE_DEFINITIONS[language];
            const metadata = HOMEPAGE_METADATA[language];
            expect(metadata.title).toBe(automationCopy[language].title);
            expect(definition.socialTitle).toBe(language === 'cs' ? 'Vaše AI uvnitř Vašich systémů' : 'AI in the systems you already use');
            expect(metadata.description).toBe(automationCopy[language].description);
            expect(metadata.robots).toBeUndefined();
            expect(metadata.alternates?.canonical).toBe(`https://ptbk.io/${language}`);
            expect(metadata.alternates?.languages).toMatchObject({
                cs: 'https://ptbk.io/cs',
                en: 'https://ptbk.io/en',
            });
            expect(INDEXED_PAGE_METADATA_DEFINITIONS).toContain(definition);
            expect(metadata.openGraph?.images).toEqual(metadata.twitter?.images);
            expect(JSON.stringify(metadata)).not.toMatch(
                /halucin|hallucinat|100%|virtual employee|virtuální zaměstnanec|Instant access|Okamžitý přístup/,
            );
            expect(HOMEPAGE_SOCIAL_PREVIEW_OPTIONS[language]).toMatchObject({
                artwork: 'agenda',
                hostname: 'ptbk.io',
                title: definition.socialTitle,
                description: automationCopy[language].description,
            });
            expect(resolveSocialPreviewImagePath(definition)).toBe(
                `/${language}/opengraph-image?v=2&content=${language === 'cs' ? 'automation-8' : 'automation-7'}`,
            );
        },
    );
    it.each(['cs', 'en'] as const)('publishes the original %s offer separately from the homepage', (language) => {
        const metadata = language === 'cs' ? LICENCE_METADATA : LICENCE_EN_METADATA;
        const url = `https://ptbk.io/${language}/licence`;
        expect(metadata.alternates).toMatchObject({
            canonical: url,
            languages: { cs: 'https://ptbk.io/cs/licence', en: 'https://ptbk.io/en/licence' },
        });
        expect(metadata.openGraph?.url).toBe(url);
        expect(metadata.openGraph?.images).toMatchObject([{ url: `${url}/opengraph-image?v=2&content=offer-1` }]);
        expect(metadata.title).not.toBe(HOMEPAGE_METADATA[language].title);
    });
    it('keeps the preserved offer and authored previews independent of the homepage revision', () => {
        expect(PRO_FIRMY_METADATA.alternates?.canonical).toBe('https://ptbk.io/cs/pro-firmy');
        expect(JSON.stringify(PRO_FIRMY_METADATA)).toContain('virtuálního zaměstnance');
        expect(JSON.stringify(PRO_FIRMY_METADATA)).not.toMatch(/automation-\d+/);
        expect(
            resolveSocialPreviewImagePath({ ...HOMEPAGE_PAGE_DEFINITIONS.en, socialPreviewImagePath: '/authored.png' }),
        ).toBe('/authored.png');
    });
});

