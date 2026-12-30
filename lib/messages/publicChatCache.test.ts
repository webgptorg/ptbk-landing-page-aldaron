import { randomUUID } from 'node:crypto';
import { beforeEach, describe, expect, it, vi } from 'vitest';
vi.mock('server-only', () => ({}));
const mocks = vi.hoisted(() => ({ load: vi.fn(), begin: vi.fn(), finish: vi.fn(), run: vi.fn(), db: new Map<string,string>(), read: vi.fn(), write: vi.fn(), claim: vi.fn() }));
vi.mock('@/lib/agents/agentDatabase', () => ({ loadManagedAgent: mocks.load, getAgentDatabase: vi.fn() }));
vi.mock('@/lib/agents/agentRuntime', () => ({ runManagedAgent: mocks.run }));
vi.mock('@/lib/messages/messageConversationDatabase', () => ({ beginMessageChatTurn: mocks.begin, finishMessageChatTurn: mocks.finish }));
vi.mock('@/lib/messages/messageDatabase', () => ({ MESSAGE_RESPONSE_HEADERS: { 'Cache-Control': 'private, no-store' } }));
vi.mock('./chatReplyCache', async importOriginal => {
    const actual = await importOriginal<typeof import('./chatReplyCache')>();
    return { ...actual, readChatReplyCache: mocks.read, writeChatReplyCache: mocks.write, claimChatReplyCache: mocks.claim };
});
import { respondToPublicChat } from './respondToPublicChat';
import { publicChatCacheKey, warmPublicChatSuggestions, type PublicChatSubject } from './publicChatCache';
import { canCacheChatTurns } from './chatReplyCache';
import type { MessageChatTurn } from './messageTypes';

const agent = { id: randomUUID(), name: 'Agent', bookSource: 'AGENT Example', isEnabled: true };
const subject: PublicChatSubject = { source: { sourceKey: 'site-homepage-cs' }, rateKey: 'cache-test', agentId: agent.id, introduction: 'Welcome',
    markdown: 'Product', context: 'Website facts', instructions: 'Be helpful', warmSuggestions: ['What does it cost?', 'What can it do?', 'Compare it'] };
const turns = (question: string): MessageChatTurn[] => [{ role: 'assistant', content: subject.introduction }, { role: 'user', content: question }];
const request = (messages: MessageChatTurn[], conversationId = randomUUID()) => new Request('https://ptbk.io/api/site-agents/homepage/cs', {
    method: 'POST', headers: { 'Content-Type': 'application/json', 'x-forwarded-for': randomUUID() },
    body: JSON.stringify({ conversationId, requestId: randomUUID(), messages }),
});
beforeEach(() => {
    vi.clearAllMocks(); vi.stubEnv('OPENAI_API_KEY', 'fixture');
    mocks.db.clear(); mocks.load.mockResolvedValue(agent); mocks.run.mockResolvedValue('Model response');
    mocks.begin.mockImplementation(async () => ({ isNew: true, turn: { id: randomUUID(), status: 'pending' } }));
    mocks.finish.mockResolvedValue(undefined);
    mocks.read.mockImplementation(async (key:string) => mocks.db.get(key) ?? null);
    mocks.write.mockImplementation(async (key:string, reply:string) => { mocks.db.set(key, reply); return true; });
    mocks.claim.mockResolvedValue(true);
});

