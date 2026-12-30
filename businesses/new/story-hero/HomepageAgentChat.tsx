'use client';

import { createPortal } from 'react-dom';
import { FloatingAgentChat } from '@/components/agents/FloatingAgentChat';
import { SITE_AGENT_EMBEDS, siteAgentSourceKey, type SiteAgentLanguage } from '@/lib/site-agents/registry';
import { DiscoveryButton } from '../DiscoveryCall';
import s from './scene/companion.module.css';

/** The robot is the launcher; the existing shared chat owns the actual conversation. */
export default function HomepageAgentChat({ locale, header }: { readonly locale: SiteAgentLanguage; readonly header: HTMLElement }) {
    const embed = SITE_AGENT_EMBEDS.homepage;
    const cs = locale === 'cs';
    return <>
        <FloatingAgentChat sourceKey={siteAgentSourceKey('homepage', locale)} endpoint={`/api/site-agents/homepage/${locale}`}
            language={locale} title={embed.title[locale]} icon={null} launcherLabel={embed.launcher[locale]}
            introduction={embed.introduction[locale]} previousIntroductions={embed.previousIntroductions[locale]} plainIntroduction
            conversationTitle={embed.title[locale]} brandLabel="Promptbook · ptbk.io"
            variant="page" pageLayout="plain" id="promptbook-homepage-conversation" renderPageTools={tools => createPortal(tools, header)}
            suggestions={embed.suggestions[locale]} suggestionsLabel="" sendSuggestionsImmediately enableVoice={false}
            showComposerHelp={false} showExportActions={false} composerPlaceholder={cs ? 'Napište svou otázku…' : 'Ask a question…'} />
        <div className={s.chatFooter}>
            <DiscoveryButton className={s.discovery} label={cs ? 'Domluvit úvodní hovor' : 'Book a discovery call'} />
            <p>{cs ? 'AI asistent · Odeslaný chat mohou číst oprávnění správci.' : 'AI assistant · Authorized admins can read submitted chats.'}</p>
        </div>
    </>;
}
