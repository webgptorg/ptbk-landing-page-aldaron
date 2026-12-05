import type { ReactNode } from 'react';
import Link from 'next/link';
import type { SupportedHomepageLanguage } from '@/lib/homepage-language';
import { AVATAR_PUBLIC_PRIVACY_PATH, AVATAR_PUBLIC_TERMS_PATH } from '@/lib/pavol-avatar/presentation';
import { PAVOL_CONTAINER_CLASS_NAME, PAVOL_SITE_STYLE } from './layout';
import { PavolPageChromeProvider } from './PavolPageChrome';
import { PavolHeader } from './PavolHeader';
import { PavolFooter } from './_PavolFooter';
import './pavol.css';

export function PavolAvatarOfferPage({ language, path, title, description, children }: {
    readonly language: SupportedHomepageLanguage;
    readonly path: string;
    readonly title: string;
    readonly description: string;
    readonly children: ReactNode;
}) {
    const cs = language === 'cs';
    return (
        <PavolPageChromeProvider title="Pavol Hejný AI" footerLinks={[
            { label: cs ? 'Podmínky avatara' : 'Avatar terms', href: AVATAR_PUBLIC_TERMS_PATH },
            { label: cs ? 'Soukromí' : 'Privacy', href: AVATAR_PUBLIC_PRIVACY_PATH },
            { label: 'AI Web s.r.o.' },
        ]}>
            <div className="pavol-site min-h-screen bg-[var(--pavol-paper)] text-[var(--pavol-ink)]" style={PAVOL_SITE_STYLE}>
                <PavolHeader language={language} pagePath={path} />
                <main id="main-content" tabIndex={-1} className={PAVOL_CONTAINER_CLASS_NAME + ' pb-20 pt-28 outline-none'}>
                    <div className="mx-auto max-w-2xl">
                        <Link className="pavol-source-link text-sm" href="/avatar">{cs ? '← Zpět k nabídce avatara' : '← Back to avatar plans'}</Link>
                        <h1 className="mb-4 mt-7 text-4xl font-semibold tracking-tight sm:text-5xl">{title}</h1>
                        <p className="mb-8 text-lg leading-relaxed text-[var(--pavol-muted)]">{description}</p>
                        {children}
                    </div>
                </main>
                <PavolFooter language={language} isHomepage={false} showCookieSettings={false} />
            </div>
        </PavolPageChromeProvider>
    );
}
