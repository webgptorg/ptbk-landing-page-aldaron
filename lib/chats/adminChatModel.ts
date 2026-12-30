import type { ChatBrowserTelemetry } from './chatBrowserTelemetry';
import type { MessageConversation, RecordedMessageChatTurn } from '@/lib/messages/messageConversationTypes';

export const CHAT_SOURCES = {
    homepage: 'Osobní web', avatar: 'Avatar', message: 'Messages', comparison: 'Poradce Promptbooku', 'promptbook-homepage': 'Promptbook · hlavní web',
} as const;
export type AdminChatSource = keyof typeof CHAT_SOURCES;
/** Where a thread was held. Telegram and MCP threads belong to the full account avatar. */
export const CHAT_CHANNELS = { web: 'Web', telegram: 'Telegram', mcp: 'MCP' } as const;
export type AdminChatChannel = keyof typeof CHAT_CHANNELS;
export type AdminChatAgent = { id: string; name: string };
export type AdminChatSummary = MessageConversation & {
    key: string;
    source: AdminChatSource;
    channel: AdminChatChannel;
    /** Pseudonymous external identity, e.g. `telegram:<numeric user id>`; never a credential. */
    externalIdentity: string | null;
    language: 'cs' | 'en';
    messageId: string | null;
    messageTitle: string | null;
    agentId: string | null;
    agentIds: string[];
    legacyAttribution: boolean;
    accountEmail: string | null;
    browserIds: string[];
    pendingCount: number;
};
export type AdminChatTurn = RecordedMessageChatTurn & {
    requestId: string;
    agentId: string | null;
    browserId: string | null;
    telemetry: ChatBrowserTelemetry | null;
    usage: { model: string | null; inputTokens: number; outputTokens: number } | null;
    quotaExempt: boolean;
};
export type AdminChatListPage = { chats: AdminChatSummary[]; agents: AdminChatAgent[]; hasMore: boolean };
export type AdminChatDetailPage = { chat: AdminChatSummary; turns: AdminChatTurn[]; agents: AdminChatAgent[]; hasMore: boolean };

export function adminChatsHref(filters: Partial<Record<'agentId' | 'source' | 'channel' | 'language' | 'messageId' | 'browserId' | 'chat', string>> = {}) {
    const query = new URLSearchParams(Object.entries(filters).filter((entry): entry is [string, string] => !!entry[1]));
    return query.size ? `/admin/chats?${query}` : '/admin/chats';
}
