'use client';

import { useEffect, useRef, useState } from 'react';
import { ActivityText } from './ActivityText';
import { headlines } from './automationHeadlines';
import type { SiteLocale } from './localization';
import s from './rotating-headline.module.css';

const motions = ['assemble', 'ledger', 'plan', 'transcribe'] as const;
const PHRASE_MS = 5000;
const FADE_MS = 180;

export function RotatingHeadline({ locale }: { locale: SiteLocale }) {
    const root = useRef<HTMLHeadingElement>(null);
    const [index, setIndex] = useState(0);
    const [fading, setFading] = useState(false);
    const variants = headlines[locale];
    const [firstLine, qualifier, accent] = variants[index];

    useEffect(() => {
        const element = root.current;
        if (!element) return;
        let visible = true;
        let timer: number | undefined;
        setIndex(0);

        // Only pause when the heading is out of sight. CSS handles reduced motion
        // so the same phrases remain available without moving the letters.
        function synchronize() {
            window.clearTimeout(timer);
            setFading(false);
            const paused = !visible || document.visibilityState === 'hidden';
            element?.toggleAttribute('data-paused', paused);
            if (paused) return;
            timer = window.setTimeout(() => {
                setFading(true);
                timer = window.setTimeout(() => {
                    setIndex(current => (current + 1) % variants.length);
                    synchronize();
                }, FADE_MS);
            }, PHRASE_MS - FADE_MS);
        }

        const observer = typeof IntersectionObserver === 'undefined' ? null : new IntersectionObserver(entries => {
            const next = entries[entries.length - 1].isIntersecting;
            if (next === visible) return;
            visible = next;
            synchronize();
        });
        observer?.observe(element);
        document.addEventListener('visibilitychange', synchronize);
        synchronize();
        return () => {
            window.clearTimeout(timer);
            observer?.disconnect();
            document.removeEventListener('visibilitychange', synchronize);
        };
    }, [variants]);

    // Keep the original accessible name and a single visible phrase, including during SSR.
    return (
        <h1 id="automation-title" ref={root} className={s.headline} data-animated="true" aria-label={variants[0].filter(Boolean).join(' ')}>
            <span className={s.line} aria-hidden="true">{firstLine}</span>{' '}
            <span className={s.line} aria-hidden="true" data-fading={fading}>
                {qualifier && <>{qualifier}{' '}</>}
                <span key={accent} className={s.accent} data-hero-motion={motions[index]}>
                    <ActivityText word={accent} motion={motions[index]} guides={false} />
                </span>
            </span>
        </h1>
    );
}
