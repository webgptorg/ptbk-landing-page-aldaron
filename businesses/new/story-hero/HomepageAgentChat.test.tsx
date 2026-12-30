/** @vitest-environment jsdom */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import '@testing-library/jest-dom/vitest';
import HomepageAgentChat from './HomepageAgentChat';
import { SITE_AGENT_EMBEDS } from '@/lib/site-agents/registry';
import { messageChatStorageKey } from '@/lib/messages/messageChatSession';
import { DiscoveryCall } from '../DiscoveryCall';
import { SiteLocaleProvider } from '../LocaleProvider';
import { automationCopy } from '../automationCopy';
import type { SiteAgentLanguage } from '@/lib/site-agents/registry';

vi.mock('../typography', () => ({ promptbookHeading: { variable: 'heading' }, promptbookBody: { variable: 'body' } }));
let header: HTMLDivElement;
function widget(locale: SiteAgentLanguage) {
    return <SiteLocaleProvider locale={locale}><DiscoveryCall copy={automationCopy[locale].form}>
        <HomepageAgentChat locale={locale} header={header} />
    </DiscoveryCall></SiteLocaleProvider>;
}
const questions = SITE_AGENT_EMBEDS.homepage.suggestions;

vi.mock('@/components/markdown-content', () => ({ MarkdownContent: ({ content }: { content: string }) => <div>{content}</div> }));
const fetchMock = vi.fn();
beforeEach(() => { localStorage.clear(); header = document.createElement('div'); document.body.append(header); vi.stubGlobal('fetch', fetchMock); fetchMock.mockReset(); Element.prototype.scrollTo = vi.fn(); });
afterEach(() => { cleanup(); header.remove(); vi.unstubAllGlobals(); });

describe('homepage robot conversation', () => {
    it('sends suggestions immediately and free text as a follow-up; keeps the same session on rerender and reload', async () => {
        fetchMock.mockResolvedValueOnce(Response.json({ reply: 'Generated first answer.', cached: true })).mockResolvedValueOnce(Response.json({ reply: 'Generated follow-up.' }));
        const view = render(widget('cs'));
        expect(fetchMock).not.toHaveBeenCalled();
        fireEvent.click(await screen.findByRole('button', { name: questions.cs[0] }));
        await screen.findByText('Generated first answer.');
        expect(screen.queryByRole('button', { name: 'Kopírovat odpověď' })).toBeNull();
        expect(fetchMock.mock.calls[0][0]).toBe('/api/site-agents/homepage/cs');
        view.rerender(widget('cs'));
        expect(screen.getByText('Generated first answer.')).toBeVisible();
        fireEvent.change(screen.getByRole('textbox'), { target: { value: 'Free text question' } });
        fireEvent.click(screen.getByRole('button', { name: 'Odeslat otázku' }));
        await screen.findByText('Generated follow-up.');
        type RequestBody = { conversationId: string; messages: { role: string; content: string }[] };
        const first = JSON.parse(fetchMock.mock.calls[0][1].body) as RequestBody;
        const second = JSON.parse(fetchMock.mock.calls[1][1].body) as RequestBody;
        expect(first.messages.at(-1)).toMatchObject({ role: 'user', content: questions.cs[0] });
        expect(second.conversationId).toBe(first.conversationId);
        expect(second.messages).toEqual(expect.arrayContaining([expect.objectContaining({ role: 'assistant', content: 'Generated first answer.' }), expect.objectContaining({ role: 'user', content: 'Free text question' })]));
        view.unmount();
        render(widget('cs'));
        await screen.findByText('Generated follow-up.');
        expect(fetchMock).toHaveBeenCalledTimes(2);
    });
    it('shows only new chat in the header, opens the real discovery flow and upgrades a saved greeting', async () => {
        const old = SITE_AGENT_EMBEDS.homepage.previousIntroductions.cs[0];
        localStorage.setItem(messageChatStorageKey('site-homepage-cs'), JSON.stringify({
            version: 1, conversationId: crypto.randomUUID(), turns: [{ role: 'assistant', content: old }],
            draft: '', retry: null, attachments: [],
        }));
        render(widget('cs'));
        await screen.findByText(SITE_AGENT_EMBEDS.homepage.introduction.cs);
        expect(screen.queryByText(old)).toBeNull();
        expect(header.querySelectorAll('button')).toHaveLength(1);
        expect(screen.getByRole('button', { name: 'Nový chat' })).toBeVisible();
        expect(screen.getByRole('button', { name: questions.cs[0] })).toBeVisible();
        expect(screen.getByRole('button', { name: questions.cs[2] })).toBeVisible();
        fireEvent.click(screen.getByRole('button', { name: 'Domluvit úvodní hovor' }));
        expect(await screen.findByRole('progressbar')).toBeVisible();
        expect(fetchMock).not.toHaveBeenCalled();
    });
    it('preserves a failed suggested question for retry and uses independent English history', async () => {
        fetchMock.mockResolvedValueOnce(Response.json({ error: 'Unavailable' }, { status: 503 }));
        const view = render(widget('en'));
        fireEvent.click(await screen.findByRole('button', { name: questions.en[0] }));
        await screen.findByRole('alert');
        expect(screen.getByRole('textbox')).toHaveValue(questions.en[0]);
        expect(fetchMock.mock.calls[0][0]).toBe('/api/site-agents/homepage/en');
        view.rerender(widget('cs'));
        await waitFor(() => expect(screen.getByRole('textbox')).toHaveValue(''));
        expect(screen.queryByText('Unavailable')).toBeNull();
    });
});
