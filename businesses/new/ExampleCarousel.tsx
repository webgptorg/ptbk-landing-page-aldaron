'use client';

import { ArrowLeft, ArrowRight, ChevronDown, Pause, Play } from 'lucide-react';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import type { SiteLocale } from './localization';
import s from './automation.module.css';

type Slide = {
    kind: string;
    title: string;
    preview: string;
    card: ReactNode;
    detail: ReactNode;
};

const INTERVAL = 9000;

/** Keep the example diagrams server-rendered. Only the switcher needs client state. */
export function ExampleCarousel({ locale, slides, detailLabel }: {
    locale: SiteLocale;
    slides: Slide[];
    detailLabel: string;
}) {
    const cs = locale === 'cs';
    const root = useRef<HTMLElement>(null);
    const touch = useRef<{ x: number; y: number } | null>(null);
    const [active, setActive] = useState(0);
    const [inView, setInView] = useState(false);
    const [visible, setVisible] = useState(false);
    const [playing, setPlaying] = useState(false);
    const count = slides.length;

    useEffect(() => {
        const motion = window.matchMedia?.('(prefers-reduced-motion: reduce)');
        const preference = () => setPlaying(!motion?.matches);
        const visibility = () => setVisible(!document.hidden);
        preference();
        visibility();
        motion?.addEventListener?.('change', preference);
        document.addEventListener('visibilitychange', visibility);
        const observer = typeof IntersectionObserver === 'undefined' ? null : new IntersectionObserver(
            ([entry]) => setInView(entry.isIntersecting && entry.intersectionRatio >= 0.35),
            { threshold: [0, 0.35] },
        );
        if (observer && root.current) observer.observe(root.current);
        else setInView(true);
        return () => {
            observer?.disconnect();
            motion?.removeEventListener?.('change', preference);
            document.removeEventListener('visibilitychange', visibility);
        };
    }, []);

    useEffect(() => {
        if (!playing || !visible || !inView) return;
        const timer = window.setInterval(() => setActive(index => (index + 1) % count), INTERVAL);
        return () => window.clearInterval(timer);
    }, [playing, visible, inView, count]);

    function closeDetail() {
        const detail = root.current?.querySelector<HTMLDetailsElement>('details[open]');
        if (detail) detail.open = false;
    }

    function move(delta: number) {
        setPlaying(false);
        closeDetail();
        setActive(index => (index + delta + count) % count);
    }

    return (
        <section
            className={s.wrap + ' ' + s.examples}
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
                onTouchStart={event => {
                    const point = event.touches[0];
                    touch.current = event.touches.length === 1 ? { x: point.clientX, y: point.clientY } : null;
                }}
                onTouchCancel={() => { touch.current = null; }}
                onTouchEnd={event => {
                    if (!touch.current) return;
                    const point = event.changedTouches[0];
                    const dx = point.clientX - touch.current.x;
                    const dy = point.clientY - touch.current.y;
                    touch.current = null;
                    if (Math.abs(dx) >= 48 && Math.abs(dx) > Math.abs(dy) * 1.5) move(dx < 0 ? 1 : -1);
                }}
            >
                {slides.map(({ kind, title, preview, card }, index) => (
                    <div className={s.showcase} key={kind} aria-hidden={active !== index}
                        role="group" aria-label={cs ? `${index + 1} z ${count}` : `${index + 1} of ${count}`}
                        data-example={kind}>
                        <div><h2>{title}</h2><p>{preview}</p></div>
                        {card}
                    </div>
                ))}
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
                <details className={s.featuredExample} key={kind} name="automation-examples" hidden={active !== index}
                    onToggle={event => { if (event.currentTarget.open) setPlaying(false); }}>
                    <summary>{detailLabel}<ChevronDown size={18} aria-hidden="true" /></summary>
                    {detail}
                </details>
            ))}
        </section>
    );
}
