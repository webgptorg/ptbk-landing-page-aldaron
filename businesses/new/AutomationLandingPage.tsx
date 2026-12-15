import type { Metadata } from 'next';
import Image from 'next/image';
import Link from 'next/link';
import {
    ArrowDownRight, ArrowRight, BellRing, ClipboardCheck, FileCheck2, Globe2, Inbox, Link2, Server, ShieldCheck,
} from 'lucide-react';
import { SITE_METADATA } from '@/lib/metadata/site-metadata';
import { OPEN_GRAPH_LOCALE_BY_LANGUAGE, ORGANIZATION_LEGAL_NAME } from '@/lib/metadata/site-config';
import { PROMPTBOOK_BRAND, PROMPTBOOK_BRAND_STYLE } from '@/lib/promptbook-brand';
import { InlineContactForm } from './InlineContactForm';
import { SiteLocaleProvider } from './LocaleProvider';
import { TechnologyIncubation } from './TechnologyIncubation';
import { automationCopy } from './automationCopy';
import { universityTestimonial } from './brandTestimonialsData';
import type { SiteLocale } from './localization';
import { AUTOMATION_PREVIEW_PATHS } from './siteConfig';
import { promptbookBody, promptbookHeading } from './typography';
import s from './automation.module.css';

const sampleIcons = [Inbox, ClipboardCheck, ShieldCheck];
const principleIcons = [Server, Link2, ShieldCheck];
const exampleIcons = [FileCheck2, Globe2, BellRing];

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
    const testimonial = universityTestimonial[locale];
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
                        <nav className={s.navigation} aria-label={copy.navigation}>
                            <a href="#examples">{copy.examplesNav}</a>
                            <a href="#process">{copy.processNav}</a>
                        </nav>
                        <a className={s.language} href={AUTOMATION_PREVIEW_PATHS[alternate]} hrefLang={alternate} lang={alternate}>
                            {alternate === 'en' ? 'English' : 'Česky'}
                        </a>
                        <a className={s.headerAction} href="#discovery">{copy.call}<ArrowDownRight size={16} aria-hidden="true" /></a>
                    </div>
                </header>

                <main id="automation-content" tabIndex={-1}>
                    <section className={s.hero} aria-labelledby="automation-title">
                        <div className={`${s.wrap} ${s.heroGrid}`}>
                            <div className={s.heroCopy}>
                                <h1 id="automation-title">{copy.heroLead} <span>{copy.heroAccent}</span></h1>
                                <p>{copy.heroBody}</p>
                                <div className={s.heroActions}>
                                    <a className={s.primary} href="#discovery">{copy.heroAction}<ArrowDownRight size={19} aria-hidden="true" /></a>
                                    <a className={s.textAction} href="#examples">{copy.exampleAction}<ArrowRight size={17} aria-hidden="true" /></a>
                                </div>
                            </div>

                            <section className={s.sample} aria-labelledby="sample-title">
                                <div className={s.sampleHeading}>
                                    <div>
                                        <p>{copy.sample}</p>
                                        <h2 id="sample-title">{copy.sampleTitle}</h2>
                                    </div>
                                    <span className={s.sampleStatus}>{copy.sampleStatus}</span>
                                </div>
                                <ol className={s.sampleSteps}>
                                    {copy.sampleSteps.map((step, index) => {
                                        const Icon = sampleIcons[index];
                                        return (
                                            <li key={step.title}>
                                                <span className={s.sampleIcon}><Icon size={20} aria-hidden="true" /></span>
                                                <div>
                                                    <h3>{step.title}</h3>
                                                    <p>{step.text}</p>
                                                </div>
                                            </li>
                                        );
                                    })}
                                </ol>
                            </section>
                        </div>
                    </section>

                    <div className={s.principles}>
                        <ul className={s.wrap}>
                            {copy.principles.map((principle, index) => {
                                const Icon = principleIcons[index];
                                return <li key={principle}><Icon size={20} aria-hidden="true" />{principle}</li>;
                            })}
                        </ul>
                    </div>

                    <section className={`${s.wrap} ${s.examples}`} id="examples" aria-labelledby="examples-title">
                        <h2 id="examples-title">{copy.examplesTitle}</h2>
                        <ul className={s.exampleGrid}>
                            {copy.examples.map((example, index) => {
                                const Icon = exampleIcons[index];
                                return (
                                    <li key={example.title}>
                                        <Icon size={26} aria-hidden="true" />
                                        <h3>{example.title}</h3>
                                        <p>{example.text}</p>
                                    </li>
                                );
                            })}
                        </ul>
                    </section>

                    <div className={s.processBand}>
                        <section className={`${s.wrap} ${s.process}`} id="process" aria-labelledby="process-title">
                            <h2 id="process-title">{copy.processTitle}</h2>
                            <ol className={s.processSteps}>
                                {copy.process.map(step => (
                                    <li key={step.title}>
                                        <h3>{step.title}</h3>
                                        <p>{step.text}</p>
                                    </li>
                                ))}
                            </ol>
                        </section>
                    </div>

                    <div className={s.wrap}>
                        <figure className={s.testimonial}>
                            <blockquote>{testimonial.testimonial}</blockquote>
                            <figcaption><strong>{testimonial.name}</strong> · {testimonial.role}</figcaption>
                        </figure>

                        <InlineContactForm sectionId="discovery" className={s.contact} copy={copy.form} />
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
