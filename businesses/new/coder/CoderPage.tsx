'use client';

import { ArrowDown, ArrowUpRight, Github } from 'lucide-react';
import { DEFAULT_PROMPTBOOK_CODER_POSE } from '@/components/promptbook-coder/promptbookCoderAnimation';
import { ENGINE_REPOSITORY } from '../commercialTerms';
import { useSiteLocale } from '../LocaleProvider';
import { MaintenanceExample } from './MaintenanceExample';
import { QuickStart } from './QuickStart';
import s from './coder.module.css';

const TEAM = [
    {
        name: 'Spec-keeper',
        book: 'agents/spec-keeper.book',
        cs: 'Hledá rozdíly mezi specifikací a kódem.',
        en: 'Finds gaps between the specs and the code.',
    },
    {
        name: 'Developer',
        book: 'agents/default/developer.book',
        cs: 'Opravuje chyby a píše regresní testy.',
        en: 'Fixes bugs and writes regression tests.',
    },
    {
        name: 'Community',
        book: 'agents/community.book',
        cs: 'Aktualizuje příklady v README.',
        en: 'Keeps README examples up to date.',
    },
] as const;

export function CoderPage() {
    const { locale } = useSiteLocale();
    const cs = locale === 'cs';

    return (
        <div className={s.page}>
            <div className={s.hero}>
                <div className={s.intro}>
                    <div className={s.eyebrow}>
                        <span className={s.mascot} aria-hidden="true">
                            {Object.values(DEFAULT_PROMPTBOOK_CODER_POSE).join('')}
                        </span>
                        {cs ? 'Promptbook pro vývojáře' : 'Promptbook for developers'}
                    </div>
                    <h1>
                        {cs ? 'Údržba kódu' : 'Code maintenance'} <span>{cs ? 'na pozadí' : 'in the background'}</span>
                    </h1>
                    <p>
                        {cs
                            ? 'Agenti Promptbooku průběžně kontrolují kód podle specifikace, opravují chyby a doplňují testy. Vy si změny projdete v Gitu.'
                            : 'Promptbook agents keep checking your code against the specs, fixing bugs and adding tests. You review the changes in Git.'}
                    </p>
                    <div className={s.actions}>
                        <a className={s.primary} href="#start">
                            {cs ? 'Začít v repozitáři' : 'Start in your repo'}
                            <ArrowDown size={17} aria-hidden="true" />
                        </a>
                        <a href={ENGINE_REPOSITORY}>
                            <Github size={17} aria-hidden="true" />
                            GitHub
                            <ArrowUpRight size={15} aria-hidden="true" />
                        </a>
                    </div>
                </div>
                <MaintenanceExample />
            </div>

            <section className={s.team} aria-labelledby="team">
                <h2 id="team">{cs ? 'Jak vyvíjíme Promptbook' : 'How we build Promptbook'}</h2>
                <p>
                    {cs ? (
                        <>
                            Naši agenti si sami hledají práci podle cílů v souborech <code>.book</code> přímo v
                            repozitáři.
                        </>
                    ) : (
                        <>
                            Our agents find work by following the goals in the <code>.book</code> files in our repo.
                        </>
                    )}
                </p>
                <div className={s.roles}>
                    {TEAM.map((agent) => (
                        <div key={agent.name}>
                            <a href={`${ENGINE_REPOSITORY}/blob/main/${agent.book}`}>
                                @{agent.name}
                                <ArrowUpRight size={14} aria-hidden="true" />
                            </a>
                            <p>{agent[locale]}</p>
                        </div>
                    ))}
                </div>
            </section>

            <QuickStart />
        </div>
    );
}
