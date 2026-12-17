// @vitest-environment jsdom
import '@testing-library/jest-dom/vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import { AdminAccessProvider } from '@/components/admin/AdminAccessProvider';
import { adminChatsHref, type AdminChatSummary } from '@/lib/chats/adminChatModel';
import { ChatsAdmin } from './ChatsAdmin';

const controls = vi.hoisted(() => ({ query: '', push: vi.fn(), load: vi.fn() }));
vi.mock('next/navigation', () => ({ useSearchParams: () => new URLSearchParams(controls.query), useRouter: () => ({ push: controls.push }) }));
vi.mock('@/lib/admin/requestAdminJson', () => ({ requestAdminJson: controls.load }));

const agentId = 'c0000000-0000-4000-8000-000000000001';
const messageId = 'c0000000-0000-4000-8000-000000000002';
const conversationId = 'c0000000-0000-4000-8000-000000000003';
const browserId = 'c0000000-0000-4000-8000-000000000004';
const agents = [{ id: agentId, name: 'Test agent' }];
const chat: AdminChatSummary = { key: `avatar-account:${conversationId}`, source: 'avatar', channel: 'web', externalIdentity: null, language: 'en', accountEmail: 'reader@example.test',
    messageId: null, messageTitle: null, agentId, agentIds: [agentId], legacyAttribution: false,
    conversationId, preview: 'A question from the account avatar', startedAt: '2026-12-07T17:00:00Z', lastActivityAt: '2026-12-07T17:01:00Z',
    turnCount: 1, failedCount: 0, pendingCount: 0, browserIds: [browserId] };

afterEach(() => { cleanup(); vi.clearAllMocks(); controls.query = ''; });

it('honors an agent shortcut and keeps filter state in the conversation link', async () => {
    controls.query = `agentId=${agentId}`;
    controls.load.mockResolvedValue({ chats: [chat], agents, hasMore: false });
    render(<ChatsAdmin />);
    const row = await screen.findByRole('link', { name: /A question from the account avatar/ });
    expect(row).toHaveAttribute('href', adminChatsHref({ agentId, chat: chat.key }));
    expect(screen.getByLabelText('Agent')).toHaveValue(agentId);
    expect(controls.load).toHaveBeenCalledWith(`/api/admin/chats?agentId=${agentId}&offset=0`, expect.objectContaining({ signal: expect.anything() }));
    fireEvent.change(screen.getByLabelText('Zdroj'), { target: { value: 'homepage' } });
    expect(controls.push).toHaveBeenCalledWith(adminChatsHref({ agentId, source: 'homepage' }), { scroll: false });
});

it('shows verified account and browser filter without requiring or linking into Agents/Messages editing', async () => {
    controls.query = new URLSearchParams({ chat: chat.key }).toString();
    controls.load.mockResolvedValue({ chat, agents, hasMore: false, turns: [{ id: 'turn', requestId: 'request', question: chat.preview,
        introduction: '', reply: 'Saved reply', status: 'completed', createdAt: chat.startedAt, completedAt: chat.lastActivityAt,
        errorMessage: null, agentId, browserId, attachments: [], telemetry: { browser: 'Firefox' }, usage: null }] });
    render(<AdminAccessProvider identity={{ permissions: ['chats'], username: 'test', id: 'test', isSuperAdmin: false }}><ChatsAdmin /></AdminAccessProvider>);
    expect(await screen.findByText('Saved reply')).toBeInTheDocument();
    expect(screen.getAllByText(/reader@example.test/).length).toBeGreaterThan(0);
    expect(screen.getByText(browserId, { selector: 'a' })).toHaveAttribute('href', adminChatsHref({ browserId }));
    expect(screen.queryByRole('link', { name: /v Agents/ })).not.toBeInTheDocument();
});

it('links a Message chat back to the exact Message and the exact agent if accessible', async () => {
    const scoped = { ...chat, key: `message:${messageId}:${conversationId}`, source: 'message', messageId, messageTitle: 'Original message', accountEmail: null };
    controls.query = new URLSearchParams({ chat: scoped.key }).toString();
    controls.load.mockResolvedValue({ chat: scoped, turns: [], agents, hasMore: false });
    render(<AdminAccessProvider identity={{ permissions: ['chats', 'messages', 'agents'], username: 'test', id: 'test', isSuperAdmin: false }}><ChatsAdmin /></AdminAccessProvider>);
    expect(await screen.findByRole('link', { name: /Original message/ })).toHaveAttribute('href', `/admin/messages?messageId=${messageId}`);
    expect(screen.getByRole('link', { name: /Test agent v Agents/ })).toHaveAttribute('href', `/admin/agents?agentId=${agentId}`);
});
