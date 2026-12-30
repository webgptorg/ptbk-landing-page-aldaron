'use client';

import { useEffect, useRef, useState } from 'react';
import { SITE_AGENT_EMBEDS, type SiteAgentLanguage } from '@/lib/site-agents/registry';

export type HomepageChatPreview = { readonly receivedAt: number; readonly answers: Readonly<Record<string, string>> };
export const HOMEPAGE_CHAT_PREVIEW_MAX_AGE_MS = 120_000;

/** Read only server-owned prepared answers. No model invocation, tracking or visitor turn is created. */
export function useHomepageChatPreview(locale: SiteAgentLanguage, chatOpened: boolean) {
    const [preview, setPreview] = useState<HomepageChatPreview | undefined>();
    const current = useRef<HomepageChatPreview | undefined>(undefined);
    const previousLocale = useRef<SiteAgentLanguage | undefined>(undefined);
    const inFlight = useRef<AbortController | null>(null);
    useEffect(() => {
        if (previousLocale.current !== locale) {
            previousLocale.current = locale;
            current.current = undefined;
            setPreview(undefined);
            inFlight.current?.abort();
            inFlight.current = null;
        }
        if (inFlight.current || (current.current && Date.now() - current.current.receivedAt < HOMEPAGE_CHAT_PREVIEW_MAX_AGE_MS)) return;
        if (new URLSearchParams(location.search).get('illustration') === 'original') return;
        const controller = new AbortController();
        inFlight.current = controller;
        void fetch(`/api/site-agents/homepage/${locale}`, {
            method: 'POST', headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ action: 'cached-suggestions' }), signal: controller.signal,
        }).then(async response => {
            if (!response.ok || controller.signal.aborted) return;
            const data = await response.json() as { introduction?: unknown; answers?: unknown };
            if (data.introduction !== SITE_AGENT_EMBEDS.homepage.introduction[locale] || !data.answers || typeof data.answers !== 'object') return;
            const entries = SITE_AGENT_EMBEDS.homepage.suggestions[locale].flatMap(question => {
                const answer = (data.answers as Record<string, unknown>)[question];
                return typeof answer === 'string' && answer.trim() ? [[question, answer] as const] : [];
            });
            if (controller.signal.aborted || !entries.length) return;
            const next = { receivedAt: Date.now(), answers: Object.fromEntries(entries) };
            current.current = next;
            setPreview(next);
        }).catch(() => { /* An ordinary recorded chat request is always the fallback. */ })
            .finally(() => { if (inFlight.current === controller) inFlight.current = null; });
    }, [locale, chatOpened]);
    useEffect(() => () => { inFlight.current?.abort(); inFlight.current = null; }, []);
    return preview;
}
