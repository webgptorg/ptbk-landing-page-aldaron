'use client';

import { useEffect, useId, useRef, useState } from 'react';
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

/** A mail tray with a closed envelope on its horizontal top plane. */
function IsometricMailInbox() {
    return <g data-mail-volume="inbox">
        {/* Solid inbox: top and the two visible side faces share the ground axes. */}
        <path d="M-46 -17 0 -43.56 46 -17 0 9.56Z" fill="#e9f1ff"/>
        <path d="M-46 -17 0 9.56V25.56L-46 -1Z" fill="#c6dafa"/>
        <path d="M0 9.56 46 -17V-1L0 25.56Z" fill="#7296c9"/>
        <path d="M-36 -17 0 -37.78 36 -17 0 3.78Z" fill="#a5c1e8"/>
        <path d="m-31 -5 16 9.24 0 4-16-9.24Z" fill="#f1f6ff" stroke="#83a9e0" strokeWidth="1.1"/>
        <path d="m7 17 26-15" stroke="#426ba4" strokeWidth="1.6"/>
        <g transform="translate(0 7)">
            {/* Two layers of correspondence, lying flat rather than a skewed upright plane. */}
            <path d="M-9.53 -53.5 42.44 -23.5 9.53 -4.5-42.44 -34.5Z" fill="#dce8f9"/>
            <path d="M-42.44 -34.5 9.53-4.5v5L-42.44-29.5Z" fill="#a5c1e8"/>
            <path d="M9.53-4.5 42.44-23.5v5L9.53 .5Z" fill="#7296c9"/>
            <g className={s.hubMailOnTray} data-hub-mail-on-tray>
            <path d="M-9.53 -60.5 42.44 -30.5 9.53 -11.5-42.44 -41.5Z" fill="#f1f6ff"/>
            <path d="M-42.44 -41.5 9.53-11.5v5L-42.44-36.5Z" fill="#c6dafa"/>
            <path d="M9.53-11.5 42.44-30.5v5L9.53-6.5Z" fill="#83a9e0"/>
            {/* The flap and seams are part of the envelope's horizontal surface. */}
            <path d="M-42.44-41.5 0-36 9.53-11.5 42.44-30.5 0-36" fill="#e4edfc"/>
            <path d="M-9.53-60.5 42.44-30.5-1.6-31.5Z" fill="#b5cdee"/>
            <ellipse cx="9.5" cy="-35.7" rx="5.9" ry="3.5" fill="#ed9548" stroke="white" strokeWidth="1.3"/>
            </g>
        </g>
    </g>;
}

/** Three isometric storage drawers and a database cylinder share the same 30° ground axes. */
function IsometricDataWarehouse() {
    return <g>
        {[0, -13, -26].map((y, index) => <g key={y} transform={`translate(0 ${y})`}>
            <path d="M-43 -9 0 -33.83 43 -9 0 15.83Z" fill="#e9f1ff" />
            <path d="M-43 -9 0 15.83V24.83L-43 0Z" fill="#c6dafa" />
            <path d="M0 15.83 43 -9V0L0 24.83Z" fill="#7296c9" />
            <path d="m-35 -1 18 10.39M6 17 20 8.92M24 6.61 34 .84" stroke="#426ba4" strokeWidth="1.6"/>
            <circle cx="-8" cy="15.2" r="1.8" fill={index === 2 ? '#ed9548' : '#17386c'} className={index === 2 ? s.hubWarehouseLight : undefined} stroke="none"/>
        </g>)}
        {/* A database sits on top of the storage array, not three loose blocks. */}
        <path d="M-23 -62v25c0 7.3 10.3 13.3 23 13.3S23-29.7 23-37v-25Z" fill="#c6dafa"/>
        <path d="M-23 -53.7c0 7.3 10.3 13.3 23 13.3s23-6 23-13.3M-23 -45.4c0 7.3 10.3 13.3 23 13.3s23-6 23-13.3" stroke="#7296c9"/>
        <path d="M0-48.7V-23.7c12.7 0 23-6 23-13.3v-25Z" fill="#7196cc" opacity=".22" stroke="none"/>
        <ellipse cy="-62" rx="23" ry="13.28" fill="#f1f6ff"/>
        <ellipse cy="-62" rx="15" ry="8.66" fill="#e4edfc" stroke="#a2bcdf" strokeWidth=".8"/>
    </g>;
}

