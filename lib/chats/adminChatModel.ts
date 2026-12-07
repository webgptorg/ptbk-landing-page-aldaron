import type { ChatBrowserTelemetry } from './chatBrowserTelemetry';
import type { MessageConversation, RecordedMessageChatTurn } from '@/lib/messages/messageConversationTypes';

export const CHAT_SOURCES = {
    homepage: 'Osobní web', avatar: 'Avatar', message: 'Messages', comparison: 'Poradce Promptbooku',
} as const;
export type AdminChatSource = keyof typeof CHAT_SOURCES;
export type AdminChatAgent = { id: string; name: string };
export type AdminChatSummary = MessageConversation & {
    key: string;
    source: AdminChatSource;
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
};
export type AdminChatListPage = { chats: AdminChatSummary[]; agents: AdminChatAgent[]; hasMore: boolean };
export type AdminChatDetailPage = { chat: AdminChatSummary; turns: AdminChatTurn[]; agents: AdminChatAgent[]; hasMore: boolean };

export function adminChatsHref(filters: Partial<Record<'agentId' | 'source' | 'language' | 'messageId' | 'browserId' | 'chat', string>> = {}) {
    const query = new URLSearchParams(Object.entries(filters).filter((entry): entry is [string, string] => !!entry[1]));
    return query.size ? `/admin/chats?${query}` : '/admin/chats';
}
