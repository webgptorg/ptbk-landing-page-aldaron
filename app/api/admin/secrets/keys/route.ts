import type { NextRequest } from 'next/server';
import { readBoundedJson } from '@/lib/api/readBoundedJson';
import { secretKeyFingerprint } from '@/lib/secrets/secretCrypto';
import { createRecipientKey, listRecipientKeys } from '@/lib/secrets/secretDatabase';
import { createKeySchema } from '@/lib/secrets/secretModel';
import { requireSecretsAdmin, secretFailure, secretJson } from '@/lib/secrets/secretApi';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/** Public keys and their passphrase/recovery-wrapped private keys. The server cannot unwrap either. */
export async function GET(request: NextRequest) {
    const admin = await requireSecretsAdmin(request);
    if (!('actor' in admin)) return admin;
    try { return secretJson({ keys: await listRecipientKeys() }); }
    catch (error) { return secretFailure(error, 'Klíče se teď nepodařilo načíst.'); }
}

/** Creating a key also rotates: the previous active key is retired atomically and stays usable for decryption. */
export async function POST(request: NextRequest) {
    const admin = await requireSecretsAdmin(request);
    if (!('actor' in admin)) return admin;
    const input = createKeySchema.safeParse(await readBoundedJson(request, 16_384));
    if (!input.success) return secretJson({ error: 'Klíč není platný.' }, 400);
    try {
        if (await secretKeyFingerprint(input.data.publicKey) !== input.data.fingerprint) return secretJson({ error: 'Otisk klíče nesouhlasí.' }, 400);
        await createRecipientKey(input.data, admin.actor);
        return secretJson({ id: input.data.id }, 201);
    } catch (error) { return secretFailure(error, 'Klíč se nepodařilo uložit.'); }
}
