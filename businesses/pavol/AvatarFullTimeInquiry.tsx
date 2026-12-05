'use client';

import { useEffect, useRef, useState, type FormEvent } from 'react';
import { PersonalDataConsentNote } from '@/components/legal/PersonalDataConsentNote';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import type { SupportedHomepageLanguage } from '@/lib/homepage-language';
import { AVATAR_FULL_TIME_INQUIRY_ID } from '@/lib/pavol-avatar/presentation';
import { subscribeToWaitlist } from '@/lib/subscription/subscribeToWaitlist';

export function AvatarFullTimeInquiry({ language }: { readonly language: SupportedHomepageLanguage }) {
    const cs = language === 'cs';
    const [ready, setReady] = useState(false);
    const [status, setStatus] = useState<'idle' | 'sending' | 'sent' | 'error'>('idle');
    const pending = useRef(false);
    const confirmation = useRef<HTMLParagraphElement>(null);

    useEffect(() => setReady(true), []);
    useEffect(() => {
        if (status === 'sent') confirmation.current?.focus();
    }, [status]);

    async function submit(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        if (pending.current) return;

        const formData = new FormData(event.currentTarget);
        const email = String(formData.get('email') ?? '').trim();
        if (!email) return;
        const phone = String(formData.get('phone') ?? '').trim();
        const description = String(formData.get('description') ?? '').trim();

        pending.current = true;
        setStatus('sending');
        try {
            await subscribeToWaitlist({
                language,
                email,
                phone,
                placeName: 'PavolPersonalPage-' + language,
                note: [
                    'Language: ' + language,
                    'Selected inquiry: ' + AVATAR_FULL_TIME_INQUIRY_ID,
                    ...(description ? ['Message:', description] : []),
                ].join('\n'),
            });
            setStatus('sent');
        } catch {
            setStatus('error');
        } finally {
            pending.current = false;
        }
    }

    if (status === 'sent') {
        return <p className="pavol-contact-form" ref={confirmation} role="status" tabIndex={-1}>
            {cs ? 'Díky, poptávka je odeslaná. Ozvu se na váš e-mail.' : 'Thanks, your enquiry was sent. I’ll reply by email.'}
        </p>;
    }

    return (
        <form className="pavol-contact-form" method="post" onSubmit={submit} aria-busy={status === 'sending'}>
            <noscript><p>{cs ? 'Pro odeslání poptávky zapněte JavaScript.' : 'Enable JavaScript to send your enquiry.'}</p></noscript>
            <fieldset className="min-w-0 space-y-4" disabled={!ready || status === 'sending'}>
                <div>
                    <label className="text-sm font-semibold" htmlFor="full-time-email">{cs ? 'E-mail' : 'Email'}</label>
                    <Input className="mt-2 h-12 bg-white text-base" id="full-time-email" name="email" type="email" autoComplete="email" required />
                </div>
                <div>
                    <label className="text-sm font-semibold" htmlFor="full-time-phone">{cs ? 'Telefon (nepovinné)' : 'Phone (optional)'}</label>
                    <Input className="mt-2 h-12 bg-white text-base" id="full-time-phone" name="phone" type="tel" autoComplete="tel" />
                </div>
                <div>
                    <label className="text-sm font-semibold" htmlFor="full-time-description">{cs ? 'Popis úkolu (nepovinné)' : 'Task description (optional)'}</label>
                    <Textarea className="mt-2 min-h-[110px] resize-y bg-white text-base" id="full-time-description" name="description" rows={4} />
                </div>
                {status === 'error' && <p role="alert" className="rounded-lg bg-red-50 px-4 py-3 text-sm text-red-700">
                    {cs ? 'Poptávku se nepodařilo odeslat. Údaje zůstaly ve formuláři, zkuste to znovu.' : 'Your enquiry could not be sent. Your details are still here. Please try again.'}
                </p>}
                <Button className="pavol-primary-button h-12 w-full rounded-full" type="submit">
                    {status === 'sending' ? (cs ? 'Odesílám…' : 'Sending…') : (cs ? 'Odeslat poptávku' : 'Send enquiry')}
                </Button>
                <PersonalDataConsentNote language={language} className="text-slate-500" linkClassName="text-[var(--pavol-accent)]" />
            </fieldset>
        </form>
    );
}
