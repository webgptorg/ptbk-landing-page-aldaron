import type { NextRequest } from 'next/server';
import { z } from 'zod';
import { readBoundedJson } from '@/lib/api/readBoundedJson';
import {
    deleteSecretItem, readCiphertextForReencryption, readRequestLinkEnvelope, reencryptSecretItem, reencryptSecretLink,
    revealSecretCiphertext, revokeSecretRequest,
} from '@/lib/secrets/secretDatabase';
import { itemActionSchema } from '@/lib/secrets/secretModel';
import { requireSecretsAdmin, secretFailure, secretJson } from '@/lib/secrets/secretApi';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/**
 * One explicit action per request. The response carries ciphertext at most; decryption happens only in the
 * administrator's browser with the unlocked private key.
 */
export async function POST(request: NextRequest, context: { params: Promise<{ itemId: string }> }) {
    const admin = await requireSecretsAdmin(request);
    if (!('actor' in admin)) return admin;
    const id = z.string().uuid().safeParse((await context.params).itemId);
    const input = itemActionSchema.safeParse(await readBoundedJson(request, 72_000));
    if (!id.success || !input.success) return secretJson({ error: 'Požadavek není platný.' }, 400);
    try {
        const action = input.data;
        switch (action.action) {
            case 'reveal': {
                const envelope = await revealSecretCiphertext(id.data, admin.actor);
                return envelope ? secretJson({ envelope }) : secretJson({ error: 'Tajemství už není uložené.' }, 404);
            }
            case 'link': {
                const envelope = await readRequestLinkEnvelope(id.data);
                return envelope ? secretJson({ envelope }) : secretJson({ error: 'Odkaz už nelze použít.' }, 404);
            }
            case 'revoke':
                return await revokeSecretRequest(id.data, admin.actor) ? secretJson({ revoked: true }) : secretJson({ error: 'Požadavek už nelze odvolat.' }, 409);
            case 'delete':
                return await deleteSecretItem(id.data, admin.actor) ? secretJson({ deleted: true }) : secretJson({ error: 'Položka už byla smazána.' }, 409);
            case 'reencrypt': {
                if (action.envelope.ctx.split(':')[1] !== id.data) return secretJson({ error: 'Požadavek není platný.' }, 400);
                return await reencryptSecretItem(id.data, action.fromKeyId, action.envelope, admin.actor)
                    ? secretJson({ reencrypted: true }) : secretJson({ error: 'Položka se mezitím změnila.' }, 409);
            }
            case 'reencrypt-link':
                return await reencryptSecretLink(id.data, action.fromKeyId, action.envelope, admin.actor)
                    ? secretJson({ reencrypted: true }) : secretJson({ error: 'Položka se mezitím změnila.' }, 409);
        }
    } catch (error) { return secretFailure(error); }
}

/** Ciphertext for re-encryption only (rotation); no plaintext is involved on the server. */
export async function GET(request: NextRequest, context: { params: Promise<{ itemId: string }> }) {
    const admin = await requireSecretsAdmin(request);
    if (!('actor' in admin)) return admin;
    const id = z.string().uuid().safeParse((await context.params).itemId);
    if (!id.success) return secretJson({ error: 'Požadavek není platný.' }, 400);
    try { return secretJson(await readCiphertextForReencryption(id.data)); }
    catch (error) { return secretFailure(error); }
}
