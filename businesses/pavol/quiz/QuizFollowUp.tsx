'use client';

import { PersonalDataConsentNote } from '@/components/legal/PersonalDataConsentNote';
import { useState, type FormEvent } from 'react';

export function QuizFollowUp({ received, busy, onSubmit }: {
    received: boolean;
    busy: boolean;
    onSubmit: (fullname: string, email: string) => Promise<string | null>;
}) {
    const [error, setError] = useState<string | null>(null);

    async function submit(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        if (busy) return;
        const fields = new FormData(event.currentTarget);
        setError(null);
        setError(await onSubmit(String(fields.get('name') ?? ''), String(fields.get('email') ?? '')));
    }

    return (
        <section className="quiz-follow-up" aria-labelledby="follow-up-heading">
            <h2 id="follow-up-heading">Chceš, abych se ti ozval?</h2>
            {received ? <p role="status">Díky, kontakt už mám. Znovu ho vyplňovat nemusíš.</p> : (
                <>
                    <p>Nech mi e-mail, pokud chceš probrat kvíz nebo svůj výsledek. Hrát dál můžeš i bez něj.</p>
                    <form onSubmit={submit}>
                        <div className="follow-up-fields">
                            <label><span>Jméno <small>(nepovinné)</small></span>
                                <input name="name" autoComplete="name" maxLength={120} />
                            </label>
                            <label>E-mail
                                <input name="email" type="email" autoComplete="email" inputMode="email" maxLength={254} required />
                            </label>
                        </div>
                        <PersonalDataConsentNote language="cs" addressForm="informal" className="quiz-consent-note">
                            Odeslaný kontakt spojíme s tímto průchodem.
                        </PersonalDataConsentNote>
                        {error && <p className="error-card" role="alert">{error}</p>}
                        <button className="review-button" type="submit" disabled={busy}>Nechat kontakt</button>
                    </form>
                </>
            )}
        </section>
    );
}
