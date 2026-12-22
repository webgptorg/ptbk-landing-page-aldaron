'use client';

import { ArrowLeft, ArrowRight, ChevronDown, Pause, Play } from 'lucide-react';
import { useEffect, useRef, type ReactNode } from 'react';
import { useExampleSequence } from './ExampleSequence';
import type { SiteLocale } from './localization';
import s from './automation.module.css';

type Slide = {
    kind: string;
    title: string;
    preview: string;
    card: ReactNode;
    detail: ReactNode;
};

/** Keep the example diagrams server-rendered. Only the switcher needs client state. */
export function ExampleCarousel({ locale, slides, detailLabel }: {
    locale: SiteLocale;
    slides: Slide[];
    detailLabel: string;
}) {
    const cs = locale === 'cs';
    const root = useRef<HTMLElement>(null);
    const { viewport, api, active, playing, setPlaying } = useExampleSequence();
    const count = slides.length;

    useEffect(() => {
        const previous = root.current?.querySelector<HTMLDetailsElement>('details[hidden][open]');
        if (previous) previous.open = false;
    }, [active]);

    function closeDetail() {
        const detail = root.current?.querySelector<HTMLDetailsElement>('details[open]');
        if (detail) detail.open = false;
    }

    function move(delta: number) {
        setPlaying(false);
        if (delta < 0) api?.scrollPrev();
        else api?.scrollNext();
    }

    return (
        <section
            className={s.examples}
            id="examples"
            ref={root}
            aria-label={cs ? 'Příklady využití' : 'Use cases'}
            aria-roledescription={cs ? 'karusel' : 'carousel'}
            onKeyDown={event => {
                if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
                if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
                event.preventDefault();
                // When a summary is replaced, leave focus on a visible control.
                if (event.target instanceof HTMLElement && event.target.closest('summary')) {
                    root.current?.querySelector<HTMLButtonElement>('[data-move="next"]')?.focus({ preventScroll: true });
                }
                move(event.key === 'ArrowLeft' ? -1 : 1);
            }}
            onPointerDownCapture={event => {
                if (!(event.target as Element).closest('[data-playback]')) setPlaying(false);
            }}
            onClick={event => {
                if (!(event.target as Element).closest('[data-playback]')) setPlaying(false);
            }}
            onFocus={event => {
                if (!event.target.closest('[data-playback]')) setPlaying(false);
            }}
        >
            <div
                id="example-slides"
                className={s.slides}
                aria-live={playing ? 'off' : 'polite'}
                ref={viewport}
            >
                <div className={s.track}>
                    {slides.map(({ kind, title, preview, card }, index) => (
                        <div className={s.showcase} key={kind} aria-hidden={active !== index}
                            role="group" aria-label={cs ? `${index + 1} z ${count}` : `${index + 1} of ${count}`}
                            data-example={kind}>
                            <div><h2>{title}</h2><p>{preview}</p></div>
                            {card}
                        </div>
                    ))}
                </div>
            </div>
            <div className={s.slideControls}>
                <button type="button" data-playback=""
                    aria-label={playing
                        ? (cs ? 'Pozastavit střídání příkladů' : 'Pause examples')
                        : (cs ? 'Spustit střídání příkladů' : 'Play examples')}
                    onClick={() => { closeDetail(); setPlaying(!playing); }}>
                    {playing ? <Pause size={16} aria-hidden="true" /> : <Play size={16} aria-hidden="true" />}
                </button>
                <button type="button" data-move="previous" aria-controls="example-slides"
                    aria-label={cs ? 'Předchozí příklad' : 'Previous example'} onClick={() => move(-1)}>
                    <ArrowLeft size={20} aria-hidden="true" />
                </button>
                <span aria-hidden="true">{active + 1} / {count}</span>
                <button type="button" data-move="next" aria-controls="example-slides"
                    aria-label={cs ? 'Další příklad' : 'Next example'} onClick={() => move(1)}>
                    <ArrowRight size={20} aria-hidden="true" />
                </button>
            </div>
            {slides.map(({ kind, detail }, index) => (
                <details className={s.featuredExample} key={kind} name="automation-examples" data-detail={kind} hidden={active !== index}
                    onToggle={event => { if (event.currentTarget.open) setPlaying(false); }}>
                    <summary>{detailLabel}<ChevronDown size={18} aria-hidden="true" /></summary>
                    {detail}
                </details>
            ))}
        </section>
    );
}
