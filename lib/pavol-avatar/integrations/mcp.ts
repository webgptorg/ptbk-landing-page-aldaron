import { isChatGPTOrigin } from './chatgptOrigin';
import 'server-only';
import { askGuest } from './mcpGuest';
import { createMcpHandler, fromJsonSchema, McpServer } from '@modelcontextprotocol/server';
import type { AvatarPrincipal } from '@/lib/pavol-avatar/auth';
import { getAvatarAccess } from '@/lib/pavol-avatar/access';
import { assertAvatarRequest, getAvatarOrigin } from '@/lib/pavol-avatar/config';
import { askAvatar } from '@/lib/pavol-avatar/service';
import { AvatarIntegrationError, integrationError, privateHeaders, readConnectorPrincipal } from './credentials';

type AvatarMcpInput = { question: string; requireAccount?: boolean; conversationId?: string; requestId?: string; language?: 'cs' | 'en' };

export function createPavolMcpHandler(principal: AvatarPrincipal | null, signal?: AbortSignal) {
    return createMcpHandler(() => {
        const server = new McpServer({ name: 'pavol-avatar', version: '1.1.0' }, {
            capabilities: { tools: {} },
            instructions: 'Consult Pavol Hejny’s AI avatar for AI tools, agent design, specifications and review. Advice comes from a continuously maintained AI avatar, not a personal human review. Anonymous questions are independent. Linked accounts share their allowance with web and Telegram. Include relevant context only; never send secrets. Preserve conversationId for follow-ups and requestId when retrying a request.',
        });
        server.registerTool('consult_pavol', {
            title: 'Consult Pavol’s AI avatar',
            description: 'Ask for practical AI advice, Czech business context, agent design, specifications or review. Guests have no saved history. Set requireAccount for linked-only use. It gives advice and does not execute external actions.',
            _meta: { securitySchemes: [{ type: 'noauth' }, { type: 'oauth2', scopes: ['avatar.consult'] }] },
            inputSchema: fromJsonSchema<AvatarMcpInput>({
                type: 'object', additionalProperties: false,
                properties: {
                    requireAccount: { type: 'boolean' },
                    question: { type: 'string', minLength: 1, maxLength: 4000 },
                    conversationId: { type: 'string', format: 'uuid' },
                    requestId: { type: 'string', format: 'uuid' },
                    language: { type: 'string', enum: ['cs', 'en'] },
                },
                required: ['question'],
            }),
            annotations: { readOnlyHint: true, destructiveHint: false, idempotentHint: false, openWorldHint: false },
        }, async ({ question, conversationId, requestId, language, requireAccount }, ctx) => {
            try {
                if (!question.trim()) throw new AvatarIntegrationError('Empty question.', 400);
                if (!principal) {
                    if (requireAccount || conversationId) return {
                        isError: true, content: [{ type: 'text' as const, text: 'Connect your avatar account to continue.' }],
                        _meta: { 'mcp/www_authenticate': ['Bearer resource_metadata="https://www.pavolhejny.com/.well-known/oauth-protected-resource/api/pavol-avatar/mcp", scope="avatar.consult"'] },
                    };
                    const reply = await askGuest(ctx.mcpReq._meta?.['openai/subject'], question, language ?? 'cs', signal);
                    return { content: [{ type: 'text' as const, text: reply }], structuredContent: { mode: 'free', reply }, isError: false };
                }
                // Check the live entitlement again at invocation, not only during initial connection.
                if ((await getAvatarAccess(principal)).plan !== 'full') {
                    return { content: [{ type: 'text' as const, text: 'MCP přístup vyžaduje aktivní předplatné Full.' }], isError: true };
                }
                const result = await askAvatar(principal, { prompt: question, channel: 'mcp', conversationId, requestId, language, signal });
                return {
                    content: [{ type: 'text' as const, text: result.reply }],
                    structuredContent: { mode: 'full', reply: result.reply, conversationId: result.conversationId },
                    isError: false,
                };
            } catch (error) {
                const safe = error instanceof Error && 'status' in error && typeof error.status === 'number' &&
                    error.status >= 400 && error.status < 500 ? error.message : 'Konzultace teď není dostupná. Zkuste to znovu.';
                return { content: [{ type: 'text' as const, text: safe }], isError: true };
            }
        });
        return server;
    }, { maxRequestBodySize: 70_000 });
}
export async function handleAvatarMcpRequest(request: Request): Promise<Response> {
    try {
        assertAvatarRequest(request, false);
        const origin = request.headers.get('origin');
        if (origin && origin !== getAvatarOrigin(request) && origin !== new URL(request.url).origin) {
            throw new AvatarIntegrationError('Origin is not allowed.', 403);
        }
        const principal = await readConnectorPrincipal(request);
        if (!principal && (request.headers.has('authorization') || !isChatGPTOrigin(request))) return Response.json({ error: 'A valid Pavol Avatar connector token is required.' }, {
            status: 401, headers: { ...privateHeaders, 'WWW-Authenticate': isChatGPTOrigin(request)
                ? 'Bearer realm="pavol-avatar", resource_metadata="https://www.pavolhejny.com/.well-known/oauth-protected-resource/api/pavol-avatar/mcp", scope="avatar.consult"'
                : 'Bearer realm="pavol-avatar"' },
        });
        if (principal && (await getAvatarAccess(principal)).plan !== 'full') throw new AvatarIntegrationError('MCP přístup vyžaduje aktivní předplatné Full.', 403);
        const response = await createPavolMcpHandler(principal, request.signal).fetch(request);
        const headers = new Headers(response.headers);
        for (const [name, value] of Object.entries(privateHeaders)) headers.set(name, value);
        return new Response(response.body, { status: response.status, statusText: response.statusText, headers });
    } catch (error) { return integrationError(error); }
}
