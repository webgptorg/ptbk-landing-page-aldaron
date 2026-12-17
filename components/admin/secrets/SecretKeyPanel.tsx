'use client';

import { useState, type FormEvent } from 'react';
import { KeyRound, Lock, LockOpen, RotateCw, ShieldAlert } from 'lucide-react';
import { AdminEditorDialog } from '@/components/admin/AdminEditorDialog';
import { buttonClass, formatDate, inputClass } from '@/components/admin/licensing/AdminLicenseShared';
import { requestAdminJson } from '@/lib/admin/requestAdminJson';
import { useCopyTextToClipboard } from '@/hooks/useCopyTextToClipboard';
import {
    decryptSecretEnvelopeText, encryptSecretForRecipient, formatFingerprint, generateRecipientKey, MINIMUM_PASSPHRASE_LENGTH,
    rewrapRecipientKey, type GeneratedRecipientKey, type SecretEnvelope,
} from '@/lib/secrets/secretCrypto';

/**
 * Filled primary action. Kept separate from the shared white `buttonClass`, whose `bg-white` would otherwise win
 * over a colored background in the generated CSS and leave white text invisible.
 */
export const primaryButtonClass =
    'inline-flex min-h-11 items-center justify-center rounded-lg border border-emerald-700 bg-emerald-700 px-4 py-2 text-sm font-medium text-white hover:bg-emerald-800 disabled:opacity-50';
import { SECRETS_ADMIN_ENDPOINT, type AdminSecretItem, type AdminSecretKey } from '@/lib/secrets/secretModel';

type Keyring = { unlocked: ReadonlyMap<string, CryptoKey>; unlock: (keys: readonly AdminSecretKey[], secret: string, method: 'passphrase' | 'recovery') => Promise<number>; lock: () => void; add: (id: string, key: CryptoKey) => void };
const keyStatusLabels = { active: 'Aktivní', retired: 'Starší (jen dešifrování)', destroyed: 'Zničený' } as const;

