import {
    ArrowUpRight,
    FileCode2,
    GitCommitHorizontal,
    Github,
    TriangleAlert,
    Wrench,
    FlaskConical,
} from 'lucide-react';
import { useState } from 'react';
import { ENGINE_REPOSITORY } from '../commercialTerms';
import { useSiteLocale } from '../LocaleProvider';
import s from './coder.module.css';

/** This commit contains the agent's incident notes, the recovery logic and the regression cases. */
const FIX = '70b259b22969385bef8374fdc702433e99768cfe';
const STEPS = [
    {
        icon: TriangleAlert,
        title: { cs: 'Chyba', en: 'Bug' },
        heading: { cs: 'Zkusit vydání znovu?', en: 'Is it safe to retry?' },
        detail: {
            cs: 'Balíček už byl na npm. GitHub vrátil chybu, ale vydání přesto mohlo vzniknout.',
            en: 'The package was on npm. GitHub returned a 500, but it might have created the release.',
        },
        source: 'tasks/2026-10-27-1945-restore-and-verify-the-ptbk-publishing-workflow.book#L11-L15',
        link: { cs: 'Záznam úkolu v .book', en: 'View the .book task' },
    },
    {
        icon: Wrench,
        title: { cs: 'Oprava', en: 'Fix' },
        heading: { cs: 'Nejdřív ověřit stav', en: 'Check before retrying' },
        detail: {
            cs: 'Agent Developer přidal kontrolu. Skript to zkusí znovu, jen když GitHub potvrdí, že vydání chybí.',
            en: 'The Developer agent added a check. The script retries only if GitHub confirms the release is missing.',
        },
        source: 'scripts/ensure-github-release.mjs#L26-L41',
        link: { cs: 'Oprava ve skriptu', en: 'View the fix' },
    },
    {
        icon: FlaskConical,
        title: { cs: 'Test', en: 'Test' },
        heading: { cs: 'Ztracená odpověď', en: 'A lost response' },
        detail: {
            cs: 'Test ověřuje, že po ztrátě odpovědi skript najde vydání i jeho soubory a podruhé ho nevytvoří.',
            en: 'The test drops the response. The script finds the release and its files without a second create call.',
        },
        source: 'test/github-release.test.mjs#L57-L64',
        link: { cs: 'Regresní test', en: 'View the regression test' },
    },
] as const;

/** Abbreviated command, recovery code and call sequence from the linked test. */
function ExampleCode({ step }: { step: number }) {
    if (step === 0) {
        return (
            <>
                <span>
                    <b>$</b> gh release create v0.119.0-36
                </span>
                <span className={s.error}>HTTP 500 Internal Server Error</span>
            </>
        );
    }
    if (step === 1) {
        return (
            <>
                <span>
                    release = <i>await</i> readRelease(gh, tag);
                </span>
                <span>
                    <i>if</i> (release) <i>return</i> release;
                </span>
            </>
        );
    }
    return (
        <>
            <span>
                gh release <b>view → create → view</b>
            </span>
            <span className={s.pass}>✓ create × 1</span>
        </>
    );
}

export function MaintenanceExample() {
    const { locale } = useSiteLocale();
    const [selected, select] = useState(0);
    const step = STEPS[selected];
    const cs = locale === 'cs';

    return (
        <section
            className={s.example}
            aria-label={cs ? 'Oprava v repozitáři Promptbooku' : 'A fix in the Promptbook repository'}
        >
            <div className={s.repo}>
                <span>
                    <Github size={18} aria-hidden="true" />
                    webgptorg<span className={s.slash}>/</span>
                    <strong>promptbook</strong>
                </span>
                <a href={`${ENGINE_REPOSITORY}/commit/${FIX}`}>
                    <GitCommitHorizontal size={17} aria-hidden="true" />
                    {FIX.slice(0, 7)}
                    <ArrowUpRight size={14} aria-hidden="true" />
                </a>
            </div>
            <div className={s.steps} role="group" aria-label={cs ? 'Fáze opravy' : 'Stages of the fix'}>
                {STEPS.map(({ icon: Icon, title }, index) => (
                    <button
                        key={title.en}
                        type="button"
                        aria-pressed={selected === index}
                        onClick={() => select(index)}
                    >
                        <Icon size={16} aria-hidden="true" />
                        {title[locale]}
                    </button>
                ))}
            </div>
            <div className={s.stage} aria-live="polite" aria-atomic="true">
                <h2>{step.heading[locale]}</h2>
                <code className={s.code}>
                    <ExampleCode step={selected} />
                </code>
                <p>{step.detail[locale]}</p>
                <a className={s.source} href={`${ENGINE_REPOSITORY}/blob/${FIX}/${step.source}`}>
                    <FileCode2 size={16} aria-hidden="true" />
                    {step.link[locale]}
                    <ArrowUpRight size={14} aria-hidden="true" />
                </a>
            </div>
        </section>
    );
}
