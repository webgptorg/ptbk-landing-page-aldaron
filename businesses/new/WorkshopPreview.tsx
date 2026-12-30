import { ArrowRight, CalendarDays, ChevronRight } from 'lucide-react';
import Link from 'next/link';
import { COMMUNITIES } from '@/businesses/community/config';
import { automationCopy } from './automationCopy';
import type { HomepageWorkshop } from './homepageWorkshops';
import type { SiteLocale } from './localization';
import s from './automation.module.css';

export function WorkshopPreview({ locale, workshops }: { locale: SiteLocale; workshops: readonly HomepageWorkshop[] }) {
    const copy = automationCopy[locale].community;
    const cs = locale === 'cs';
    const language = cs ? 'cs-CZ' : 'en-GB';
    const timeZone = 'Europe/Prague';
    const date = new Intl.DateTimeFormat(language, { day: 'numeric', month: cs ? 'numeric' : 'short', timeZone });
    const time = new Intl.DateTimeFormat(language, { hour: '2-digit', minute: '2-digit', hourCycle: 'h23', timeZone });
    const fullDate = new Intl.DateTimeFormat(language, { dateStyle: 'long', timeStyle: 'short', timeZone });

    return (
        <section className={s.workshops} aria-labelledby="workshops-heading">
            <div className={s.workshopHeading}>
                <CalendarDays size={32} strokeWidth={1.6} aria-hidden="true" />
                <div>
                    <h3 id="workshops-heading">{copy.workshops}</h3>
                    <p>{copy.format}</p>
                </div>
            </div>
            {workshops.length > 0 && (
                <ul className={s.workshopDates}>
                    {workshops.map(({ href, title, startsAt }) => {
                        const start = new Date(startsAt);
                        return (
                            <li key={href}>
                                <Link href={href} hrefLang="cs" prefetch={false}>
                                    <time dateTime={startsAt} aria-label={fullDate.format(start)}>
                                        <strong>{date.format(start)}</strong>
                                        <span>{time.format(start)}</span>
                                    </time>
                                    <span lang="cs">{title}</span>
                                    <ChevronRight size={17} aria-hidden="true" />
                                </Link>
                            </li>
                        );
                    })}
                </ul>
            )}
            <div className={s.workshopLinks}>
                <span>{copy.more}</span>
                <Link href={COMMUNITIES.promptbook.path} hrefLang="cs" prefetch={false}>
                    Promptbook<ArrowRight size={15} aria-hidden="true" />
                </Link>
                <Link href={COMMUNITIES.vyvojari.path} hrefLang="cs" prefetch={false}>
                    {cs ? COMMUNITIES.vyvojari.name : 'Developers'}<ArrowRight size={15} aria-hidden="true" />
                </Link>
            </div>
        </section>
    );
}
