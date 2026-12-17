import type { NextRequest } from 'next/server';
import { z } from 'zod';
import { readBoundedJson } from '@/lib/api/readBoundedJson';
import { createSecretRequest, listSecretItems } from '@/lib/secrets/secretDatabase';
import { createRequestSchema } from '@/lib/secrets/secretModel';
import { requireSecretsAdmin, secretFailure, secretJson } from '@/lib/secrets/secretApi';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest) {
    const admin = await requireSecretsAdmin(request);
    if (!('actor' in admin)) return admin;
    const offset = z.coerce.number().int().min(0).max(1_000_000).safeParse(request.nextUrl.searchParams.get('offset') ?? 0);
    if (!offset.success) return secretJson({ error: 'Neplatná stránka.' }, 400);
    try { return secretJson(await listSecretItems(offset.data)); }
    catch (error) { return secretFailure(error, 'Secrets se teď nepodařilo načíst.'); }
}

/** Creates a request. The browser generated the link capability and sends only its hash and an encrypted copy. */
export async function POST(request: NextRequest) {
    const admin = await requireSecretsAdmin(request);
    if (!('actor' in admin)) return admin;
    const input = createRequestSchema.safeParse(await readBoundedJson(request, 8192));
    if (!input.success) return secretJson({ error: 'Vyplňte název a platnost požadavku.' }, 400);
    if (input.data.linkEnvelope.ctx !== `request-link:${input.data.id}`) return secretJson({ error: 'Požadavek není platný.' }, 400);
    try {
        const expiresAt = new Date(Date.now() + input.data.expiresInHours * 3_600_000).toISOString();
        await createSecretRequest({ ...input.data, expiresAt }, admin.actor);
        return secretJson({ id: input.data.id, expiresAt }, 201);
    } catch (error) { return secretFailure(error, 'Požadavek se nepodařilo vytvořit.'); }
}
