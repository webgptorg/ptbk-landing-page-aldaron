import Link from 'next/link';
import { ArrowDown } from 'lucide-react';
import { PAVOL_CONTAINER_CLASS_NAME, PAVOL_SITE_STYLE } from './layout';
import { PavolHeader } from './PavolHeader';
import { PavolFooter } from './_PavolFooter';
import { PavolProjectCatalog } from './PavolProjectCatalog';
import { PavolProjectShowcase } from './PavolProjectShowcase';
import type { SupportedHomepageLanguage } from '@/lib/homepage-language';
import './pavol.css';

export function PavolProjectIndex({ language }: { readonly language: SupportedHomepageLanguage }) {
    const cs = language === 'cs';
    return <div className="pavol-site min-h-screen bg-[var(--pavol-paper)] text-[var(--pavol-ink)]" style={PAVOL_SITE_STYLE}>
        <PavolHeader language={language} pagePath="/projects" />
        <main id="main-content" tabIndex={-1} className="pt-20 outline-none">
            <div className={`${PAVOL_CONTAINER_CLASS_NAME} pb-8 pt-12`}>
                <Link href="/#projects" className="pavol-source-link">← {cs ? 'Zpět na úvod' : 'Back to home'}</Link>
                <h1 className="mt-8 text-4xl font-medium tracking-tight sm:text-6xl">{cs ? 'Moje projekty' : 'My projects'}</h1>
                <p className="mt-5 max-w-xl leading-relaxed text-[var(--pavol-muted)]">{cs ? 'Co stavím dnes a co jsem postavil dřív. Od AI agentních týmů po online tabule, hry a open-source nástroje.' : 'What I’m building now and what I built before, from AI agent teams to online whiteboards, games, and open-source tools.'}</p>
                <a href="#project-catalog" className="pavol-source-link mt-3 inline-flex min-h-11 items-center gap-2 text-sm">
                    {cs ? 'Přejít na úplný seznam' : 'Jump to the full catalogue'}
                    <ArrowDown className="size-4" aria-hidden="true" />
                </a>
            </div>
            <PavolProjectShowcase language={language} />
            <section id="project-catalog" aria-labelledby="project-catalog-heading" className="pavol-section border-t border-[var(--pavol-border)]">
                <div className={PAVOL_CONTAINER_CLASS_NAME}><PavolProjectCatalog language={language} /></div>
            </section>
        </main>
        <PavolFooter language={language} isHomepage={false} />
    </div>;
}
