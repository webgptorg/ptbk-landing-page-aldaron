'use client';
import { useState } from 'react';
import Link from 'next/link';
import { Info } from 'lucide-react';
import { ComparisonTable } from './ComparisonTable';
import { FEATURED_COMPARISONS, OTHER_SHEET_COMPARISONS, MISSING_DIFFERENCE, type SheetProduct } from './sheetComparisonData';
import { useSiteLocale } from './LocaleProvider';
import s from './site.module.css';
import x from './launch.module.css';

function ComparisonCards({ items }: { items: readonly SheetProduct[] }) {
    const { locale, path } = useSiteLocale();
    return <div className={s.threeColumns}>
        {items.map(item => (
            <article key={item.slug} className={s.card}>
                <h2>{item.name}</h2>
                <p>{item.audience[locale]}</p>
                <p>{(item.difference ?? MISSING_DIFFERENCE)[locale]}</p>
                <Link className={s.textLink} href={path('srovnani/' + item.slug)}>
                    {locale === 'cs' ? 'Porovnat v praxi →' : 'Compare in practice →'}
                </Link>
            </article>
        ))}
    </div>;
}

/** Different product categories are compared deliberately, not treated as interchangeable. */
export function ComparisonNotice({ item }: { item?: SheetProduct }) {
    const { locale } = useSiteLocale();
    if (item && !OTHER_SHEET_COMPARISONS.some(other => other.slug === item.slug)) return null;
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
            {detail ? <ComparisonTable /> : <>
                <ComparisonCards items={FEATURED_COMPARISONS} />
                <details className={s.comparisonSources}>
                    <summary>{cs ? 'Více srovnání' : 'More comparisons'} ({OTHER_SHEET_COMPARISONS.length})</summary>
                    <div className={s.sheetComparisonLinks}>
                        {OTHER_SHEET_COMPARISONS.map(item => <Link key={item.slug} href={path('srovnani/' + item.slug)} prefetch={false}>{item.name}</Link>)}
                    </div>
                </details>
            </>}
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
