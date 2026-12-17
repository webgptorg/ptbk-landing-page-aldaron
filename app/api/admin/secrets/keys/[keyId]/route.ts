import type { NextRequest } from 'next/server';
import { z } from 'zod';
import { readBoundedJson } from '@/lib/api/readBoundedJson';
import { destroyRecipientKey, rewrapRecipientKey } from '@/lib/secrets/secretDatabase';
import { rewrapKeySchema } from '@/lib/secrets/secretModel';
import { requireSecretsAdmin, secretFailure, secretJson } from '@/lib/secrets/secretApi';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/** Replaces the passphrase and/or recovery wrapping. Revision-checked so a stale tab cannot overwrite a newer one. */
export async function PATCH(request: NextRequest, context: { params: Promise<{ keyId: string }> }) {
    const admin = await requireSecretsAdmin(request);
    if (!('actor' in admin)) return admin;
    const id = z.string().uuid().safeParse((await context.params).keyId);
    const input = rewrapKeySchema.safeParse(await readBoundedJson(request, 8192));
    if (!id.success || !input.success) return secretJson({ error: 'Požadavek není platný.' }, 400);
    try {
        await rewrapRecipientKey(id.data, input.data.revision, input.data.wrappedPrivateKey, input.data.recoveryWrappedPrivateKey, admin.actor);
        return secretJson({ updated: true });
    } catch (error) { return secretFailure(error, 'Klíč se nepodařilo uložit.'); }
}

/** Destroys a retired key's wrapped private key once no stored item depends on it. */
export async function DELETE(request: NextRequest, context: { params: Promise<{ keyId: string }> }) {
    const admin = await requireSecretsAdmin(request);
    if (!('actor' in admin)) return admin;
    const id = z.string().uuid().safeParse((await context.params).keyId);
    if (!id.success) return secretJson({ error: 'Požadavek není platný.' }, 400);
    try {
        const result = await destroyRecipientKey(id.data, admin.actor);
        if (result === 'destroyed') return secretJson({ destroyed: true });
        return secretJson({ error: result === 'active' ? 'Aktivní klíč nelze zničit. Nejdřív vytvořte nový.'
            : result === 'in_use' ? 'Klíč ještě chrání uložené položky. Nejdřív je přešifrujte nebo smažte.' : 'Klíč nebyl nalezen.' },
            result === 'not_found' ? 404 : 409);
    } catch (error) { return secretFailure(error); }
}
