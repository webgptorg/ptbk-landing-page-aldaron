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
        cs: 'Průběžně porovnávej specifikaci s kódem a testy. Začni jedním rozdílem, který umíš reprodukovat. Přidej regresní test, oprav příčinu a spusť kontroly projektu. Pokud je nejasné, jak se má produkt chovat, nejdřív se mě zeptej. Nic nepublikuj ani nenasazuj.',
        en: 'Keep comparing the specs with the code and tests. Start with one gap you can reproduce. Add a regression test, fix the cause and run the project checks. If the intended behavior is unclear, ask me first. Do not publish or deploy anything.',
    },
    {
        title: { cs: 'Testy', en: 'Tests' },
        cs: 'U každé nové opravy chyby zkontroluj, zda ji pokrývá regresní test. Pokud chybí, doplň ho a ověř, že před opravou selže a po ní projde. Neměň chování produktu. Napiš mi, co se nepodařilo ověřit. Nic nepublikuj ani nenasazuj.',
        en: 'Check each new bug fix for regression coverage. If a test is missing, add one and verify that it fails before the fix and passes afterwards. Keep product behavior unchanged. Tell me what you could not verify. Do not publish or deploy anything.',
    },
    {
        title: { cs: 'Dokumentace', en: 'Docs' },
        cs: 'Po změnách veřejného API zkontroluj příklady v README proti aktuálnímu kódu. Oprav zastaralé příklady a ověř je lokálně. Změny API nech na mně. Uveď, které ukázky se nepodařilo spustit. Nic nepublikuj ani nenasazuj.',
        en: 'Whenever the public API changes, check the README examples against the current code. Update stale examples and verify them locally. Leave API changes to me. Report any examples you could not run. Do not publish or deploy anything.',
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
                <h2 id="start">{cs ? 'Začněte ve svém repozitáři' : 'Start in your own repository'}</h2>
                <p>
                    {cs
                        ? 'Spusťte příkazy v kořeni repozitáře. Do průvodce vložte zadání, vyberte aktuální adresář a připojte třeba Codex nebo Claude Code. Pro první pokus nechte automatickou synchronizaci vypnutou.'
                        : 'Run these commands at the root of your repo. Paste your brief into the wizard, choose the current directory and connect a tool like Codex or Claude Code. Leave automatic sync off for your first run.'}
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
                    {cs ? 'Požadavky a další možnosti instalace' : 'Requirements and other installation options'}
                    <ArrowRight size={16} aria-hidden="true" />
                </Link>
            </div>
            <div className={s.brief}>
                <h3>{cs ? 'Co má agent hlídat?' : 'What should your agent look after?'}</h3>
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
            <p className={s.operation}>
                {cs ? (
                    <>
                        V <code>ptbk.json</code> nastavte <code>execution.check</code> na příkaz, který u Vás spouští
                        testy, například <code>npm test</code>. Engine po inicializaci běží na Vašem počítači nebo
                        serveru. Stav zobrazíte přes <code>ptbk status</code>, práci pozastavíte přes{' '}
                        <code>ptbk pause</code>.
                    </>
                ) : (
                    <>
                        In <code>ptbk.json</code>, set <code>execution.check</code> to your project’s test command, such
                        as <code>npm test</code>. After setup the engine runs on your computer or server. Check progress
                        with <code>ptbk status</code> or pause work with <code>ptbk pause</code>.
                    </>
                )}
            </p>
        </section>
    );
}
