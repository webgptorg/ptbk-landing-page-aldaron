/** Original mini-illustrations matching the Promptbook mascot's isometric blue palette. */
export function AutomationFeatureIcon({ feature }: { feature: 'tools' | 'hosting' | 'control' }) {
    return <svg viewBox="0 0 88 72" fill="none" stroke="#365d94" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">
        <ellipse cx="44" cy="61" rx="38" ry="8" fill="#eaf1fc" stroke="none"/>
        {feature === 'tools' && <>
            <path d="m9 15 39-5 5 5v34L14 54l-5-5Z" fill="#adc8ee"/>
            <rect x="14" y="15" width="39" height="39" rx="4" fill="white"/>
            <path d="M14 24h39" stroke="#9ebbe3"/><circle cx="20" cy="20" r="1" fill="#365d94"/><circle cx="24" cy="20" r="1" fill="#9ebbe3" stroke="none"/>
            <path d="M20 31h12M20 37h24M20 43h19" stroke="#83a9e0" strokeWidth="2.5"/>
            <rect x="42" y="34" width="32" height="27" rx="4" fill="#edf4ff"/>
            <path d="M42 42h32M48 48h8M48 54h18" stroke="#83a9e0" strokeWidth="2.5"/>
            <path d="M53 22h12q7 0 7 7v4" stroke="#17386c" strokeWidth="2.5"/><path d="m66 28 6 6 6-6" stroke="#17386c" strokeWidth="2.5"/>
        </>}
        {feature === 'hosting' && <>
            <path d="m12 25 32-14 32 14-32 15Z" fill="#e9f1ff"/>
            <path d="m12 25 32 15v20L12 45Z" fill="#c6dafa"/>
            <path d="m44 40 32-15v20L44 60Z" fill="#426ba4"/>
            <path d="m12 35 32 15 32-15" stroke="#365d94"/>
            <path d="m20 34 15 7M20 44l15 7" stroke="#fff" strokeWidth="2.4"/>
            <path d="m50 44 17-8M50 54l17-8" stroke="#aec8ee" strokeWidth="2"/>
            <path d="m34 17 10-5 10 5-10 5Z" fill="#fff"/><path d="m34 17 10 5v12l-10-5Z" fill="#dce8f9"/><path d="m44 22 10-5v12l-10 5Z" fill="#17386c"/>
        </>}
        {feature === 'control' && <>
            <path d="m12 30 32-16 32 16-32 16Z" fill="#e9f1ff"/>
            <path d="m12 30 32 16v14L12 44Z" fill="#c6dafa"/>
            <path d="m44 46 32-16v14L44 60Z" fill="#426ba4"/>
            <path d="M44 4 65 12V26Q65 43 44 53L40 51 24 12Z" fill="#94b7e5"/>
            <path d="M40 4 61 12V25Q61 41 40 51Q19 41 19 25V12Z" fill="white"/>
            <path d="M40 9 56 15V25Q56 38 40 46Q24 38 24 25V15Z" fill="#eaf1fc" stroke="#9ebbe3"/>
            <path d="m31 26 6 6 12-13" stroke="#17386c" strokeWidth="3.3"/>
            <path d="m68 13 4-3M71 19l5-1M64 8l2-5" stroke="#f39131" strokeWidth="2"/>
        </>}
    </svg>;
}
