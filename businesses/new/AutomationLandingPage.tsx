import Link from 'next/link';
import { ArrowRight, ArrowUpRight, ChevronDown } from 'lucide-react';
import { PROMPTBOOK_BRAND_STYLE } from '@/lib/promptbook-brand';
import { AutomationFooter } from './AutomationFooter';
import { AutomationFeatureIcon } from './AutomationFeatureIcon';
import { AutomationHeader } from './AutomationHeader';
import { CollaborationTimeline } from './CollaborationTimeline';
import { Founders } from './Founders';
import { StoryHero } from './story-hero/StoryHero';
import { SiteLocaleProvider } from './LocaleProvider';
import { InlineContactForm } from './InlineContactForm';
import { WorkDesk } from './WorkDesk';
import { automationCopy } from './automationCopy';
import type { SiteLocale } from './localization';
import { promptbookBody, promptbookHeading } from './typography';
import './homepage-tokens.css';
import s from './automation.module.css';

const projectSites = {
    grants: { url: 'https://pasu.ptbk.io/', person: null },
    lessons: { url: 'https://chutoo.com/', person: 'Martin Kotek' },
    maintenance: { url: 'https://www.h-edu.cz/', person: 'Jan Šedo' },
    operations: { url: 'https://www.ceehacks.com/', person: 'Tomáš Studeník' },
};

export function AutomationLandingPage({ locale }: { locale: SiteLocale }) {
    const copy = automationCopy[locale];

    return (
        <SiteLocaleProvider locale={locale}>
            <div className={`${s.page} ${promptbookHeading.variable} ${promptbookBody.variable}`} style={PROMPTBOOK_BRAND_STYLE} data-theme="promptbook">
                <a className={s.skip} href="#automation-content">{copy.skip}</a>
                <AutomationHeader locale={locale} />

                <main id="automation-content" tabIndex={-1}>
                    <StoryHero locale={locale} />

                    <section className={`${s.wrap} ${s.features}`} id="it" aria-labelledby="features-title">
                        <h2 className="sr-only" id="features-title">{copy.it.title}</h2>
                        <dl className={s.featureList}>
                            {copy.it.points.map(point => (
                                <div key={point.icon}>
                                    <dt><AutomationFeatureIcon feature={point.icon} />{point.title}</dt>
                                    <dd><strong>{point.label}</strong>{point.body}</dd>
                                </div>
                            ))}
                        </dl>
                    </section>

                    <div className={s.controlBand}>
                        <section className={`${s.wrap} ${s.control}`} id="control" aria-labelledby="control-title">
                            <div className={s.controlHead}>
                                <h2 id="control-title">{copy.control.title}</h2>
                                <p id="desk-label">{copy.control.desk.label}</p>
                            </div>
                            <WorkDesk locale={locale} />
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
                    </div>

                    <section className={s.references} id={locale === 'cs' ? 'reference' : 'projects'} aria-labelledby="projects-heading">
                        <div className={s.wrap}>
                            <h2 id="projects-heading">{copy.references.title}</h2>
                            <div className={s.projects}>
                                {copy.references.projects.map(project => {
                                    const { url, person } = projectSites[project.kind];
                                    return (
                                        <article key={project.kind}>
                                            <span className={s.mark} data-brand={project.kind} aria-hidden="true">
                                                {project.kind === 'grants' && (
                                                    <>
                                                        <svg width="32" height="36" viewBox="0 0 32 36" fill="none" aria-hidden="true">
                                                            <path d="M5 2h13l9 9v20a3 3 0 0 1-3 3H5a3 3 0 0 1-3-3V5a3 3 0 0 1 3-3Z" fill="currentColor" />
                                                            <path d="M18 2v7a2 2 0 0 0 2 2h7Z" fill="var(--automation-line)" />
                                                            <path d="m8 21 4 4 9-10" stroke="var(--ptbk-white)" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
                                                        </svg>
                                                        PASU
                                                    </>
                                                )}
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

                    <div className={s.closing}>
                        <section className={`${s.wrap} ${s.collaboration}`} id="collaboration" aria-labelledby="collaboration-title">
                            <h2 id="collaboration-title">{copy.collaboration.title}</h2>
                            <CollaborationTimeline locale={locale} compact />
                        </section>
                        <InlineContactForm sectionId="discovery" className={`${s.wrap} ${s.contact}`} copy={copy.contact} showName={false} />
                    </div>
                </main>

                <AutomationFooter className={s.wrap} />
            </div>
        </SiteLocaleProvider>
    );
}
