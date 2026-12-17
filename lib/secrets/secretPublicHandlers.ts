import 'server-only';
import type { NextRequest } from 'next/server';
import { readBoundedJson } from '@/lib/api/readBoundedJson';
import { readClientIpAddress } from '@/lib/api/readClientIpAddress';
import { getCrossSiteResponseOrNull } from '@/lib/api/getCrossSiteResponseOrNull';
import { requestTokenHash } from './secretCrypto';
import { hitSecretRateLimit, readActiveRecipientKey, readPublicRequest, submitSecret } from './secretDatabase';
import { publicRequestLookupSchema, publicSubmissionSchema } from './secretModel';
import { SECRET_RESPONSE_HEADERS, secretFailure, secretJson } from './secretApi';

/** Generous for legitimate senders, but bounded so a stranger cannot flood the inbox or probe links. */
export const SECRET_PUBLIC_LIMITS = {
    lookup: { limit: 30, windowSeconds: 600 },
    submit: { limit: 10, windowSeconds: 600 },
    directGlobal: { limit: 200, windowSeconds: 86_400 },
} as const;
const MAX_BODY_BYTES = 72_000;

function refuseCrossSite(request: NextRequest) {
    const refused = getCrossSiteResponseOrNull(request);
    if (refused) refused.headers.set('Cache-Control', SECRET_RESPONSE_HEADERS['Cache-Control']);
    return refused;
}
const subject = (request: Request) => readClientIpAddress(request) ?? 'unknown';

/** POST, so the capability never appears in a URL, access log or Referer. */
export async function handleSecretRequestLookup(request: NextRequest) {
    const refused = refuseCrossSite(request);
    if (refused) return refused;
    try {
        if (!await hitSecretRateLimit('lookup', subject(request), SECRET_PUBLIC_LIMITS.lookup.limit, SECRET_PUBLIC_LIMITS.lookup.windowSeconds)) {
            return secretJson({ error: 'limited' }, 429);
        }
        const input = publicRequestLookupSchema.safeParse(await readBoundedJson(request, 1024));
        if (!input.success) return secretJson({ state: 'unavailable' });
        const view = await readPublicRequest(await requestTokenHash(input.data.token));
        if (!view || view.state === 'closed' || view.state === 'expired') return secretJson({ state: 'unavailable' });
        if (view.state === 'received') return secretJson({ state: 'received' });
        const key = await readActiveRecipientKey();
        if (!key) return secretJson({ error: 'not_ready' }, 503);
        return secretJson({ state: 'pending', request: { id: view.id, language: view.language, title: view.title, instructions: view.instructions, expiresAt: view.expiresAt }, key });
    } catch (error) { return secretFailure(error); }
}

export async function handleSecretSubmission(request: NextRequest) {
    const refused = refuseCrossSite(request);
    if (refused) return refused;
    try {
        if (!await hitSecretRateLimit('submit', subject(request), SECRET_PUBLIC_LIMITS.submit.limit, SECRET_PUBLIC_LIMITS.submit.windowSeconds)) {
            return secretJson({ error: 'limited' }, 429);
        }
        const input = publicSubmissionSchema.safeParse(await readBoundedJson(request, MAX_BODY_BYTES));
        if (!input.success) return secretJson({ error: 'invalid' }, 400);
        if (input.data.kind === 'direct' && !await hitSecretRateLimit('direct-global', 'all', SECRET_PUBLIC_LIMITS.directGlobal.limit, SECRET_PUBLIC_LIMITS.directGlobal.windowSeconds)) {
            return secretJson({ error: 'limited' }, 429);
        }
        const tokenHash = input.data.kind === 'request' ? await requestTokenHash(input.data.token) : null;
        const outcome = await submitSecret(input.data, tokenHash);
        switch (outcome) {
            case 'received': return secretJson({ state: 'received' });
            case 'stale_key': return secretJson({ error: 'stale_key' }, 409);
            case 'invalid': return secretJson({ error: 'invalid' }, 400);
            case 'conflict': return secretJson({ error: 'invalid' }, 409);
            // An unknown, used, revoked or expired link looks the same from outside.
            default: return secretJson({ error: 'unavailable' }, 410);
        }
    } catch (error) { return secretFailure(error); }
}
