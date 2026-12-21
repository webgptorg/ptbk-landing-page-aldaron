'use client';
import Link from 'next/link';
import { useState, type CSSProperties } from 'react';
import { ArrowUpRight, Check, ChevronDown, Minus, X } from 'lucide-react';
import { useSiteLocale } from './LocaleProvider';
import type { SiteLocale } from './localization';
import {
    FEATURED_COMPARISONS, SHEET_COMPARISONS, SHEET_FEATURES, SHEET_PROMPTBOOK, SHEET_STATUS_LABELS,
    MISSING_DIFFERENCE, REVIEW_NOTE, type SheetProduct, type SheetFeature, type SheetStatus,
} from './sheetComparisonData';
import s from './site.module.css';

const STATUS_ICONS = { yes: Check, no: X, partial: Minus, unknown: Minus, depends: Minus, outOfScope: Minus };
const TEXT_ROWS = [
    { id: 'audience', cs: 'Hodí se pro', en: 'Best suited for' },
    { id: 'storage', cs: 'Kde jsou data', en: 'Where data is stored' },
    { id: 'scope', cs: 'Rozsah a omezení', en: 'Scope and limitations' },
    { id: 'licence', cs: 'Licence / dostupnost kódu', en: 'Licence / source availability' },
    { id: 'price', cs: 'Příklad ceny licence', en: 'Example licence price' },
] as const;

export function ReviewedDate({ item, locale }: { item: SheetProduct; locale: SiteLocale }) {
    const [day, month, year] = item.reviewed.split('.');
    return <time dateTime={[year, month.padStart(2, '0'), day.padStart(2, '0')].join('-')}>{locale === 'cs' ? item.reviewed : [day, month, year].join('/')}</time>;
}

function FeatureCell({ item, id, locale }: { item: SheetProduct; id: SheetFeature; locale: SiteLocale }) {
    const status: SheetStatus = item.features[id];
    const Icon = STATUS_ICONS[status];
    return <td>
        <span className={s.metricStatus} data-status={status}>
            <Icon size={15} strokeWidth={2.5} aria-hidden="true" />{SHEET_STATUS_LABELS[status][locale]}
        </span>
        {id === 'onPrem' && <span className={s.metricNote}>{item.hostingNote[locale]}</span>}
    </td>;
}

function MatrixRows({ items, locale, differences = false }: { items: readonly SheetProduct[]; locale: SiteLocale; differences?: boolean }) {
    return <>
        {differences && <tr>
            <th scope="row">{locale === 'cs' ? 'V čem je Promptbook jiný' : 'How Promptbook differs'}</th>
            <td>—</td>
            {items.slice(1).map(item => <td key={item.slug}>{(item.difference ?? MISSING_DIFFERENCE)[locale]}</td>)}
        </tr>}
        {TEXT_ROWS.slice(0, 3).map(row => <tr key={row.id}><th scope="row">{row[locale]}</th>{items.map(item => <td key={item.slug}>{item[row.id][locale]}</td>)}</tr>)}
        {SHEET_FEATURES.map(row => <tr key={row.id}><th scope="row">{row.label[locale]}</th>{items.map(item => <FeatureCell key={item.slug} item={item} id={row.id} locale={locale} />)}</tr>)}
        {TEXT_ROWS.slice(3).map(row => <tr key={row.id}><th scope="row">{row[locale]}</th>{items.map(item => <td key={item.slug}>{item[row.id][locale]}</td>)}</tr>)}
        <tr><th scope="row">{locale === 'cs' ? 'Datum kontroly podkladů' : 'Documentation review date'}</th>{items.map(item => <td key={item.slug}><ReviewedDate item={item} locale={locale} /></td>)}</tr>
    </>;
}

export function ComparisonSources({ items }: { items: readonly SheetProduct[] }) {
    const { locale } = useSiteLocale();
    return <details className={s.comparisonSources}>
        <summary>{locale === 'cs' ? 'Zdroje srovnání' : 'Comparison sources'}<ChevronDown size={16} aria-hidden="true" /></summary>
        {items.map(item => <details key={item.slug}>
            <summary>{item.name}</summary>
            <ul>{item.sources.map(source => <li key={source}><a href={source}>{source}</a></li>)}</ul>
        </details>)}
    </details>;
}

