import 'server-only';
import { SITE_AGENT_EMBEDS, siteAgentSourceKey, type SiteAgentEmbedId, type SiteAgentLanguage } from './registry';
import { SITE_AGENT_BEHAVIOR } from './serverRegistry';
import type { PublicChatSubject } from '@/lib/messages/publicChatCache';

export function siteAgentSubject(embedId: SiteAgentEmbedId, language: SiteAgentLanguage): PublicChatSubject {
    const embed = SITE_AGENT_EMBEDS[embedId], behavior = SITE_AGENT_BEHAVIOR[embedId];
    return {
        source: { sourceKey: siteAgentSourceKey(embedId, language) }, rateKey: siteAgentSourceKey(embedId, language), agentId: embed.agentId,
        unavailableMessage: embed.unavailable[language], introduction: embed.introduction[language],
        markdown: embedId === 'comparison' ? 'Promptbook versus' : embed.title[language],
        context: behavior.context(language), instructions: behavior.instructions(language),
        includeSourceBook: embedId === 'pavol-avatar', captureBrowserTelemetry: embedId === 'pavol-avatar',
        ...(embedId === 'homepage' ? { warmSuggestions: SITE_AGENT_EMBEDS.homepage.suggestions[language] } : {}),
    };
}
