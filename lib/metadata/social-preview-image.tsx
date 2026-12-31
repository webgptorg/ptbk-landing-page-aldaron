/* eslint-disable @next/next/no-img-element -- ImageResponse embeds local image data; next/image requires a browser. */
import { SocialPreviewArtwork, type SocialPreviewArtworkKind } from '@/lib/metadata/social-preview-artwork';
import { PAVOL_COLORS } from '@/businesses/pavol/layout';
import { loadPersonalPreviewFonts, loadSocialPreviewAssets, type SocialPreviewBrandKind } from '@/lib/metadata/social-preview-assets';
import type { SocialPreviewPalette } from '@/lib/metadata/social-preview-palette';
import { shortenText } from '@/lib/language/shortenText';
import { ImageResponse } from 'next/og';
import { SOCIAL_PREVIEW_IMAGE_SIZE } from '@/lib/metadata/social-preview-image-config';
export {
    SOCIAL_PREVIEW_IMAGE_SIZE,
    SOCIAL_PREVIEW_IMAGE_CONTENT_TYPE,
} from '@/lib/metadata/social-preview-image-config';

export type SocialPreviewImageOptions = {
    readonly alt: string;
    readonly brandLabel: string;
    readonly brandKind: SocialPreviewBrandKind;
    readonly eyebrow: string;
    readonly title: string;
    readonly description: string;
    readonly hostname: string;
    readonly artwork: SocialPreviewArtworkKind;
    readonly palette: SocialPreviewPalette;
};

/** Bound public, potentially user-authored copy before fitting it into the fixed canvas. */
function preparePreviewText(text: string, maximumLength: number): string {
    // The podcast's own snake drawing replaces the emoji; no remote emoji font is needed.
    return shortenText(text.replace(/🐍/g, '').replace(/\s+/g, ' ').trim(), maximumLength);
}

function SocialPreviewBackdrop({ palette }: { readonly palette: SocialPreviewPalette }) {
    return (
        <div style={{ position: 'absolute', left: 0, top: 0, width: 1200, height: 630, display: 'flex' }}>
            <div
                style={{
                    position: 'absolute',
                    left: 520,
                    top: -180,
                    width: 780,
                    height: 780,
                    borderRadius: 999,
                    background: `radial-gradient(circle, ${palette.orbPrimary} 0%, transparent 70%)`,
                    display: 'flex',
                }}
            />
            <div
                style={{
                    position: 'absolute',
                    left: 715,
                    top: 100,
                    width: 440,
                    height: 440,
                    borderRadius: 999,
                    border: `1px solid ${palette.chipBorder}`,
                    display: 'flex',
                }}
            />
            <div
                style={{
                    position: 'absolute',
                    left: 640,
                    top: 25,
                    width: 590,
                    height: 590,
                    borderRadius: 999,
                    border: `1px solid ${palette.frame}`,
                    display: 'flex',
                }}
            />
            <div
                style={{
                    position: 'absolute',
                    left: 0,
                    top: 623,
                    width: 1200,
                    height: 7,
                    background: `linear-gradient(90deg, ${palette.accent}, ${palette.accentSoft})`,
                    display: 'flex',
                }}
            />
        </div>
    );
}

function SocialPreviewHeadline({ options }: { readonly options: SocialPreviewImageOptions }) {
    const title = preparePreviewText(options.title, 110);
    const fontSize = title.length > 80 ? 47 : title.length > 55 ? 55 : title.length > 32 ? 64 : 76;

    return (
        <div style={{ display: 'flex', flexDirection: 'column', width: 620, gap: 20 }}>
            <div
                style={{
                    display: 'block',
                    lineClamp: 2,
                    width: 620,
                    wordBreak: 'break-word',
                    overflow: 'hidden',
                    color: options.palette.accent,
                    fontSize: 16,
                    lineHeight: 1.35,
                    fontFamily: 'Outfit',
                    fontWeight: 700,
                    letterSpacing: 2,
                    textTransform: 'uppercase',
                }}
            >
                {preparePreviewText(options.eyebrow, 64)}
            </div>
            <div
                style={{
                    display: 'block',
                    lineClamp: 3,
                    fontFamily: 'Outfit',
                    fontWeight: 700,
                    fontSize,
                    lineHeight: 1.04,
                    letterSpacing: -1.8,
                    width: 620,
                    wordBreak: 'break-word',
                    overflow: 'hidden',
                }}
            >
                {title}
            </div>
            <div
                style={{
                    display: 'block',
                    lineClamp: 3,
                    color: options.palette.mutedText,
                    fontSize: 23,
                    lineHeight: 1.45,
                    width: 565,
                    wordBreak: 'break-word',
                    overflow: 'hidden',
                }}
            >
                {preparePreviewText(options.description, 145)}
            </div>
        </div>
    );
}

