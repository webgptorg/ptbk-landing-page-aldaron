import { ArrowUpRight, Plus } from 'lucide-react';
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
    brand: keyof typeof projectSites;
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
