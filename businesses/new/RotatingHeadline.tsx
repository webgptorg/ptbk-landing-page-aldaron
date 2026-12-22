'use client';

import { ActivityText } from './ActivityText';
import { scenes } from './automationHeadlines';
import { useExampleSequence } from './ExampleSequence';
import type { SiteLocale } from './localization';
import s from './rotating-headline.module.css';

export function RotatingHeadline({ locale }: { locale: SiteLocale }) {
    const { heading, active } = useExampleSequence();
    const scene = scenes[active];
    const [firstLine, qualifier, accent] = scene[locale];

    return (
        <h1 id="automation-title" ref={heading} className={s.headline} data-animated="true"
            data-topic={scene.kind} aria-label={scenes[0][locale].filter(Boolean).join(' ')}>
            <span className={s.line} aria-hidden="true">{firstLine}</span>{' '}
            <span className={s.line} aria-hidden="true">
                {qualifier && <>{qualifier}{' '}</>}
                <span key={scene.kind} className={s.accent} data-hero-motion={scene.motion}>
                    <ActivityText word={accent} motion={scene.motion} guides={false} />
                </span>
            </span>
        </h1>
    );
}
