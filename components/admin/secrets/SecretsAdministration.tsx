'use client';

import { useEffect, useState, type FormEvent } from 'react';
import { useSearchParams } from 'next/navigation';
import { Copy, Eye, Plus, ShieldCheck, Trash2, Undo2 } from 'lucide-react';
import { AdminEditorDialog } from '@/components/admin/AdminEditorDialog';
import { buttonClass, formatDate, inputClass, PageLinks, ReadStatus, useAdminRead } from '@/components/admin/licensing/AdminLicenseShared';
import { requestAdminJson } from '@/lib/admin/requestAdminJson';
import { useCopyTextToClipboard } from '@/hooks/useCopyTextToClipboard';
import {
    createRequestToken, decryptSecretEnvelope, decryptSecretEnvelopeText, encryptSecretForRecipient, requestEnvelopeContext,
    requestLinkEnvelopeContext, requestTokenHash, directEnvelopeContext, type SecretEnvelope, type SecretPlaintext,
} from '@/lib/secrets/secretCrypto';
import {
    SECRET_ORIGIN_LABELS, SECRET_REQUEST_EXPIRY_OPTIONS, SECRET_STATUS_LABELS, SECRETS_ADMIN_ENDPOINT, SECRETS_ADMIN_PATH,
    secretRequestUrl, type AdminSecretItem, type AdminSecretKey, type SecretItemStatus,
} from '@/lib/secrets/secretModel';
import { SecretKeyPanel } from './SecretKeyPanel';
import { useSecretKeyring } from './useSecretKeyring';

type ItemPage = { items: AdminSecretItem[]; total: number; offset: number; limit: number };
const statusClass: Record<SecretItemStatus, string> = {
    pending: 'bg-sky-50 text-sky-800', received: 'bg-emerald-50 text-emerald-800', viewed: 'bg-slate-100 text-slate-700',
    expired: 'bg-amber-50 text-amber-800', revoked: 'bg-orange-50 text-orange-800', deleted: 'bg-slate-100 text-slate-500',
};
/** Clears the clipboard after this delay if it still holds the copied secret. */
const CLIPBOARD_CLEAR_MS = 60_000;

