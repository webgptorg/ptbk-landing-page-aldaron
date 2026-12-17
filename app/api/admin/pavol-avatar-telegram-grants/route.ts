import { NextResponse, type NextRequest } from 'next/server';
import { z } from 'zod';
import { getUnauthorizedResponseOrNull } from '@/lib/admin/adminApiGuard';
import { getAdminIdentityForSession } from '@/lib/admin/adminIdentity';
import { ADMIN_SESSION_COOKIE_NAME } from '@/lib/admin/adminConstants';
import { readBoundedJson } from '@/lib/api/readBoundedJson';
import { channelGrantInputSchema, createAvatarTelegramGrant, listAvatarTelegramGrants, revokeAvatarTelegramGrant } from '@/lib/pavol-avatar/integrations/channelGrants';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
const headers = { 'Cache-Control': 'private, no-store', 'Referrer-Policy': 'no-referrer' };
const json = (body: unknown, status = 200) => NextResponse.json(body, { status, headers });

/** Unlimited Telegram access is a superadmin decision; the shared guard keeps this unknown section superadmin-only. */
async function superadmin(request: NextRequest): Promise<string | NextResponse> {
    const rejected = await getUnauthorizedResponseOrNull(request);
    if (rejected) return rejected;
    const identity = await getAdminIdentityForSession(request.cookies.get(ADMIN_SESSION_COOKIE_NAME)?.value).catch(() => null);
    return identity?.isSuperAdmin ? identity.username : json({ error: 'Forbidden' }, 403);
}
function failure(error: unknown) {
    const status = error instanceof Error && 'status' in error && typeof error.status === 'number' ? error.status : 503;
    return json({ error: status < 500 && error instanceof Error ? error.message : 'Přístupy teď nejsou dostupné.' }, status);
}

export async function GET(request: NextRequest) {
    const actor = await superadmin(request);
    if (typeof actor !== 'string') return actor;
    try { return json({ grants: await listAvatarTelegramGrants() }); } catch (error) { return failure(error); }
}
export async function POST(request: NextRequest) {
    const actor = await superadmin(request);
    if (typeof actor !== 'string') return actor;
    const input = channelGrantInputSchema.safeParse(await readBoundedJson(request, 2048));
    if (!input.success) return json({ error: 'Zadejte platný e-mail účtu avatara.' }, 400);
    try { await createAvatarTelegramGrant(input.data, actor); return json({ created: true }, 201); } catch (error) { return failure(error); }
}
export async function DELETE(request: NextRequest) {
    const actor = await superadmin(request);
    if (typeof actor !== 'string') return actor;
    const input = z.object({ id: z.string().uuid() }).strict().safeParse(await readBoundedJson(request, 512));
    if (!input.success) return json({ error: 'Vyberte přístup.' }, 400);
    try {
        return await revokeAvatarTelegramGrant(input.data.id, actor) ? json({ revoked: true }) : json({ error: 'Přístup už byl odebraný.' }, 409);
    } catch (error) { return failure(error); }
}
