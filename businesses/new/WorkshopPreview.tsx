import { ArrowRight, CalendarDays, ChevronDown, ChevronRight } from 'lucide-react';
import Link from 'next/link';
import { COMMUNITIES_PATH } from '@/businesses/community/config';
import { automationCopy } from './automationCopy';
import type { HomepageWorkshop } from './homepageWorkshops';
import type { SiteLocale } from './localization';
import s from './automation.module.css';

const PREVIEW_SIZE = 3;

export function WorkshopPreview({ locale, workshops }: { locale: SiteLocale; workshops: readonly HomepageWorkshop[] }) {
    const copy = automationCopy[locale].community;
    const cs = locale === 'cs';
    const language = cs ? 'cs-CZ' : 'en-GB';
    const timeZone = 'Europe/Prague';
    const date = new Intl.DateTimeFormat(language, { day: 'numeric', month: cs ? 'numeric' : 'short', timeZone });
    const time = new Intl.DateTimeFormat(language, { hour: '2-digit', minute: '2-digit', hourCycle: 'h23', timeZone });
    const fullDate = new Intl.DateTimeFormat(language, { dateStyle: 'long', timeStyle: 'short', timeZone });

    const rows = workshops.map(({ href, title, startsAt }) => {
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
    });
    const directoryLink = (
        <Link className={s.workshopAction} href={COMMUNITIES_PATH} hrefLang="cs" prefetch={false}>
            {copy.directory}<ArrowRight size={16} aria-hidden="true" />
        </Link>
    );

    return (
        <section className={s.workshops} aria-labelledby="workshops-heading">
            <div className={s.workshopHeading}>
                <CalendarDays size={32} strokeWidth={1.6} aria-hidden="true" />
                <div>
                    <h3 id="workshops-heading">{copy.workshops}</h3>
                    <p>{copy.format}</p>
                </div>
            </div>
            <div className={s.workshopSchedule}>
                {rows.length > 0 && <ul className={s.workshopDates}>{rows.slice(0, PREVIEW_SIZE)}</ul>}
                {rows.length > PREVIEW_SIZE ? (
                    <details className={s.workshopMore}>
                        <summary className={s.workshopAction}>
                            {copy.more}<ChevronDown size={16} aria-hidden="true" />
                        </summary>
                        <ul className={s.workshopDates}>{rows.slice(PREVIEW_SIZE)}</ul>
                        {directoryLink}
                    </details>
                ) : directoryLink}
            </div>
        </section>
    );
}
