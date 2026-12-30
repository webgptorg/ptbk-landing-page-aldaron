'use client';

import { useEffect, useRef, useState, lazy, Suspense, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import type { SiteLocale } from '../localization';
import type { HeroStory } from './stories';
import { mountStoryHero } from './mountStoryHero';
import { useHomepageChatPreview } from './useHomepageChatPreview';
import s from './storyHero.module.css';

const HomepageAgentChat = lazy(() => import('./HomepageAgentChat'));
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
    const [chatMount, setChatMount] = useState<{ element: HTMLElement; header: HTMLElement } | null>(null);
    const preview = useHomepageChatPreview(locale, chatMount !== null);
    useEffect(() => {
        if (new URLSearchParams(location.search).get('illustration') === 'original') {
            setOriginal(true);
            return;
        }
        if (root.current) return mountStoryHero(root.current, stories, locale, setChatMount);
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
        <>
            {hero}
            {chatMount && createPortal(
                <Suspense fallback={<p role="status">{locale === 'cs' ? 'Načítám chat…' : 'Loading chat…'}</p>}>
                    <HomepageAgentChat locale={locale} header={chatMount.header} preview={preview} />
                </Suspense>,
                chatMount.element,
            )}
        </>
    );
}