export function SecretsAdministration() {
    const params = useSearchParams();
    const items = useAdminRead<ItemPage>(`${SECRETS_ADMIN_ENDPOINT}?${new URLSearchParams({ offset: params.get('offset') ?? '0' })}`);
    const keys = useAdminRead<{ keys: AdminSecretKey[] }>(`${SECRETS_ADMIN_ENDPOINT}/keys`);
    const keyring = useSecretKeyring();
    const [creating, setCreating] = useState(false);
    const [revealing, setRevealing] = useState<AdminSecretItem | null>(null);
    const [confirming, setConfirming] = useState<{ item: AdminSecretItem; action: 'revoke' | 'delete' } | null>(null);
    const [rowError, setRowError] = useState('');
    const [rowNotice, setRowNotice] = useState('');
    const { copyText } = useCopyTextToClipboard();
    const refresh = () => { items.refresh(); keys.refresh(); };
    const active = keys.data?.keys.find((key) => key.status === 'active') ?? null;

    async function copyLink(item: AdminSecretItem) {
        setRowError(''); setRowNotice('');
        try {
            const { envelope } = await requestAdminJson<{ envelope: SecretEnvelope }>(`${SECRETS_ADMIN_ENDPOINT}/${item.id}`, {
                method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ action: 'link' }) });
            const privateKey = keyring.unlocked.get(envelope.kid);
            if (!privateKey) { setRowError('Pro zkopírování odkazu nejdřív odemkněte klíč.'); return; }
            const token = await decryptSecretEnvelopeText(envelope, privateKey, requestLinkEnvelopeContext(item.id));
            await copyText(secretRequestUrl(item.language, token));
            setRowNotice(`Odkaz „${item.title}“ je ve schránce.`);
        } catch (failure) { setRowError(failure instanceof Error ? failure.message : 'Odkaz nelze zkopírovat.'); }
    }

    return <main className="mx-auto max-w-7xl space-y-6 p-4 text-slate-900 sm:p-8" data-private="lipsum">
        <div className="flex flex-wrap items-center justify-between gap-4">
            <h1 className="text-2xl font-semibold">Secrets</h1>
            <button className={buttonClass + ' gap-2 border-emerald-700 bg-emerald-700 text-white'} disabled={!active} onClick={() => setCreating(true)}><Plus className="h-4 w-4" />Vyžádat tajemství</button>
        </div>
        <p className="max-w-3xl text-sm leading-6 text-slate-600">Tajemství se šifrují v prohlížeči odesílatele a dešifrují jen tady po odemknutí klíče. Přijímáte je na <a className="underline" href="https://pavolhejny.cz/secrets" target="_blank" rel="noreferrer noopener">pavolhejny.cz/secrets</a> a <a className="underline" href="https://pavolhejny.com/secrets" target="_blank" rel="noreferrer noopener">pavolhejny.com/secrets</a>, nebo jednorázovým odkazem z požadavku. Smazání odstraní šifru z databáze; neruší dřívější zálohy databáze.</p>
        <ReadStatus loading={keys.loading} error={keys.error} refresh={keys.refresh} />
        {keys.data && <SecretKeyPanel keys={keys.data.keys} items={items.data?.items ?? []} keyring={keyring} onChanged={refresh} />}
        <ReadStatus {...items} />
        {rowError && <p role="alert" className="rounded-lg bg-red-50 p-4 text-sm text-red-800">{rowError}</p>}
        {rowNotice && <p role="status" className="rounded-lg bg-emerald-50 p-4 text-sm text-emerald-800">{rowNotice}</p>}
        {items.data && <>
            <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white"><table className="w-full text-left text-sm"><thead className="border-b bg-slate-50"><tr>
                {['Název a účel', 'Odesílatel', 'Vznik', 'Stav', 'Vytvořeno / přijato', 'Expirace', 'Akce'].map((label) => <th className="p-4 font-medium" key={label}>{label}</th>)}
            </tr></thead><tbody>{items.data.items.map((item) => <tr key={item.id} className="border-b align-top last:border-0">
                <td className="max-w-xs p-4"><span className="font-medium">{item.title || item.purpose || 'Bez názvu'}</span>
                    {item.title && item.purpose && <span className="block text-slate-500">{item.purpose}</span>}
                    {item.instructions && <span className="mt-1 block line-clamp-2 text-slate-500">{item.instructions}</span>}
                    <span className="mt-1 block text-xs uppercase text-slate-400">{item.language}</span></td>
                <td className="p-4">{item.senderName || '—'}{item.senderContact && <span className="block break-all text-slate-500">{item.senderContact}</span>}</td>
                <td className="p-4">{SECRET_ORIGIN_LABELS[item.origin]}{item.origin === 'requested' && <span className="block text-slate-500">{item.createdBy}</span>}</td>
                <td className="p-4"><span className={`rounded-full px-2.5 py-1 text-xs font-medium ${statusClass[item.status]}`}>{SECRET_STATUS_LABELS[item.status]}</span>
                    {item.viewCount > 0 && <span className="mt-2 block text-xs text-slate-500">Zobrazeno {item.viewCount}× · {formatDate(item.lastViewedAt)}</span>}</td>
                <td className="p-4">{formatDate(item.createdAt)}<span className="block text-slate-500">{item.receivedAt ? formatDate(item.receivedAt) : '—'}</span></td>
                <td className="p-4">{item.expiresAt ? formatDate(item.expiresAt) : '—'}</td>
                <td className="p-4"><div className="flex flex-wrap gap-2">
                    {item.hasCiphertext && <button className={buttonClass + ' gap-1'} onClick={() => setRevealing(item)}><Eye className="h-4 w-4" />Zobrazit</button>}
                    {item.status === 'pending' && item.hasLink && <button className={buttonClass + ' gap-1'} onClick={() => void copyLink(item)}><Copy className="h-4 w-4" />Odkaz</button>}
                    {item.status === 'pending' && <button className={buttonClass + ' gap-1'} onClick={() => setConfirming({ item, action: 'revoke' })}><Undo2 className="h-4 w-4" />Odvolat</button>}
                    {item.status !== 'deleted' && <button className={buttonClass + ' gap-1 text-red-700'} onClick={() => setConfirming({ item, action: 'delete' })}><Trash2 className="h-4 w-4" />Smazat</button>}
                </div></td>
            </tr>)}</tbody></table>{items.data.items.length === 0 && <p className="p-8 text-center text-slate-600">Zatím tu není žádný požadavek ani přijaté tajemství.</p>}</div>
            <PageLinks path={SECRETS_ADMIN_PATH} params={new URLSearchParams(params)} {...items.data} />
        </>}
        {creating && active && <CreateRequestDialog activeKey={active} onClose={() => setCreating(false)} onCreated={items.refresh} />}
        {revealing && <RevealDialog item={revealing} keyring={keyring.unlocked} onClose={() => { setRevealing(null); items.refresh(); }} />}
        {confirming && <ConfirmDialog {...confirming} onClose={() => setConfirming(null)} onDone={refresh} />}
    </main>;
}

