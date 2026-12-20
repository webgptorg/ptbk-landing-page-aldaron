import { expect, it, vi } from 'vitest';
import { telegramGuestKey } from './telegramGuest';
import { askAvatar } from './service';

const mocks = vi.hoisted(() => ({ rpc: vi.fn(), run: vi.fn(), access: vi.fn(), from: vi.fn() }));
vi.mock('server-only', () => ({}));
vi.mock('./database', () => ({ getAvatarDatabase: () => mocks }));
vi.mock('./access', () => ({ getAvatarAccess: mocks.access }));
vi.mock('@/lib/agents/agentDatabase', () => ({ loadManagedAgent: async () => ({ isEnabled: true }) }));
vi.mock('@/lib/agents/agentRuntime', () => ({ runManagedAgent: mocks.run }));
vi.mock('@/lib/messages/messageAttachmentDatabase', () => ({}));
vi.mock('@/lib/messages/messageChatContext', () => ({ selectMessageChatContext: () => [] }));
vi.mock('@/lib/messages/messageAttachments', async () => ({ messageAttachmentSchema: (await import('zod')).z.never() }));
vi.mock('@/lib/site-agents/registry', () => ({ SITE_AGENT_EMBEDS: { 'pavol-avatar': { agentId: 'avatar' } } }));
vi.mock('@/lib/site-agents/pavolAvatarContext', () => ({ createPavolAvatarContext: () => ({}), pavolAvatarInstructions: () => '' }));

const principal = { id: 'guest', email: telegramGuestKey('777') };
const question = { prompt: 'Ahoj', channel: 'telegram' as const, telegramUserId: '777' };

it('rejects guest identity reuse across channels, senders and grants', async () => {
    for (const change of [{ channel: 'web' as const }, { channel: 'mcp' as const }, { telegramUserId: '888' }, { quotaExempt: true }]) {
        await expect(askAvatar(principal, { ...question, ...change })).rejects.toMatchObject({ status: 403 });
    }
});

it('reserves ten guest turns per Prague day before inference, without paid access', async () => {
    vi.useFakeTimers();
    try {
        vi.setSystemTime(new Date('2026-03-29T21:59:00Z'));
        const used = new Map<string, number>();
        mocks.rpc.mockImplementation(async (name, args) => {
            if (name === 'avatar_finish_chat_turn') return { data: true };
            expect(name).toBe('avatar_begin_integration_chat_turn');
            expect(args).toMatchObject({ p_limit: 10, p_quota_exempt: false, p_telegram_user_id: '777', p_principal_id: 'guest' });
            const count = used.get(args.p_period_start) ?? 0;
            if (count >= args.p_limit) return { error: { message: 'avatar_quota_exceeded' } };
            used.set(args.p_period_start, count + 1);
            return { data: { isNew: true, turn: { id: args.p_request_id } } };
        });
        mocks.from.mockReturnValue({ select: vi.fn().mockReturnThis(), eq: vi.fn().mockReturnThis(),
            order: vi.fn().mockReturnThis(), limit: async () => ({ data: [] }) });
        mocks.run.mockResolvedValue('Ahoj!');
        for (let n = 0; n < 10; n++) await askAvatar(principal, question);
        await expect(askAvatar(principal, question)).rejects.toMatchObject({ status: 429, message: expect.stringContaining('po půlnoci') });
        expect(mocks.run).toHaveBeenCalledTimes(10);
        vi.setSystemTime(new Date('2026-03-29T22:00:00Z'));
        await expect(askAvatar(principal, question)).resolves.toMatchObject({ reply: 'Ahoj!' });
        expect(mocks.access).not.toHaveBeenCalled();
    } finally { vi.useRealTimers(); }
});
