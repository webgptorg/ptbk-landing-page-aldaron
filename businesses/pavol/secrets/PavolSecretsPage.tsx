import type { Metadata } from 'next';
import { LockKeyhole } from 'lucide-react';
import type { SupportedHomepageLanguage } from '@/lib/homepage-language';
import { SECRETS_PUBLIC_ORIGINS, SECRETS_PUBLIC_PATH } from '@/lib/secrets/secretModel';
import { PAVOL_CONTAINER_CLASS_NAME } from '../layout';
import { PavolHeader } from '../PavolHeader';
import { PavolFooter } from '../_PavolFooter';
import { PavolSecretForm } from './PavolSecretForm';
import { PAVOL_SECRETS_CONTENT } from './pavolSecretsContent';
import '../pavol.css';

export function createPavolSecretsMetadata(language: SupportedHomepageLanguage): Metadata {
    const content = PAVOL_SECRETS_CONTENT[language];
    return {
        title: content.metaTitle,
        description: content.metaDescription,
        alternates: { canonical: `${SECRETS_PUBLIC_ORIGINS[language]}${SECRETS_PUBLIC_PATH}` },
        robots: { index: false, follow: false, nocache: true, googleBot: { index: false, follow: false } },
        referrer: 'no-referrer',
    };
}

/** The personal site's own header, theme and footer; no analytics, cookie panel or chat is rendered here. */
export function PavolSecretsPage({ language }: { readonly language: SupportedHomepageLanguage }) {
    const content = PAVOL_SECRETS_CONTENT[language];
    return (
        <div className="pavol-site min-h-screen bg-[var(--pavol-paper)] text-[var(--pavol-ink)]">
            <PavolHeader language={language} pagePath={SECRETS_PUBLIC_PATH} />
            <main id="main-content" tabIndex={-1} className={PAVOL_CONTAINER_CLASS_NAME + ' pb-20 pt-28 outline-none'}>
                <div className="mx-auto max-w-2xl">
                    <p className="inline-flex items-center gap-2 text-sm font-semibold uppercase tracking-[0.16em] text-[var(--pavol-accent)]">
                        <LockKeyhole aria-hidden="true" className="h-4 w-4" />{content.eyebrow}
                    </p>
                    <h1 className="mb-4 mt-4 text-4xl font-semibold tracking-tight sm:text-5xl">{content.title}</h1>
                    <PavolSecretForm language={language} />
                    <ul className="mt-10 space-y-3 border-t border-[var(--pavol-border)] pt-8 text-sm leading-relaxed text-[var(--pavol-muted)]">
                        {content.how.map((item) => <li key={item} className="flex gap-3"><LockKeyhole aria-hidden="true" className="mt-0.5 h-4 w-4 shrink-0" />{item}</li>)}
                        <li className="flex gap-3"><LockKeyhole aria-hidden="true" className="mt-0.5 h-4 w-4 shrink-0" />{content.limits}</li>
                    </ul>
                </div>
            </main>
            <PavolFooter language={language} isHomepage={false} showCookieSettings={false} />
        </div>
    );
}
