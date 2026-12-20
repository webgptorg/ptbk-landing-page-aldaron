import 'server-only';
import { getAgentDatabase } from '@/lib/agents/agentDatabase';
import { loadChatAttachment } from '@/lib/messages/messageAttachmentDatabase';
import type { MessageChatAttachment } from '@/lib/messages/messageAttachments';
import type { VoicePlayback } from '@/lib/voice-chat/types';
import type { AdminChatChannel, AdminChatDetailPage, AdminChatListPage, AdminChatSource, AdminChatSummary, AdminChatTurn } from './adminChatModel';
import type { ChatBrowserTelemetry } from './chatBrowserTelemetry';

type SummaryRow = {
    chat_key: string; conversation_id: string; message_id: string | null; message_title: string | null;
    source: AdminChatSource; channel: AdminChatChannel; external_identity: string | null; language: 'cs' | 'en'; account_email: string | null;
    agent_id: string | null; agent_ids: string[]; legacy_attribution: boolean; browser_ids: string[];
    started_at: string; last_activity_at: string; turn_count: number; failed_count: number; pending_count: number; preview: string;
};
type TurnRow = {
    id: string; request_id: string; question: string; introduction: string; reply: string | null;
    status: AdminChatTurn['status']; error_message: string | null; created_at: string; completed_at: string | null;
    attachments: MessageChatAttachment[]; voice_status: VoicePlayback['status'] | null; spoken_reply: string | null;
    agent_id: string | null; browser_id: string | null; browser_telemetry: ChatBrowserTelemetry | null;
    model: string | null; input_tokens: number | null; output_tokens: number | null; quota_exempt: boolean | null;
};
type Scope = { sourceKey: string; conversationId: string; messageId?: string };
type ListFilters = { agentId?: string; source?: AdminChatSource; channel?: AdminChatChannel; language?: 'cs' | 'en'; messageId?: string; browserId?: string };

const summaryColumns = 'chat_key,conversation_id,message_id,message_title,source,channel,external_identity,language,account_email,agent_id,agent_ids,legacy_attribution,browser_ids,started_at,last_activity_at,turn_count,failed_count,pending_count,preview';
const turnColumns = 'id,request_id,question,introduction,reply,status,error_message,created_at,completed_at,attachments,voice_status,spoken_reply,agent_id,browser_id,browser_telemetry,model,input_tokens,output_tokens,quota_exempt';

const mapSummary = (row: SummaryRow): AdminChatSummary => ({
    key: row.chat_key, conversationId: row.conversation_id, messageId: row.message_id, messageTitle: row.message_title,
    source: row.source, channel: row.channel, externalIdentity: row.external_identity, language: row.language, accountEmail: row.account_email?.startsWith('telegram:') ? null : row.account_email, agentId: row.agent_id,
    agentIds: row.agent_ids, legacyAttribution: row.legacy_attribution, browserIds: row.browser_ids,
    startedAt: row.started_at, lastActivityAt: row.last_activity_at, turnCount: row.turn_count,
    failedCount: row.failed_count, pendingCount: row.pending_count, preview: row.preview,
});
const mapTurn = (row: TurnRow): AdminChatTurn => ({
    id: row.id, requestId: row.request_id, question: row.question, introduction: row.introduction, reply: row.reply,
    status: row.status, errorMessage: row.error_message, createdAt: row.created_at, completedAt: row.completed_at,
    attachments: row.attachments ?? [], agentId: row.agent_id, browserId: row.browser_id, telemetry: row.browser_telemetry,
    ...(row.voice_status ? { voice: { status: row.voice_status, spokenText: row.spoken_reply ?? '' } } : {}),
    usage: row.input_tokens === null && row.output_tokens === null && row.model === null ? null : {
        model: row.model, inputTokens: row.input_tokens ?? 0, outputTokens: row.output_tokens ?? 0,
    },
    quotaExempt: row.quota_exempt === true,
});
const scopeFields = (scope: Scope) => ({ source_key: scope.sourceKey, conversation_id: scope.conversationId,
    ...(scope.messageId ? { message_id: scope.messageId } : {}) });

async function loadAgentLabels() {
    const result = await getAgentDatabase().from('workshop_agents').select('id,name').order('name').order('id');
    if (result.error) throw new Error('Agenty se nepodařilo načíst.');
    return result.data;
}

export async function listAdminChats(filters: ListFilters, offset: number): Promise<AdminChatListPage> {
    const limit = 40;
    let query = getAgentDatabase().from('admin_chat_conversations').select(summaryColumns);
    if (filters.source) query = query.eq('source', filters.source);
    if (filters.channel) query = query.eq('channel', filters.channel);
    if (filters.language) query = query.eq('language', filters.language);
    if (filters.agentId) query = query.contains('agent_ids', [filters.agentId]);
    if (filters.messageId) query = query.eq('message_id', filters.messageId);
    if (filters.browserId) query = query.contains('browser_ids', [filters.browserId]);
    const [result, agents] = await Promise.all([
        query.order('last_activity_at', { ascending: false }).order('chat_key').range(offset, offset + limit),
        offset === 0 ? loadAgentLabels() : [],
    ]);
    if (result.error) throw new Error('Chaty se nepodařilo načíst.');
    return { chats: (result.data as SummaryRow[]).slice(0, limit).map(mapSummary), agents, hasMore: result.data.length > limit };
}

export async function loadAdminChat(scope: Scope, offset: number): Promise<AdminChatDetailPage | null> {
    const limit = 100;
    const db = getAgentDatabase();
    const fields = scopeFields(scope);
    const [summary, page, agents] = await Promise.all([
        db.from('admin_chat_conversations').select(summaryColumns).match(fields).maybeSingle(),
        db.from('admin_chat_turns').select(turnColumns).match(fields).order('created_at').order('id').range(offset, offset + limit),
        offset === 0 ? loadAgentLabels() : [],
    ]);
    if (summary.error || page.error) throw new Error('Rozhovor se nepodařilo načíst.');
    if (!summary.data) return null;
    return { chat: mapSummary(summary.data as SummaryRow), turns: (page.data as TurnRow[]).slice(0, limit).map(mapTurn),
        agents, hasMore: page.data.length > limit };
}

/** Chat readers can see submitted files, not unrelated uploads or account drafts. */
export async function loadRecordedChatAttachment(id: string) {
    const file = await loadChatAttachment(id);
    if (!file) return null;
    const sourceKey = file.message_id ? 'message' : file.source_key?.startsWith('avatar-account-') ? 'avatar-account' : file.source_key;
    if (!sourceKey) return null;
    const fields = scopeFields({ sourceKey, conversationId: file.conversation_id, messageId: file.message_id ?? undefined });
    const { data, error } = await getAgentDatabase().from('admin_chat_turns').select('id').match(fields)
        .contains('attachments', JSON.stringify([{ id }])).limit(1).maybeSingle();
    if (error) throw new Error('Přílohu se nepodařilo načíst.');
    return data ? file : null;
}
