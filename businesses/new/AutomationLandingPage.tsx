import type { Metadata } from 'next';
import Image from 'next/image';
import Link from 'next/link';
import { ArrowRight, ArrowUpRight, BookOpen, ChevronDown, GraduationCap, Lightbulb, NotebookPen } from 'lucide-react';
import { SITE_METADATA } from '@/lib/metadata/site-metadata';
import { OPEN_GRAPH_LOCALE_BY_LANGUAGE, ORGANIZATION_LEGAL_NAME } from '@/lib/metadata/site-config';
import { PROMPTBOOK_BRAND, PROMPTBOOK_BRAND_STYLE } from '@/lib/promptbook-brand';
import jan from '@/public/pavol/testimonials/jan-sedo.png';
import tomas from '@/public/pavol/testimonials/tomas-studenik.png';
import { AutomationDetails } from './AutomationDetails';
import { AutomationExamples } from './AutomationExamples';
import { AutomationIllustration } from './AutomationIllustration';
import { DiscoveryButton, DiscoveryCall } from './DiscoveryCall';
import { Founders } from './Founders';
import { HeroUnderline } from './HeroUnderline';
import { SiteLocaleProvider } from './LocaleProvider';
import { TechnologyIncubation } from './TechnologyIncubation';
import { automationCopy } from './automationCopy';
import type { SiteLocale } from './localization';
import { AUTOMATION_PREVIEW_PATHS } from './siteConfig';
import { promptbookBody, promptbookHeading } from './typography';
import s from './automation.module.css';

const projectIcons = { grants: GraduationCap, lessons: BookOpen, journal: NotebookPen, mentor: Lightbulb };
const testimonialPhotos = { jan, tomas };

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

                <DiscoveryCall copy={copy.form}>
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
                                <DiscoveryButton className={s.primary} label={copy.heroAction} />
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
                                        const Icon = projectIcons[project.kind];
                                        return (
                                            <article key={project.kind}>
                                                <h3><Icon size={23} strokeWidth={1.6} aria-hidden="true" />{project.title}</h3>
                                                <p className={s.focus}>{project.focus}</p>
                                                <p>{project.body}</p>
                                            </article>
                                        );
                                    })}
                                </div>
                                <details className={s.testimonials}>
                                    <summary>{copy.references.testimonialsTitle}<ChevronDown size={18} aria-hidden="true" /></summary>
                                    <div className={s.quotes}>
                                        {copy.references.testimonials.map(({ person, quote, name, role }) => (
                                            <figure key={person}>
                                                <blockquote cite={copy.references.url}>
                                                    {locale === 'cs' ? '„' : '“'}{quote}{locale === 'cs' ? '“' : '”'}
                                                </blockquote>
                                                <figcaption>
                                                    <Image src={testimonialPhotos[person]} alt="" width={46} height={46} sizes="46px" />
                                                    <div><strong>{name}</strong><span>{role}</span></div>
                                                </figcaption>
                                            </figure>
                                        ))}
                                    </div>
                                    <a className={s.recommendations} href={copy.references.url}>
                                        {copy.references.more}<ArrowUpRight size={16} aria-hidden="true" />
                                    </a>
                                </details>
                            </div>
                        </section>

                        <section className={`${s.wrap} ${s.team}`} id={locale === 'cs' ? 'tym' : 'team'} aria-labelledby="team-heading">
                            <h2 id="team-heading">{copy.team.title}</h2>
                            <p className={s.intro}>{copy.team.intro}</p>
                            <Founders compact directContactOnly />
                        </section>

                        <section className={s.contactBand} id="discovery" aria-labelledby="discovery-title">
                            <div className={`${s.wrap} ${s.contact}`}>
                                <div>
                                    <h2 id="discovery-title">{copy.form.title}</h2>
                                    <p className={s.intro}>{copy.form.description}</p>
                                </div>
                                <DiscoveryButton className={s.primary} label={copy.heroAction} />
                            </div>
                        </section>
                    </main>
                </DiscoveryCall>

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
