'use client';

import useEmblaCarousel from 'embla-carousel-react';
import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from 'react';

const INTERVAL_MS = 6000;

function useSequence() {
    const [viewport, api] = useEmblaCarousel({
        loop: true,
        align: 'center',
        duration: 28,
        breakpoints: { '(prefers-reduced-motion: reduce)': { duration: 0 } },
    });
    const heading = useRef<HTMLHeadingElement>(null);
    const [active, setActive] = useState(0);
    const [playing, setPlaying] = useState(true);

    useEffect(() => {
        if (!api) return;
        // Embla selects the destination for swipes, arrows and playback alike.
        const select = () => setActive(api.selectedScrollSnap());
        select();
        api.on('select', select).on('reInit', select);
        return () => { api.off('select', select).off('reInit', select); };
    }, [api]);

    useEffect(() => {
        if (!api || !playing) return;
        // Keep the same clock when only the headline OR the examples fit on a phone.
        const visible = new Set<Element>();
        let timer: number | undefined;
        function sync() {
            const running = !document.hidden && (!observer || visible.size > 0);
            if (running && timer === undefined) {
                timer = window.setInterval(() => api?.scrollNext(), INTERVAL_MS);
            } else if (!running) {
                window.clearInterval(timer);
                timer = undefined;
            }
        }
        const observer = typeof IntersectionObserver === 'undefined' ? null : new IntersectionObserver(entries => {
            for (const entry of entries) {
                if (entry.isIntersecting) visible.add(entry.target);
                else visible.delete(entry.target);
            }
            sync();
        });
        if (heading.current) observer?.observe(heading.current);
        observer?.observe(api.rootNode());
        document.addEventListener('visibilitychange', sync);
        sync();
        return () => {
            window.clearInterval(timer);
            observer?.disconnect();
            document.removeEventListener('visibilitychange', sync);
        };
    }, [api, playing]);

    return { active, playing, setPlaying, heading, viewport, api };
}

const Sequence = createContext<ReturnType<typeof useSequence> | null>(null);

export function ExampleSequence({ children }: { children: ReactNode }) {
    const sequence = useSequence();
    return <Sequence.Provider value={sequence}>{children}</Sequence.Provider>;
}

export function useExampleSequence() {
    const sequence = useContext(Sequence);
    if (!sequence) throw new Error('Missing ExampleSequence');
    return sequence;
}
