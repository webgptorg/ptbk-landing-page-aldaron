import 'server-only';
import { loadManagedAgent } from '@/lib/agents/agentDatabase';
import { runManagedAgent } from '@/lib/agents/agentRuntime';
import { SITE_AGENT_EMBEDS } from '@/lib/site-agents/registry';
import { createPavolAvatarContext, pavolAvatarInstructions } from '@/lib/site-agents/pavolAvatarContext';
import { getAvatarDatabase } from '@/lib/pavol-avatar/database';
import { AvatarIntegrationError, hashCredential } from './credentials';

// The client hint is only a throttle key, never proof of identity. Anonymous
// requests cannot read or append account conversations, even with a known UUID.
async function reserve(key: string, count: number) {
    const { data, error } = await getAvatarDatabase().rpc('avatar_allow_auth_attempt', {
        attempt_key: 'mcp:guest:' + key, attempt_limit: count, window_seconds: 86400,
    });
    if (error) throw new AvatarIntegrationError('Guest service unavailable.', 503);
    if (data !== true) throw new AvatarIntegrationError('Guest limit reached. Try again after 00:00 UTC.', 429);
}

export async function askGuest(subject: unknown, question: string, language: 'cs' | 'en', signal?: AbortSignal) {
    const id = typeof subject === 'string' && subject.trim() && subject.length <= 512
        ? hashCredential('subject:' + subject) : 'shared';
    // Shared hard ceiling even if an untrusted client rotates its hint.
    await reserve(id, 10);
    await reserve('all', 100);
    const agent = await loadManagedAgent(SITE_AGENT_EMBEDS['pavol-avatar'].agentId);
    if (!agent?.isEnabled) throw new AvatarIntegrationError('Avatar unavailable.', 503);
    const reply = await runManagedAgent(agent, pavolAvatarInstructions(language), JSON.stringify({
        fullContext: createPavolAvatarContext(language, 'mcp'), managedSourceBook: agent.bookSource,
        conversation: [{ role: 'user', content: question }],
    }), signal, []);
    if (!reply.trim() || reply.length > 48000) throw new AvatarIntegrationError('Empty response.', 502);
    return reply.trim();
}