function CreateRequestDialog({ activeKey, onClose, onCreated }: { activeKey: AdminSecretKey; onClose: () => void; onCreated: () => void }) {
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState('');
    const [link, setLink] = useState<string | null>(null);
    const { copyText, copyStatus } = useCopyTextToClipboard();
    async function submit(event: FormEvent<HTMLFormElement>) {
        event.preventDefault(); if (busy) return;
        const form = new FormData(event.currentTarget);
        const language = form.get('language') === 'en' ? 'en' as const : 'cs' as const;
        setBusy(true); setError('');
        try {
            // The capability is generated here; the server receives its hash and an encrypted copy for later copying.
            const id = crypto.randomUUID(), token = createRequestToken();
            const linkEnvelope = await encryptSecretForRecipient(token, activeKey, requestLinkEnvelopeContext(id));
            await requestAdminJson(SECRETS_ADMIN_ENDPOINT, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({
                id, language, title: String(form.get('title') ?? ''), instructions: String(form.get('instructions') ?? ''),
                expiresInHours: Number(form.get('expiresInHours')), tokenHash: await requestTokenHash(token), linkEnvelope,
            }) });
            setLink(secretRequestUrl(language, token)); onCreated();
        } catch (failure) { setError(failure instanceof Error ? failure.message : 'Požadavek nelze vytvořit.'); }
        finally { setBusy(false); }
    }
    return <AdminEditorDialog isOpen onClose={onClose} canClose={() => !busy} errorMessage={error} title={link ? 'Odkaz je připravený' : 'Vyžádat tajemství'}
        description={link ? 'Pošlete odkaz jen příslušnému člověku. Funguje pro jedno odeslání; později ho zkopírujete po odemknutí klíče.' : 'Příjemce uvidí název a instrukce. Tajemství se k požadavku přiřadí automaticky.'}>
        {link ? <div className="space-y-4">
            <input className={inputClass + ' font-mono'} value={link} readOnly onFocus={(event) => event.currentTarget.select()} data-private="redact" aria-label="Odkaz na požadavek" />
            <div className="flex flex-wrap gap-3"><button className={buttonClass} onClick={() => void copyText(link)}>{copyStatus === 'copied' ? 'Zkopírováno' : 'Zkopírovat odkaz'}</button>
                <button className={buttonClass} onClick={onClose}>Hotovo</button></div>
            {copyStatus === 'failed' && <p role="alert" className="text-sm text-red-700">Kopírování se nezdařilo. Označte odkaz a zkopírujte ho ručně.</p>}
        </div> : <form className="space-y-4" onSubmit={submit}><fieldset className="space-y-4" disabled={busy}>
            <label className="block text-sm font-medium">Název<input className={inputClass} name="title" maxLength={160} required autoFocus placeholder="Například Přístup do Vercelu" /></label>
            <label className="block text-sm font-medium">Instrukce pro příjemce (volitelné)<textarea className={inputClass} name="instructions" maxLength={2000} rows={4} placeholder="Co přesně potřebuji a v jakém tvaru." /></label>
            <div className="grid gap-4 sm:grid-cols-2">
                <label className="block text-sm font-medium">Platnost odkazu<select className={inputClass} name="expiresInHours" defaultValue="72">
                    {SECRET_REQUEST_EXPIRY_OPTIONS.map((option) => <option key={option.hours} value={option.hours}>{option.label}</option>)}</select></label>
                <label className="block text-sm font-medium">Jazyk stránky<select className={inputClass} name="language" defaultValue="cs">
                    <option value="cs">Česky · pavolhejny.cz</option><option value="en">English · pavolhejny.com</option></select></label>
            </div>
            <p className="flex gap-2 text-sm text-slate-600"><ShieldCheck className="mt-0.5 h-4 w-4 shrink-0" />Název a instrukce nejsou šifrované. Nepište do nich samotné tajemství.</p>
            <button className={buttonClass}>{busy ? 'Vytvářím…' : 'Vytvořit odkaz'}</button>
        </fieldset></form>}
    </AdminEditorDialog>;
}

