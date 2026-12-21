import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
vi.mock('server-only', () => ({}));
const mocks = vi.hoisted(() => ({ database: vi.fn(), rpc: vi.fn(), ask: vi.fn(), access: vi.fn() }));
vi.mock('@/lib/pavol-avatar/database', () => ({ getAvatarDatabase: mocks.database }));
vi.mock('@/lib/pavol-avatar/service', () => ({ askAvatar: mocks.ask }));
vi.mock('@/lib/pavol-avatar/access', () => ({ getAvatarAccess: mocks.access }));
import { telegramGuestKey, telegramDayKey } from '../telegramGuest';
import { handleAvatarTelegramWebhook } from './telegram';
const secret = 's'.repeat(32);
function update(message: Record<string, unknown>, token: string | null = secret) {
    return new Request('https://pavolhejny.cz/api/pavol-avatar/telegram/webhook', {
        method: 'POST', headers: { 'Content-Type': 'application/json', ...(token ? { 'x-telegram-bot-api-secret-token': token } : {}) },
        body: JSON.stringify({ update_id: 123, message }),
    });
}
beforeEach(() => {
    vi.resetAllMocks();
    vi.stubEnv('PAVOL_AVATAR_TELEGRAM_BOT_TOKEN', '123:' + 'x'.repeat(30));
    vi.stubEnv('PAVOL_AVATAR_TELEGRAM_BOT_USERNAME', 'PavolAvatarBot');
    vi.stubEnv('PAVOL_AVATAR_TELEGRAM_WEBHOOK_SECRET', secret);
    vi.stubGlobal('fetch', vi.fn().mockImplementation(() => Promise.resolve(Response.json({ ok: true }))));
    mocks.database.mockReturnValue({ rpc: mocks.rpc });
});
afterEach(() => { vi.unstubAllEnvs(); vi.unstubAllGlobals(); });
describe('Pavol Avatar Telegram webhook boundary', () => {
    it('rejects forged webhook calls before accessing private records or sending messages', async () => {
        const response = await handleAvatarTelegramWebhook(update({ from: { id: 123 }, chat: { id: 123, type: 'private' }, text: 'Question' }, 'wrong'));
        expect(response.status).toBe(401);
        expect(mocks.database).not.toHaveBeenCalled();
        expect(fetch).not.toHaveBeenCalled();
        expect(mocks.ask).not.toHaveBeenCalled();
    });
    it('ignores groups, bot senders, and mismatched private chat IDs', async () => {
        for (const message of [
            { from: { id: 123 }, chat: { id: -10, type: 'group' }, text: 'Question' },
            { from: { id: 123, is_bot: true }, chat: { id: 123, type: 'private' }, text: 'Question' },
            { from: { id: 123 }, chat: { id: 456, type: 'private' }, text: 'Question' },
        ]) expect((await handleAvatarTelegramWebhook(update(message))).status).toBe(200);
        expect(mocks.database).not.toHaveBeenCalled();
        expect(fetch).not.toHaveBeenCalled();
        expect(mocks.ask).not.toHaveBeenCalled();
    });
    it('acknowledges a durably claimed duplicate without spending allowance or sending a second reply', async () => {
        mocks.rpc.mockResolvedValue({ data: [{ claimed: false, response: null, sent_chunks: 0 }], error: null });
        const response = await handleAvatarTelegramWebhook(update({ from: { id: 123 }, chat: { id: 123, type: 'private' }, text: 'Question' }));
        expect(response.status).toBe(200);
        expect(mocks.rpc).toHaveBeenCalledWith('avatar_claim_telegram_update', expect.objectContaining({ p_update_id: 123, p_telegram_user_id: '123' }));
        expect(fetch).not.toHaveBeenCalled();
        expect(mocks.ask).not.toHaveBeenCalled();
    });
    it('keeps unfinished duplicate leases retryable so crashed workers can be reclaimed', async () => {
        mocks.rpc.mockResolvedValue({ data: [{ claimed: false, pending: true, response: null, sent_chunks: 0 }], error: null });
        const response = await handleAvatarTelegramWebhook(update({ from: { id: 123 }, chat: { id: 123, type: 'private' }, text: 'Question' }));
        expect(response.status).toBe(503);
        expect(fetch).not.toHaveBeenCalled();
    });
    it('resumes an already generated stored reply without running the model again', async () => {
        mocks.rpc.mockResolvedValue({ data: [{ claimed: true, response: 'Saved reply', sent_chunks: 0 }], error: null });
        const mutation = {
            eq: vi.fn().mockReturnThis(),
            select: vi.fn().mockReturnThis(),
            single: vi.fn().mockResolvedValue({ data: { update_id: 123 }, error: null }),
            then: (resolve: (value: { error: null }) => unknown) => Promise.resolve({ error: null }).then(resolve),
        };
        const from = vi.fn().mockReturnValue({ update: vi.fn().mockReturnValue(mutation) });
        mocks.database.mockReturnValue({ rpc: mocks.rpc, from });
        const response = await handleAvatarTelegramWebhook(update({ from: { id: 123 }, chat: { id: 123, type: 'private' }, text: 'Question' }));
        expect(response.status).toBe(200);
        expect(mocks.ask).not.toHaveBeenCalled();
        expect(fetch).toHaveBeenCalledTimes(1);
        const [, init] = vi.mocked(fetch).mock.calls[0];
        expect(JSON.parse(String(init?.body))).toMatchObject({ chat_id: '123', text: 'Saved reply' });
    });
});

