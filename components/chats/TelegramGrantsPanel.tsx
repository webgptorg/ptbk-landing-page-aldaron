'use client';

import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { Button } from '@/components/ui/button';
import { requestAdminJson } from '@/lib/admin/requestAdminJson';

type Grant = { id: string; email: string; note: string; createdBy: string; createdAt: string; principalExists: boolean; telegramLinked: boolean };
const endpoint = '/api/admin/pavol-avatar-telegram-grants';
const field = 'h-10 rounded-lg border border-slate-300 bg-white px-2.5 text-sm';

type GrantList = { grants: Grant[] };

/** Shown only to the superadmin. Granting changes no plan, price or quota for anybody else. */
export function TelegramGrantsPanel() {
    const [grants, setGrants] = useState<Grant[] | null>(null);
    const [error, setError] = useState('');
    const [busy, setBusy] = useState(false);
    const load = useCallback(async () => {
        try { const result = await requestAdminJson<GrantList>(endpoint); setGrants(result.grants); setError(''); }
        catch (failure) { setError(failure instanceof Error ? failure.message : 'Přístupy nelze načíst.'); }
    }, []);
    useEffect(() => { void load(); }, [load]);
    async function add(event: FormEvent<HTMLFormElement>) {
        event.preventDefault(); if (busy) return;
        const form = event.currentTarget, data = new FormData(form);
        setBusy(true); setError('');
        try {
            await requestAdminJson(endpoint, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ email: String(data.get('email') ?? ''), note: String(data.get('note') ?? '') }) });
            form.reset(); await load();
        } catch (failure) { setError(failure instanceof Error ? failure.message : 'Přístup nelze přidat.'); }
        finally { setBusy(false); }
    }
    async function revoke(id: string) {
        setBusy(true); setError('');
        try { await requestAdminJson(endpoint, { method: 'DELETE', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ id }) }); await load(); }
        catch (failure) { setError(failure instanceof Error ? failure.message : 'Přístup nelze odebrat.'); }
        finally { setBusy(false); }
    }
    return <details className="rounded-xl border border-slate-200 bg-white p-4 text-sm">
        <summary className="cursor-pointer font-semibold text-slate-800">Neomezený přístup přes Telegram ({grants?.length ?? '…'})</summary>
        <p className="mt-2 text-slate-600">Účet s přístupem používá plného avatara v Telegramu bez kvóty a bez předplatného Full. Přístup se váže na ověřený e-mail účtu na pavolhejny.cz/avatar; Telegram si uživatel propojí sám v sekci Připojení. Ostatní uživatelé, web i MCP mají své limity beze změny.</p>
        <form className="mt-3 flex flex-wrap items-end gap-2" onSubmit={add}>
            <label className="text-xs font-medium text-slate-700">E-mail účtu<input className={field + ' mt-1 block w-72'} name="email" type="email" required maxLength={254} /></label>
            <label className="text-xs font-medium text-slate-700">Poznámka<input className={field + ' mt-1 block w-56'} name="note" maxLength={200} /></label>
            <Button size="sm" disabled={busy}>Udělit přístup</Button>
        </form>
        {error && <p role="alert" className="mt-2 text-red-700">{error}</p>}
        {grants && grants.length > 0 && <ul className="mt-3 divide-y divide-slate-100">{grants.map((grant) => <li key={grant.id} className="flex flex-wrap items-center justify-between gap-2 py-2">
            <span><span className="font-medium">{grant.email}</span>{grant.note && ` · ${grant.note}`}
                <span className="block text-xs text-slate-500">{grant.principalExists ? (grant.telegramLinked ? 'Telegram propojený' : 'Telegram zatím nepropojený') : 'Účet avatara zatím neexistuje'} · udělil {grant.createdBy}</span></span>
            <Button size="sm" variant="outline" disabled={busy} onClick={() => void revoke(grant.id)}>Odebrat</Button>
        </li>)}</ul>}
    </details>;
}
