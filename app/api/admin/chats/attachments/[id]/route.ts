import type { NextRequest } from 'next/server';
import { z } from 'zod';
import { getUnauthorizedResponseOrNull } from '@/lib/admin/adminApiGuard';
import { loadRecordedChatAttachment } from '@/lib/chats/adminChatDatabase';
import { signStoredObject } from '@/lib/storage/objectStorage';
import { MESSAGE_RESPONSE_HEADERS } from '@/lib/messages/messageDatabase';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
    const denied = await getUnauthorizedResponseOrNull(request);
    if (denied) return denied;
    const { id } = await params;
    const missing = () => new Response(null, { status: 404, headers: MESSAGE_RESPONSE_HEADERS });
    if (!z.string().uuid().safeParse(id).success) return missing();
    try {
        const file = await loadRecordedChatAttachment(id);
        if (!file) return missing();
        return new Response(null, { status: 307, headers: { ...MESSAGE_RESPONSE_HEADERS, Location: await signStoredObject(file.object_key) } });
    } catch {
        return new Response(null, { status: 503, headers: MESSAGE_RESPONSE_HEADERS });
    }
}
