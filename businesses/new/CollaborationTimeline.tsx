import { automationCopy } from './automationCopy';
import type { SiteLocale } from './localization';
import s from './automation.module.css';

/** A single localized answer shared by the homepage FAQ and the full FAQ. */
export function CollaborationTimeline({ locale }: { locale: SiteLocale }) {
    const copy = automationCopy[locale];
    return (
        <div className={s.collaborationAnswer}>
            <ol className={s.collaborationSteps}>
                {copy.collaboration.steps.map((step, index) => (
                    <li key={step.title}>
                        <div className={s.stageMarker} aria-hidden="true">{index + 1}</div>
                        <h3>{step.title}</h3>
                        <p className={s.stageTerm}>{step.term}</p>
                        <p>{step.body}</p>
                    </li>
                ))}
            </ol>
            <p className={s.collaborationNote}>{copy.collaboration.note}</p>
        </div>
    );
}