export function ComparisonTable({ items = FEATURED_COMPARISONS }: { items?: readonly SheetProduct[] } = {}) {
    const { locale, path } = useSiteLocale();
    const cs = locale === 'cs';
    const [showAll, setShowAll] = useState(false);
    const [selected, setSelected] = useState('');
    const baseItems = showAll ? [...FEATURED_COMPARISONS, ...SHEET_COMPARISONS.filter(item => !FEATURED_COMPARISONS.includes(item))] : items;
    const extra = SHEET_COMPARISONS.find(item => item.slug === selected);
    const visible = extra && !baseItems.some(item => item.slug === extra.slug) ? [...baseItems, extra] : baseItems;
    const products = [SHEET_PROMPTBOOK, ...visible];

    return <section className={s.comparisonSection} aria-labelledby="comparison-table-title">
        <h2 id="comparison-table-title" className={s.srOnly}>{cs ? 'Srovnávací tabulka nástrojů' : 'Tool comparison table'}</h2>
        <div className={s.sheetComparisonControls}>
            <label>{cs ? 'Přidat nástroj k porovnání' : 'Add a tool to compare'}
                <select value={selected} onChange={event => setSelected(event.target.value)} disabled={showAll}>
                    <option value="">{cs ? 'Vyberte nástroj' : 'Choose a tool'}</option>
                    {SHEET_COMPARISONS.filter(item => !items.some(base => base.slug === item.slug)).map(item => <option key={item.slug} value={item.slug}>{item.name}</option>)}
                </select>
            </label>
            <button type="button" className={s.secondaryButton} aria-pressed={showAll} onClick={() => setShowAll(value => !value)}>
                {showAll ? (cs ? 'Méně nástrojů' : 'Fewer tools') : (cs ? 'Všech ' + SHEET_COMPARISONS.length + ' alternativ' : 'All ' + SHEET_COMPARISONS.length + ' alternatives')}
            </button>
        </div>
        <p className={s.tableScrollHint} id="comparison-table-hint">
            {cs ? 'Posuňte tabulku do strany pro další nástroje.' : 'Scroll sideways to see more tools.'}
        </p>
        <div className={s.tableScroll + ' ' + s.overviewScroll} role="region" aria-labelledby="comparison-table-title" aria-describedby="comparison-table-hint" tabIndex={0}>
            <table className={s.comparisonTable + ' ' + s.overviewTable + ' ' + s.sheetOverviewTable}
                aria-labelledby="comparison-table-title" style={{ '--comparison-tool-count': products.length } as CSSProperties}>
                <thead><tr>
                    <th scope="col">{cs ? 'Parametr' : 'Feature'}</th>
                    <th scope="col"><Link href={path('licence')}>Promptbook</Link></th>
                    {visible.map(item => <th scope="col" key={item.slug}><Link href={path('srovnani/' + item.slug)} prefetch={false}>{item.name}<ArrowUpRight size={13} aria-hidden="true" /></Link></th>)}
                </tr></thead>
                <tbody><MatrixRows items={products} locale={locale} differences /></tbody>
            </table>
        </div>
        <ComparisonNotes />
        <ComparisonSources items={products} />
    </section>;
}

export function ProductComparisonTable({ item }: { item: SheetProduct }) {
    const { locale } = useSiteLocale();
    return <>
        <div className={s.tableScroll} role="region" aria-label={'Promptbook versus ' + item.name} tabIndex={0}>
            <table className={s.comparisonTable + ' ' + s.productComparisonTable}>
                <caption className={s.srOnly}>Promptbook versus {item.name}</caption>
                <thead><tr><th scope="col">{locale === 'cs' ? 'Parametr' : 'Feature'}</th><th scope="col">Promptbook</th><th scope="col">{item.name}</th></tr></thead>
                <tbody><MatrixRows items={[SHEET_PROMPTBOOK, item]} locale={locale} /></tbody>
            </table>
        </div>
        <ComparisonNotes />
        <ComparisonSources items={[SHEET_PROMPTBOOK, item]} />
    </>;
}

function ComparisonNotes() {
    const { locale, path } = useSiteLocale();
    return <div className={s.prose}>
        <p className={s.tableNote}>{REVIEW_NOTE[locale]}</p>
        <p className={s.tableNote}>{locale === 'cs'
            ? 'Vlastní hosting enginu neznamená plně offline zpracování modelu. Externí AI a služby dostávají povolené vstupy. Git uchovává historii souborů; nešifruje je ani nevrací externí akce. Ceny jsou příklady licencí v původních měnách, nikoli nabídka nasazení.'
            : 'Self-hosting the engine does not mean fully offline model processing. External AI and services receive authorized inputs. Git keeps file history; it does not encrypt files or undo external actions. Prices are licence examples in original currencies, not implementation quotes.'}{' '}
            <Link href={path('bezpecnost')}>{locale === 'cs' ? 'Data a bezpečnost' : 'Data and security'} ↗</Link>{' · '}
            <Link href={path('licence')}>{locale === 'cs' ? 'Samostatná licence' : 'Standalone licence'} ↗</Link>
        </p>
    </div>;
}
