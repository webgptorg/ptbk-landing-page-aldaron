import { ArrowRight, Check, Copy, Terminal } from 'lucide-react';
import Link from 'next/link';
import { useState } from 'react';
import { useCopyTextToClipboard } from '@/hooks/useCopyTextToClipboard';
import { useSiteLocale } from '../LocaleProvider';
import s from './coder.module.css';

const COMMANDS = 'npm install --global ptbk\nptbk init';

/** Briefs for the initial project description. They do not grant publication or deployment authority. */
const BRIEFS = [
    {
        title: { cs: 'Specifikace', en: 'Specs' },
        cs: 'Porovnávej kód se specifikací. Když najdeš rozpor, přidej regresní test, oprav chybu a spusť testy. Při nejasnostech se zeptej. Nic nepublikuj ani nenasazuj.',
        en: 'Check the code against the specs. For each gap, add a regression test, fix the bug and run the tests. Ask if anything is unclear. Do not publish or deploy.',
    },
    {
        title: { cs: 'Testy', en: 'Tests' },
        cs: 'Ke každé opravě doplň chybějící regresní test. Ověř, že před opravou selže a po ní projde. Nic nepublikuj ani nenasazuj.',
        en: 'Add missing regression tests for bug fixes. Verify that each test fails before the fix and passes afterwards. Do not publish or deploy.',
    },
    {
        title: { cs: 'Dokumentace', en: 'Docs' },
        cs: 'Po každé změně veřejného API vyzkoušej příklady v README. Zastaralé ukázky oprav a znovu spusť. Nic nepublikuj ani nenasazuj.',
        en: 'Whenever the public API changes, run the README examples. Update outdated examples and run them again. Do not publish or deploy.',
    },
] as const;

function CopyAction({ value, label }: { value: string; label: string }) {
    const { locale } = useSiteLocale();
    const { copyStatus, copyText } = useCopyTextToClipboard();
    const cs = locale === 'cs';
    const Icon = copyStatus === 'copied' ? Check : Copy;

    return (
        <button type="button" className={s.copy} onClick={() => void copyText(value)} aria-live="polite">
            <Icon size={15} aria-hidden="true" />
            {copyStatus === 'failed'
                ? cs
                    ? 'Označte text ručně'
                    : 'Select the text manually'
                : copyStatus === 'copied'
                  ? cs
                      ? 'Zkopírováno'
                      : 'Copied'
                  : label}
        </button>
    );
}

export function QuickStart() {
    const { locale, path } = useSiteLocale();
    const [selected, select] = useState(0);
    const cs = locale === 'cs';

    return (
        <section className={s.start} aria-labelledby="start">
            <div className={s.setup}>
                <h2 id="start">{cs ? 'Začněte v repozitáři' : 'Start in your repo'}</h2>
                <p>
                    {cs
                        ? 'V kořeni projektu spusťte tyto příkazy. V průvodci vyberte aktuální složku, vložte zadání a připojte třeba Codex nebo Claude Code.'
                        : 'Run these commands in the project root. In the wizard, choose the current folder, paste your brief and connect a tool like Codex or Claude Code.'}
                </p>
                <div className={s.commands}>
                    <div>
                        <Terminal size={18} aria-hidden="true" />
                        <CopyAction value={COMMANDS} label={cs ? 'Kopírovat příkazy' : 'Copy commands'} />
                    </div>
                    <pre>
                        <code>{COMMANDS}</code>
                    </pre>
                </div>
                <Link className={s.link} href={path('open-source')}>
                    {cs ? 'Další možnosti instalace' : 'More installation options'}
                    <ArrowRight size={16} aria-hidden="true" />
                </Link>
            </div>
            <div className={s.brief}>
                <h3>{cs ? 'Co má agent hlídat?' : 'What should your agent check?'}</h3>
                <div className={s.choices} role="group" aria-label={cs ? 'První zadání' : 'First brief'}>
                    {BRIEFS.map(({ title }, index) => (
                        <button
                            key={title.en}
                            type="button"
                            aria-pressed={selected === index}
                            onClick={() => select(index)}
                        >
                            {title[locale]}
                        </button>
                    ))}
                </div>
                <p aria-live="polite">{BRIEFS[selected][locale]}</p>
                <CopyAction
                    key={selected}
                    value={BRIEFS[selected][locale]}
                    label={cs ? 'Kopírovat zadání' : 'Copy brief'}
                />
            </div>
            <details className={s.operation}>
                <summary>{cs ? 'Nastavení testů a ovládání' : 'Test settings and controls'}</summary>
                <p>
                    {cs ? (
                        <>
                            Pro první běh nechte automatickou synchronizaci vypnutou. V <code>ptbk.json</code> nastavte{' '}
                            <code>execution.check</code> na příkaz pro testy, třeba <code>npm test</code>. Stav zjistíte
                            přes <code>ptbk status</code>, práci pozastavíte přes <code>ptbk pause</code>.
                        </>
                    ) : (
                        <>
                            Leave automatic sync off for your first run. In <code>ptbk.json</code>, set{' '}
                            <code>execution.check</code> to your test command, such as <code>npm test</code>. Check
                            progress with <code>ptbk status</code> or pause work with <code>ptbk pause</code>.
                        </>
                    )}
                </p>
            </details>
        </section>
    );
}
