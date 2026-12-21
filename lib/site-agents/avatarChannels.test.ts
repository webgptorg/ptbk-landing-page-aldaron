import { expect, it, vi } from 'vitest';
vi.mock('server-only', () => ({}));
vi.mock('@/businesses/pavol/pavolContent', () => ({ PAVOL_PAGE_CONTENT: { cs: {}, en: {} } }));
vi.mock('@/businesses/pavol/config-projects', () => ({ pavolProjects: { cs: [], en: [] } }));
import { createPavolAvatarContext, pavolAvatarInstructions } from './pavolAvatarContext';

it('distinguishes inbound consultation endpoints from outbound tool access', () => {
    for (const channel of ['web', 'telegram', 'mcp'] as const) {
        const context = JSON.parse(createPavolAvatarContext('cs', channel));
        expect(context.currentChannel).toBe(channel);
        expect(context.avatarChannels.web).toBe('https://www.pavolhejny.cz/avatar');
        expect(context.avatarChannels.telegram.url).toBe('https://t.me/pavolhejny_bot');
        expect(context.avatarChannels.mcp).toMatchObject({
            tool: 'consult_pavol', url: 'https://www.pavolhejny.com/api/pavol-avatar/mcp',
        });
        expect(context.avatarChannels.chatGPT.guide).toContain('/avatar/chatgpt');
        expect(pavolAvatarInstructions('cs')).toContain('no browser, accounts or action tools');
    }
});
