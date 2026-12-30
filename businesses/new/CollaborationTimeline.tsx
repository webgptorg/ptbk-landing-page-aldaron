import { ChevronDown } from 'lucide-react';
import { DiscoveryButton } from './DiscoveryCall';
import { automationCopy } from './automationCopy';
import type { SiteLocale } from './localization';
import './homepage-tokens.css';
import s from './automation.module.css';

/** Shared by the visible homepage timeline and the expanded answer on the FAQ page. */
export function CollaborationTimeline({ locale, compact = false }: { locale: SiteLocale; compact?: boolean }) {
    const copy = automationCopy[locale];
    return (
        <div className={s.collaborationAnswer} data-theme="promptbook">
            <ol className={s.collaborationSteps}>
                {copy.collaboration.steps.map((step, index) => (
                    <li key={step.title}>
                        <div className={s.stageMarker} aria-hidden="true">{index + 1}</div>
                        <h3>
                            {compact && index === 0
                                ? <DiscoveryButton className={s.startCall} label={step.title} describedBy="call-duration" />
                                : step.title}
                        </h3>
                        {'term' in step && <p className={s.stageTerm} id={compact ? 'call-duration' : undefined}>{step.term}</p>}
                        {!compact && <p>{step.body}</p>}
                    </li>
                ))}
            </ol>
            {compact ? (
                <details className={s.disclosure}>
                    <summary>{copy.collaboration.more}<ChevronDown size={18} aria-hidden="true" /></summary>
                    <ol className={s.stageDetails}>
                        {copy.collaboration.steps.map(step => <li key={step.title}>{step.body}</li>)}
                    </ol>
                    <p className={s.collaborationNote}>{copy.collaboration.note}</p>
                </details>
            ) : <p className={s.collaborationNote}>{copy.collaboration.note}</p>}
        </div>
    );
}
