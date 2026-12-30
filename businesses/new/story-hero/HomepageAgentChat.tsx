'use client';

import { createPortal } from 'react-dom';
import { FloatingAgentChat } from '@/components/agents/FloatingAgentChat';
import { SITE_AGENT_EMBEDS, siteAgentSourceKey, type SiteAgentLanguage } from '@/lib/site-agents/registry';
import { DiscoveryButton } from '../DiscoveryCall';
import s from './scene/companion.module.css';
import type { HomepageChatPreview } from './useHomepageChatPreview';
import { HOMEPAGE_CHAT_PREVIEW_MAX_AGE_MS } from './useHomepageChatPreview';

/** The robot is the launcher; the existing shared chat owns the actual conversation. */
export default function HomepageAgentChat({ locale, header, preview }: { readonly locale: SiteAgentLanguage; readonly header: HTMLElement; readonly preview?: HomepageChatPreview }) {
    const embed = SITE_AGENT_EMBEDS.homepage;
    const cs = locale === 'cs';
    return <FloatingAgentChat sourceKey={siteAgentSourceKey('homepage', locale)} endpoint={`/api/site-agents/homepage/${locale}`}
            language={locale} title={embed.title[locale]} icon={null} launcherLabel={embed.launcher[locale]}
            introduction={embed.introduction[locale]} previousIntroductions={embed.previousIntroductions[locale]} plainIntroduction
            conversationTitle={embed.title[locale]} brandLabel="Promptbook · ptbk.io"
            variant="page" pageLayout="plain" id="promptbook-homepage-conversation" renderPageTools={tools => createPortal(tools, header)}
            preparedSuggestions={preview ? { ...preview, maxAgeMs: HOMEPAGE_CHAT_PREVIEW_MAX_AGE_MS } : undefined}
            suggestions={embed.suggestions[locale]} suggestionsLabel="" sendSuggestionsImmediately enableVoice={false}
            suggestionAction={<DiscoveryButton className={s.discovery} label={cs ? 'Domluvit úvodní hovor' : 'Book a discovery call'} />}
            showComposerHelp={false} showExportActions={false} showMessageCopy={false} composerPlaceholder={cs ? 'Napište svou otázku…' : 'Ask a question…'} />;
}
