import 'server-only';
import type { ManagedAgent } from '@/lib/agents/agentModel';
import { loadManagedAgent } from '@/lib/agents/agentDatabase';
import { runManagedAgent } from '@/lib/agents/agentRuntime';
import type { ChatConversationSource } from './messageConversationDatabase';
import type { MessageChatTurn } from './messageTypes';
import { canCacheChatTurns, chatReplyCacheKey, claimChatReplyCache, readChatReplyCache, writeChatReplyCache } from './chatReplyCache';

export type PublicChatSubject = {
    source: ChatConversationSource; rateKey: string; agentId: string; introduction: string;
    markdown: string; context: string; instructions: string; unavailableMessage?: string;
    captureBrowserTelemetry?: boolean; includeSourceBook?: boolean;
    /** Fixed, server-owned questions that may be generated without creating visitor turns. */
    warmSuggestions?: readonly string[];
};

export function publicChatModelInput(subject: PublicChatSubject, agent: ManagedAgent, turns: readonly MessageChatTurn[]) {
    return JSON.stringify({ message: subject.markdown, fullContext: subject.context, conversation: turns,
        ...(subject.includeSourceBook ? { managedSourceBook: agent.bookSource } : {}) });
}

export function publicChatCacheKey(subject: PublicChatSubject, agent: ManagedAgent, turns: readonly MessageChatTurn[], conversationId: string) {
    if (!canCacheChatTurns(turns)) return null;
    // Only a standalone question with the exact public greeting may be reused across visitors.
    // Everything contextual or on a private message link stays within that conversation.
    const standalone = turns.length === 1 || (turns.length === 2 && turns[0].role === 'assistant' && turns[0].content === subject.introduction);
    const publicSource = typeof subject.source !== 'string';
    const scope = JSON.stringify([subject.source, publicSource && standalone ? 'public-first-question' : conversationId]);
    return chatReplyCacheKey(scope, agent, subject.instructions, publicChatModelInput(subject, agent, turns));
}

/** Warm only trusted quick questions; never log fictitious visitor conversations. */
export async function warmPublicChatSuggestions(subject: PublicChatSubject, signal?: AbortSignal) {
    const agent = await loadManagedAgent(subject.agentId);
    if (!agent?.isEnabled || !subject.warmSuggestions?.length) return { ready: 0, pending: 0, failed: 0 };
    const results = await Promise.all(subject.warmSuggestions.map(async question => {
        const turns: MessageChatTurn[] = [...(subject.introduction ? [{ role: 'assistant' as const, content: subject.introduction }] : []), { role: 'user', content: question }];
        const key = publicChatCacheKey(subject, agent, turns, '');
        if (!key) return 'failed';
        if (await readChatReplyCache(key)) return 'ready';
        if (!await claimChatReplyCache(key)) return 'pending';
        try {
            const reply = (await runManagedAgent(agent, subject.instructions, publicChatModelInput(subject, agent, turns), signal)).trim();
            return await writeChatReplyCache(key, reply) ? 'ready' : 'failed';
        } catch { return 'failed'; }
    }));
    return { ready: results.filter(x => x === 'ready').length, pending: results.filter(x => x === 'pending').length, failed: results.filter(x => x === 'failed').length };
}
