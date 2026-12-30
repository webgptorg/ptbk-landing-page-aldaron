'use client';

import { Check, Play } from 'lucide-react';
import { Fragment, useId, useState, type MouseEvent } from 'react';
import { flushSync } from 'react-dom';
import s from './work-desk.module.css';

export type DeskItem = {
    film: string;
    waiting: boolean;
    duration: string;
    title: string;
    preview: string;
    result: readonly [outcome: string, progress: string];
    stepLabel: string;
    step: string;
};

type Props = {
    labels: { waiting: string; done: string; film: string };
    items: readonly DeskItem[];
};

/** The hero's three rays. On this page orange always means that a person is needed. */
function Rays() {
    return (
        <svg className={s.rays} viewBox="-54 -54 98 68" fill="none" stroke="currentColor" strokeWidth="11" strokeLinecap="round" aria-hidden="true">
            <path d="M-25 4-47-7M-1-17-14-42M31-27l4-20" />
        </svg>
    );
}

export function WorkDeskList({ labels, items }: Props) {
    const id = useId();
    const [active, setActive] = useState(items[0].film);
    const [touched, setTouched] = useState(false);

    function open(event: MouseEvent<HTMLButtonElement>, film: string) {
        const row = event.currentTarget;
        const top = row.getBoundingClientRect().top;
        flushSync(() => {
            setActive(film);
            setTouched(true);
        });
        // On phones the previous detail closes above the row. Keep the row under the finger.
        const shift = row.getBoundingClientRect().top - top;
        if (shift) window.scrollBy({ top: shift, behavior: 'instant' });
    }

    return (
        <div className={s.desk} role="group" aria-labelledby="control-title" data-work-desk="" data-touched={touched || undefined}>
            {[true, false].map(waiting => {
                const group = items.filter(item => item.waiting === waiting);
                return (
                    <Fragment key={String(waiting)}>
                        <h3 className={s.group} data-waiting={waiting || undefined}>
                            {waiting ? <Rays /> : <Check size={18} strokeWidth={2} aria-hidden="true" />}
                            {waiting ? labels.waiting : labels.done}
                        </h3>
                        {group.map(item => {
                            const isActive = item.film === active;
                            return (
                                <Fragment key={item.film}>
                                    <button
                                        type="button"
                                        className={s.row}
                                        aria-pressed={isActive}
                                        aria-controls={`${id}-${item.film}`}
                                        onClick={event => open(event, item.film)}
                                    >
                                        <svg className={s.thumb} aria-hidden="true" focusable="false"><use href={`#desk-object-${item.film}`} /></svg>
                                        <span className={s.rowTitle}>{item.title}</span>
                                        <span className={s.rowResult}><span>{item.result[0]}</span> <span>{item.result[1]}</span></span>
                                    </button>
                                    <div className={s.detail} id={`${id}-${item.film}`} data-active={isActive || undefined}>
                                        <div className={s.story}>
                                            <h4>{item.title}</h4>
                                            <p>{item.preview}</p>
                                            <a href="#examples" data-film={item.film} aria-label={`${labels.film}: ${item.title}`}>
                                                <Play size={16} fill="currentColor" strokeWidth={0} aria-hidden="true" />
                                                {labels.film}<span>{item.duration}</span>
                                            </a>
                                        </div>
                                        <svg className={s.object} aria-hidden="true" focusable="false"><use href={`#desk-object-${item.film}`} /></svg>
                                        <div className={s.step} data-waiting={waiting || undefined}>
                                            <strong>{waiting && <Rays />}{item.stepLabel}</strong>
                                            <p>{item.step}</p>
                                        </div>
                                    </div>
                                </Fragment>
                            );
                        })}
                    </Fragment>
                );
            })}
        </div>
    );
}
