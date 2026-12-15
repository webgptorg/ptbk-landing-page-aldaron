import type { Metadata } from 'next';
import Image from 'next/image';
import Link from 'next/link';
import { ArrowRight, ArrowUpRight } from 'lucide-react';
import { SITE_METADATA } from '@/lib/metadata/site-metadata';
import { OPEN_GRAPH_LOCALE_BY_LANGUAGE } from '@/lib/metadata/site-config';
import { PROMPTBOOK_BRAND, PROMPTBOOK_BRAND_STYLE } from '@/lib/promptbook-brand';
import { AutomationFooter } from './AutomationFooter';
import { AutomationDetails } from './AutomationDetails';
import { AutomationExamples } from './AutomationExamples';
import { AutomationIllustration } from './AutomationIllustration';
import { DiscoveryButton, DiscoveryCall } from './DiscoveryCall';
import { Founders } from './Founders';
import { HeroUnderline } from './HeroUnderline';
import { SiteLocaleProvider } from './LocaleProvider';
import { InlineContactForm } from './InlineContactForm';
import { automationCopy } from './automationCopy';
import type { SiteLocale } from './localization';
import { AUTOMATION_PREVIEW_PATHS } from './siteConfig';
import { promptbookBody, promptbookHeading } from './typography';
import s from './automation.module.css';

const projectSites = {
    grants: { url: 'https://pasu.ptbk.io/', logo: '/brand/pasu.png' },
    lessons: { url: 'https://chutoo.com/', logo: '/brand/chutoo.svg' },
    journal: { url: 'https://www.h-edu.cz/', logo: '/pavol/projects/h-edu.svg' },
    mentor: { url: 'https://www.ceehacks.com/', logo: '/brand/cee-hacks.svg' },
};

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
                            <DiscoveryCall copy={copy.form}>
                                <DiscoveryButton className={s.primary} label={copy.heroAction} />
                            </DiscoveryCall>
                        </div>
                    </section>

                    <AutomationExamples locale={locale} />

                    <div className={`${s.wrap} ${s.details}`}>
                        <AutomationDetails id="it" title={copy.it.title} points={copy.it.points}>
                            <Link href={`/${locale}/bezpecnost`} prefetch={false}>
                                {copy.it.more}<ArrowRight size={16} aria-hidden="true" />
                            </Link>
                        </AutomationDetails>
                        <AutomationDetails id="vs" title={copy.comparison.title} points={copy.comparison.points}>
                            <div className={s.comparisonLinks}>
                                <Link href={`/${locale}/srovnani/make`} prefetch={false}>Promptbook vs. Make</Link>
                                <Link href={`/${locale}/srovnani/n8n`} prefetch={false}>Promptbook vs. n8n</Link>
                                <Link href={`/${locale}/srovnani`} prefetch={false}>
                                    {copy.comparison.more}<ArrowRight size={16} aria-hidden="true" />
                                </Link>
                            </div>
                        </AutomationDetails>
                    </div>

                    <section className={s.references} id={locale === 'cs' ? 'reference' : 'projects'} aria-labelledby="projects-heading">
                        <div className={s.wrap}>
                            <h2 id="projects-heading">{copy.references.title}</h2>
                            <div className={s.projects}>
                                {copy.references.projects.map(project => {
                                    const { url, logo } = projectSites[project.kind];
                                    return (
                                        <article key={project.kind}>
                                            <h3>
                                                <a href={url} target="_blank" rel="noopener noreferrer">
                                                    <span className={s.mark} aria-hidden="true">
                                                        <Image src={logo} alt="" width={32} height={32} unoptimized />
                                                    </span>
                                                    {project.title}
                                                    <ArrowUpRight size={17} aria-hidden="true" />
                                                </a>
                                            </h3>
                                            <p className={s.focus}>{project.focus}</p>
                                            <p>{project.body}</p>
                                        </article>
                                    );
                                })}
                            </div>
                        </div>
                    </section>

                    <section className={`${s.wrap} ${s.team}`} id={locale === 'cs' ? 'tym' : 'team'} aria-labelledby="team-heading">
                        <h2 id="team-heading">{copy.team.title}</h2>
                        <p className={s.intro}>{copy.team.intro}</p>
                        <Founders compact directContactOnly />
                    </section>

                    <div className={s.contactBand}>
                        <InlineContactForm sectionId="discovery" className={`${s.wrap} ${s.contact}`} copy={copy.contact} showName={false} />
                    </div>
                </main>

                <AutomationFooter className={s.wrap} />
            </div>
        </SiteLocaleProvider>
    );
}
