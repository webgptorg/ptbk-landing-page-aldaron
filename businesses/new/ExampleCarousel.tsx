'use client';

import { ArrowLeft, ArrowRight, ChevronDown, ListVideo } from 'lucide-react';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { scenes } from './automationHeadlines';
import { ExampleRail } from './ExampleRail';
import { ExampleFilm } from './ExampleFilm';
import { useExampleSequence } from './ExampleSequence';
import type { SiteLocale } from './localization';
import s from './automation.module.css';
import v from './showcase.module.css';

type Slide = {
    kind: string;
    title: string;
    preview: string;
    card: ReactNode;
    detail: ReactNode;
};

export function ExampleCarousel({ locale, slides, detailLabel }: {
    locale: SiteLocale;
    slides: Slide[];
    detailLabel: string;
}) {
    const cs = locale === 'cs';
    const root = useRef<HTMLElement>(null);
    const start = useRef<{ x: number; y: number } | null>(null);
    const dragged = useRef(false);
    const { select, active } = useExampleSequence();
    const [automatic, setAutomatic] = useState(true);
    const [muted, setMuted] = useState(true);
    const { film, seconds } = scenes[active];
    const count = slides.length;
    const stop = () => setAutomatic(false);

    useEffect(() => {
        const previous = root.current?.querySelector<HTMLDetailsElement>('details[hidden][open]');
        if (previous) previous.open = false;
    }, [active]);

    function choose(index: number) {
        stop();
        select(index);
    }

    return (
        <section
            className={s.wrap + ' ' + v.examples}
            id="examples" ref={root}
            aria-label={cs ? 'Ukázky využití Promptbooku' : 'Promptbook examples'}
            aria-roledescription={cs ? 'karusel' : 'carousel'}
            onKeyDown={event => {
                if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
                if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
                const target = event.target as HTMLElement;
                if (document.fullscreenElement || target.closest('select, input, video')) return;
                event.preventDefault();
                if (target.closest('summary, [data-film]')) {
                    root.current?.querySelector<HTMLButtonElement>('[data-move="next"]')?.focus({ preventScroll: true });
                }
                choose(active + (event.key === 'ArrowLeft' ? -1 : 1));
            }}
            onPointerDown={event => {
                dragged.current = false;
                if (document.fullscreenElement || !event.isPrimary || event.button !== 0 || (event.target as Element).closest('summary, input, select, a, button:not([aria-hidden])')) return;
                start.current = { x: event.clientX, y: event.clientY };
            }}
            onPointerCancel={() => { start.current = null; }}
            onPointerUp={event => {
                const from = start.current;
                start.current = null;
                if (!from) return;
                const dx = event.clientX - from.x;
                if (Math.abs(dx) < Math.max(45, 1.6 * Math.abs(event.clientY - from.y))) return;
                dragged.current = true;
                choose(active + (dx > 0 ? -1 : 1));
            }}
            onClickCapture={event => {
                if (dragged.current && event.detail) {
                    dragged.current = false;
                    event.stopPropagation();
                    event.preventDefault();
                }
            }}
            onFocus={stop}
        >
            <div className={v.switcher}>
                <label className={v.picker}>
                    <ListVideo aria-hidden="true" size={22} />
                    {cs ? 'Všechny ukázky' : 'All examples'}
                    <ChevronDown aria-hidden="true" size={16} />
                    <select aria-label={cs ? 'Vybrat ukázku' : 'Choose an example'} value={active}
                        onChange={event => choose(Number(event.target.value))}>
                        {slides.map(({ kind, title }, index) => (
                            <option key={kind} value={index}>{title} · {scenes[index].seconds} s</option>
                        ))}
                    </select>
                </label>
                <div className={v.arrows}>
                    <button type="button" data-move="previous" aria-controls="example-slides"
                        aria-label={cs ? 'Předchozí příklad' : 'Previous example'} onClick={() => choose(active - 1)}>
                        <ArrowLeft size={20} aria-hidden="true" />
                    </button>
                    <span aria-hidden="true">{active + 1} / {count}</span>
                    <button type="button" data-move="next" aria-controls="example-slides"
                        aria-label={cs ? 'Další příklad' : 'Next example'} onClick={() => choose(active + 1)}>
                        <ArrowRight size={20} aria-hidden="true" />
                    </button>
                </div>
            </div>
            <ExampleFilm key={film} film={film} seconds={seconds} locale={locale} title={slides[active].title}
                muted={muted} setMuted={setMuted} autoAdvance={automatic} stopSequence={stop} advance={() => select(active + 1)} />
            <div id="example-slides" className={v.text} aria-live={automatic ? 'off' : 'polite'} aria-atomic="true">
                {slides.map(({ kind, title, preview, card }, index) => (
                    <div key={kind} aria-hidden={active !== index} hidden={active !== index}
                        role="group" aria-label={cs ? `${index + 1} z ${count}` : `${index + 1} of ${count}`}
                        data-example={kind}>
                        <h2>{title}</h2>
                        <p>{preview}</p>
                        {card}
                    </div>
                ))}
            </div>
            {slides.map(({ kind, detail }, index) => (
                <details className={v.detail} key={kind} name="automation-examples" data-detail={kind} hidden={active !== index}
                    onToggle={event => { if (event.currentTarget.open) stop(); }}>
                    <summary>{detailLabel}<ChevronDown size={18} aria-hidden="true" /></summary>
                    {detail}
                </details>
            ))}
            <ExampleRail titles={slides.map(({ title }) => title)} active={active} choose={choose}
                label={cs ? 'Přehled ukázek' : 'Example overview'} />
        </section>
    );
}
