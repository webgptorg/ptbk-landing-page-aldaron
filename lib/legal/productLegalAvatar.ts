import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import type { SupportedHomepageLanguage } from '@/lib/homepage-language';
import { AVATAR_LEGACY_TERMS_VERSION, AVATAR_PUBLIC_PRIVACY_PATH, AVATAR_PUBLIC_PRIVACY_VERSION, AVATAR_PUBLIC_TERMS_PATH, AVATAR_PUBLIC_TERMS_VERSION } from '@/lib/pavol-avatar/presentation';
import { loadProductLegalMarkdown, readProductLegalMarkdown } from './productLegalMarkdown';

export const AVATAR_TERMS_PATH = AVATAR_PUBLIC_TERMS_PATH;
export const AVATAR_PRIVACY_PATH = AVATAR_PUBLIC_PRIVACY_PATH;
export const AVATAR_LEGAL_KINDS = ['terms', 'privacy'] as const;
export type AvatarLegalKind = typeof AVATAR_LEGAL_KINDS[number];
const AVATAR_LEGAL_VERSIONS: Record<AvatarLegalKind, readonly string[]> = {
    terms: [AVATAR_PUBLIC_TERMS_VERSION, AVATAR_LEGACY_TERMS_VERSION],
    privacy: [AVATAR_PUBLIC_PRIVACY_VERSION],
};
type AvatarLegalSeller = {
    legalName: string; companyId: string; address: string; register: string;
};
export function isAvatarLegalKind(kind: string): kind is AvatarLegalKind {
    return AVATAR_LEGAL_KINDS.some((value) => value === kind);
}
export function isAvatarLegalEdition(kind: AvatarLegalKind, version: string): boolean {
    return AVATAR_LEGAL_VERSIONS[kind].includes(version);
}
export function getAvatarLegalEditions() {
    return AVATAR_LEGAL_KINDS.flatMap(kind => AVATAR_LEGAL_VERSIONS[kind].map(version => ({ kind, version })));
}
export function loadAvatarLegalDocument(
    kind: AvatarLegalKind, language: SupportedHomepageLanguage, version?: string,
) {
    if (!isAvatarLegalKind(kind) || !['cs', 'en'].includes(language)) throw new Error('Unknown avatar legal edition');
    version ??= AVATAR_LEGAL_VERSIONS[kind][0];
    if (!isAvatarLegalEdition(kind, version)) throw new Error('Unknown avatar legal edition');
    const relativePath = `pavol-avatar/${language}/${kind}-${version}.md`;
    const document = loadProductLegalMarkdown(relativePath);
    const metadata = JSON.parse(readFileSync(join(process.cwd(), 'legal', relativePath.replace(/\.md$/, '.meta.json')), 'utf8')) as {
        seller: AvatarLegalSeller;
    };
    return {
        title: document.title, markdown: readProductLegalMarkdown(relativePath), document,
        version, seller: metadata.seller, path: `/avatar/legal/${kind}/${version}`,
    };
}
export function avatarLegalContractSnapshot(language: SupportedHomepageLanguage = 'cs') {
    const terms = loadAvatarLegalDocument('terms', language);
    const privacy = loadAvatarLegalDocument('privacy', language);
    return {
        version: terms.version, language, seller: terms.seller,
        terms: { path: terms.path, markdown: terms.markdown },
        privacy: { path: privacy.path, markdown: privacy.markdown },
    };
}
