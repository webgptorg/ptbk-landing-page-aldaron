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
            <path d="M17 15 44 7 67 15v22c0 12-10 22-23 27C29 59 17 49 17 37Z" fill="#acc8eb"/>
            <path d="M22 18 44 11 67 18v19c0 10-9 19-23 25C31 56 22 47 22 37Z" fill="white"/>
            <path d="M32 29h25M32 39h25M32 49h17" stroke="#9ebbe3" strokeWidth="2.7"/>
            <circle cx="40" cy="29" r="3.7" fill="#426ba4"/><circle cx="50" cy="39" r="3.7" fill="#426ba4"/>
            <circle cx="64" cy="50" r="12" fill="#17386c" stroke="white" strokeWidth="2.5"/>
            <path d="m59 50 4 4 7-8" stroke="white" strokeWidth="2.5"/>
        </>}
    </svg>;
}
