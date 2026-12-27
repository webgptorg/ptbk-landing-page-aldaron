'use client';

import { ArrowDown, ArrowUpRight, Github } from 'lucide-react';
import { DEFAULT_PROMPTBOOK_CODER_POSE } from '@/components/promptbook-coder/promptbookCoderAnimation';
import { ENGINE_REPOSITORY } from '../commercialTerms';
import { useSiteLocale } from '../LocaleProvider';
import site from '../site.module.css';
import { MaintenanceExample } from './MaintenanceExample';
import { QuickStart } from './QuickStart';
import s from './coder.module.css';

/** The role definitions are live. The evidence links point to the revisions that recorded the work. */
const TEAM = [
    {
        name: 'Spec-keeper',
        book: 'agents/spec-keeper.book',
        heading: { cs: 'Hlídá záměr produktu', en: 'Checks product specs' },
        description: {
            cs: 'Porovnává specifikace s kódem a testy. Když najde rozpor, popíše, co se dá reprodukovat a jak má správný výsledek vypadat.',
            en: 'Compares the specs with the code and tests. When they disagree, it describes how to reproduce the gap and what the expected outcome looks like.',
        },
        evidence: 'blob/6938a82ecb1a6f440ed6080be75a2de564edb258/tasks/2026-12-26-1513-goals-spec-keeper.book',
        link: { cs: 'Jak si agent hledá další práci', en: 'How it looks for follow-up work' },
    },
    {
        name: 'Developer',
        book: 'agents/default/developer.book',
        heading: { cs: 'Opravuje kód a píše testy', en: 'Fixes code and adds tests' },
        description: {
            cs: 'Po chybě při vydávání verze doplnil do skriptu kontrolu. Než skript zopakuje požadavek na GitHub, ověří, jestli už vydání existuje.',
            en: 'After GitHub returned an error during a release, Developer added a check for an existing release before retrying, along with a regression test.',
        },
        evidence: 'commit/70b259b22969385bef8374fdc702433e99768cfe',
        link: { cs: 'Oprava vydávání verzí', en: 'See the release fix' },
    },
    {
        name: 'Community',
        book: 'agents/community.book',
        heading: { cs: 'Ověřuje dokumentaci', en: 'Checks the documentation' },
        description: {
            cs: 'Hlídá, co můžeme napsat do README. U opravy s API klíčem prošlo 16 lokálních testů. Agent upozornil, že přihlášení ke skutečné službě zůstalo neověřené.',
            en: 'Checks which claims belong in the README. For the API key fix, it noted that 16 local tests passed but sign-in with a real provider was still unverified.',
        },
        evidence:
            'blob/d54340f4c3b31aebc3d4a695f1da1bd9c86afe9f/chats/2026-10-26-2349-consultation-developer-with-community-on-refresh.book',
        link: { cs: 'Rozhovor obou agentů', en: 'Read the agents’ conversation' },
    },
] as const;

/** A developer entry point within the existing localized Promptbook website. */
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
                            ? 'Popište, jak má Váš produkt fungovat. Agenti Promptbooku průběžně hledají rozdíly mezi specifikací a kódem, opravují chyby a doplňují testy. Změny si projdete v Gitu.'
                            : 'Describe how your product should work. Promptbook agents keep checking the code against your specs, fixing bugs and adding tests. You review the changes in Git.'}
                    </p>
                    <div className={s.actions}>
                        <a className={site.button} href="#start">
                            {cs ? 'Začít v repozitáři' : 'Start in your repo'}
                            <ArrowDown size={17} aria-hidden="true" />
                        </a>
                        <a className={site.secondaryButton} href={ENGINE_REPOSITORY}>
                            <Github size={17} aria-hidden="true" />
                            GitHub
                            <ArrowUpRight size={15} aria-hidden="true" />
                        </a>
                    </div>
                </div>
                <MaintenanceExample />
            </div>

            <section className={s.team} aria-labelledby="team">
                <h2 id="team">
                    {cs ? 'Jak vyvíjíme Promptbook v Promptbooku' : 'How we build Promptbook with Promptbook'}
                </h2>
                <p>
                    {cs
                        ? 'Cíle a pravidla našich agentů verzujeme spolu s kódem v souborech .book. I když je fronta úkolů prázdná, agenti podle svých cílů hledají další práci. Na nejasnosti v zadání se nás zeptají.'
                        : 'We version our agents’ goals and rules in .book files alongside the code. Even when the task queue is empty, the agents look for work that serves those goals. They ask us to clarify ambiguous requirements.'}
                </p>
                <div className={s.roles}>
                    {TEAM.map(({ name, book, heading, description, evidence, link }) => (
                        <article key={name}>
                            <a className={s.agent} href={`${ENGINE_REPOSITORY}/blob/main/${book}`}>
                                @{name}
                                <ArrowUpRight size={14} aria-hidden="true" />
                            </a>
                            <h3>{heading[locale]}</h3>
                            <p>{description[locale]}</p>
                            <a className={s.link} href={`${ENGINE_REPOSITORY}/${evidence}`}>
                                {link[locale]}
                                <ArrowUpRight size={15} aria-hidden="true" />
                            </a>
                        </article>
                    ))}
                </div>
            </section>

            <QuickStart />
        </div>
    );
}