/** All four systems are the same distance from the robot on the isometric ground plane. */
function ConnectedIllustration() {
    const grid = useId();
    const scene = useRef<HTMLDivElement>(null);
    const [running, setRunning] = useState(false);

    useEffect(() => {
        let visible = false;
        const update = () => setRunning(visible && !document.hidden);
        const observer = new IntersectionObserver(([entry]) => {
            visible = entry.isIntersecting;
            update();
        });
        if (scene.current) observer.observe(scene.current);
        document.addEventListener('visibilitychange', update);
        return () => {
            observer.disconnect();
            document.removeEventListener('visibilitychange', update);
        };
    }, []);
    const cx = 224;
    const cy = 188;
    const dx = 140;
    const dy = dx / Math.sqrt(3);
    const anchors = [[cx - dx, cy - dy], [cx + dx, cy - dy], [cx - dx, cy + dy], [cx + dx, cy + dy]];
    const routes = anchors.map(([x, y]) => `M${x} ${y} L${cx} ${cy}`);
    const face = 'matrix(.8660254 .5 0 1';
    return <div ref={scene} className={s.illustration + ' ' + s.connectedIllustration} data-illustration="hub" data-running={running} aria-hidden="true">
        <svg viewBox="0 0 448 306" fill="none" strokeLinecap="round" strokeLinejoin="round" focusable="false">
            <defs>
                <pattern id={grid} x={cx} y={cy} width="32" height={32 / Math.sqrt(3)} patternUnits="userSpaceOnUse">
                    <path d={`M0 0 32 ${32 / Math.sqrt(3)}M0 ${32 / Math.sqrt(3)} 32 0`} stroke="#dae6f6" strokeWidth=".7"/>
                    <circle cx="16" cy={16 / Math.sqrt(3)} r="1.15" fill="#b9ccea"/>
                </pattern>
            </defs>
            <ellipse cx={cx} cy={cy} rx="224" ry="138" fill={'url(#' + grid + ')'} className={s.hubGround}/>
            {routes.map((route, index) => <g key={route} data-hub-route={index}>
                <path d={route} stroke="#7296c9" strokeWidth="2" strokeDasharray="3 6"/>
                <path d={route} stroke="#2464bd" strokeWidth="3" pathLength="100" className={s.hubSignal} style={{animationDelay: (index * .48) + 's'}}/>
            </g>)}
            {anchors.map(([x, y], i) => <ellipse key={i} cx={x} cy={y + 3} rx="49" ry="9" fill="#d0e0f5" opacity=".72"/>)}
            <g stroke="#365d94" strokeWidth="1.5">
                {/* A volumetric mail tray with a flat envelope in the same isometric ground projection. */}
                <g transform={`translate(${anchors[0][0]} ${anchors[0][1]})`} data-hub-tool="mail">
                    <IsometricMailInbox />
                </g>
                <g transform={`translate(${anchors[1][0]} ${anchors[1][1]})`} data-hub-tool="checklist">
                    <g transform={`${face} -33.775 -95.5)`}>
                        <path d="M0 1 6-6h78v79l-6 7H0Z" fill="#aac5eb"/>
                        <rect width="78" height="80" rx="4" fill="white"/>
                        <path d="M12 14h35" stroke="#254b86" strokeWidth="4"/>
                        {[31, 48, 65].map((y, index) => <g key={y} transform={'translate(12 ' + y + ')'}>
                            <rect y="-5" width="10" height="10" rx="2" fill="#edf4ff" stroke="#acc3e3"/>
                            <path data-hub-check={index} className={s.hubCheck} d="m2 0 3 3 7-8" strokeWidth="2" pathLength="1"/>
                            <path d="M22 0h31" stroke="#b1c9eb" strokeWidth="3"/>
                        </g>)}
                    </g>
                </g>
                <g transform={`translate(${anchors[2][0]} ${anchors[2][1]})`} data-hub-tool="internal">
                    <g transform={`${face} -46.765 -92)`}>
                        <path d="M0 2 6-5h108v65l-6 7H0Z" fill="#a5c1e8"/>
                        <rect width="108" height="67" rx="4" fill="white"/>
                        <path d="M0 13h108" stroke="#9ebbe3"/>
                        <circle cx="8" cy="7" r="1.3" fill="#426ba4"/><circle cx="13" cy="7" r="1.3" fill="#9ebbe3" stroke="none"/>
                        <path d="M28 13v54" stroke="#9ebbe3"/><path d="M7 23h13M7 34h13M7 45h10" stroke="#83a9e0" strokeWidth="2.5"/>
                        <rect className={s.hubSystemRow} x="35" y="20" width="64" height="13" rx="2" fill="#e4edfc" stroke="none"/>
                        <path d="M35 41h64M35 51h64M35 60h64M61 35v29" stroke="#b1c9eb"/>
                        <path d="M40 26h13M40 46h13M67 46h24M67 56h18" stroke="#7296c9" strokeWidth="2.2"/>
                    </g>
                </g>
                {/* A data warehouse, with storage drawers and a database cylinder. */}
                <g transform={`translate(${anchors[3][0]} ${anchors[3][1]})`} data-hub-tool="warehouse">
                    <IsometricDataWarehouse />
                </g>
            </g>
            <g transform={`translate(${cx} ${cy})`}>
                <g className={s.hubWorker} data-hub-worker>
                    <g className={s.hubFacing}>
                        <PromptbookRobot turnBothWays placement={{ x: -57, y: -105, width: 114, height: 114 }} />
                        {/* The envelope is physically carried in the mascot's reaching hand. */}
                        <g className={s.hubParcel} data-hub-parcel transform="translate(-32 -29) rotate(12)">
                            <rect x="-15" y="-11" width="30" height="21" rx="2" fill="#f1f6ff" stroke="#365d94" strokeWidth="1.3"/>
                            <path d="m-14-10 14 12 14-12M-14 9-4 0M14 9 4 0" fill="#c6dafa" stroke="#7296c9" strokeWidth="1.2"/>
                        </g>
                    </g>
                </g>
            </g>
        </svg>
    </div>;
}

/** Preview variant: keep the original illustration available without duplicating page content. */
export function AutomationIllustration() {
    const [original, setOriginal] = useState(false);
    useEffect(() => { setOriginal(new URLSearchParams(window.location.search).get('illustration') === 'original'); }, []);
    return original ? <OriginalIllustration /> : <ConnectedIllustration />;
}

