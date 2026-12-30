'use client';

import { FloatingAgentChat } from '@/components/agents/FloatingAgentChat';
import { SITE_AGENT_EMBEDS, siteAgentSourceKey, type SiteAgentLanguage } from '@/lib/site-agents/registry';

/** The robot is the launcher; the existing shared chat owns the actual conversation. */
export default function HomepageAgentChat({ locale, suggestions }: { readonly locale: SiteAgentLanguage; readonly suggestions: readonly string[] }) {
    const embed = SITE_AGENT_EMBEDS.homepage;
    return <FloatingAgentChat sourceKey={siteAgentSourceKey('homepage', locale)} endpoint={`/api/site-agents/homepage/${locale}`}
        language={locale} title={embed.title[locale]} icon={null} launcherLabel={embed.launcher[locale]}
        introduction={embed.introduction[locale]} conversationTitle={embed.title[locale]} brandLabel="Promptbook · ptbk.io"
        variant="page" pageLayout="plain" id="promptbook-homepage-conversation" renderPageTools={tools => tools}
        suggestions={suggestions} sendSuggestionsImmediately enableVoice={false} showComposerHelp={false} />;
}
