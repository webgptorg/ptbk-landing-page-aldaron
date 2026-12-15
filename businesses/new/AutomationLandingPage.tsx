import type { Metadata } from 'next';
import Image from 'next/image';
import Link from 'next/link';
import { ArrowDown, ChevronDown } from 'lucide-react';
import { SITE_METADATA } from '@/lib/metadata/site-metadata';
import { OPEN_GRAPH_LOCALE_BY_LANGUAGE, ORGANIZATION_LEGAL_NAME } from '@/lib/metadata/site-config';
import { PROMPTBOOK_BRAND, PROMPTBOOK_BRAND_STYLE } from '@/lib/promptbook-brand';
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
                        <a className={s.language} href={AUTOMATION_PREVIEW_PATHS[alternate]} hrefLang={alternate} lang={alternate}>
                            {alternate === 'en' ? 'English' : 'Česky'}
                        </a>
                    </div>
                </header>

                <main id="automation-content" tabIndex={-1}>
                    <section className={`${s.wrap} ${s.hero}`} aria-labelledby="automation-title">
                        <h1 id="automation-title">{copy.heroTitle}</h1>
                        <p>{copy.heroBody}</p>
                        <a className={s.primary} href="#discovery">{copy.heroAction}<ArrowDown size={17} aria-hidden="true" /></a>
                    </section>

                    <section className={`${s.wrap} ${s.examples}`} id="examples" aria-labelledby="examples-title">
                        <h2 id="examples-title">{copy.examplesTitle}</h2>
                        {copy.examples.map((example, index) => (
                            <details className={s.example} key={example.title} name="automation-examples" open={index === 0}>
                                <summary>
                                    {example.title}
                                    <ChevronDown size={20} aria-hidden="true" />
                                </summary>
                                <dl className={s.exampleSteps}>
                                    <div>
                                        <dt>{copy.exampleLabels.input}</dt>
                                        <dd>{example.input}</dd>
                                    </div>
                                    <div>
                                        <dt>{copy.exampleLabels.output}</dt>
                                        <dd>{example.output}</dd>
                                    </div>
                                    <div>
                                        <dt>{copy.exampleLabels.review}</dt>
                                        <dd>{example.review}</dd>
                                    </div>
                                </dl>
                            </details>
                        ))}
                    </section>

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