describe('Pavol Avatar Telegram access and history', () => {
    const principalId = '33333333-3333-4333-8333-333333333333';
    type Row = Record<string, unknown> | null;
    /** A chainable stand-in for the few PostgREST reads and claim updates the webhook performs. */
    function databaseWith(rows: Record<string, Row>, grant: boolean) {
        const sent: unknown[] = [];
        const from = vi.fn((table: string) => {
            const chain: Record<string, unknown> = {};
            for (const name of ['select', 'eq', 'is', 'update']) chain[name] = vi.fn((value?: unknown) => { if (name === 'update') sent.push(value); return chain; });
            chain.maybeSingle = vi.fn().mockResolvedValue({ data: rows[table] ?? null, error: null });
            let guestKey = '';
            chain.upsert = vi.fn().mockResolvedValue({ error: null });
            chain.eq = vi.fn((column, value) => { if (column === 'email') guestKey = value; return chain; });
            chain.single = vi.fn(async () => ({ data: table === 'avatar_principals'
                ? { id: 'guest-id', email: guestKey } : { update_id: 123 }, error: null }));
            chain.then = (resolve: (value: { error: null }) => unknown) => Promise.resolve({ error: null }).then(resolve);
            return chain;
        });
        mocks.rpc.mockImplementation((name: string) => Promise.resolve(name === 'avatar_claim_telegram_update'
            ? { data: [{ claimed: true, response: null, sent_chunks: 0 }], error: null }
            : name === 'avatar_has_channel_grant' ? { data: grant, error: null } : { data: null, error: null }));
        mocks.database.mockReturnValue({ rpc: mocks.rpc, from });
        return sent;
    }
    const message = (text: string) => update({ from: { id: 777 }, chat: { id: 777, type: 'private' }, text });
    const replies = () => vi.mocked(fetch).mock.calls.map(([, init]) => (JSON.parse(String(init?.body)) as { text: string }).text);

    it('tells an unlinked sender it is an AI avatar whose conversations Pavol may read, without running the model', async () => {
        databaseWith({}, false);
        expect((await handleAvatarTelegramWebhook(message('/start'))).status).toBe(200);
        expect(replies()[0]).toMatch(/AI avatar, ne živý Pavol.*Pavol je může číst ve své administraci/);
        expect(mocks.ask).not.toHaveBeenCalled();
    });

    it('uses Prague calendar days across winter and summer', () => {
        expect(telegramDayKey(new Date('2026-12-20T22:59Z'))).toContain('2026-12-20');
        expect(telegramDayKey(new Date('2026-12-20T23:00Z'))).toContain('2026-12-21');
        expect(telegramDayKey(new Date('2026-06-20T22:00Z'))).toContain('2026-06-21');
    });

    it('answers directly without login and keeps commands outside usage', async () => {
        databaseWith({}, false);
        for (const command of ['/start', '/help', '/privacy', '/start broken', '/disconnect']) {
            await handleAvatarTelegramWebhook(message(command));
        }
        expect(replies()[0]).toContain('10 zpráv zdarma bez přihlášení');
        expect(mocks.ask).not.toHaveBeenCalled();
        mocks.ask.mockResolvedValue({ reply: 'Odpověď', firstGuestTurn: true });
        await handleAvatarTelegramWebhook(message('Otázka'));
        expect(mocks.ask).toHaveBeenCalledWith({ id: 'guest-id', email: telegramGuestKey('777') },
            expect.objectContaining({ telegramUserId: '777', quotaExempt: false }));
        expect(mocks.access).not.toHaveBeenCalled();
        expect(replies().at(-1)).toMatch(/AI avatar[\s\S]*Odpověď/);
        expect(telegramGuestKey('777')).not.toBe(telegramGuestKey('778'));
    });

    it('routes photos and static stickers through the normal quota without executing captions', async () => {
        databaseWith({}, false);
        mocks.ask.mockResolvedValue({ reply: 'OK' });
        for (const media of [
            { photo: [{ file_id: 'photo' }], caption: '/disconnect' },
            { document: { file_id: 'doc', mime_type: 'image/png' } },
            { sticker: { file_id: 's', is_video: false, is_animated: false, emoji: '👍' } },
        ]) {
            await handleAvatarTelegramWebhook(update({ from: { id: 777 }, chat: { id: 777, type: 'private' }, ...media }));
            expect(mocks.ask).toHaveBeenLastCalledWith(expect.anything(), expect.objectContaining({
                telegramImage: expect.any(Function), quotaExempt: false,
            }));
        }
        expect(mocks.ask.mock.calls[0][1].prompt).toBe('[Foto] /disconnect');
        expect(mocks.ask).toHaveBeenCalledTimes(3);
        expect(fetch).toHaveBeenCalledTimes(3);
    });

    it('gives an explicitly granted account the full avatar without the paid plan and records its Telegram identity', async () => {
        databaseWith({ pavol_avatar_telegram_links: { user_id: principalId }, avatar_principals: { id: principalId, email: 'owner@example.test' } }, true);
        mocks.ask.mockResolvedValue({ reply: 'x'.repeat(9000), conversationId: 'c' });
        expect((await handleAvatarTelegramWebhook(message('Otázka'))).status).toBe(200);
        expect(mocks.access).not.toHaveBeenCalled();
        expect(mocks.ask).toHaveBeenCalledWith({ id: principalId, email: 'owner@example.test' }, expect.objectContaining({
            channel: 'telegram', quotaExempt: true, telegramUserId: '777', prompt: 'Otázka',
        }));
        // A long reply is split under Telegram's message limit and every part is delivered.
        expect(replies().map((text) => text.length)).toEqual([3900, 3900, 1200]);
    });

    it('uses isolated guest history until a linked account has Full, and separates each user\'s thread', async () => {
        databaseWith({ pavol_avatar_telegram_links: { user_id: principalId }, avatar_principals: { id: principalId, email: 'member@example.test' } }, false);
        mocks.access.mockResolvedValue({ plan: 'free' });
        await handleAvatarTelegramWebhook(message('Otázka'));
        expect(mocks.ask.mock.calls[0][0].email).toBe(telegramGuestKey('777'));
        const guestThread = mocks.ask.mock.calls[0][1].conversationId;
        mocks.ask.mockClear();
        mocks.access.mockResolvedValue({ plan: 'full' });
        mocks.ask.mockResolvedValue({ reply: 'Odpověď', conversationId: 'c' });
        await handleAvatarTelegramWebhook(message('Otázka'));
        const first = mocks.ask.mock.calls[0][1];
        expect(first.conversationId).not.toBe(guestThread);
        expect(first).toMatchObject({ quotaExempt: false });
        await handleAvatarTelegramWebhook(update({ from: { id: 778 }, chat: { id: 778, type: 'private' }, text: 'Otázka' }));
        expect(mocks.ask.mock.calls[1][1].conversationId).not.toBe(first.conversationId);
    });

    it('answers with a retryable failure when the model or storage is unavailable, instead of acknowledging the update', async () => {
        databaseWith({ pavol_avatar_telegram_links: { user_id: principalId }, avatar_principals: { id: principalId, email: 'owner@example.test' } }, true);
        mocks.rpc.mockImplementation((name: string) => Promise.resolve(name === 'avatar_claim_telegram_update'
            ? { data: [{ claimed: true, response: null, sent_chunks: 0 }], error: null } : { data: null, error: { message: 'outage' } }));
        expect((await handleAvatarTelegramWebhook(message('Otázka'))).status).toBe(503);
        expect(fetch).not.toHaveBeenCalled();
        mocks.ask.mockRejectedValue(Object.assign(new Error('provider'), { status: 502 }));
        databaseWith({ pavol_avatar_telegram_links: { user_id: principalId }, avatar_principals: { id: principalId, email: 'owner@example.test' } }, true);
        expect((await handleAvatarTelegramWebhook(message('Otázka'))).status).toBe(200);
        expect(replies().at(-1)).toContain('Odpověď teď není dostupná');
    });
});
