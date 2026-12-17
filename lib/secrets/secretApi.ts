import 'server-only';
import { NextResponse, type NextRequest } from 'next/server';
import { getUnauthorizedResponseOrNull } from '@/lib/admin/adminApiGuard';
import { getAdminIdentityForSession } from '@/lib/admin/adminIdentity';
import { ADMIN_SESSION_COOKIE_NAME } from '@/lib/admin/adminConstants';
import { canAccessSecretsAdministration } from '@/lib/admin/adminPermissions';
import { SecretStoreError } from './secretDatabase';

/** Secret endpoints are never cached, indexed, framed or followed by a Referer. */
export const SECRET_RESPONSE_HEADERS = {
    'Cache-Control': 'private, no-store, max-age=0',
    'Referrer-Policy': 'no-referrer',
    'X-Robots-Tag': 'noindex, nofollow, noarchive',
    'X-Content-Type-Options': 'nosniff',
} as const;

export function secretJson(body: unknown, status = 200): NextResponse {
    return NextResponse.json(body, { status, headers: SECRET_RESPONSE_HEADERS });
}
/** Never echo an exception: only fixed, content-free messages leave the server. */
export function secretFailure(error: unknown, fallback = 'Služba Secrets teď není dostupná.'): NextResponse {
    if (error instanceof SecretStoreError) {
        const message = { unavailable: fallback, not_found: 'Položka nebyla nalezena.', conflict: 'Položka se mezitím změnila. Načtěte ji znovu.',
            invalid: 'Požadavek není platný.', limited: 'Příliš mnoho pokusů.' }[error.code];
        return secretJson({ error: message }, error.status);
    }
    return secretJson({ error: fallback }, 503);
}

/**
 * Secrets belong to the environment superadmin. A delegated account never gains them from any grant, so this is
 * checked here in addition to the shared guard (which already keeps unknown sections superadmin-only).
 */
export async function requireSecretsAdmin(request: NextRequest): Promise<{ actor: string } | NextResponse> {
    const rejected = await getUnauthorizedResponseOrNull(request);
    if (rejected) {
        rejected.headers.set('Cache-Control', SECRET_RESPONSE_HEADERS['Cache-Control']);
        return rejected;
    }
    try {
        const identity = await getAdminIdentityForSession(request.cookies.get(ADMIN_SESSION_COOKIE_NAME)?.value);
        if (!identity || !canAccessSecretsAdministration(identity)) return secretJson({ error: 'Forbidden' }, 403);
        return { actor: identity.username };
    } catch { return secretJson({ error: 'Přihlášení teď nelze ověřit.' }, 503); }
}
