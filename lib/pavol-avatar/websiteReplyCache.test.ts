import { randomUUID } from 'node:crypto';
import { beforeEach, expect, it, vi } from 'vitest';
vi.mock('server-only', () => ({}));
const mocks = vi.hoisted(() => ({ rpc: vi.fn(), from: vi.fn(), run: vi.fn(), read: vi.fn(), write: vi.fn(), cache: new Map<string,string>() }));
vi.mock('./database', () => ({ getAvatarDatabase: () => mocks }));
vi.mock('./access', () => ({ getAvatarAccess: async () => ({ plan: 'free', periodStart: '2026-12-01', limit: 10 }) }));
vi.mock('@/lib/agents/agentDatabase', () => ({ loadManagedAgent: async () => ({ id: 'avatar', name: 'Avatar', bookSource: 'AGENT Avatar', isEnabled: true }) }));
vi.mock('@/lib/agents/agentRuntime', () => ({ runManagedAgent: mocks.run }));
vi.mock('@/lib/messages/chatReplyCache', async importOriginal => {
    const actual = await importOriginal<typeof import('@/lib/messages/chatReplyCache')>();
    return { ...actual, readChatReplyCache: mocks.read, writeChatReplyCache: mocks.write };
});
import { askAvatar } from './service';
beforeEach(() => {
    vi.clearAllMocks(); mocks.cache.clear();
    mocks.read.mockImplementation(async (key:string) => mocks.cache.get(key) ?? null);
    mocks.write.mockImplementation(async (key:string, reply:string) => { mocks.cache.set(key, reply); return true; });
    mocks.from.mockImplementation(() => {
        const builder = { select: () => builder, eq: () => builder, order: () => builder, limit: async () => ({ data: [], error: null }) };
        return builder;
    });
    mocks.rpc.mockImplementation(async (name: string) => name === 'avatar_begin_website_chat_turn'
        ? { data: { isNew: true, turn: { id: randomUUID(), status: 'pending' } }, error: null }
        : { data: true, error: null });
    mocks.run.mockResolvedValue('Account reply');
});
it('reuses only the authenticated principal’s exact web request, while reserving and recording each turn', async () => {
    const one = { id: randomUUID(), email: 'one@example.invalid' }, two = { id: randomUUID(), email: 'two@example.invalid' };
    const question = { prompt: 'What AI work is worthwhile?', channel: 'web' as const, language: 'en' as const };
    expect(await askAvatar(one, question)).toMatchObject({ reply: 'Account reply' });
    expect(await askAvatar(one, question)).toMatchObject({ reply: 'Account reply', cached: true });
    expect(await askAvatar(two, question)).not.toHaveProperty('cached');
    expect(mocks.run).toHaveBeenCalledTimes(2);
    expect(mocks.rpc.mock.calls.filter(([name]) => name === 'avatar_begin_website_chat_turn')).toHaveLength(3);
    expect(mocks.rpc.mock.calls.filter(([name]) => name === 'avatar_finish_chat_turn')).toHaveLength(3);
    mocks.rpc.mockResolvedValueOnce({ error: { message: 'avatar_quota_exceeded' } });
    await expect(askAvatar(one, question)).rejects.toMatchObject({ status: 429 });
    expect(mocks.run).toHaveBeenCalledTimes(2);
});
