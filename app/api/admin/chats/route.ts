import { getUnauthorizedResponseOrNull } from '@/lib/admin/adminApiGuard';
import { listAdminChats, loadAdminChat } from '@/lib/chats/adminChatDatabase';
import { NextResponse, type NextRequest } from 'next/server';
import { z } from 'zod';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
const headers = { 'Cache-Control': 'private, no-store', 'Referrer-Policy': 'no-referrer' };
const uuid = z.string().uuid();
const filters = z.object({
    agentId: uuid.optional(), source: z.enum(['homepage', 'avatar', 'message', 'comparison', 'promptbook-homepage']).optional(),
    channel: z.enum(['web', 'telegram', 'mcp']).optional(),
    language: z.enum(['cs', 'en']).optional(), messageId: uuid.optional(), browserId: uuid.optional(),
});

function parseChatKey(key: string) {
    const [sourceKey, first, second, ...extra] = key.split(':');
    if (extra.length || !uuid.safeParse(first).success) return null;
    if (sourceKey === 'message') return uuid.safeParse(second).success ? { sourceKey, messageId: first, conversationId: second } : null;
    if (second !== undefined || !/^(?:pavol-(?:cs|en)|site-(?:pavol-avatar|comparison|homepage)-(?:cs|en)|avatar-(?:account|telegram|mcp))$/.test(sourceKey)) return null;
    return { sourceKey, conversationId: first };
}

export async function GET(request: NextRequest) {
    const denied = await getUnauthorizedResponseOrNull(request);
    if (denied) return denied;
    const query = request.nextUrl.searchParams;
    const offset = query.get('offset') ?? '0';
    if (!/^\d{1,8}$/.test(offset)) return NextResponse.json({ error: 'Neplatná stránka.' }, { status: 400, headers });
    try {
        const key = query.get('chat');
        if (key !== null) {
            const scope = parseChatKey(key);
            const detail = scope && await loadAdminChat(scope, Number(offset));
            return detail ? NextResponse.json(detail, { headers }) : NextResponse.json({ error: 'Chat nebyl nalezen.' }, { status: 404, headers });
        }
        const parsed = filters.safeParse(Object.fromEntries(query));
        if (!parsed.success) return NextResponse.json({ error: 'Neplatný filtr chatů.' }, { status: 400, headers });
        return NextResponse.json(await listAdminChats(parsed.data, Number(offset)), { headers });
    } catch {
        return NextResponse.json({ error: 'Konverzace se teď nepodařilo načíst.' }, { status: 503, headers });
    }
}
