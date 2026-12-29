import Image from 'next/image';
import Link from 'next/link';
import { ArrowRight, ArrowUpRight, ChevronDown } from 'lucide-react';
import { PROMPTBOOK_BRAND, PROMPTBOOK_BRAND_STYLE } from '@/lib/promptbook-brand';
import { AutomationFooter } from './AutomationFooter';
import { AutomationExamples } from './AutomationExamples';
import { ExampleSequence } from './ExampleSequence';
import { AutomationIllustration } from './AutomationIllustration';
import { AutomationFeatureIcon } from './AutomationFeatureIcon';
import { ControlDemo } from './ControlDemo';
import { CollaborationTimeline } from './CollaborationTimeline';
import { DiscoveryButton, DiscoveryCall } from './DiscoveryCall';
import { Founders } from './Founders';
import { RotatingHeadline } from './RotatingHeadline';
import { SiteLocaleProvider } from './LocaleProvider';
import { InlineContactForm } from './InlineContactForm';
import { automationCopy } from './automationCopy';
import type { SiteLocale } from './localization';
import { promptbookBody, promptbookHeading } from './typography';
import s from './automation.module.css';

const projectSites = {
    grants: { url: 'https://pasu.ptbk.io/', person: null },
    lessons: { url: 'https://chutoo.com/', person: 'Martin Kotek' },
    maintenance: { url: 'https://www.h-edu.cz/', person: 'Jan Šedo' },
    operations: { url: 'https://www.ceehacks.com/', person: 'Tomáš Studeník' },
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
                        <nav className={s.navigation} aria-label={locale === 'cs' ? 'Hlavní navigace' : 'Main navigation'}>
                            <a href="#examples">{locale === 'cs' ? 'Ukázky' : 'Examples'}</a>
                            <a href={locale === 'cs' ? '#reference' : '#projects'}>{locale === 'cs' ? 'Reference' : 'Projects'}</a>
                            <a href="#discovery">{locale === 'cs' ? 'Kontakt' : 'Contact'}</a>
                        </nav>
                        <Link className={s.itLink} href={`/${locale}/open-source`} prefetch={false}>Open source</Link>
                        <a className={s.language} href={`/${alternate}`} hrefLang={alternate} lang={alternate}>
                            {alternate === 'en' ? 'English' : 'Česky'}
                        </a>
                    </div>
                </header>

                <main id="automation-content" tabIndex={-1}>
                    <ExampleSequence>
                        <section className={`${s.wrap} ${s.hero}`} aria-labelledby="automation-title">
                            <AutomationIllustration />
                            <div>
                                <RotatingHeadline locale={locale} />
                                <p className={s.definition}>{copy.heroBody}</p>
                                <div className={s.heroActions}>
                                    <div className={s.heroConsultation}>
                                        <DiscoveryCall copy={copy.form}>
                                            <DiscoveryButton className={s.primary + ' ' + s.heroPrimary} label={copy.heroAction} subtitle={copy.heroActionNote} />
                                        </DiscoveryCall>
                                    </div>
                                    <Link className={s.heroSecondary} href={`/${locale}/licence`} prefetch={false}>
                                        {copy.licenceAction}
                                    </Link>
                                </div>
                            </div>
                        </section>

                        <AutomationExamples locale={locale} />
                    </ExampleSequence>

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
                        </div>
                    </section>

                    <section className={`${s.wrap} ${s.control}`} id="control" aria-labelledby="control-title">
                        <h2 id="control-title">{copy.control.title}</h2>
                        <ControlDemo locale={locale} />
                        <details className={s.disclosure}>
                            <summary>{copy.control.more}<ChevronDown size={18} aria-hidden="true" /></summary>
                            <div className={s.detailContent}>
                                <p>{copy.control.lead}</p>
                                <dl>
                                    {copy.control.points.map(([title, detail]) => (
                                        <div key={title}>
                                            <dt>{title}</dt>
                                            <dd>{detail}</dd>
                                        </div>
                                    ))}
                                </dl>
                                <div className={s.comparisonLinks}>
                                    <Link href={`/${locale}/it`} prefetch={false}>{locale === 'cs' ? 'Technický přehled' : 'Technical overview'}<ArrowRight size={16} aria-hidden="true" /></Link>
                                    <Link href={`/${locale}/bezpecnost`} prefetch={false}>{copy.it.more}<ArrowRight size={16} aria-hidden="true" /></Link>
                                </div>
                            </div>
                        </details>
                    </section>

                    <section className={s.references} id={locale === 'cs' ? 'reference' : 'projects'} aria-labelledby="projects-heading">
                        <div className={s.wrap}>
                            <h2 id="projects-heading">{copy.references.title}</h2>
                            <div className={s.projects}>
                                {copy.references.projects.map(project => {
                                    const { url, person } = projectSites[project.kind];
                                    return (
                                        <article key={project.kind}>
                                            <span className={s.mark} data-brand={project.kind} aria-hidden="true">
                                                {project.kind === 'grants' && 'PASU'}
                                            </span>
                                            <h3>
                                                <a href={url} target="_blank" rel="noopener noreferrer">
                                                    {project.title}<ArrowUpRight size={16} aria-hidden="true" />
                                                </a>
                                                {project.kind === 'maintenance' && <>
                                                    <span className={s.join}>+</span>
                                                    <a href="https://collboard.com/" target="_blank" rel="noopener noreferrer">
                                                        Collboard<ArrowUpRight size={16} aria-hidden="true" />
                                                    </a>
                                                </>}
                                            </h3>
                                            <details className={s.disclosure}>
                                                <summary>{project.focus}<ChevronDown size={18} aria-hidden="true" /></summary>
                                                <p>{project.body}</p>
                                                {person && <p className={s.projectPerson}>{person}</p>}
                                            </details>
                                        </article>
                                    );
                                })}
                            </div>
                        </div>
                    </section>

                    <section className={`${s.wrap} ${s.team}`} id={locale === 'cs' ? 'tym' : 'team'} aria-labelledby="team-heading">
                        <h2 id="team-heading">{copy.team.title}</h2>
                        <Founders compact directContactOnly />
                        <details className={s.disclosure}>
                            <summary>{copy.team.more}<ChevronDown size={18} aria-hidden="true" /></summary>
                            <div className={s.detailContent}>
                                <p>{copy.team.intro} {copy.team.experience}</p>
                                <div className={s.comparisonLinks}>
                                    <a href="https://www.ai-ta-krajta.cz/">{copy.team.podcast}<ArrowUpRight size={16} aria-hidden="true" /></a>
                                    <a href="https://barcamp20.cz/2026/program">{copy.team.talk}<ArrowUpRight size={16} aria-hidden="true" /></a>
                                </div>
                                <aside className={s.ownUse}>
                                    <h3>{copy.team.ownUseTitle}</h3>
                                    <p>{copy.team.ownUse}</p>
                                </aside>
                            </div>
                        </details>
                    </section>

                    <section className={`${s.wrap} ${s.collaboration}`} id="collaboration" aria-labelledby="collaboration-title">
                        <h2 id="collaboration-title">{copy.collaboration.title}</h2>
                        <CollaborationTimeline locale={locale} compact />
                    </section>

                    <section className={`${s.wrap} ${s.faq}`} id="faq" aria-labelledby="faq-title">
                        <h2 id="faq-title">{copy.faq.title}</h2>
                        {copy.faq.questions.map(([question, answer]) => (
                            <details className={s.example} key={question}>
                                <summary>{question}<ChevronDown size={18} aria-hidden="true" /></summary>
                                <p className={s.faqAnswer}>{answer}</p>
                            </details>
                        ))}
                        <details className={s.example} id="vs">
                            <summary>{copy.faq.comparisonQuestion}<ChevronDown size={18} aria-hidden="true" /></summary>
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

