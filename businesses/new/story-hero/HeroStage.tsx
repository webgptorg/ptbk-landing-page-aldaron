'use client';

import { useEffect, useRef, useState, lazy, Suspense, type ReactNode } from 'react';
import type { SiteLocale } from '../localization';
import type { HeroStory } from './stories';
import { mountStoryHero } from './mountStoryHero';
import s from './storyHero.module.css';

const OriginalHero = lazy(() => import('./OriginalHero'));

export function HeroStage({
    locale,
    stories,
    children,
}: {
    locale: SiteLocale;
    stories: HeroStory[];
    children: ReactNode;
}) {
    const root = useRef<HTMLElement>(null);
    const [original, setOriginal] = useState(false);
    useEffect(() => {
        if (new URLSearchParams(location.search).get('illustration') === 'original') {
            setOriginal(true);
            return;
        }
        if (root.current) return mountStoryHero(root.current, stories, locale);
    }, [stories, locale]);
    const hero = (
        <section className={s.viewport} ref={root} aria-labelledby="automation-title">
            <div className={s.hero}>{children}</div>
        </section>
    );
    return original ? (
        <Suspense fallback={hero}>
            <OriginalHero locale={locale} />
        </Suspense>
    ) : (
        hero
    );
}
