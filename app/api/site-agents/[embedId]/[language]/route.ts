import { isAvatarEnabled } from '@/lib/pavol-avatar/config';
import { MESSAGE_RESPONSE_HEADERS } from '@/lib/messages/messageDatabase';
import { respondToPublicChat } from '@/lib/messages/respondToPublicChat';
import { getSiteAgentEmbed, type SiteAgentEmbedId } from '@/lib/site-agents/registry';
import { siteAgentSubject } from '@/lib/site-agents/siteAgentSubject';
import { canAccessSiteAgent } from '@/lib/site-agents/requestAccess';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
export const maxDuration = 120;
export async function POST(request: Request, { params }: { params: Promise<{ embedId: string; language: string }> }) {
    const { embedId, language } = await params;
    const embed = getSiteAgentEmbed(embedId);
    if (!embed || (language !== 'cs' && language !== 'en') || !canAccessSiteAgent(embedId, language, request.headers)) {
        return Response.json({ error: 'Not found.' }, { status: 404, headers: MESSAGE_RESPONSE_HEADERS });
    }
    if (embedId === 'pavol-avatar' && isAvatarEnabled()) {
        return (await import('@/app/api/pavol-avatar/chat/route')).POST(request);
    }
    const origin = request.headers.get('origin');
    if (origin && origin !== new URL(request.url).origin) return Response.json({ error: 'Invalid request.' }, { status: 403, headers: MESSAGE_RESPONSE_HEADERS });
    return respondToPublicChat(request, siteAgentSubject(embedId as SiteAgentEmbedId, language));
}