function RevealDialog({ item, keyring, onClose }: { item: AdminSecretItem; keyring: ReadonlyMap<string, CryptoKey>; onClose: () => void }) {
    const [plain, setPlain] = useState<SecretPlaintext | null>(null);
    const [error, setError] = useState('');
    const [busy, setBusy] = useState(false);
    const [notice, setNotice] = useState('');
    const privateKey = item.keyId ? keyring.get(item.keyId) : undefined;
    // Leaving the dialog drops the plaintext from React state.
    useEffect(() => () => setPlain(null), []);
    async function reveal() {
        if (!privateKey || busy) return;
        setBusy(true); setError('');
        try {
            const { envelope } = await requestAdminJson<{ envelope: SecretEnvelope }>(`${SECRETS_ADMIN_ENDPOINT}/${item.id}`, {
                method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ action: 'reveal' }) });
            setPlain(await decryptSecretEnvelope(envelope, privateKey, item.origin === 'direct' ? directEnvelopeContext(item.id) : requestEnvelopeContext(item.id)));
        } catch (failure) { setError(failure instanceof Error ? failure.message : 'Tajemství nelze zobrazit.'); }
        finally { setBusy(false); }
    }
    async function copySecret() {
        if (!plain) return;
        try {
            await navigator.clipboard.writeText(plain.secret);
            setNotice('Zkopírováno. Schránku po minutě vymažeme, pokud v ní tajemství ještě bude.');
            const copied = plain.secret;
            setTimeout(() => { void navigator.clipboard.readText().then((value) => { if (value === copied) return navigator.clipboard.writeText(''); }).catch(() => undefined); }, CLIPBOARD_CLEAR_MS);
        } catch { setNotice('Prohlížeč kopírování odmítl. Označte text a zkopírujte ho ručně.'); }
    }
    return <AdminEditorDialog isOpen onClose={onClose} canClose={() => !busy} errorMessage={error} title={item.title || item.purpose || 'Přijaté tajemství'}
        description={privateKey ? 'Zobrazení se zaznamená do auditu (bez obsahu). Po zavření okna se text z paměti stránky zahodí.' : 'Nejdřív odemkněte klíč, kterým je tajemství zašifrované.'}>
        <div className="space-y-4">
            {!plain && <button className={buttonClass + ' gap-2'} disabled={!privateKey || busy} onClick={() => void reveal()}><Eye className="h-4 w-4" />{busy ? 'Dešifruji…' : 'Explicitně zobrazit tajemství'}</button>}
            {plain && <>
                <textarea className={inputClass + ' min-h-32 font-mono'} readOnly value={plain.secret} data-private="redact" aria-label="Tajemství" spellCheck={false} />
                {plain.note && <p className="whitespace-pre-line rounded-lg bg-slate-50 p-3 text-sm" data-private="redact">{plain.note}</p>}
                <div className="flex flex-wrap gap-3"><button className={buttonClass + ' gap-2'} onClick={() => void copySecret()}><Copy className="h-4 w-4" />Zkopírovat tajemství</button>
                    <button className={buttonClass} onClick={onClose}>Skrýt a zavřít</button></div>
                {notice && <p role="status" className="text-sm text-slate-600">{notice}</p>}
            </>}
        </div>
    </AdminEditorDialog>;
}

function ConfirmDialog({ item, action, onClose, onDone }: { item: AdminSecretItem; action: 'revoke' | 'delete'; onClose: () => void; onDone: () => void }) {
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState('');
    return <AdminEditorDialog isOpen onClose={onClose} canClose={() => !busy} errorMessage={error}
        title={action === 'revoke' ? 'Odvolat požadavek' : 'Smazat uložené tajemství'}
        description={action === 'revoke' ? 'Odkaz okamžitě přestane přijímat odeslání. Záznam v přehledu zůstane.'
            : 'Šifra i odkaz se z databáze odstraní a nepůjdou obnovit. Metadata a audit zůstanou. Dřívější zálohy databáze tím nemažeme.'}>
        <button className={buttonClass + ' text-red-700'} disabled={busy} onClick={async () => {
            setBusy(true); setError('');
            try {
                await requestAdminJson(`${SECRETS_ADMIN_ENDPOINT}/${item.id}`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ action }) });
                onDone(); onClose();
            } catch (failure) { setError(failure instanceof Error ? failure.message : 'Akce se nezdařila.'); }
            finally { setBusy(false); }
        }}>{busy ? 'Pracuji…' : action === 'revoke' ? 'Odvolat' : 'Smazat natrvalo'}</button>
    </AdminEditorDialog>;
}
