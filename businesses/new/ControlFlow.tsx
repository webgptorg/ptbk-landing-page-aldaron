import { Landmark, Mail } from 'lucide-react';
import { automationCopy } from './automationCopy';
import type { SiteLocale } from './localization';
import s from './control-flow.module.css';

/** A payment without a matching invoice, followed by a request awaiting approval.
 * The text is HTML, so the diagram also works in reading order and with enlarged text. */
export function ControlFlow({ locale }: { locale: SiteLocale }) {
    const copy = automationCopy[locale].control;
    return (
        <ol className={s.flow} role="list">
            <li className={s.sources}>
                <span><Mail aria-hidden="true" />{copy.inbox}</span>
                <span><Landmark aria-hidden="true" />{copy.statement}</span>
            </li>
            <li className={s.match}>
                <svg viewBox="0 0 128 106" aria-hidden="true" fill="none">
                    <ellipse cx="63" cy="94" rx="49" ry="7" stroke="none" fill="var(--automation-rule)" />
                    <g transform="translate(22 23) skewY(-12)">
                        <rect x="-4" y="3" width="70" height="77" rx="5" fill="var(--automation-rule-strong)" />
                        <rect width="70" height="77" rx="5" fill="var(--ptbk-white)" />
                        <path d="M11 13h22" strokeWidth="5" />
                        <path d="M11 25h48M11 36h18m15 0h15M11 46h18M11 56h18" stroke="var(--automation-line)" strokeWidth="3" />
                        <rect x="38" y="42" width="24" height="14" rx="2" fill="var(--automation-surface-strong)" strokeDasharray="3 4" />
                    </g>
                    <path d="m93 74 18 16" strokeWidth="11" />
                    <path d="m94 73 17 15" stroke="var(--automation-line)" strokeWidth="3" />
                    <circle cx="77" cy="59" r="23" fill="var(--automation-rule-strong)" strokeWidth="3" />
                    <circle cx="77" cy="59" r="18" fill="var(--ptbk-white)" />
                    <rect x="65" y="52" width="24" height="14" rx="3" strokeWidth="2" strokeDasharray="3 4" />
                </svg>
                <strong>{copy.match}</strong>
            </li>
            <li className={s.approval}>
                <svg viewBox="0 0 128 106" aria-hidden="true" fill="none">
                    <ellipse cx="64" cy="94" rx="49" ry="7" stroke="none" fill="var(--automation-rule)" />
                    <g transform="translate(16 8) skewY(9)">
                        <path d="M0 30 39 2Q43-1 47 2L86 30v46H0Z" fill="var(--automation-line)" />
                        <rect x="10" y="8" width="66" height="58" rx="4" fill="var(--ptbk-white)" />
                        <path d="M21 21h18" strokeWidth="4" />
                        <path d="M21 31h42M21 40h29" strokeWidth="3" stroke="var(--automation-line)" />
                        <path d="M0 30 43 58 86 30v42q0 4-4 4H4q-4 0-4-4Z" fill="var(--automation-rule-strong)" />
                        <path d="m2 75 37-24q4-3 8 0l37 24Z" fill="var(--automation-surface-strong)" />
                    </g>
                    <circle cx="95" cy="41" r="20" fill="var(--ptbk-blue)" />
                    <path d="m86 41 6 6 12-13" stroke="var(--ptbk-white)" strokeWidth="4" />
                    <path d="m95 12 1-7m12 11 5-7m4 15 7-3" stroke="var(--automation-person)" strokeWidth="3" />
                </svg>
                <strong>{copy.approval}</strong>
            </li>
        </ol>
    );
}
