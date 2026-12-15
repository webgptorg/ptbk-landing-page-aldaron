'use client';
import { useState } from 'react';
import Link from 'next/link';
import { ChevronDown } from 'lucide-react';
import { ComparisonTable } from './ComparisonTable';
import { BUSINESS_COMPARISONS, OTHER_COMPARISONS, type Comparison } from './comparisons';
import { useSiteLocale } from './LocaleProvider';
import s from './site.module.css';
import x from './launch.module.css';

function ComparisonCards({ items }: { items: readonly Comparison[] }) {
    const { locale, path } = useSiteLocale();
    return <div className={s.threeColumns}>
        {items.map(item => (
            <article key={item.slug} className={s.card}>
                <h2>{item.name}</h2>
                <p>{item.summary.useCase[locale]}</p>
                <p>{item.rows.fit[locale]}</p>
                <Link className={s.textLink} href={path('srovnani/' + item.slug)}>
                    {locale === 'cs' ? 'Porovnat v praxi →' : 'Compare in practice →'}
                </Link>
            </article>
        ))}
    </div>;
}

export function ComparisonOverview() {
    const { locale, path } = useSiteLocale();
    const cs = locale === 'cs';
    const [detail, setDetail] = useState(false);
    const [showAll, setShowAll] = useState(false);
    return (
        <>
            <section className={s.prose} aria-labelledby="comparison-it">
                <h2 id="comparison-it">{cs ? 'Co při výběru posoudit s vaším IT' : 'What to evaluate with your IT team'}</h2>
                <ul>
                    <li>{cs ? 'Provoz a data: kde běží engine a model, kam putují vstupy a kdo spravuje infrastrukturu.' : 'Hosting and data: where the runtime and model run, where inputs go and who manages the infrastructure.'}</li>
                    <li>{cs ? 'Přístupy: jaké účty agent používá, kdo povoluje akce a jak se přístup odebere.' : 'Access: which accounts agents use, who authorizes actions and how access can be revoked.'}</li>
                    <li>{cs ? 'Kontrola a údržba: co lze dohledat, jak řešit chybu, zálohy, aktualizace a integrace.' : 'Control and operations: what can be traced, and how to handle failures, backups, updates and integrations.'}</li>
                    <li>{cs ? 'Pilot a náklady: ověřit správnost na vzorku, započítat provoz, modely a práci IT.' : 'Pilot and cost: measure correctness on a sample and include hosting, models and IT effort.'}</li>
                </ul>
                <div className={s.actions}>
                    <Link className={s.textLink} href={path('bezpecnost')}>{cs ? 'Architektura a bezpečnost →' : 'Architecture and security →'}</Link>
                    <Link className={s.textLink} href={path('open-source')}>{cs ? 'Vlastní instalace →' : 'Self-hosting →'}</Link>
                </div>
            </section>
            <div className={x.modes}>
                <button type="button" className={s.secondaryButton} aria-pressed={!detail} onClick={() => setDetail(false)}>
                    {cs ? 'Rychlé rozhodnutí' : 'Quick decision'}
                </button>
                <button type="button" className={s.secondaryButton} aria-pressed={detail} onClick={() => setDetail(true)}>
                    {cs ? 'Podrobná tabulka' : 'Detailed table'}
                </button>
            </div>
            {detail ? (
                <>
                    <button type="button" className={s.secondaryButton} aria-pressed={showAll} onClick={() => setShowAll(!showAll)}>
                        {cs ? 'Zahrnout i další AI nástroje' : 'Include other AI tools'}
                    </button>
                    <ComparisonTable items={showAll ? [...BUSINESS_COMPARISONS, ...OTHER_COMPARISONS] : BUSINESS_COMPARISONS} />
                </>
            ) : (
                <ComparisonCards items={BUSINESS_COMPARISONS} />
            )}
            <div className={s.actions}>
                <Link className={s.textLink} href={path('srovnani/vlastni-reseni')}>
                    {cs ? 'Promptbook versus vlastní řešení' : 'Promptbook versus custom solution'} →
                </Link>
                <Link className={s.textLink} href={path('srovnani/clovek')}>
                    {cs ? 'Promptbook versus člověk / asistent' : 'Promptbook versus human assistant'} →
                </Link>
            </div>
            {!detail && <details className={s.comparisonSources}>
                <summary>{cs ? 'Další srovnání: univerzální AI asistenti a vývojářské nástroje' : 'Other comparisons: general AI assistants and developer tools'}<ChevronDown size={16} aria-hidden="true" /></summary>
                <p>{cs ? 'Tyto nástroje mohou být užitečné i ve firmě, ale nejsou hlavním výchozím bodem pro výběr automatizace celé agendy.' : 'These tools can also be useful in businesses, but they are not our primary starting point when choosing automation for an entire workflow.'}</p>
                <ComparisonCards items={OTHER_COMPARISONS} />
            </details>}
        </>
    );
}
/** Practical questions use the same reviewed fit and advantage as the overview and adviser. */
export function ComparisonContext({ item }: { item: Comparison }) {
    const { locale } = useSiteLocale();
    const cs = locale === 'cs';
    return (
        <section className={s.prose}>
            <h2>{cs ? 'Hlavní rozdíl' : 'The key difference'}</h2>
            <p>{item.advantage[locale]}</p>
            <h2>{cs ? 'Příklad dlouhodobé agendy' : 'An ongoing-agenda example'}</h2>
            <p>
                {cs
                    ? 'Péče o kontakty pokračuje i po první odpovědi: přijde nový podklad, tým připraví další krok, zkontrolujete výjimku a vaše připomínka ovlivní další follow-up. Posuzujte, kde budou pravidla, stav a historie, co spustí další práci a kdo řeší výjimky.'
                    : 'Contact care continues after the first reply: new information arrives, the team prepares the next step, you review an exception and your feedback shapes the next follow-up. Compare where rules, state and history live, what triggers more work and who handles exceptions.'}
            </p>
            <div className={s.faq}>
                {[
                    [cs ? 'Kdy dává smysl alternativa?' : 'When does the alternative fit?', item.rows.fit[locale]],
                    [cs ? 'Kdy dává smysl Promptbook?' : 'When does Promptbook fit?', item.advantage[locale]],
                    [
                        cs ? 'Musím ostatní nástroje opustit?' : 'Must I leave my existing tools?',
                        cs
                            ? 'Ne. Rozhodujte podle celé agendy a dostupných integrací. Vybrané AI nástroje mohou s Promptbookem spolupracovat; konkrétní propojení ověřte před nasazením.'
                            : 'No. Decide by the whole responsibility and available integrations. Selected AI tools can work with Promptbook; verify the particular integration before deployment.',
                    ],
                ].map(([q, a]) => (
                    <details key={q}>
                        <summary>{q}</summary>
                        <p>{a}</p>
                    </details>
                ))}
            </div>
        </section>
    );
}
