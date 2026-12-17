'use client';

import { useCallback, useEffect, useRef, useState, type FormEvent } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import type { SupportedHomepageLanguage } from '@/lib/homepage-language';
import {
    directEnvelopeContext, encryptSecretForRecipient, formatFingerprint, isRequestToken, requestEnvelopeContext,
    SECRET_MAX_NOTE_LENGTH, SECRET_MAX_PLAINTEXT_LENGTH, secretKeyFingerprint, type SecretPublicJwk,
} from '@/lib/secrets/secretCrypto';
import { PUBLIC_SUBMISSION_MESSAGES, SECRET_REQUEST_FRAGMENT_PARAMETER } from '@/lib/secrets/secretModel';
import { PAVOL_SECRETS_CONTENT } from './pavolSecretsContent';

type RecipientKey = { id: string; publicKey: SecretPublicJwk; fingerprint: string };
type RequestDetails = { id: string; title: string; instructions: string; expiresAt: string };
type Phase =
    | { kind: 'loading' }
    | { kind: 'ready'; key: RecipientKey; request: RequestDetails | null; token: string | null }
    | { kind: 'received' }
    | { kind: 'message'; message: string };

/** Never sent as part of a URL: the capability is read from the fragment, then removed from the address bar. */
function takeRequestTokenFromFragment(): string | null {
    const fragment = new URLSearchParams(window.location.hash.replace(/^#/, ''));
    const token = fragment.get(SECRET_REQUEST_FRAGMENT_PARAMETER);
    if (window.location.hash) window.history.replaceState(window.history.state, '', window.location.pathname);
    return token && isRequestToken(token) ? token : null;
}
async function readJson(response: Response): Promise<Record<string, unknown>> {
    try { return await response.json() as Record<string, unknown>; } catch { return {}; }
}
/** The server's fingerprint is only a label; the browser recomputes it from the key it actually encrypts to. */
async function verifiedKey(value: unknown): Promise<RecipientKey> {
    const key = value as RecipientKey;
    if (!key || typeof key.id !== 'string' || await secretKeyFingerprint(key.publicKey) !== key.fingerprint) throw new Error('key');
    return key;
}

/**
 * Secrets are held only in component state, encrypted before any request and cleared after success. Inputs are
 * marked private for session-recording tools in addition to the page being excluded from them.
 */
export function PavolSecretForm({ language }: { readonly language: SupportedHomepageLanguage }) {
    const content = PAVOL_SECRETS_CONTENT[language];
    const messages = PUBLIC_SUBMISSION_MESSAGES[language];
    const [phase, setPhase] = useState<Phase>({ kind: 'loading' });
    const [secret, setSecret] = useState('');
    const [note, setNote] = useState('');
    const [purpose, setPurpose] = useState('');
    const [senderName, setSenderName] = useState('');
    const [senderContact, setSenderContact] = useState('');
    const [hidden, setHidden] = useState(true);
    const [sending, setSending] = useState(false);
    const [error, setError] = useState('');
    // An unchanged retry resends the identical ciphertext and ID, so a lost response cannot create a duplicate.
    const lastAttempt = useRef<{ inputs: string; body: string } | null>(null);
    const statusRef = useRef<HTMLParagraphElement>(null);

    const load = useCallback(async (token: string | null) => {
        setPhase({ kind: 'loading' });
        try {
            if (!globalThis.crypto?.subtle) { setPhase({ kind: 'message', message: content.unsupported }); return; }
            const response = token
                ? await fetch('/api/secrets/request', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ token }), cache: 'no-store', referrerPolicy: 'no-referrer' })
                : await fetch('/api/secrets/public-key', { cache: 'no-store', referrerPolicy: 'no-referrer' });
            const body = await readJson(response);
            if (response.status === 429) { setPhase({ kind: 'message', message: messages.limited }); return; }
            if (body.error === 'not_ready') { setPhase({ kind: 'message', message: messages.notReady }); return; }
            if (!response.ok) { setPhase({ kind: 'message', message: messages.failure }); return; }
            if (token && body.state === 'received') { setPhase({ kind: 'received' }); return; }
            if (token && body.state !== 'pending') { setPhase({ kind: 'message', message: messages.unavailable }); return; }
            setPhase({ kind: 'ready', key: await verifiedKey(body.key), request: token ? body.request as RequestDetails : null, token });
        } catch { setPhase({ kind: 'message', message: messages.failure }); }
    }, [content.unsupported, messages]);

    const tokenRef = useRef<string | null | undefined>(undefined);
    useEffect(() => {
        if (tokenRef.current === undefined) tokenRef.current = takeRequestTokenFromFragment();
        void load(tokenRef.current);
    }, [load]);

    async function submit(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        if (phase.kind !== 'ready' || sending) return;
        setSending(true); setError('');
        try {
            const inputs = JSON.stringify([phase.key.id, phase.token, secret, note, purpose, senderName, senderContact]);
            let body = lastAttempt.current?.inputs === inputs ? lastAttempt.current.body : null;
            if (!body) {
                const id = crypto.randomUUID();
                const plaintext = { secret, ...(note.trim() ? { note } : {}) };
                body = phase.request && phase.token
                    ? JSON.stringify({ kind: 'request', token: phase.token, submissionId: id, senderName, senderContact,
                        envelope: await encryptSecretForRecipient(plaintext, phase.key, requestEnvelopeContext(phase.request.id)) })
                    : JSON.stringify({ kind: 'direct', id, language, purpose, senderName, senderContact,
                        envelope: await encryptSecretForRecipient(plaintext, phase.key, directEnvelopeContext(id)) });
                lastAttempt.current = { inputs, body };
            }
            const response = await fetch('/api/secrets/submit', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body, cache: 'no-store', referrerPolicy: 'no-referrer' });
            const result = await readJson(response);
            if (response.ok && result.state === 'received') {
                lastAttempt.current = null;
                setSecret(''); setNote(''); setPurpose('');
                setPhase({ kind: 'received' });
                return;
            }
            if (result.error === 'stale_key') {
                lastAttempt.current = null;
                setError(messages.stale);
                await load(phase.token);
                return;
            }
            if (response.status === 410) { lastAttempt.current = null; setPhase({ kind: 'message', message: messages.unavailable }); return; }
            setError(response.status === 429 ? messages.limited : response.status === 400 || response.status === 409 ? messages.invalid : messages.failure);
            if (response.status === 400 || response.status === 409) lastAttempt.current = null;
        } catch (failure) {
            setError(failure instanceof Error && failure.message && !(failure instanceof TypeError) ? failure.message : messages.failure);
        } finally { setSending(false); }
    }

    useEffect(() => { if (phase.kind === 'received' || phase.kind === 'message') statusRef.current?.focus(); }, [phase.kind]);

    if (phase.kind === 'loading') return <p className="text-lg text-[var(--pavol-muted)]" role="status">{content.loading}</p>;
    if (phase.kind === 'received' || phase.kind === 'message') {
        return <div className="pavol-contact-form space-y-5">
            <p ref={statusRef} tabIndex={-1} role="status" className="text-lg leading-relaxed outline-none">{phase.kind === 'received' ? messages.received : phase.message}</p>
            {phase.kind === 'received' && !tokenRef.current && <Button className="pavol-primary-button h-12 rounded-full px-6" type="button" onClick={() => void load(null)}>{content.another}</Button>}
        </div>;
    }
    const { key, request } = phase;
    return <>
        <p className="mb-8 text-lg leading-relaxed text-[var(--pavol-muted)]">{request ? content.requestLead : content.lead}</p>
        {request && <section className="mb-6 rounded-2xl border border-[var(--pavol-border)] bg-white/70 p-5" aria-label={content.requestFrom}>
            <h2 className="text-xl font-semibold">{request.title}</h2>
            {request.instructions && <p className="mt-2 whitespace-pre-line leading-relaxed text-[var(--pavol-muted)]">{request.instructions}</p>}
            <p className="mt-3 text-sm text-[var(--pavol-muted)]">{content.expires} {new Date(request.expiresAt).toLocaleString(language === 'cs' ? 'cs-CZ' : 'en-GB', { timeZone: 'Europe/Prague' })}</p>
        </section>}
        <form className="pavol-contact-form" onSubmit={submit} aria-busy={sending} autoComplete="off" data-private="lipsum">
            <noscript><p>{language === 'cs' ? 'Šifrování vyžaduje JavaScript.' : 'Encryption requires JavaScript.'}</p></noscript>
            <fieldset className="min-w-0 space-y-4" disabled={sending}>
                <div>
                    <div className="flex flex-wrap items-baseline justify-between gap-2">
                        <label className="text-sm font-semibold" htmlFor="secret-value">{content.secret}</label>
                        <label className="inline-flex items-center gap-2 text-sm text-[var(--pavol-muted)]">
                            <input type="checkbox" checked={hidden} onChange={(event) => setHidden(event.target.checked)} />{content.hide}
                        </label>
                    </div>
                    <Textarea id="secret-value" name="secret" required rows={4} maxLength={SECRET_MAX_PLAINTEXT_LENGTH}
                        value={secret} onChange={(event) => setSecret(event.target.value)}
                        className="mt-2 min-h-[110px] resize-y bg-white font-mono text-base" style={hidden ? { WebkitTextSecurity: 'disc' } as React.CSSProperties : undefined}
                        autoComplete="off" autoCorrect="off" autoCapitalize="off" spellCheck={false} data-private="redact" data-lpignore="true" data-1p-ignore="true" aria-describedby="secret-value-hint" />
                    <p id="secret-value-hint" className="mt-1 text-sm text-[var(--pavol-muted)]">{content.secretHint}</p>
                </div>
                <div>
                    <label className="text-sm font-semibold" htmlFor="secret-note">{content.note} <span className="font-normal text-[var(--pavol-muted)]">({content.optional})</span></label>
                    <Textarea id="secret-note" name="note" rows={2} maxLength={SECRET_MAX_NOTE_LENGTH} value={note} onChange={(event) => setNote(event.target.value)}
                        className="mt-2 resize-y bg-white text-base" autoComplete="off" spellCheck={false} data-private="redact" aria-describedby="secret-note-hint" />
                    <p id="secret-note-hint" className="mt-1 text-sm text-[var(--pavol-muted)]">{content.noteHint}</p>
                </div>
                {!request && <div>
                    <label className="text-sm font-semibold" htmlFor="secret-purpose">{content.purpose} <span className="font-normal text-[var(--pavol-muted)]">({content.optional})</span></label>
                    <Input id="secret-purpose" name="purpose" maxLength={500} value={purpose} onChange={(event) => setPurpose(event.target.value)}
                        className="mt-2 h-12 bg-white text-base" autoComplete="off" data-private="redact" aria-describedby="secret-purpose-hint" />
                    <p id="secret-purpose-hint" className="mt-1 text-sm text-[var(--pavol-muted)]">{content.purposeHint}</p>
                </div>}
                <div className="grid gap-4 sm:grid-cols-2">
                    <div>
                        <label className="text-sm font-semibold" htmlFor="secret-sender-name">{content.name} <span className="font-normal text-[var(--pavol-muted)]">({content.optional})</span></label>
                        <Input id="secret-sender-name" name="sender-name" maxLength={120} value={senderName} onChange={(event) => setSenderName(event.target.value)}
                            className="mt-2 h-12 bg-white text-base" autoComplete="name" data-private="redact" />
                    </div>
                    <div>
                        <label className="text-sm font-semibold" htmlFor="secret-sender-contact">{content.contact} <span className="font-normal text-[var(--pavol-muted)]">({content.optional})</span></label>
                        <Input id="secret-sender-contact" name="sender-contact" maxLength={200} value={senderContact} onChange={(event) => setSenderContact(event.target.value)}
                            className="mt-2 h-12 bg-white text-base" autoComplete="email" data-private="redact" />
                    </div>
                </div>
                {error && <p role="alert" className="rounded-lg bg-red-50 px-4 py-3 text-sm text-red-700">{error}</p>}
                <Button className="pavol-primary-button h-12 w-full rounded-full" type="submit">
                    {sending ? content.submitting : error && lastAttempt.current ? content.retry : content.submit}
                </Button>
                <p className="text-xs text-[var(--pavol-muted)]">{content.encrypted} · {content.fingerprint}: <code className="break-all">{formatFingerprint(key.fingerprint)}</code></p>
            </fieldset>
        </form>
    </>;
}
