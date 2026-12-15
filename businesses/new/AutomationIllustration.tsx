'use client';

import { useId } from 'react';
import { PromptbookRobot } from './PromptbookRobot';
import s from './automation.module.css';

/** One pass from incoming mail to a checked document, with the original interactive mascot. */
export function AutomationIllustration() {
    const grid = useId();
    const route = 'M80 139v13q0 6 8 9l126 54q10 4 20 0l126-54q8-3 8-9v-13';

    return (
        <div className={s.illustration} aria-hidden="true">
            <svg viewBox="0 0 448 244" fill="none" strokeLinecap="round" strokeLinejoin="round" focusable="false">
                <defs>
                    <pattern id={grid} width="40" height="18" patternUnits="userSpaceOnUse">
                        <path d="M0 0 40 18M0 18 40 0" stroke="#dae6f6" strokeWidth=".7" />
                        <circle cx="20" cy="9" r="1.25" fill="#b9ccea" />
                    </pattern>
                </defs>
                <ellipse className={s.ground} cx="224" cy="154" rx="224" ry="90" fill={`url(#${grid})`} />
                <path d="m34 144 87 37 10-5-86-36ZM326 174l10 4 73-31-10-4Z" fill="#b3c9eb" opacity=".45" />
                <path d={route} stroke="#7296c9" strokeWidth="2" strokeDasharray="2 6" />
                <path className={s.signal} d={route} stroke="#2464bd" strokeWidth="3" pathLength="100" />
                <path d="M144 178l5 9-10 2M299 185l10-2-5 9" stroke="#426ba4" strokeWidth="2" />
                <g stroke="#365d94" strokeWidth="1.5">
                    <g transform="matrix(.94 .4 0 1 32 40)">
                        <path d="m0 40 43-34q5-4 10 0l43 34v50q0 5-5 5H5q-5 0-5-5Z" fill="#83a9e0" />
                        <rect x="11" y="12" width="74" height="68" rx="4" fill="white" />
                        <path d="M23 27h25" stroke="#254b86" strokeWidth="4" />
                        <path d="M23 37h49M23 46h37" stroke="#b1c9eb" strokeWidth="3" />
                        <path d="M0 40 48 73 96 40v51q0 5-5 5H5q-5 0-5-5Z" fill="#c6dafa" />
                        <path d="m2 94 40-30q6-5 12 0l40 30q-1 2-4 2H6q-3 0-4-2Z" fill="#e5efff" />
                        <path d="m96 40 5-3v53l-5 4Z" fill="#426ba4" />
                    </g>
                    <g transform="matrix(.94 -.4 0 1 334 65)">
                        <rect x="-7" y="-4" width="77" height="104" rx="5" fill="#aec8ee" />
                        <rect width="77" height="104" rx="5" fill="white" />
                        <path d="M13 18h36" strokeWidth="5" stroke="#254b86" />
                        {[36, 54, 72].map(y => (
                            <g key={y} transform={`translate(13 ${y})`}>
                                <rect y="-5" width="10" height="10" rx="2" fill="#edf4ff" stroke="#acc3e3" />
                                <path d="m2-1 3 3 7-8" strokeWidth="2" />
                                <path d="M20 0h29" stroke="#b1c9eb" strokeWidth="3" />
                            </g>
                        ))}
                    </g>
                </g>
                <circle cx="111" cy="86" r="8" fill="#ed9548" stroke="white" strokeWidth="3" />
                <g transform="translate(397 134)">
                    <circle r="22" fill="#17386c" stroke="white" strokeWidth="3" />
                    <path className={s.check} d="m-9 0 6 6 12-13" stroke="white" strokeWidth="3.5" pathLength="1" />
                </g>
            </svg>
            <PromptbookRobot turnBothWays />
        </div>
    );
}