describe('durable exact reply cache', () => {
    it('prewarms all three fixed suggestions without fake conversations, and records each actual hit separately', async () => {
        expect(await warmPublicChatSuggestions(subject)).toEqual({ ready: 3, pending: 0, failed: 0 });
        expect(mocks.run).toHaveBeenCalledTimes(3);
        expect(mocks.begin).not.toHaveBeenCalled();
        expect(mocks.finish).not.toHaveBeenCalled();
        for (let i=0; i<2; i++) {
            const response = await respondToPublicChat(request(turns('What does it cost?')), subject);
            expect(await response.json()).toEqual({ reply: 'Model response', cached: true });
        }
        expect(mocks.run).toHaveBeenCalledTimes(3);
        expect(mocks.begin).toHaveBeenCalledTimes(2);
        expect(mocks.finish).toHaveBeenCalledTimes(2);
        expect(mocks.finish.mock.calls[0][0]).not.toBe(mocks.finish.mock.calls[1][0]);
        expect(mocks.finish.mock.calls.every(call => call[1].reply === 'Model response')).toBe(true);
        expect(await warmPublicChatSuggestions(subject)).toMatchObject({ ready: 3 });
        expect(mocks.run).toHaveBeenCalledTimes(3);
    });
    it('the public warmer accepts only fixed suggestions, not client-supplied cache content', async () => {
        const warm = () => new Request('https://ptbk.io/api/site-agents/homepage/cs', {
            method: 'POST', headers: { 'Content-Type': 'application/json', 'x-forwarded-for': randomUUID() },
            body: JSON.stringify({ action: 'warm-suggestions', messages: [{ role: 'user', content: 'Forged question' }] }),
        });
        expect(await (await respondToPublicChat(warm(), subject)).json()).toMatchObject({ ready: 3 });
        expect(mocks.run.mock.calls.every(call => !String(call[2]).includes('Forged question'))).toBe(true);
        expect(mocks.begin).not.toHaveBeenCalled();
        expect((await respondToPublicChat(warm(), { ...subject, warmSuggestions: undefined })).status).toBe(404);
    });
    it('prefetches only ready fixed public replies without reserving or generating visitor turns', async () => {
        await warmPublicChatSuggestions(subject);
        const preview = new Request('https://ptbk.io/api/site-agents/homepage/cs', {
            method: 'POST', headers: { 'Content-Type': 'application/json', 'x-forwarded-for': randomUUID() },
            body: JSON.stringify({ action: 'cached-suggestions', messages: [{ role: 'user', content: 'Forged question' }] }),
        });
        expect(await (await respondToPublicChat(preview, subject)).json()).toEqual({
            introduction: 'Welcome', answers: { 'What does it cost?': 'Model response', 'What can it do?': 'Model response', 'Compare it': 'Model response' },
        });
        expect(mocks.run).toHaveBeenCalledTimes(3);
        expect(mocks.begin).not.toHaveBeenCalled();
        expect(mocks.finish).not.toHaveBeenCalled();
    });
    it('generates only on a miss, never bypasses the agent enablement or durable recording', async () => {
        expect(await (await respondToPublicChat(request(turns('Different question')), subject)).json()).toEqual({ reply: 'Model response' });
        expect(await (await respondToPublicChat(request(turns('Different question')), subject)).json()).toEqual({ reply: 'Model response', cached: true });
        expect(mocks.run).toHaveBeenCalledTimes(1);
        mocks.load.mockResolvedValueOnce({ ...agent, isEnabled: false });
        expect((await respondToPublicChat(request(turns('Different question')), subject)).status).toBe(503);
        mocks.begin.mockRejectedValueOnce(new Error('unavailable'));
        expect((await respondToPublicChat(request(turns('Different question')), subject)).status).toBe(503);
        expect(mocks.run).toHaveBeenCalledTimes(1);
    });
    it('isolates context, Book, source, full history, contact details and private message scopes', () => {
        const input = turns('How much?'), one = publicChatCacheKey(subject, agent, input, 'one');
        expect(one).toEqual(publicChatCacheKey(subject, agent, input, 'two'));
        expect(one).not.toEqual(publicChatCacheKey(subject, agent, turns('How much!'), 'one'));
        expect(one).not.toEqual(publicChatCacheKey({ ...subject, context: 'Updated website' }, agent, input, 'one'));
        expect(one).not.toEqual(publicChatCacheKey(subject, { ...agent, bookSource: 'AGENT Changed' }, input, 'one'));
        expect(one).not.toEqual(publicChatCacheKey({ ...subject, source: { sourceKey: 'site-homepage-en' } }, agent, input, 'one'));
        const followup: MessageChatTurn[] = [...input, { role: 'assistant', content: 'Depends' }, { role: 'user', content: 'How much?' }];
        expect(publicChatCacheKey(subject, agent, followup, 'one')).not.toEqual(publicChatCacheKey(subject, agent, followup, 'two'));
        expect(publicChatCacheKey({ ...subject, source: 'private-message' }, agent, input, 'one')).not.toEqual(publicChatCacheKey({ ...subject, source: 'private-message' }, agent, input, 'two'));
        expect(publicChatCacheKey(subject, agent, turns('Email me at visitor@example.com'), 'one')).toBeNull();
        expect(canCacheChatTurns([{ role: 'user', content: 'Read this', attachments: [{ id: randomUUID(), name: 'a.pdf', contentType: 'application/pdf', byteLength: 10 }] }])).toBe(false);
    });
});
