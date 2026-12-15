'use client';

import { useEffect, useRef, type ReactNode } from 'react';
import { ChevronDown, Scale, Server } from 'lucide-react';
import s from './automation.module.css';

type Props = {
    id: 'it' | 'vs';
    title: string;
    points: readonly (readonly [string, string])[];
    children: ReactNode;
};

export function AutomationDetails({ id, title, points, children }: Props) {
    const content = useRef<HTMLDivElement>(null);
    const Icon = id === 'it' ? Server : Scale;

    useEffect(() => {
        function revealTarget() {
            const target = content.current;
            const details = target?.closest('details');
            // On reload, browsers may restore the scroll position without reopening the disclosure.
            if (target && details && !details.open && window.location.hash === `#${id}`) {
                details.open = true;
                target.scrollIntoView({ behavior: 'instant' });
            }
        }

        revealTarget();
        window.addEventListener('hashchange', revealTarget);
        return () => window.removeEventListener('hashchange', revealTarget);
    }, [id]);

    return (
        <details className={`${s.example} ${s.detail}`}>
            <summary>
                <Icon size={20} strokeWidth={1.7} aria-hidden="true" />
                {title}
                <ChevronDown size={20} aria-hidden="true" />
            </summary>
            <div id={id} ref={content} tabIndex={-1} className={s.detailContent}>
                <dl>
                    {points.map(([label, body]) => (
                        <div key={label}>
                            <dt>{label}</dt>
                            <dd>{body}</dd>
                        </div>
                    ))}
                </dl>
                {children}
            </div>
        </details>
    );
}
