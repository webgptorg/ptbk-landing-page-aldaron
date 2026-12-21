import Image from 'next/image';
import Link from 'next/link';
import { ArrowRight, ArrowUpRight, ChevronDown } from 'lucide-react';
import { PROMPTBOOK_BRAND, PROMPTBOOK_BRAND_STYLE } from '@/lib/promptbook-brand';
import { AutomationFooter } from './AutomationFooter';
import { AutomationExamples } from './AutomationExamples';
import { AutomationIllustration } from './AutomationIllustration';
import { AutomationFeatureIcon } from './AutomationFeatureIcon';
import { DiscoveryButton, DiscoveryCall } from './DiscoveryCall';
import { Founders } from './Founders';
import { HeroUnderline } from './HeroUnderline';
import { SiteLocaleProvider } from './LocaleProvider';
import { InlineContactForm } from './InlineContactForm';
import { automationCopy } from './automationCopy';
import type { SiteLocale } from './localization';
import { promptbookBody, promptbookHeading } from './typography';
import s from './automation.module.css';

const projectSites = {
    grants: { url: 'https://pasu.ptbk.io/', logo: '/brand/pasu.png' },
    lessons: { url: 'https://chutoo.com/', logo: '/brand/chutoo.svg' },
    journal: { url: 'https://www.h-edu.cz/', logo: '/pavol/projects/h-edu.svg' },
    mentor: { url: 'https://www.ceehacks.com/', logo: '/brand/cee-hacks.svg' },
};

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
                        <Link className={s.itLink} href={`/${locale}/open-source`} prefetch={false}>Open source</Link>
                        <a className={s.language} href={`/${alternate}`} hrefLang={alternate} lang={alternate}>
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
                            <div className={s.heroActions}>
                                <DiscoveryCall copy={copy.form}>
                                    <DiscoveryButton className={s.primary + ' ' + s.heroPrimary} label={copy.heroAction} describedBy="hero-call-note" />
                                </DiscoveryCall>
                                <p id="hero-call-note" className={s.heroCallNote}>{copy.heroActionNote}</p>
                                <Link className={s.technicalAction} href={`/${locale}/licence`} prefetch={false}>
                                    {copy.licenceAction}<ArrowRight size={16} aria-hidden="true" />
                                </Link>
                            </div>
                        </div>
                    </section>

                    <AutomationExamples locale={locale} />

                    <section className={`${s.wrap} ${s.features}`} id="it" aria-labelledby="features-title">
                        <h2 id="features-title">{copy.it.title}</h2>
                        <div className={s.detailContent}>
                            <dl className={s.featureGrid}>
                                {copy.it.points.map(([label, body], index) => (
                                    <div key={label}>
                                        <dt><AutomationFeatureIcon feature={(['tools', 'hosting', 'control'] as const)[index] ?? 'control'} /><span>{label}</span></dt>
                                        <dd>{body}</dd>
                                    </div>
                                ))}
                            </dl>
                            <div className={s.comparisonLinks}>
                                <Link href={`/${locale}/it`} prefetch={false}>{locale === 'cs' ? 'Technický přehled' : 'Technical overview'}<ArrowRight size={16} aria-hidden="true" /></Link>
                                <Link href={`/${locale}/bezpecnost`} prefetch={false}>{copy.it.more}<ArrowRight size={16} aria-hidden="true" /></Link>
                            </div>
                        </div>
                    </section>

                    <section className={`${s.wrap} ${s.collaboration}`} id="collaboration" aria-labelledby="collaboration-title">
                        <h2 id="collaboration-title">{copy.collaboration.title}</h2>
                        <ol className={s.collaborationSteps}>
                            {copy.collaboration.steps.map((step, index) => (
                                <li key={step.title}>
                                    <div className={s.stageMarker} aria-hidden="true">{index + 1}</div>
                                    <h3>{step.title}</h3>
                                    <p className={s.stageTerm}>{step.term}</p>
                                    <p>{step.body}</p>
                                </li>
                            ))}
                        </ol>
                        <p className={s.collaborationNote}>{copy.collaboration.note}</p>
                    </section>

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

                    <section className={`${s.wrap} ${s.faq}`} id="faq" aria-labelledby="faq-title">
                        <h2 id="faq-title">{copy.faq.title}</h2>
                        {copy.faq.questions.map(([question, answer]) => (
                            <details className={s.example} key={question}>
                                <summary>{question}<ChevronDown size={20} aria-hidden="true" /></summary>
                                <p className={s.faqAnswer}>{answer}</p>
                            </details>
                        ))}
                        <details className={s.example} id="vs">
                            <summary>{copy.faq.comparisonQuestion}<ChevronDown size={20} aria-hidden="true" /></summary>
                            <div className={s.detailContent}>
                                <p>{copy.faq.comparisonAnswer}</p>
                                <Link href={`/${locale}/srovnani`} prefetch={false}>{copy.faq.comparisonLink}<ArrowRight size={16} aria-hidden="true" /></Link>
                            </div>
                        </details>
                        <Link className={s.technicalAction} href={`/${locale}/faq`} prefetch={false}>{copy.faq.more}<ArrowRight size={16} aria-hidden="true" /></Link>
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
