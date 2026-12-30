import 'server-only';

import { createHash } from 'node:crypto';
import { getAgentDatabase } from '@/lib/agents/agentDatabase';
import type { ManagedAgent } from '@/lib/agents/agentModel';
import type { MessageChatTurn } from './messageTypes';
import { CHAT_REPLY_MAX_CHARACTERS } from './messageChatLimits';

const CACHE_TTL_MS = 24 * 60 * 60 * 1000;

/** Do not create a second copy of contact details, secrets, or uploaded material. */
export function canCacheChatTurns(turns: readonly MessageChatTurn[]) {
    return turns.every(turn => !turn.attachments?.length && !turn.voice &&
        !/(?:[\w.%+-]+@[\w.-]+\.[a-z]{2,}|(?:\+?\d[\s().-]*){8,}|\b(?:password|heslo|api[ _-]?key|secret|token|rodné číslo|bank account|číslo účtu)\b)/i.test(turn.content));
}

/** The key changes immediately with a Book edit, source, locale, policy, context or exact model input. */
export function chatReplyCacheKey(scope: string, agent: ManagedAgent, instructions: string, modelInput: string) {
    return createHash('sha256').update(JSON.stringify(['website-chat-v1', scope, agent.id, agent.bookSource, instructions, modelInput])).digest('hex');
}

export async function readChatReplyCache(key: string): Promise<string | null> {
    try {
        const { data, error } = await getAgentDatabase().from('website_chat_reply_cache').select('reply')
            .eq('cache_key', key).gt('expires_at', new Date().toISOString()).maybeSingle();
        return !error && typeof data?.reply === 'string' && data.reply.trim() && data.reply.length <= CHAT_REPLY_MAX_CHARACTERS ? data.reply : null;
    } catch { return null; }
}

export async function writeChatReplyCache(key: string, reply: string): Promise<boolean> {
    if (!reply.trim() || reply.length > CHAT_REPLY_MAX_CHARACTERS) return false;
    try {
        const { error } = await getAgentDatabase().from('website_chat_reply_cache').upsert({
            cache_key: key, reply, expires_at: new Date(Date.now() + CACHE_TTL_MS).toISOString(),
        });
        return !error;
    } catch { return false; }
}

export async function claimChatReplyCache(key: string): Promise<boolean> {
    try {
        const { data, error } = await getAgentDatabase().rpc('claim_website_chat_reply_cache', { p_key: key });
        return !error && data === true;
    } catch { return false; }
}

export async function pruneExpiredChatReplyCache() {
    try { await getAgentDatabase().from('website_chat_reply_cache').delete().lt('expires_at', new Date().toISOString()); }
    catch { /* Cache maintenance never interrupts the conversation. */ }
}
