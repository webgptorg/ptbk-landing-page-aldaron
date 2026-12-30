/** @vitest-environment jsdom */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import '@testing-library/jest-dom/vitest';
import HomepageAgentChat from './HomepageAgentChat';

vi.mock('@/components/markdown-content', () => ({ MarkdownContent: ({ content }: { content: string }) => <div>{content}</div> }));
const fetchMock = vi.fn();
beforeEach(() => { localStorage.clear(); vi.stubGlobal('fetch', fetchMock); fetchMock.mockReset(); Element.prototype.scrollTo = vi.fn(); });
afterEach(() => { cleanup(); vi.unstubAllGlobals(); });

describe('homepage robot conversation', () => {
    it('sends suggestions immediately and free text as a follow-up; keeps the same session on new suggestions and reload', async () => {
        fetchMock.mockResolvedValueOnce(Response.json({ reply: 'Generated first answer.' })).mockResolvedValueOnce(Response.json({ reply: 'Generated follow-up.' }));
        const view = render(<HomepageAgentChat locale="cs" suggestions={['Test suggestion']} />);
        expect(fetchMock).not.toHaveBeenCalled();
        fireEvent.click(await screen.findByRole('button', { name: 'Test suggestion' }));
        await screen.findByText('Generated first answer.');
        expect(fetchMock.mock.calls[0][0]).toBe('/api/site-agents/homepage/cs');
        view.rerender(<HomepageAgentChat locale="cs" suggestions={['Another suggestion']} />);
        expect(screen.getByText('Generated first answer.')).toBeVisible();
        fireEvent.change(screen.getByRole('textbox'), { target: { value: 'Free text question' } });
        fireEvent.click(screen.getByRole('button', { name: 'Odeslat otázku' }));
        await screen.findByText('Generated follow-up.');
        type RequestBody = { conversationId: string; messages: { role: string; content: string }[] };
        const first = JSON.parse(fetchMock.mock.calls[0][1].body) as RequestBody;
        const second = JSON.parse(fetchMock.mock.calls[1][1].body) as RequestBody;
        expect(first.messages.at(-1)).toMatchObject({ role: 'user', content: 'Test suggestion' });
        expect(second.conversationId).toBe(first.conversationId);
        expect(second.messages).toEqual(expect.arrayContaining([expect.objectContaining({ role: 'assistant', content: 'Generated first answer.' }), expect.objectContaining({ role: 'user', content: 'Free text question' })]));
        view.unmount();
        render(<HomepageAgentChat locale="cs" suggestions={[]} />);
        await screen.findByText('Generated follow-up.');
        expect(fetchMock).toHaveBeenCalledTimes(2);
    });
    it('preserves a failed suggested question for retry and uses independent English history', async () => {
        fetchMock.mockResolvedValueOnce(Response.json({ error: 'Unavailable' }, { status: 503 }));
        const view = render(<HomepageAgentChat locale="en" suggestions={['How can AI help?']} />);
        fireEvent.click(await screen.findByRole('button', { name: 'How can AI help?' }));
        await screen.findByRole('alert');
        expect(screen.getByRole('textbox')).toHaveValue('How can AI help?');
        expect(fetchMock.mock.calls[0][0]).toBe('/api/site-agents/homepage/en');
        view.rerender(<HomepageAgentChat locale="cs" suggestions={[]} />);
        await waitFor(() => expect(screen.getByRole('textbox')).toHaveValue(''));
        expect(screen.queryByText('Unavailable')).toBeNull();
    });
});
