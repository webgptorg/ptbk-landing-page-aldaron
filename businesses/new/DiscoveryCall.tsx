'use client';

import * as Dialog from '@radix-ui/react-dialog';
import { ArrowLeft, ArrowRight, Check, ChevronRight, X } from 'lucide-react';
import Link from 'next/link';
import { useEffect, useRef, useState, type FormEvent, type ReactNode } from 'react';
import { isEmailAddressValid } from '@/lib/isEmailAddressValid';
import { getPersonalDataConsentNote } from '@/lib/legal/personalDataConsentNotes';
import { PROMPTBOOK_BRAND_STYLE } from '@/lib/promptbook-brand';
import { subscribeToWaitlist } from '@/lib/subscription/subscribeToWaitlist';
import { useSiteLocale } from './LocaleProvider';
import type { automationCopy } from './automationCopy';
import type { SiteLocale } from './localization';
import { promptbookBody, promptbookHeading } from './typography';
import s from './discovery-call.module.css';

type Copy = (typeof automationCopy)[SiteLocale]['form'];
type Agenda = Copy['options'][number] | 'advice';

type DiscoveryButtonProps = {
    label: string;
    className: string;
    describedBy?: string;
    subtitle?: string;
    spotlight?: boolean;
};

export function DiscoveryButton({ label, className, describedBy, subtitle, spotlight }: DiscoveryButtonProps) {
    return (
        <Dialog.Trigger
            className={className}
            aria-describedby={describedBy}
            onClick={event => event.currentTarget.focus({ preventScroll: true })}
            onPointerMove={spotlight ? event => {
                if (event.pointerType === 'touch') return;
                const button = event.currentTarget;
                const bounds = button.getBoundingClientRect();
                button.style.setProperty('--light-x', `${event.clientX - bounds.left}px`);
                button.style.setProperty('--light-y', `${event.clientY - bounds.top}px`);
            } : undefined}
        >
            {subtitle ? <span className={s.triggerCopy}><span>{label}</span><span className={s.triggerSubtitle}>{subtitle}</span></span> : label}<ArrowRight size={17} aria-hidden="true" />
        </Dialog.Trigger>
    );
}

