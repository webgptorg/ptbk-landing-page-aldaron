'use client';

import { useEffect, useRef, useState } from 'react';
import { ActivityText } from './ActivityText';
import { headlines } from './automationHeadlines';
import type { SiteLocale } from './localization';
import s from './rotating-headline.module.css';

const motions = ['assemble', 'ledger', 'plan', 'transcribe'] as const;
const FADE_MS = 180;

export function RotatingHeadline({ locale }: { locale: SiteLocale }) {
    const root = useRef<HTMLHeadingElement>(null);
    const [index, setIndex] = useState(0);
    const [fading, setFading] = useState(false);
    const variants = headlines[locale];
    const [firstLine, qualifier, accent] = variants[index];

    useEffect(() => {
        const element = root.current;
        if (!element || !window.matchMedia) return;
        const reduce = window.matchMedia('(prefers-reduced-motion: reduce)');
        let visible = true;
        let hovering = false;
        let current = 0;
        let timer: number | undefined;
        setIndex(0);

        // Resume with a full reading interval instead of catching up on skipped phrases.
        function synchronize() {
            window.clearTimeout(timer);
            setFading(false);
            element?.toggleAttribute('data-paused', !visible || document.visibilityState === 'hidden');
            if (reduce.matches) {
                current = 0;
                setIndex(0);
                return;
            }
            if (!visible || hovering || document.visibilityState === 'hidden') return;
            timer = window.setTimeout(() => {
                setFading(true);
                timer = window.setTimeout(() => {
                    current = (current + 1) % variants.length;
                    setIndex(current);
                    synchronize();
                }, FADE_MS);
            }, (current === 0 ? 6200 : 5000) - FADE_MS);
        }

        function onPointer(event: PointerEvent) {
            if (event.pointerType !== 'mouse') return;
            hovering = event.type === 'pointerenter';
            synchronize();
        }
        const observer = typeof IntersectionObserver === 'undefined' ? null : new IntersectionObserver(entries => {
            const next = entries[entries.length - 1].isIntersecting;
            if (next === visible) return;
            visible = next;
            synchronize();
        });
        observer?.observe(element);
        element.addEventListener('pointerenter', onPointer);
        element.addEventListener('pointerleave', onPointer);
        reduce.addEventListener('change', synchronize);
        document.addEventListener('visibilitychange', synchronize);
        synchronize();
        return () => {
            window.clearTimeout(timer);
            observer?.disconnect();
            element.removeEventListener('pointerenter', onPointer);
            element.removeEventListener('pointerleave', onPointer);
            reduce.removeEventListener('change', synchronize);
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
