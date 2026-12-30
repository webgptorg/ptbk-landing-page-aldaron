import { NextRequest, NextResponse } from 'next/server';
import { beforeEach, expect, it, vi } from 'vitest';
import type { AdminIdentity } from '@/lib/admin/adminPermissions';
import { canAccessAdminPath } from '@/lib/admin/adminPermissions';
import { getUnauthorizedResponseOrNull } from '@/lib/admin/adminApiGuard';
import { GET } from '@/app/api/admin/chats/route';

const mocks = vi.hoisted(() => ({ identity: vi.fn(), list: vi.fn(), detail: vi.fn() }));
vi.mock('@/lib/admin/adminIdentity', () => ({ getAdminIdentityForSession: mocks.identity }));
vi.mock('@/lib/chats/adminChatDatabase', () => ({ listAdminChats: mocks.list, loadAdminChat: mocks.detail }));

const origin = 'https://ptbk.io';
const agentId = 'c0000000-0000-4000-8000-000000000001';
const messageId = 'c0000000-0000-4000-8000-000000000002';
const conversationId = 'c0000000-0000-4000-8000-000000000003';
const request = (path: string, method = 'GET') => new NextRequest(`${origin}${path}`, { method });
const identity = (permissions: AdminIdentity['permissions']): AdminIdentity => ({ permissions, id: 'test-admin', username: 'tests', isSuperAdmin: false });
const routes = ['/api/admin/chats', `/api/admin/chats/attachments/${conversationId}`, `/api/admin/messages/${messageId}/conversations`,
    '/api/admin/messages/personal/cs/conversations', '/api/admin/agents/embeds/pavol-avatar/en/conversations', `/api/admin/messages/attachments/${conversationId}`];

beforeEach(() => vi.resetAllMocks());

it('gives the exact grant read access without inheriting edit rights or accepting agents/messages grants for transcripts', async () => {
    for (const [permissions, status] of [[['agents', 'messages'], 403], [['chats'], null]] as const) {
        const actor = identity(permissions);
        mocks.identity.mockResolvedValue(actor);
        expect(canAccessAdminPath(actor, '/admin/chats')).toBe(status === null);
        for (const path of routes) {
            const denial = await getUnauthorizedResponseOrNull(request(path));
            expect(denial === null ? null : denial.status).toBe(status);
        }
    }
    expect(await getUnauthorizedResponseOrNull(request('/api/admin/chats', 'POST'))).toMatchObject({ status: 403 });
    expect(await getUnauthorizedResponseOrNull(request('/api/admin/messages'))).toMatchObject({ status: 403 });
    expect(await getUnauthorizedResponseOrNull(request('/api/admin/agents'))).toMatchObject({ status: 403 });
});

it('reads no data anonymously and validates the detail scope and filters before querying', async () => {
    mocks.identity.mockResolvedValueOnce(null).mockResolvedValue(identity(['chats']));
    expect(await GET(request('/api/admin/chats'))).toMatchObject({ status: 401 });
    expect(mocks.list).not.toHaveBeenCalled();
    expect(await GET(request('/api/admin/chats?chat=message:invalid'))).toMatchObject({ status: 404 });
    expect(await GET(request('/api/admin/chats?agentId=invalid'))).toMatchObject({ status: 400 });
    expect(mocks.detail).not.toHaveBeenCalled();
    mocks.list.mockResolvedValue({ chats: [], agents: [], hasMore: false });
    const list = await GET(request(`/api/admin/chats?agentId=${agentId}&messageId=${messageId}&language=en`));
    expect(list.status).toBe(200);
    expect(list.headers.get('cache-control')).toBe('private, no-store');
    expect(mocks.list).toHaveBeenCalledWith({ agentId, messageId, language: 'en' }, 0);
    mocks.detail.mockResolvedValue({ chat: {}, turns: [], agents: [], hasMore: false });
    expect(await GET(request(`/api/admin/chats?chat=message:${messageId}:${conversationId}&offset=100`))).toBeInstanceOf(NextResponse);
    expect(mocks.detail).toHaveBeenCalledWith({ sourceKey: 'message', messageId, conversationId }, 100);
});


it('accepts the new homepage source only through the existing chats grant', async () => {
    mocks.identity.mockResolvedValue(identity(['chats']));
    mocks.list.mockResolvedValue({ chats: [], agents: [], hasMore: false });
    mocks.detail.mockResolvedValue({ chat: {}, turns: [], agents: [], hasMore: false });
    expect((await GET(request('/api/admin/chats?source=promptbook-homepage'))).status).toBe(200);
    expect(mocks.list).toHaveBeenCalledWith({ source: 'promptbook-homepage' }, 0);
    expect((await GET(request(`/api/admin/chats?chat=site-homepage-cs:${conversationId}`))).status).toBe(200);
    expect(mocks.detail).toHaveBeenCalledWith({ sourceKey: 'site-homepage-cs', conversationId }, 0);
});