/** Keep the draft until submission. Only ask about frequency for a specific task. */
export function DiscoveryCall({ children, copy }: { children: ReactNode; copy: Copy }) {
    const { locale, path } = useSiteLocale();
    const consent = getPersonalDataConsentNote(locale, 'formal');
    const [open, setOpen] = useState(false);
    const [step, setStep] = useState(0);
    const [agenda, setAgenda] = useState<Agenda>();
    const [frequency, setFrequency] = useState('');
    const [email, setEmail] = useState('');
    const [message, setMessage] = useState('');
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState('');
    const pending = useRef(false);
    const opener = useRef<HTMLElement | null>(null);
    const overlay = useRef<HTMLDivElement>(null);
    const heading = useRef<HTMLHeadingElement>(null);
    const panel = useRef<HTMLDivElement>(null);
    const emailField = useRef<HTMLInputElement>(null);
    const done = step === 3;
    const advice = agenda === 'advice';
    const choice = advice ? copy.advice : agenda;
    const shortPath = advice && step === 2;
    const currentStep = shortPath ? 2 : step + 1;
    const totalSteps = shortPath ? 2 : 3;
    const stepLabel = locale === 'cs' ? `Krok ${currentStep} ze ${totalSteps}` : `Step ${currentStep} of ${totalSteps}`;

    function changeOpen(next: boolean) {
        if (next) {
            opener.current = document.activeElement instanceof HTMLElement ? document.activeElement : null;
            if (done) {
                setStep(0);
                setAgenda(undefined);
                setFrequency('');
                setEmail('');
                setMessage('');
            }
        }
        setOpen(next);
    }

    useEffect(() => {
        if (!open) return;
        if (overlay.current) overlay.current.scrollTop = 0;
        if (panel.current) panel.current.scrollTop = 0;
        heading.current?.focus({ preventScroll: true });
    }, [step, open]);

    function chooseAgenda(answer: Agenda) {
        if (answer !== agenda) setFrequency('');
        setAgenda(answer);
        setStep(answer === 'advice' ? 2 : 1);
    }

    function option(label: string, selected: boolean, onClick: () => void) {
        const Icon = selected ? Check : ChevronRight;
        return <button type="button" key={label} aria-pressed={selected} onClick={onClick}>
            {label}<Icon size={18} aria-hidden="true" />
        </button>;
    }

    async function submit(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        if (pending.current || step !== 2 || !choice) return;
        if (!isEmailAddressValid(email.trim())) {
            setError(copy.invalidEmail);
            emailField.current?.focus();
            return;
        }
        pending.current = true;
        setBusy(true);
        setError('');
        try {
            await subscribeToWaitlist({
                email: email.trim(),
                language: locale,
                placeName: 'new-website-contact',
                note: [copy.noteTopic, copy.agenda, choice.label, ...(advice ? [] : [copy.frequency, frequency]), message.trim()]
                    .filter(Boolean).join('\n'),
            });
            setStep(3);
        } catch {
            setError(copy.error);
        } finally {
            pending.current = false;
            setBusy(false);
        }
    }

    return (
        <Dialog.Root open={open} onOpenChange={changeOpen}>
            {children}
            <Dialog.Portal>
                <Dialog.Overlay ref={overlay} className={s.overlay}>
                    <Dialog.Content
                        ref={panel}
                        className={`${s.panel} ${promptbookHeading.variable} ${promptbookBody.variable}`}
                        style={PROMPTBOOK_BRAND_STYLE}
                        onOpenAutoFocus={event => {
                            event.preventDefault();
                            heading.current?.focus({ preventScroll: true });
                        }}
                        onCloseAutoFocus={event => {
                            event.preventDefault();
                            opener.current?.focus({ preventScroll: true });
                        }}
                    >
                        <Dialog.Close className={s.close} aria-label={copy.close}><X size={20} /></Dialog.Close>
                        {done ? <Check className={s.check} size={34} aria-hidden="true" /> : <>
                            <div className={s.progress} role="progressbar" aria-label={stepLabel}
                                aria-valuemin={0} aria-valuemax={totalSteps} aria-valuenow={currentStep}>
                                <span style={{ width: `${currentStep * 100 / totalSteps}%` }} />
                            </div>
                            <div className={s.step}>{stepLabel}</div>
                        </>}
                        <Dialog.Title ref={heading} className={s.title} tabIndex={-1}>
                            {[copy.agenda, copy.frequency, copy.contact, copy.successTitle][step]}
                        </Dialog.Title>
                        <Dialog.Description className={s.description}>
                            {done ? copy.successDetails : step === 0 ? copy.description : advice ? copy.advice.description
                                : [choice?.label, frequency].slice(0, step).join(' · ')}
                        </Dialog.Description>
                        {step === 0 && <>
                            <div className={s.options}>
                                {copy.options.map(answer => option(answer.label, answer === agenda, () => chooseAgenda(answer)))}
                            </div>
                            <button type="button" className={s.advice} onClick={() => chooseAgenda('advice')}>
                                {copy.advice.label}<ArrowRight size={17} aria-hidden="true" />
                            </button>
                        </>}
                        {step === 1 && <div className={s.options}>
                            {copy.frequencies.map(answer => option(answer, answer === frequency, () => {
                                setFrequency(answer);
                                setStep(2);
                            }))}
                        </div>}
                        {step === 2 && <form className={s.form} onSubmit={submit} noValidate aria-busy={busy}>
                            <label>{copy.email}
                                <input name="email" type="email" ref={emailField} value={email} required autoComplete="email"
                                    maxLength={254} disabled={busy} aria-invalid={error === copy.invalidEmail}
                                    onChange={event => { setEmail(event.target.value); setError(''); }} />
                            </label>
                            <label>{copy.messageLabel}
                                <textarea name="message" rows={3} value={message} placeholder={choice?.placeholder}
                                    maxLength={2000} disabled={busy} onChange={event => setMessage(event.target.value)} />
                            </label>
                            <p className={s.privacy}>
                                {consent.prefix}<Link href={path('soukromi')} target="_blank" rel="noopener noreferrer">{consent.privacyPolicyLinkText}</Link>. {copy.purpose}
                            </p>
                            {error && <p className={s.error} role="alert">{error}</p>}
                            <button className={s.submit} type="submit" disabled={busy}>
                                {busy ? copy.submitting : copy.submitLabel}<ArrowRight size={17} aria-hidden="true" />
                            </button>
                        </form>}
                        {step > 0 && !done && <button className={s.back} type="button" disabled={busy}
                            onClick={() => { setError(''); setStep(shortPath ? 0 : step - 1); }}>
                            <ArrowLeft size={17} aria-hidden="true" />{copy.back}
                        </button>}
                    </Dialog.Content>
                </Dialog.Overlay>
            </Dialog.Portal>
        </Dialog.Root>
    );
}