function downloadRecoveryFile(key: Pick<AdminSecretKey, 'id' | 'publicKey' | 'fingerprint' | 'wrappedPrivateKey' | 'recoveryWrappedPrivateKey'>) {
    // The file holds only the wrapped key: useless without the passphrase or recovery code.
    const blob = new Blob([JSON.stringify({ format: 'pavolhejny-secrets-key-backup', version: 1, ...key }, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = Object.assign(document.createElement('a'), { href: url, download: `secrets-key-${key.fingerprint.slice(0, 12)}.json` });
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function SecretKeyPanel({ keys, items, keyring, onChanged }: { keys: AdminSecretKey[]; items: AdminSecretItem[]; keyring: Keyring; onChanged: () => void }) {
    const [dialog, setDialog] = useState<'create' | 'unlock' | 'passphrase' | 'reencrypt' | null>(null);
    const [destroyError, setDestroyError] = useState('');
    const active = keys.find((key) => key.status === 'active') ?? null;
    const usable = keys.filter((key) => key.status !== 'destroyed');
    const isUnlocked = usable.length > 0 && usable.some((key) => keyring.unlocked.has(key.id));
    const pendingReencryption = items.filter((item) => (item.keyId && item.keyId !== active?.id) || (item.linkKeyId && item.linkKeyId !== active?.id && item.status === 'pending'));

    return <section className="space-y-4 rounded-2xl border border-emerald-100 bg-emerald-50/60 p-6" aria-label="Šifrovací klíč">
        <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="max-w-2xl space-y-2">
                <div className="flex items-center gap-2 font-semibold"><KeyRound className="h-5 w-5 text-emerald-700" />Šifrovací klíč příjemce</div>
                {active ? <p className="text-sm leading-6 text-slate-600">Odesílatelé šifrují veřejným klíčem s otiskem <code className="font-mono">{formatFingerprint(active.fingerprint)}</code>. Soukromý klíč je uložený jen chráněný vaším heslem a obnovovacím kódem; server ho neumí otevřít.</p>
                    : <p className="text-sm leading-6 text-slate-600">Zatím není nastavený žádný klíč, takže veřejná stránka tajemství nepřijímá. Vytvořte klíč a uložte si obnovovací kód.</p>}
            </div>
            <div className="flex flex-wrap gap-2">
                {!active && <button className={primaryButtonClass + ' gap-2'} onClick={() => setDialog('create')}><KeyRound className="h-4 w-4" />Nastavit šifrování</button>}
                {usable.length > 0 && (isUnlocked
                    ? <button className={buttonClass + ' gap-2'} onClick={keyring.lock}><Lock className="h-4 w-4" />Zamknout</button>
                    : <button className={primaryButtonClass + ' gap-2'} onClick={() => setDialog('unlock')}><LockOpen className="h-4 w-4" />Odemknout</button>)}
                {active && <button className={buttonClass} onClick={() => setDialog('passphrase')}>Změnit heslo / obnovit</button>}
                {active && <button className={buttonClass + ' gap-2'} onClick={() => setDialog('create')}><RotateCw className="h-4 w-4" />Rotovat klíč</button>}
            </div>
        </div>
        {pendingReencryption.length > 0 && <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
            <span>{pendingReencryption.length} {pendingReencryption.length === 1 ? 'položka je' : 'položek je'} chráněno starším klíčem.</span>
            <button className={buttonClass} disabled={!isUnlocked || !active} onClick={() => setDialog('reencrypt')}>Přešifrovat na aktivní klíč</button>
        </div>}
        {keys.length > 0 && <details className="text-sm"><summary className="cursor-pointer font-medium">Všechny klíče ({keys.length})</summary>
            <ul className="mt-3 space-y-2">{keys.map((key) => <li key={key.id} className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-slate-200 bg-white p-3">
                <span><code className="font-mono">{formatFingerprint(key.fingerprint)}</code> · {keyStatusLabels[key.status]} · vytvořeno {formatDate(key.createdAt)}
                    {key.status !== 'destroyed' && <> · {keyring.unlocked.has(key.id) ? 'odemčený' : 'zamčený'} · chrání {key.secretCount} tajemství a {key.linkCount} odkazů</>}</span>
                <span className="flex gap-2">
                    {key.wrappedPrivateKey && <button className={buttonClass} onClick={() => downloadRecoveryFile(key)}>Stáhnout zálohu klíče</button>}
                    {key.status === 'retired' && <button className={buttonClass + ' text-red-700'} disabled={key.secretCount + key.linkCount > 0} onClick={async () => {
                        setDestroyError('');
                        if (!window.confirm('Zničit soukromý klíč? Tuto akci nelze vrátit.')) return;
                        try { await requestAdminJson(`${SECRETS_ADMIN_ENDPOINT}/keys/${key.id}`, { method: 'DELETE' }); onChanged(); }
                        catch (failure) { setDestroyError(failure instanceof Error ? failure.message : 'Klíč nelze zničit.'); }
                    }}>Zničit</button>}
                </span>
            </li>)}</ul>
            {destroyError && <p role="alert" className="mt-2 text-red-700">{destroyError}</p>}
        </details>}
        {dialog === 'create' && <CreateKeyDialog rotating={!!active} onClose={() => setDialog(null)} onCreated={(key) => { keyring.add(key.id, key.privateKey); onChanged(); }} />}
        {dialog === 'unlock' && <UnlockDialog keys={usable} keyring={keyring} onClose={() => setDialog(null)} />}
        {dialog === 'passphrase' && active && <PassphraseDialog keyRecord={active} onClose={() => setDialog(null)} onChanged={onChanged} />}
        {dialog === 'reencrypt' && active && <ReencryptDialog items={pendingReencryption} active={active} keyring={keyring} onClose={() => setDialog(null)} onChanged={onChanged} />}
    </section>;
}

function PassphraseFields({ confirm = true }: { confirm?: boolean }) {
    return <>
        <label className="block text-sm font-medium">Nové heslo (alespoň {MINIMUM_PASSPHRASE_LENGTH} znaků)
            <input className={inputClass} name="passphrase" type="password" minLength={MINIMUM_PASSPHRASE_LENGTH} required autoComplete="new-password" /></label>
        {confirm && <label className="block text-sm font-medium">Heslo znovu<input className={inputClass} name="confirmation" type="password" required autoComplete="new-password" /></label>}
    </>;
}

function CreateKeyDialog({ rotating, onClose, onCreated }: { rotating: boolean; onClose: () => void; onCreated: (key: GeneratedRecipientKey) => void }) {
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState('');
    const [created, setCreated] = useState<GeneratedRecipientKey | null>(null);
    const [saved, setSaved] = useState(false);
    const { copyText, copyStatus } = useCopyTextToClipboard();
    async function submit(event: FormEvent<HTMLFormElement>) {
        event.preventDefault(); if (busy) return;
        const form = new FormData(event.currentTarget);
        const passphrase = String(form.get('passphrase') ?? '');
        if (passphrase !== String(form.get('confirmation') ?? '')) { setError('Hesla se neshodují.'); return; }
        setBusy(true); setError('');
        try {
            const key = await generateRecipientKey(passphrase);
            await requestAdminJson(`${SECRETS_ADMIN_ENDPOINT}/keys`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({
                id: key.id, publicKey: key.publicKey, fingerprint: key.fingerprint, wrappedPrivateKey: key.wrappedPrivateKey, recoveryWrappedPrivateKey: key.recoveryWrappedPrivateKey,
            }) });
            setCreated(key); onCreated(key);
        } catch (failure) { setError(failure instanceof Error ? failure.message : 'Klíč nelze vytvořit.'); }
        finally { setBusy(false); }
    }
    return <AdminEditorDialog isOpen onClose={onClose} canClose={() => !busy && (!created || saved)} errorMessage={error}
        title={created ? 'Uložte si obnovovací kód' : rotating ? 'Rotovat šifrovací klíč' : 'Nastavit šifrování'}
        description={created ? 'Kód zobrazujeme jen teď. Bez hesla i kódu nelze uložená tajemství obnovit – ani my.' : rotating
            ? 'Nová tajemství se budou šifrovat novým klíčem. Starší klíč zůstane pro dešifrování, dokud položky nepřešifrujete.'
            : 'Klíč se vytvoří ve vašem prohlížeči. Server dostane jen veřejnou část a soukromou část chráněnou heslem.'}>
        {created ? <div className="space-y-4">
            <code className="block rounded-lg bg-slate-100 p-4 text-center font-mono text-lg tracking-wider" data-private="redact">{created.recoveryCode}</code>
            <div className="flex flex-wrap gap-3">
                <button className={buttonClass} onClick={() => void copyText(created.recoveryCode)}>{copyStatus === 'copied' ? 'Zkopírováno' : 'Zkopírovat kód'}</button>
                <button className={buttonClass} onClick={() => downloadRecoveryFile({ ...created, wrappedPrivateKey: created.wrappedPrivateKey, recoveryWrappedPrivateKey: created.recoveryWrappedPrivateKey })}>Stáhnout zálohu klíče</button>
            </div>
            <p className="text-sm text-slate-600">Kód si uložte do správce hesel nebo na papír, odděleně od zálohy klíče. Zálohu lze otevřít jen heslem nebo tímto kódem.</p>
            <label className="flex items-center gap-2 text-sm font-medium"><input type="checkbox" checked={saved} onChange={(event) => setSaved(event.target.checked)} />Obnovovací kód mám bezpečně uložený</label>
            <button className={buttonClass} disabled={!saved} onClick={onClose}>Hotovo</button>
        </div> : <form className="space-y-4" onSubmit={submit}><fieldset className="space-y-4" disabled={busy}>
            <PassphraseFields />
            <p className="flex gap-2 text-sm text-slate-600"><ShieldAlert className="mt-0.5 h-4 w-4 shrink-0" />Heslo se nikam neodesílá. Odvození klíče chvíli trvá.</p>
            <button className={buttonClass}>{busy ? 'Vytvářím klíč…' : rotating ? 'Vytvořit nový klíč' : 'Vytvořit klíč'}</button>
        </fieldset></form>}
    </AdminEditorDialog>;
}

function UnlockDialog({ keys, keyring, onClose }: { keys: AdminSecretKey[]; keyring: Keyring; onClose: () => void }) {
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState('');
    const [method, setMethod] = useState<'passphrase' | 'recovery'>('passphrase');
    return <AdminEditorDialog isOpen onClose={onClose} canClose={() => !busy} title="Odemknout soukromý klíč" errorMessage={error}
        description="Odemčený klíč zůstane jen v paměti této karty a po 10 minutách nečinnosti se zase zamkne.">
        <form className="space-y-4" onSubmit={async (event) => {
            event.preventDefault(); if (busy) return;
            const secret = String(new FormData(event.currentTarget).get('secret') ?? '');
            setBusy(true); setError('');
            try {
                const opened = await keyring.unlock(keys, secret, method);
                if (opened) onClose(); else setError(method === 'passphrase' ? 'Heslo nesouhlasí.' : 'Obnovovací kód nesouhlasí.');
            } finally { setBusy(false); }
        }}><fieldset className="space-y-4" disabled={busy}>
            <div className="flex gap-4 text-sm">{(['passphrase', 'recovery'] as const).map((value) => <label key={value} className="flex items-center gap-2">
                <input type="radio" name="method" checked={method === value} onChange={() => setMethod(value)} />{value === 'passphrase' ? 'Heslo' : 'Obnovovací kód'}</label>)}</div>
            <label className="block text-sm font-medium">{method === 'passphrase' ? 'Heslo' : 'Obnovovací kód'}
                <input className={inputClass + ' font-mono'} name="secret" type="password" required autoFocus autoComplete={method === 'passphrase' ? 'current-password' : 'off'} /></label>
            <button className={buttonClass}>{busy ? 'Odemykám…' : 'Odemknout'}</button>
        </fieldset></form>
    </AdminEditorDialog>;
}

function PassphraseDialog({ keyRecord, onClose, onChanged }: { keyRecord: AdminSecretKey; onClose: () => void; onChanged: () => void }) {
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState('');
    const [method, setMethod] = useState<'passphrase' | 'recovery'>('passphrase');
    const [newCode, setNewCode] = useState<string | null>(null);
    return <AdminEditorDialog isOpen onClose={onClose} canClose={() => !busy} errorMessage={error} title={newCode ? 'Nový obnovovací kód' : 'Změnit heslo nebo obnovit přístup'}
        description={newCode ? 'Starý obnovovací kód přestal platit. Nový si uložte – zobrazujeme ho jen teď.' : 'Zapomenuté heslo nahradíte pomocí obnovovacího kódu. Změna platí pro aktivní klíč.'}>
        {newCode ? <div className="space-y-4"><code className="block rounded-lg bg-slate-100 p-4 text-center font-mono text-lg tracking-wider" data-private="redact">{newCode}</code>
            <button className={buttonClass} onClick={onClose}>Mám kód uložený</button></div>
            : <form className="space-y-4" onSubmit={async (event) => {
                event.preventDefault(); if (busy) return;
                const form = new FormData(event.currentTarget);
                const next = String(form.get('passphrase') ?? '');
                if (next !== String(form.get('confirmation') ?? '')) { setError('Hesla se neshodují.'); return; }
                setBusy(true); setError('');
                try {
                    const result = await rewrapRecipientKey(keyRecord as AdminSecretKey & { wrappedPrivateKey: NonNullable<AdminSecretKey['wrappedPrivateKey']> },
                        { secret: String(form.get('current') ?? ''), method }, next, { newRecoveryCode: form.get('rotateCode') === 'on' || method === 'recovery' });
                    await requestAdminJson(`${SECRETS_ADMIN_ENDPOINT}/keys/${keyRecord.id}`, { method: 'PATCH', headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify({ revision: keyRecord.revision, wrappedPrivateKey: result.wrappedPrivateKey, recoveryWrappedPrivateKey: result.recoveryWrappedPrivateKey }) });
                    onChanged();
                    if (result.recoveryCode) setNewCode(result.recoveryCode); else onClose();
                } catch (failure) { setError(failure instanceof Error ? failure.message : 'Heslo nelze změnit.'); }
                finally { setBusy(false); }
            }}><fieldset className="space-y-4" disabled={busy}>
                <div className="flex gap-4 text-sm">{(['passphrase', 'recovery'] as const).map((value) => <label key={value} className="flex items-center gap-2">
                    <input type="radio" name="method" checked={method === value} onChange={() => setMethod(value)} />{value === 'passphrase' ? 'Znám současné heslo' : 'Použít obnovovací kód'}</label>)}</div>
                <label className="block text-sm font-medium">{method === 'passphrase' ? 'Současné heslo' : 'Obnovovací kód'}
                    <input className={inputClass + ' font-mono'} name="current" type="password" required autoComplete={method === 'passphrase' ? 'current-password' : 'off'} /></label>
                <PassphraseFields />
                {method === 'passphrase' && <label className="flex items-center gap-2 text-sm"><input type="checkbox" name="rotateCode" />Vydat i nový obnovovací kód</label>}
                {method === 'recovery' && <p className="text-sm text-slate-600">Použitý obnovovací kód se nahradí novým.</p>}
                <button className={buttonClass}>{busy ? 'Ukládám…' : 'Uložit nové heslo'}</button>
            </fieldset></form>}
    </AdminEditorDialog>;
}

/** Decrypts in this browser with the old key and re-encrypts to the active one; the server sees only ciphertexts. */
function ReencryptDialog({ items, active, keyring, onClose, onChanged }: { items: AdminSecretItem[]; active: AdminSecretKey; keyring: Keyring; onClose: () => void; onChanged: () => void }) {
    const [busy, setBusy] = useState(false);
    const [progress, setProgress] = useState('');
    const [error, setError] = useState('');
    return <AdminEditorDialog isOpen onClose={onClose} canClose={() => !busy} title="Přešifrovat na aktivní klíč" errorMessage={error}
        description="Každá položka se dešifruje jen v tomto prohlížeči a znovu zašifruje aktivním klíčem. Poté můžete starý klíč zničit.">
        <div className="space-y-4">
            {progress && <p role="status" className="text-sm">{progress}</p>}
            <button className={buttonClass} disabled={busy} onClick={async () => {
                setBusy(true); setError('');
                let done = 0, skipped = 0;
                try {
                    for (const item of items) {
                        const current = await requestAdminJson<{ secret: SecretEnvelope | null; link: SecretEnvelope | null }>(`${SECRETS_ADMIN_ENDPOINT}/${item.id}`);
                        for (const [kind, envelope] of [['secret', current.secret], ['link', current.link]] as const) {
                            if (!envelope || envelope.kid === active.id) continue;
                            const privateKey = keyring.unlocked.get(envelope.kid);
                            if (!privateKey) { skipped++; continue; }
                            const plain = await decryptSecretEnvelopeText(envelope, privateKey, envelope.ctx);
                            const next = await encryptSecretForRecipient(plain, active, envelope.ctx);
                            await requestAdminJson(`${SECRETS_ADMIN_ENDPOINT}/${item.id}`, { method: 'POST', headers: { 'Content-Type': 'application/json' },
                                body: JSON.stringify({ action: kind === 'secret' ? 'reencrypt' : 'reencrypt-link', fromKeyId: envelope.kid, envelope: next }) });
                            done++;
                            setProgress(`Přešifrováno ${done}…`);
                        }
                    }
                    setProgress(`Hotovo: přešifrováno ${done}${skipped ? `, ${skipped} vyžaduje odemknutí dalšího klíče` : ''}.`);
                    onChanged();
                } catch (failure) { setError(failure instanceof Error ? failure.message : 'Přešifrování se přerušilo. Spusťte ho znovu.'); }
                finally { setBusy(false); }
            }}>{busy ? 'Přešifrovávám…' : `Přešifrovat ${items.length} položek`}</button>
        </div>
    </AdminEditorDialog>;
}
