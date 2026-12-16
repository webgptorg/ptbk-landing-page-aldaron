'use client';

import Link from 'next/link';
import { ArrowRight, Download } from 'lucide-react';
import { useSiteLocale } from './LocaleProvider';
import { PageIntro } from './InformationPages';
import { ENGINE_REPOSITORY } from './commercialTerms';
import brief from './technicalBrief.json';
import s from './site.module.css';
import t from './technical.module.css';

export function TechnicalPage() {
    const { locale, path } = useSiteLocale();
    const cs = locale === 'cs';
    const copy = brief[locale];

    return <>
        <PageIntro title={copy.title}>{copy.intro}</PageIntro>
        <div className={s.actions}>
            <a className={s.button} href={`/docs/promptbook-it-${locale}.pdf`} download>
                <Download size={18} aria-hidden="true" />{cs ? 'Stáhnout technický přehled (PDF)' : 'Download technical brief (PDF)'}
            </a>
            <Link className={s.secondaryButton} href={path('open-source')}>{cs ? 'Instalace a požadavky' : 'Installation and requirements'}</Link>
        </div>
        <section className={t.section} aria-labelledby="architecture">
            <h2 id="architecture">{copy.architectureTitle}</h2>
            <div className={t.cards}>{copy.architecture.map(([label, description]) => <article key={label} className={s.card}><h3>{label}</h3><p>{description}</p></article>)}</div>
            <Link className={s.textLink} href={path('bezpecnost')}>{cs ? 'Podrobná architektura a bezpečnost' : 'Detailed architecture and security'} <ArrowRight size={16} aria-hidden="true" /></Link>
        </section>
        <section className={t.section} aria-labelledby="requirements">
            <h2 id="requirements">{copy.parametersTitle}</h2>
            <dl className={t.parameters}>{copy.parameters.map(([label, description]) => <div key={label}><dt>{label}</dt><dd>{description}</dd></div>)}</dl>
            <p className={t.note}>{copy.boundary}</p>
        </section>
        <section className={t.section} aria-labelledby="pilot">
            <h2 id="pilot">{copy.pilotTitle}</h2>
            <ol className={t.pilot}>{copy.pilot.map(([label, description]) => <li key={label}><h3>{label}</h3><p>{description}</p></li>)}</ol>
            <div className={s.actions}>
                <Link className={s.button} href={`${path()}#discovery`}>{cs ? 'Probrat pilot s naším týmem' : 'Discuss a pilot with our team'}</Link>
                <a className={s.secondaryButton} href="mailto:pavol@ptbk.io">pavol@ptbk.io</a>
            </div>
        </section>
        <section className={t.section} aria-labelledby="resources">
            <h2 id="resources">{cs ? 'Další technické podklady' : 'Further technical resources'}</h2>
            <div className={t.links}>
                <Link href={path('bezpecnost')}>{cs ? 'Data a bezpečnost' : 'Data and security'}</Link>
                <Link href={path('open-source')}>{cs ? 'Vlastní instalace' : 'Self-hosting'}</Link>
                <Link href={path('releases')}>{cs ? 'Vydání a podpora' : 'Releases and support'}</Link>
                <Link href={path('whitepaper')}>APT whitepaper</Link>
                <a href={ENGINE_REPOSITORY}>GitHub</a>
                <Link href={path('srovnani')}>Promptbook versus</Link>
            </div>
        </section>
    </>;
}
