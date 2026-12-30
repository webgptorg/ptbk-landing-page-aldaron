import Image from 'next/image';
import Link from 'next/link';
import { COMMUNITIES } from '@/businesses/community/config';
import { ArrowRight, ArrowUpRight, CodeXml, MicVocal, Plus } from 'lucide-react';
import type { ReactNode } from 'react';
import { automationCopy } from './automationCopy';
import type { SiteLocale } from './localization';
import s from './project-cards.module.css';

const projectSites = {
    grants: { url: 'https://pasu.ptbk.io/', person: null },
    lessons: { url: 'https://chutoo.com/', person: 'Martin Kotek' },
    maintenance: { url: 'https://www.h-edu.cz/', person: 'Jan Šedo' },
    whiteboard: { url: 'https://collboard.com/', person: null },
    operations: { url: 'https://www.ceehacks.com/', person: 'Tomáš Studeník' },
};

type CardProps = {
    brand: keyof typeof projectSites | 'podcast' | 'hackathon' | 'conference';
    title: string;
    focus: string;
    body: string;
    children: ReactNode;
};

/** The entire summary opens the card. Links are separate targets in the expanded content. */
function DetailCard({ brand, title, focus, body, children }: CardProps) {
    return (
        <article className={s.card}>
            <details>
                <summary>
                    <h3>
                        <span className={s.mark} data-brand={brand} aria-hidden="true">
                            {brand === 'grants' && 'PASU'}
                            {brand === 'podcast' && <Image src="/pavol/media/ai-ta-krajta.jpg" alt="" width={72} height={72} />}
                            {brand === 'hackathon' && <CodeXml size={32} strokeWidth={1.7} />}
                            {brand === 'conference' && <MicVocal size={32} strokeWidth={1.7} />}
                        </span>
                        <span className={s.name}>{title}</span>
                        <span className={s.focus}>{focus}</span>
                        <Plus className={s.plus} strokeWidth={1.8} aria-hidden="true" />
                    </h3>
                </summary>
                <div className={s.detail}>
                    <p>{body}</p>
                    <div className={s.links}>{children}</div>
                </div>
            </details>
        </article>
    );
}

export function ProjectCards({ locale }: { locale: SiteLocale }) {
    return (
        <div className={s.projects}>
            {automationCopy[locale].references.projects.map(({ kind, title, focus, body }) => {
                const { url, person } = projectSites[kind];
                return (
                    <DetailCard key={kind} brand={kind} title={title} focus={focus} body={body}>
                        <a href={url} target="_blank" rel="noopener noreferrer">
                            {title}<ArrowUpRight size={16} aria-hidden="true" />
                        </a>
                        {person && <span>{person}</span>}
                    </DetailCard>
                );
            })}
        </div>
    );
}

export function CommunityCards({ locale }: { locale: SiteLocale }) {
    const copy = automationCopy[locale].community;
    const languagePath = locale === 'cs' ? 'cs/' : '';
    return (
        <div className={s.community}>
            <DetailCard brand="podcast" title="AI ta Krajta" focus={copy.podcast} body={copy.example}>
                <a href="https://www.ai-ta-krajta.cz/" hrefLang="cs">
                    {copy.listen}<ArrowUpRight size={16} aria-hidden="true" />
                </a>
                <Link href={`${COMMUNITIES.promptbook.path}/clanky/cs/sprava-podcastu`} hrefLang="cs" prefetch={false}>
                    {copy.read}<ArrowRight size={16} aria-hidden="true" />
                </Link>
            </DetailCard>
            <DetailCard brand="hackathon" title={copy.hackathons} focus="GreenHack, WTF, Rakathon" body={copy.mentoring}>
                <a href={`https://greenhack.eu/${languagePath}`}>GreenHack<ArrowUpRight size={16} aria-hidden="true" /></a>
                <a href={`https://weightforthefuture.com/${languagePath}`}>WTF<ArrowUpRight size={16} aria-hidden="true" /></a>
                <a href="https://www.rakathon.cz/lide" hrefLang="cs">Rakathon<ArrowUpRight size={16} aria-hidden="true" /></a>
            </DetailCard>
            <DetailCard brand="conference" title={copy.conferences} focus="AI Horizons Prague" body={copy.talk}>
                <a href="https://aihorizonsprague.cz/" hrefLang="cs">AI Horizons Prague<ArrowUpRight size={16} aria-hidden="true" /></a>
            </DetailCard>
        </div>
    );
}
