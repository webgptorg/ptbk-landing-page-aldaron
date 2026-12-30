import Image from 'next/image';
import Link from 'next/link';
import { COMMUNITIES } from '@/businesses/community/config';
import { ArrowRight, ArrowUpRight, Plus } from 'lucide-react';
import type { ReactNode } from 'react';
import { automationCopy } from './automationCopy';
import { conferences, hackathons, type CommunityEvent } from './communityEvents';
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
    title: string;
    focus: string;
    body: string;
} & (
    | { brand: keyof typeof projectSites | 'podcast'; children: ReactNode }
    | { brand: 'hackathon' | 'conference'; events: readonly CommunityEvent[]; locale: SiteLocale }
);

/** The entire summary opens the card. Links are separate targets in the expanded content. */
function DetailCard(props: CardProps) {
    const { brand, title, focus, body } = props;
    return (
        <article className={s.card}>
            <details>
                <summary>
                    <h3>
                        {'events' in props ? (
                            <EventStack events={props.events} />
                        ) : (
                            <span className={s.mark} data-brand={brand} aria-hidden="true">
                                {brand === 'grants' && 'PASU'}
                                {brand === 'podcast' && <Image src="/pavol/media/ai-ta-krajta.jpg" alt="" width={72} height={72} />}
                            </span>
                        )}
                        <span className={s.name}>{title}</span>
                        <span className={s.focus}>{focus}</span>
                        <Plus className={s.plus} strokeWidth={1.8} aria-hidden="true" />
                    </h3>
                </summary>
                <div className={s.detail}>
                    <p>{body}</p>
                    {'events' in props ? (
                        <EventHistory events={props.events} locale={props.locale} />
                    ) : (
                        <div className={s.links}>{props.children}</div>
                    )}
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

function EventStack({ events }: { events: readonly CommunityEvent[] }) {
    const featured = events.filter(event => event.logo);
    const remaining = events.length - featured.length;
    return (
        <span className={s.stack} aria-hidden="true">
            {featured.map(event => (
                <span key={event.name} className={s.tile}>
                    <Image src={`/brand/events/${event.logo}.webp`} alt="" width={72} height={72} unoptimized />
                </span>
            ))}
            {remaining > 0 && <span className={s.remaining}>+{remaining}</span>}
        </span>
    );
}

function EventHistory({ events, locale }: { events: readonly CommunityEvent[]; locale: SiteLocale }) {
    return (
        <ul className={s.history}>
            {events.map(event => (
                <li key={event.name}>
                    <span className={s.years}>{event.years}</span>
                    <strong>
                        {event.href ? (
                            <a href={event.href}>
                                {event.name}<ArrowUpRight size={15} aria-hidden="true" />
                            </a>
                        ) : event.name}
                    </strong>
                    <span>{event[locale]}</span>
                </li>
            ))}
        </ul>
    );
}

export function CommunityCards({ locale }: { locale: SiteLocale }) {
    const copy = automationCopy[locale].community;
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
            <DetailCard
                brand="hackathon"
                title={copy.hackathons}
                focus={copy.mentoring}
                body={copy.hackathonStory}
                events={hackathons}
                locale={locale}
            />
            <DetailCard
                brand="conference"
                title={copy.conferences}
                focus={copy.talk}
                body={copy.talkStory}
                events={conferences}
                locale={locale}
            />
        </div>
    );
}
