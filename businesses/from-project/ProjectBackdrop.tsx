import s from './fromProject.module.css';

/** Fine curves at the edges of the page keep the type and the input in a quiet area. */
export function ProjectBackdrop() {
    return (
        <svg className={s.backdrop} viewBox="0 0 1440 760" preserveAspectRatio="none" aria-hidden="true" focusable="false">
            <defs>
                <linearGradient id="project-wave" x1="0%" x2="100%" y1="0%" y2="0%">
                    <stop stopColor="#609bff" stopOpacity=".55" />
                    <stop offset=".18" stopColor="#76c8ff" stopOpacity=".25" />
                    <stop offset=".48" stopColor="#539aff" stopOpacity=".025" />
                    <stop offset=".8" stopColor="#5894ff" stopOpacity=".24" />
                    <stop offset="1" stopColor="#8cdcff" stopOpacity=".56" />
                </linearGradient>
            </defs>
            <g stroke="url(#project-wave)" fill="none" strokeWidth=".8">
                {Array.from({ length: 28 }, (_, i) =>
                    <path key={i} d={`M-40 ${295 + i * 8} C278 ${594 - i * 4} 322 ${415 + i * 8} 700 ${520 + i * 3} S1225 ${575 - i * 13} 1480 ${288 + i * 9}`} />
                )}
            </g>
            <g fill="#c1e2ff">
                {[[69,402],[166,476],[288,494],[1218,467],[1330,359],[1387,330]].map(([x,y]) =>
                    <circle key={x} cx={x} cy={y} r="1.7" />
                )}
            </g>
        </svg>
    );
}
