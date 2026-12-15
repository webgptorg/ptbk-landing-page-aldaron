import type { Metadata } from 'next';
import Image from 'next/image';
import Link from 'next/link';
import { ArrowDown, ArrowRight, ChevronDown, Server } from 'lucide-react';
import { SITE_METADATA } from '@/lib/metadata/site-metadata';
import { OPEN_GRAPH_LOCALE_BY_LANGUAGE, ORGANIZATION_LEGAL_NAME } from '@/lib/metadata/site-config';
import { PROMPTBOOK_BRAND, PROMPTBOOK_BRAND_STYLE } from '@/lib/promptbook-brand';
import { AutomationExamples } from './AutomationExamples';
import { AutomationIllustration } from './AutomationIllustration';
import { HeroUnderline } from './HeroUnderline';
import { InlineContactForm } from './InlineContactForm';
import { SiteLocaleProvider } from './LocaleProvider';
import { TechnologyIncubation } from './TechnologyIncubation';
import { automationCopy } from './automationCopy';
import type { SiteLocale } from './localization';
import { AUTOMATION_PREVIEW_PATHS } from './siteConfig';
import { promptbookBody, promptbookHeading } from './typography';
import s from './automation.module.css';

export function automationPreviewMetadata(locale: SiteLocale): Metadata {
    const { title, description } = automationCopy[locale];
    return {
        title,
        description,
        robots: { index: false, follow: false },
        openGraph: {
            ...SITE_METADATA.openGraph,
            title,
            description,
            locale: OPEN_GRAPH_LOCALE_BY_LANGUAGE[locale],
            alternateLocale: OPEN_GRAPH_LOCALE_BY_LANGUAGE[locale === 'cs' ? 'en' : 'cs'],
            url: AUTOMATION_PREVIEW_PATHS[locale],
        },
        twitter: { ...SITE_METADATA.twitter, title, description },
    };
}

export function AutomationLandingPage({ locale }: { locale: SiteLocale }) {
    const copy = automationCopy[locale];
    const alternate = locale === 'cs' ? 'en' : 'cs';
    const [logoWidth, logoHeight] = PROMPTBOOK_BRAND.logo.lockupSize;

    return (
        <SiteLocaleProvider locale={locale}>
            <div className={`${s.page} ${promptbookHeading.variable} ${promptbookBody.variable}`} style={PROMPTBOOK_BRAND_STYLE}>
                <a className={s.skip} href="#automation-content">{copy.skip}</a>
                <header className={s.header}>
                    <div className={`${s.wrap} ${s.headerRow}`}>
                        <a className={s.logo} href="#automation-content">
                            <Image src={PROMPTBOOK_BRAND.assets.lockupLight} width={logoWidth} height={logoHeight} alt="Promptbook" priority />
                        </a>
                        <a className={s.itLink} href="#it">{copy.it.link}</a>
                        <a className={s.language} href={AUTOMATION_PREVIEW_PATHS[alternate]} hrefLang={alternate} lang={alternate}>
                            {alternate === 'en' ? 'English' : 'Česky'}
                        </a>
                    </div>
                </header>

                <main id="automation-content" tabIndex={-1}>
                    <section className={`${s.wrap} ${s.hero}`} aria-labelledby="automation-title">
                        <AutomationIllustration />
                        <div>
                            <h1 id="automation-title">
                                {copy.heroTitle}{' '}
                                <span className={s.accent}>{copy.heroAccent}<HeroUnderline generation={0} locale={locale} /></span>
                            </h1>
                            <p className={s.definition}>{copy.heroBody}</p>
                            <p>{copy.heroExample}</p>
                            <a className={s.primary} href="#discovery">{copy.heroAction}<ArrowDown size={17} aria-hidden="true" /></a>
                        </div>
                    </section>

                    <AutomationExamples locale={locale} />

                    <div className={s.wrap}>
                        <details className={`${s.example} ${s.technical}`}>
                            <summary>
                                <Server size={20} strokeWidth={1.7} aria-hidden="true" />
                                {copy.it.title}
                                <ChevronDown size={20} aria-hidden="true" />
                            </summary>
                            {/* Targeting the content lets a shared #it link open the native disclosure. */}
                            <div id="it" tabIndex={-1} className={s.itContent}>
                                <dl>
                                    {copy.it.points.map(([title, body]) => (
                                        <div key={title}>
                                            <dt>{title}</dt>
                                            <dd>{body}</dd>
                                        </div>
                                    ))}
                                </dl>
                                <Link href={`/${locale}/bezpecnost`} prefetch={false}>
                                    {copy.it.more}<ArrowRight size={16} aria-hidden="true" />
                                </Link>
                            </div>
                        </details>
                    </div>

                    <div className={s.contactBand}>
                        <InlineContactForm sectionId="discovery" className={`${s.wrap} ${s.contact}`} copy={copy.form} showName={false} />
                    </div>
                </main>

                <footer className={s.footer}>
                    <div className={`${s.wrap} ${s.footerRow}`}>
                        <div className={s.company}>
                            <strong>{ORGANIZATION_LEGAL_NAME}</strong>
                            <Link href={`/${locale}/soukromi`}>{copy.privacy}</Link>
                        </div>
                        <TechnologyIncubation />
                    </div>
                </footer>
            </div>
        </SiteLocaleProvider>
    );
}
