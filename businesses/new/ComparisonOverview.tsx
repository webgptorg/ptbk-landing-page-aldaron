'use client';
import { useState } from 'react';
import Link from 'next/link';
import { Info } from 'lucide-react';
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

/** Different product categories are compared deliberately, not treated as interchangeable. */
export function ComparisonNotice({ item }: { item?: Comparison }) {
    const { locale } = useSiteLocale();
    if (item && !OTHER_COMPARISONS.some(other => other.slug === item.slug)) return null;
    return <aside className={s.comparisonNotice} aria-label={locale === 'cs' ? 'Kontext srovnání' : 'Comparison context'}>
        <Info size={20} aria-hidden="true" />
        <div>
            <strong>{locale === 'cs' ? 'Ne všechny nástroje řeší stejný problém.' : 'Not every tool solves the same problem.'}</strong>
            <p>{locale === 'cs'
                ? 'Promptbook je určen pro dlouhodobou automatizaci firemních agend. Chatboty, osobní AI asistenti a vývojářští agenti jsou jiná kategorie. Přesto je srovnáváme, protože se při výběru AI často objevují vedle sebe. Posuzujte je podle konkrétní práce, ne jako vzájemně zaměnitelné produkty.'
                : 'Promptbook is designed for ongoing business workflow automation. Chatbots, personal AI assistants and coding agents are different categories. We still compare them because they often come up when choosing AI. Evaluate them by the work you need done, not as interchangeable products.'}</p>
        </div>
    </aside>;
}
export function ComparisonOverview() {
    const { locale, path } = useSiteLocale();
    const cs = locale === 'cs';
    const [detail, setDetail] = useState(false);
    const items = [...BUSINESS_COMPARISONS, ...OTHER_COMPARISONS];
    return (
        <>
            <ComparisonNotice />
            <section className={s.prose} aria-labelledby="comparison-it">
                <h2 id="comparison-it">{cs ? 'Co při výběru posoudit s vaším IT' : 'What to evaluate with your IT team'}</h2>
                <ul>
                    <li>{cs ? 'Provoz a data: kde běží engine a model, kam putují vstupy a kdo spravuje infrastrukturu.' : 'Hosting and data: where the runtime and model run, where inputs go and who manages the infrastructure.'}</li>
                    <li>{cs ? 'Přístupy: jaké účty agent používá, kdo povoluje akce a jak se přístup odebere.' : 'Access: which accounts agents use, who authorizes actions and how access can be revoked.'}</li>
                    <li>{cs ? 'Kontrola a údržba: co lze dohledat, jak řešit chybu, zálohy, aktualizace a integrace.' : 'Control and operations: what can be traced, and how to handle failures, backups, updates and integrations.'}</li>
                    <li>{cs ? 'Pilot a náklady: ověřit správnost na vzorku, započítat provoz, modely a práci IT.' : 'Pilot and cost: measure correctness on a sample and include hosting, models and IT effort.'}</li>
                </ul>
                <div className={s.actions}>
                    <Link className={s.textLink} href={path('it')}>{cs ? 'Technické informace pro IT →' : 'Technical information for IT →'}</Link>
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
            {detail ? <ComparisonTable items={items} /> : <ComparisonCards items={items} />}
            <div className={s.actions}>
                <Link className={s.textLink} href={path('srovnani/vlastni-reseni')}>
                    {cs ? 'Promptbook versus vlastní řešení' : 'Promptbook versus custom solution'} →
                </Link>
                <Link className={s.textLink} href={path('srovnani/clovek')}>
                    {cs ? 'Promptbook versus člověk / asistent' : 'Promptbook versus human assistant'} →
                </Link>
            </div>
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
