'use client';

import { useEffect, useId, useState } from 'react';
import { PromptbookRobot } from './PromptbookRobot';
import s from './automation.module.css';

/** One pass from incoming mail to a checked document, with the original interactive mascot. */
function OriginalIllustration() {
    const grid = useId();
    const route = 'M80 139v13q0 6 8 9l126 54q10 4 20 0l126-54q8-3 8-9v-13';

    return (
        <div className={s.illustration} data-illustration="original" aria-hidden="true">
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

/** Four existing tools meet at the same assistant: no separate destination application. */
function ConnectedIllustration() {
    const grid = useId();
    const routes = ['M112 87Q170 92 224 197', 'M336 87Q278 92 224 197', 'M112 222Q174 219 224 197', 'M336 222Q274 219 224 197'];
    return <div className={s.illustration + ' ' + s.connectedIllustration} data-illustration="hub" aria-hidden="true">
        <svg viewBox="0 0 448 306" fill="none" strokeLinecap="round" strokeLinejoin="round" focusable="false">
            <defs>
                <pattern id={grid} width="40" height="18" patternUnits="userSpaceOnUse">
                    <path d="M0 0 40 18M0 18 40 0" stroke="#dae6f6" strokeWidth=".7"/>
                    <circle cx="20" cy="9" r="1.25" fill="#b9ccea"/>
                </pattern>
            </defs>
            <ellipse cx="224" cy="173" rx="211" ry="123" fill={'url(#' + grid + ')'} className={s.hubGround}/>
            {routes.map((route, index) => <g key={route}>
                <path d={route} stroke="#7296c9" strokeWidth="2" strokeDasharray="3 6"/>
                <path d={route} stroke="#2464bd" strokeWidth="3" pathLength="100" className={s.hubSignal} style={{animationDelay: (index * .48) + 's'}}/>
            </g>)}
            <g stroke="#365d94" strokeWidth="1.6">
                {/* Email */}
                <g transform="translate(22 27)">
                    <ellipse cx="54" cy="74" rx="51" ry="8" fill="#d0e0f5" stroke="none"/>
                    <path d="m2 32 46-26q5-3 10 0l44 26v43H2Z" fill="#83a9e0"/>
                    <rect x="14" y="6" width="73" height="58" rx="4" fill="white"/>
                    <path d="M25 19h27" stroke="#254b86" strokeWidth="3.5"/>
                    <path d="M25 30h49M25 40h35" stroke="#b1c9eb" strokeWidth="3"/>
                    <path d="m2 32 50 32 50-32v43H2Z" fill="#c6dafa"/>
                    <path d="m2 75 44-27q5-3 11 0l45 27Z" fill="#e5efff"/>
                    <circle cx="91" cy="13" r="7" fill="#ed9548" stroke="white" strokeWidth="2.5"/>
                </g>
                {/* Checklist */}
                <g transform="translate(334 19)">
                    <ellipse cx="42" cy="95" rx="43" ry="8" fill="#d0e0f5" stroke="none"/>
                    <rect x="-5" y="5" width="82" height="89" rx="5" fill="#aec8ee"/>
                    <rect x="0" y="0" width="82" height="89" rx="5" fill="white"/>
                    <path d="M12 16h37" stroke="#254b86" strokeWidth="4"/>
                    {[34, 52, 70].map(y => <g key={y} transform={'translate(12 ' + y + ')'}><rect y="-5" width="11" height="11" rx="2" fill="#edf4ff" stroke="#acc3e3"/><path d="m2 0 3 3 7-8" strokeWidth="2"/><path d="M23 0h31" stroke="#b1c9eb" strokeWidth="3"/></g>)}
                </g>
                {/* Internal business application */}
                <g transform="translate(15 189)">
                    <ellipse cx="57" cy="78" rx="54" ry="8" fill="#d0e0f5" stroke="none"/>
                    <rect x="3" y="5" width="108" height="70" rx="5" fill="#aac5eb"/>
                    <rect x="0" width="108" height="69" rx="5" fill="white"/>
                    <path d="M0 13h108" stroke="#9ebbe3"/>
                    <circle cx="8" cy="7" r="1.3" fill="#426ba4"/><circle cx="13" cy="7" r="1.3" fill="#9ebbe3" stroke="none"/>
                    <path d="M28 13v56" stroke="#9ebbe3"/><path d="M7 23h13M7 34h13M7 45h10" stroke="#83a9e0" strokeWidth="2.5"/>
                    <rect x="35" y="20" width="64" height="13" rx="2" fill="#e4edfc" stroke="none"/>
                    <path d="M35 41h64M35 52h64M35 61h64M61 35v30" stroke="#b1c9eb"/>
                    <path d="M40 26h13M40 46h13M67 46h24M67 57h18" stroke="#7296c9" strokeWidth="2.2"/>
                </g>
                {/* Shared files / invoices */}
                <g transform="translate(328 185)">
                    <ellipse cx="50" cy="86" rx="49" ry="8" fill="#d0e0f5" stroke="none"/>
                    <path d="M10 19h28l8 9h52v53H10Z" fill="#a5c1e8"/>
                    <path d="M21 7h43l13 13v55H21Z" fill="white"/>
                    <path d="M64 7v13h13" fill="#dce8f9"/>
                    <path d="M32 28h23M32 38h34M32 47h28" stroke="#83a9e0" strokeWidth="3"/>
                    <path d="M5 42h100L94 84H10Z" fill="#e1edfc"/>
                    <path d="M32 57h40" stroke="#a4bdde" strokeWidth="3"/>
                </g>
            </g>
        </svg>
        <PromptbookRobot turnBothWays idleLookAround />
    </div>;
}

/** Preview variant: keep the original illustration available without duplicating page content. */
export function AutomationIllustration() {
    const [original, setOriginal] = useState(false);
    useEffect(() => { setOriginal(new URLSearchParams(window.location.search).get('illustration') === 'original'); }, []);
    return original ? <OriginalIllustration /> : <ConnectedIllustration />;
}
