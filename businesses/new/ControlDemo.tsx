'use client';

import { Check, Clock3 } from 'lucide-react';
import { useId, useState } from 'react';
import { automationCopy } from './automationCopy';
import type { SiteLocale } from './localization';
import s from './control-demo.module.css';

type Mode = 'auto' | 'ask';
type Status = 'done' | 'waiting' | 'queued';

/** The run stops at the first step which still needs a person. Everything after it waits. */
export function getStepStatuses(modes: readonly Mode[], approved: readonly boolean[]): Status[] {
    const stop = modes.findIndex((mode, index) => mode === 'ask' && !approved[index]);
    return modes.map((_, index) => stop === -1 || index < stop ? 'done' : index === stop ? 'waiting' : 'queued');
}

/** A local illustration of approval rules, using the receipts from the accounting example. Calls no service. */
export function ControlDemo({ locale }: { locale: SiteLocale }) {
    const copy = automationCopy[locale].control.demo;
    const id = useId();
    const [modes, setModes] = useState<Mode[]>(['auto', 'auto', 'ask']);
    const [approved, setApproved] = useState([false, false, false]);
    const statuses = getStepStatuses(modes, approved);
    const complete = statuses.every(status => status === 'done');

    function setStep(index: number, mode: Mode) {
        setModes(modes.map((value, i) => i === index ? mode : value));
        // Asking again means a new decision, not the one given earlier.
        setApproved(approved.map((value, i) => i === index ? false : value));
    }

    return (
        <div className={s.demo} role="group" aria-labelledby={`${id}-title`} data-control-demo="">
            <div className={s.head}>
                <h3 id={`${id}-title`}>{copy.title}</h3>
                <span>{copy.label}</span>
            </div>
            <ol className={s.steps}>
                {copy.steps.map(([name, result], index) => {
                    const status = statuses[index];
                    return (
                        <li key={name} data-status={status}>
                            <span className={s.marker} aria-hidden="true">
                                {status === 'done' && <Check size={16} strokeWidth={2.5} />}
                                {status === 'waiting' && <Clock3 size={16} strokeWidth={2} />}
                            </span>
                            <div className={s.step}>
                                <strong id={`${id}-${index}`}>{name}</strong>
                                <span>{status === 'done' ? result : copy[status]}</span>
                            </div>
                            <div className={s.modes} role="radiogroup" aria-labelledby={`${id}-${index}`}>
                                {(['auto', 'ask'] as const).map(mode => (
                                    <label key={mode}>
                                        <input type="radio" name={`${id}-mode-${index}`} value={mode}
                                            checked={modes[index] === mode} onChange={() => setStep(index, mode)} />
                                        <span>{copy[mode]}</span>
                                    </label>
                                ))}
                            </div>
                        </li>
                    );
                })}
            </ol>
            <div className={s.foot} data-complete={complete || undefined}>
                <p role="status">{complete ? copy.complete : copy.paused}</p>
                {/* Stays mounted so keyboard focus survives the last approval. */}
                <button type="button" aria-disabled={complete} onClick={() => {
                    if (!complete) setApproved(approved.map((value, i) => value || statuses[i] === 'waiting'));
                }}>
                    {complete ? copy.approved : copy.approve}
                </button>
            </div>
        </div>
    );
}
