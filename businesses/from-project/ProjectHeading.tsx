import { useEffect, useState } from 'react';
import { ActivityText } from '@/businesses/new/ActivityText';
import type { ProjectLanguage } from '@/lib/from-project/model';
import { nextProjectExample, projectExamples } from './projectExamples';
import s from './fromProject.module.css';

export function ProjectHeading({ language, paused, prefix, intro }: {
    language: ProjectLanguage;
    paused: boolean;
    prefix: string;
    intro: string;
}) {
    const [used, setUsed] = useState([0]);
    const current = used[used.length - 1];
    useEffect(() => {
        if (paused) return;
        const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
        const tick = window.setInterval(() => {
            if (!motion.matches && !document.hidden) {
                const random = Math.random();
                setUsed(previous => nextProjectExample(previous, () => random));
            }
        }, 6000);
        return () => clearInterval(tick);
    }, [paused]);

    return (
        <h1 aria-label={prefix + ' ' + projectExamples[0][language] + ', ' + intro}
            data-animated={used.length > 1} className={s.claim}>
            <span className={s.firstLine} aria-hidden="true">
                <span>{prefix}</span>{' '}
                <span key={current} className={s.phrase} data-hero-motion={current % 2 ? 'assemble' : 'scan'}>
                    <ActivityText word={projectExamples[current][language] + ','} motion={current % 2 ? 'assemble' : 'scan'} guides={false}/>
                </span>
            </span>
            <span className={s.secondLine} aria-hidden="true">{intro}</span>
        </h1>
    );
}
