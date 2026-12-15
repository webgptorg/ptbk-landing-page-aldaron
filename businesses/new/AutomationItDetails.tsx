'use client';

import { useEffect, useRef, type ReactNode } from 'react';
import { ChevronDown, Server } from 'lucide-react';
import s from './automation.module.css';

export function AutomationItDetails({ title, children }: { title: string; children: ReactNode }) {
    const content = useRef<HTMLDivElement>(null);

    useEffect(() => {
        function revealTarget() {
            const target = content.current;
            const details = target?.closest('details');
            // On reload, browsers may restore the scroll position without reopening the disclosure.
            if (target && details && !details.open && window.location.hash === '#it') {
                details.open = true;
                target.scrollIntoView({ behavior: 'instant' });
            }
        }

        revealTarget();
        window.addEventListener('hashchange', revealTarget);
        return () => window.removeEventListener('hashchange', revealTarget);
    }, []);

    return (
        <details className={`${s.example} ${s.technical}`}>
            <summary>
                <Server size={20} strokeWidth={1.7} aria-hidden="true" />
                {title}
                <ChevronDown size={20} aria-hidden="true" />
            </summary>
            <div id="it" ref={content} tabIndex={-1} className={s.itContent}>{children}</div>
        </details>
    );
}
