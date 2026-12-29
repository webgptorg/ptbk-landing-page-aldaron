'use client';

import { useEffect, useRef } from 'react';
import { scenes } from './automationHeadlines';
import s from './example-rail.module.css';

/** All films at a glance. Small stills only: the active film stays the single video that loads. */
export function ExampleRail({ titles, active, label, choose }: {
    titles: readonly string[];
    active: number;
    label: string;
    choose: (index: number) => void;
}) {
    const rail = useRef<HTMLDivElement>(null);

    useEffect(() => {
        const list = rail.current;
        const item = list?.querySelector<HTMLButtonElement>('[aria-current]');
        if (!list || !item) return;
        // Arrow keys move the selection, so focus follows it within the strip.
        if (list.contains(document.activeElement)) item.focus({ preventScroll: true });
        // Scroll the strip itself. scrollIntoView would also move the page under the reader.
        const left = item.offsetLeft - (list.clientWidth - item.offsetWidth) / 2;
        const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
        list.scrollTo?.({ left, behavior: calm ? 'auto' : 'smooth' });
    }, [active]);

    return (
        <div className={s.rail} ref={rail} role="group" aria-label={label}>
            {scenes.map(({ kind, film }, index) => (
                <button type="button" key={kind} data-rail={kind} aria-controls="example-slides"
                    aria-current={index === active ? 'true' : undefined} tabIndex={index === active ? 0 : -1}
                    onClick={() => choose(index)}>
                    {/* eslint-disable-next-line @next/next/no-img-element -- prepared 336px stills, image optimization is off */}
                    <img src={`/showcase/v1/thumbs/${film}.webp`} width={336} height={189} alt="" loading="lazy" decoding="async" draggable={false} />
                    <span>{titles[index]}</span>
                </button>
            ))}
        </div>
    );
}
