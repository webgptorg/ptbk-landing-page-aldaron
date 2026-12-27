import { ArrowUpRight, FileCode2, GitCommitHorizontal, Github, Search, Wrench, FlaskConical } from 'lucide-react';
import { useState } from 'react';
import { ENGINE_REPOSITORY } from '../commercialTerms';
import { useSiteLocale } from '../LocaleProvider';
import s from './coder.module.css';

/** Keep each explanation attached to the exact version reviewed, even if the files move. */
const AUDIT = 'e9c4ae787825888fd5cfb2665267af092a4334be';
const FIX = 'd54340f4c3b31aebc3d4a695f1da1bd9c86afe9f';
const STEPS = [
    {
        icon: Search,
        title: { cs: 'Nález', en: 'Finding' },
        heading: { cs: 'Stejná délka, jiný API klíč', en: 'Same length, different API key' },
        detail: {
            cs: 'Při kontrole vlastního kódu našel Promptbook chybu. Když měl nový klíč stejnou délku jako původní, engine použil starý výsledek kontroly připojení.',
            en: 'Promptbook found a bug in its own code. When the replacement key was the same length, the engine reused the result of the previous connection check.',
        },
        commit: AUDIT,
        source: 'other/specification-audit-2026-10-26.md#L19-L29',
        file: 'specification-audit-2026-10-26.md',
    },
    {
        icon: Wrench,
        title: { cs: 'Oprava', en: 'Fix' },
        heading: { cs: 'Nová kontrola připojení', en: 'A fresh connection check' },
        detail: {
            cs: 'Agent Developer upravil kód tak, aby změnu poznal podle otisku klíče. Engine teď znovu ověří připojení i bez restartu.',
            en: 'The Developer agent changed the check to use a fingerprint of the key. Work already in progress keeps its original connection settings.',
        },
        commit: FIX,
        source: 'src/engine/harnesses.ts#L181-L189',
        file: 'src/engine/harnesses.ts',
    },
    {
        icon: FlaskConical,
        title: { cs: 'Test', en: 'Test' },
        heading: { cs: 'Dva případy v jednom testu', en: 'A test for both cases' },
        detail: {
            cs: 'Regresní test vymění klíč za běhu. Ověří, že další úloha dostane nový klíč a rozpracovaná úloha dál používá původní.',
            en: 'The regression test swaps keys while the engine is running. It checks that new work gets the new key and the active task keeps the original.',
        },
        commit: FIX,
        source: 'test/harness-refresh.test.mjs#L33-L41',
        file: 'test/harness-refresh.test.mjs',
    },
] as const;

/** The sample keys come from the regression fixture. Code is excerpted for small screens. */
function ExampleCode({ step }: { step: number }) {
    const { locale } = useSiteLocale();
    const length = locale === 'cs' ? '16 znaků' : '16 chars';
    if (step === 0) {
        return (
            <>
                <span className={s.removed}>
                    − KEY=credential-<b>first</b>
                    <small>{length}</small>
                </span>
                <span className={s.added}>
                    + KEY=credential-<b>other</b>
                    <small>{length}</small>
                </span>
            </>
        );
    }
    if (step === 1) {
        return (
            <>
                <span className={s.removed}>
                    − this.<b>fingerprint</b>(tool)
                </span>
                <span className={s.added}>
                    + this.<b>inspectionFingerprint</b>(tool)
                </span>
            </>
        );
    }
    return (
        <>
            <span>
                <i>await</i> rotate(<b>'credential-other'</b>);
            </span>
            <span>
                <i>await</i> pool.refresh();
            </span>
        </>
    );
}

/** An interactive reading of a real fix. Nothing on the visitor's machine is executed. */
export function MaintenanceExample() {
    const { locale } = useSiteLocale();
    const [selected, select] = useState(0);
    const step = STEPS[selected];

    return (
        <section
            className={s.example}
            aria-label={locale === 'cs' ? 'Oprava v repozitáři Promptbooku' : 'A fix in the Promptbook repository'}
        >
            <div className={s.repo}>
                <span>
                    <Github size={18} aria-hidden="true" />
                    webgptorg<span className={s.slash}>/</span>
                    <strong>promptbook</strong>
                </span>
                <a href={`${ENGINE_REPOSITORY}/commit/${step.commit}`}>
                    <GitCommitHorizontal size={17} aria-hidden="true" />
                    {step.commit.slice(0, 7)}
                    <ArrowUpRight size={14} aria-hidden="true" />
                </a>
            </div>
            <div className={s.steps} role="group" aria-label={locale === 'cs' ? 'Fáze opravy' : 'Stages of the fix'}>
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
                <a className={s.source} href={`${ENGINE_REPOSITORY}/blob/${step.commit}/${step.source}`}>
                    <FileCode2 size={16} aria-hidden="true" />
                    <span>{step.file}</span>
                    <ArrowUpRight size={14} aria-hidden="true" />
                </a>
            </div>
        </section>
    );
}
