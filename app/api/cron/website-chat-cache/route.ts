import { timingSafeEqual } from 'node:crypto';
import { siteAgentSubject } from '@/lib/site-agents/siteAgentSubject';
import { warmPublicChatSuggestions } from '@/lib/messages/publicChatCache';
import { pruneExpiredChatReplyCache } from '@/lib/messages/chatReplyCache';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
export const maxDuration = 120;

export async function GET(request: Request) {
    const secret = process.env.CRON_SECRET?.trim();
    const authorization = Buffer.from(request.headers.get('authorization') ?? '');
    const expected = Buffer.from(`Bearer ${secret ?? ''}`);
    if (!secret || authorization.length !== expected.length || !timingSafeEqual(authorization, expected)) return Response.json({ error: 'Unauthorized' }, { status: 401 });
    await pruneExpiredChatReplyCache();
    try {
        const results = await Promise.all((['cs', 'en'] as const).map(language => warmPublicChatSuggestions(siteAgentSubject('homepage', language))));
        return Response.json({ results }, { headers: { 'Cache-Control': 'no-store' } });
    } catch { return Response.json({ error: 'Cache unavailable' }, { status: 503 }); }
}