function SocialPreviewFeature({
    options,
    logo,
    portrait,
}: {
    readonly options: SocialPreviewImageOptions;
    readonly logo: string;
    readonly portrait?: string;
}) {
    if (options.artwork === 'message') {
        return <div style={{ display: 'flex', position: 'absolute', right: 52, top: 138, width: 420, height: 410 }}>
            <div style={{ display: 'flex', position: 'absolute', left: 18, top: 36, width: 350, height: 282, borderRadius: 30,
                border: `2px solid ${options.palette.chipBorder}`, background: 'rgba(255,255,255,0.06)', flexDirection: 'column', padding: 36, gap: 18 }}>
                <svg width="92" height="92" viewBox="0 0 64 64" fill="none">
                    <path d="M25 25L9 9M9 9H23M9 9V23M39 25L55 9M55 9H41M55 9V23M25 39L9 55M9 55H23M9 55V41M39 39L55 55M55 55H41M55 55V41" stroke={options.palette.accent} strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
                <div style={{ display: 'flex', fontFamily: 'Outfit', fontWeight: 700, fontSize: 28 }}>Rozbalit zprávu</div>
                <div style={{ display: 'flex', width: 190, height: 7, background: options.palette.chipBorder, borderRadius: 5 }} />
            </div>
            {portrait && <div style={{ display: 'flex', position: 'absolute', right: 0, bottom: 0, width: 160, height: 160,
                borderRadius: 999, overflow: 'hidden', background: options.palette.accent, border: '6px solid #10232b' }}>
                <img src={portrait} alt="" width={150} height={150} style={{ objectFit: 'contain' }} />
            </div>}
        </div>;
    }
    if (portrait) {
        return (
            <div
                style={{
                    display: 'flex',
                    position: 'absolute',
                    right: 22,
                    bottom: 7,
                    width: 485,
                    height: 520,
                    alignItems: 'flex-end',
                    justifyContent: 'center',
                }}
            >
                <div
                    style={{
                        display: 'flex',
                        position: 'absolute',
                        width: 400,
                        height: 400,
                        bottom: 38,
                        borderRadius: 999,
                        background: `linear-gradient(135deg, ${options.palette.accent}55, ${options.palette.orbSecondary})`,
                    }}
                />
                <img src={portrait} alt="" width={485} height={485} style={{ objectFit: 'contain' }} />
            </div>
        );
    }

    if (options.brandKind === 'podcast') {
        return (
            <div
                style={{
                    display: 'flex',
                    position: 'absolute',
                    right: 65,
                    top: 142,
                    width: 380,
                    height: 380,
                    borderRadius: 52,
                    transform: 'rotate(8deg)',
                    boxShadow: '0 28px 70px rgba(0,0,0,0.32)',
                }}
            >
                <img src={logo} alt="" width={380} height={380} />
            </div>
        );
    }

    return (
        <div
            style={{
                position: 'absolute',
                right: 20,
                top: 128,
                display: 'flex',
                width: 552,
                height: 454,
                transform: 'scale(0.88)',
                transformOrigin: 'right center',
            }}
        >
            <SocialPreviewArtwork kind={options.artwork} palette={options.palette} />
        </div>
    );
}

/** Public personal-domain previews share the Linen, Fraunces and Manrope identity.
 * The private Messages artwork retains its existing treatment and other brands never enter this branch. */
async function createPersonalSocialPreviewImage(options: SocialPreviewImageOptions, headers?: HeadersInit) {
    const [assets, fonts] = await Promise.all([loadSocialPreviewAssets('personal'), loadPersonalPreviewFonts()]);
    const title = preparePreviewText(options.title, 110);
    const description = preparePreviewText(options.description, 135);
    const titleSize = title.length > 80 ? 43 : title.length > 55 ? 50 : title.length > 32 ? 57 : 68;

    return new ImageResponse(
        <div style={{ width: '100%', height: '100%', display: 'flex', position: 'relative', overflow: 'hidden', background: PAVOL_COLORS.PAPER,
            color: PAVOL_COLORS.INK, fontFamily: 'Pavol Manrope', fontWeight: 400 }}>
            <div style={{ display: 'flex', position: 'absolute', top: 43, left: 56, alignItems: 'center', gap: 14 }}>
                <img src={assets.logo} alt="" width={45} height={45} style={{ objectFit: 'contain' }} />
                <div style={{ display: 'flex', fontFamily: 'Pavol Fraunces', fontWeight: 700, fontSize: 28 }}>{preparePreviewText(options.brandLabel, 48)}</div>
            </div>
            <div style={{ display: 'flex', position: 'absolute', right: 24, bottom: 12, width: 468, height: 510, alignItems: 'flex-end', justifyContent: 'center' }}>
                <div style={{ display: 'flex', position: 'absolute', width: 408, height: 408, bottom: 35, borderRadius: 999, background: PAVOL_COLORS.HIGHLIGHT }} />
                <div style={{ display: 'flex', position: 'absolute', width: 372, height: 372, bottom: 53, borderRadius: 999, border: '1px solid ' + PAVOL_COLORS.BORDER }} />
                {assets.portrait && <img src={assets.portrait} alt="" width={468} height={468} style={{ objectFit: 'contain' }} />}
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', justifyContent: 'center', position: 'absolute', left: 56, top: 130,
                width: 625, height: 374, gap: 18 }}>
                <div style={{ display: 'block', lineClamp: 2, color: PAVOL_COLORS.ACCENT, fontSize: 20, lineHeight: 1.3, overflow: 'hidden' }}>{preparePreviewText(options.eyebrow, 64)}</div>
                <div style={{ display: 'block', lineClamp: 3, color: PAVOL_COLORS.INK, fontFamily: 'Pavol Fraunces', fontWeight: 700,
                    fontSize: titleSize, lineHeight: 1.08, letterSpacing: -1, overflow: 'hidden', wordBreak: 'break-word' }}>{title}</div>
                <div style={{ display: 'block', lineClamp: 3, color: PAVOL_COLORS.MUTED, fontSize: 23, lineHeight: 1.35,
                    width: 585, overflow: 'hidden', wordBreak: 'break-word' }}>{description}</div>
            </div>
            <div style={{ display: 'flex', position: 'absolute', left: 56, bottom: 44, color: PAVOL_COLORS.ACCENT, fontSize: 22 }}>{options.hostname}</div>
        </div>,
        {
            ...SOCIAL_PREVIEW_IMAGE_SIZE,
            headers,
            fonts: [
                { name: 'Pavol Manrope', data: fonts.bodyFont, weight: 400, style: 'normal' },
                { name: 'Pavol Fraunces', data: fonts.headingFont, weight: 700, style: 'normal' },
            ],
        },
    );
}

/** Shared brand compositions, with real brand assets and embedded Czech-capable fonts. */
export async function createSocialPreviewImage(options: SocialPreviewImageOptions, headers?: HeadersInit) {
    if (options.brandKind === 'personal' && options.artwork !== 'message') {
        return createPersonalSocialPreviewImage(options, headers);
    }
    const assets = await loadSocialPreviewAssets(options.brandKind);

    return new ImageResponse(
        (
            <div
                style={{
                    width: '100%',
                    height: '100%',
                    display: 'flex',
                    position: 'relative',
                    overflow: 'hidden',
                    background: `linear-gradient(120deg, ${options.palette.backgroundStart}, ${options.palette.backgroundEnd})`,
                    color: '#ffffff',
                    fontFamily: 'Inter',
                    fontWeight: 400,
                }}
            >
                <SocialPreviewBackdrop palette={options.palette} />
                <SocialPreviewFeature options={options} logo={assets.logo} portrait={assets.portrait} />
                <div
                    style={{ position: 'absolute', top: 42, left: 56, display: 'flex', alignItems: 'center', gap: 14 }}
                >
                    <img src={assets.logo} alt="" width={44} height={44} style={{ objectFit: 'contain' }} />
                    <div
                        style={{
                            display: 'flex',
                            fontFamily: 'Outfit',
                            fontWeight: 700,
                            fontSize: 27,
                            letterSpacing: -0.5,
                        }}
                    >
                        {preparePreviewText(options.brandLabel, 48)}
                    </div>
                </div>
                <div
                    style={{
                        position: 'absolute',
                        left: 56,
                        top: 130,
                        height: 368,
                        display: 'flex',
                        alignItems: 'center',
                    }}
                >
                    <SocialPreviewHeadline options={options} />
                </div>
                <div
                    style={{
                        position: 'absolute',
                        left: 56,
                        bottom: 43,
                        display: 'flex',
                        alignItems: 'center',
                        gap: 18,
                    }}
                >
                    <div style={{ display: 'flex', fontSize: 20, color: options.palette.mutedText }}>
                        {options.hostname}
                    </div>
                    <div
                        style={{
                            display: 'flex',
                            width: 34,
                            height: 34,
                            alignItems: 'center',
                            justifyContent: 'center',
                            borderRadius: 999,
                            background: options.palette.accent,
                            color: options.palette.backgroundStart,
                        }}
                    >
                        <svg
                            width="20"
                            height="20"
                            viewBox="0 0 24 24"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="2"
                        >
                            <path d="M5 12h14M12 5l7 7-7 7" />
                        </svg>
                    </div>
                </div>
            </div>
        ),
        {
            ...SOCIAL_PREVIEW_IMAGE_SIZE,
            headers,
            fonts: [
                { name: 'Inter', data: assets.bodyFont, weight: 400, style: 'normal' },
                { name: 'Outfit', data: assets.headingFont, weight: 700, style: 'normal' },
            ],
        },
    );
}
