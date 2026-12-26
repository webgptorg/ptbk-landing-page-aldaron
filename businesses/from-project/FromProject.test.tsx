// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { FromProject } from './FromProject';

vi.mock('@/businesses/new/typography', () => ({ promptbookBody: {}, promptbookHeading: {} }));
vi.mock('@/components/promptbook-qr-code', () => ({ PromptbookQrCode: () => null }));
vi.mock('next/image', () => ({ default: () => null }));

beforeEach(() => {
    history.replaceState(null, '', '/cs/from-project');
    sessionStorage.clear();
    vi.useFakeTimers();
    vi.stubGlobal('matchMedia', () => ({ matches: false }));
});
afterEach(() => {
    cleanup();
    vi.unstubAllGlobals();
    vi.useRealTimers();
});
const advance = (ms: number) => act(async () => { await vi.advanceTimersByTimeAsync(ms); });

describe('Project intake', () => {
    it.each([
        ['cs', 'Vy děláte skvělý produkt', 'my se staráme o zbytek'],
        ['en', 'You build a great product', 'we take care of the rest'],
    ] as const)('starts with the general phrase in %s, then changes every three seconds without punctuation', async (language, first, last) => {
        render(<FromProject language={language} />);
        const title = screen.getByRole('heading', { name: first + ' ' + last });
        expect(title.textContent).toEqual(first + last);
        await advance(2999);
        expect(title.textContent).toEqual(first + last);
        await advance(1);
        const second = title.textContent;
        expect(second).not.toEqual(first + last);
        expect(second).not.toMatch(/[.,]/);
        await advance(3000);
        expect(title.textContent).not.toEqual(second);
    });

    it('recovers a dropped POST and transient status error without a second run or an active frame', async () => {
        const preview = { url: 'https://www.ptbk.io/en', title: 'Promptbook', description: 'Demo', logo: null, frameAllowed: true };
        const image = 'data:image/jpeg;base64,AAAA';
        const plan = { title: 'Promptbook', summary: 'Test', items: ['One', 'Two', 'Three'].map(title => ({ title, detail: 'Details' })) };
        const status = { id: '60cd5942-928d-4c33-9dc8-fbc1d6f202b3', stage: 'generating', owner: true, unlocked: false, plan: null, shareUrl: null, preview };
        const fetcher = vi.fn()
            .mockRejectedValueOnce(new TypeError('Connection dropped'))
            .mockResolvedValueOnce(Response.json(status))
            .mockResolvedValueOnce(Response.json({ image }))
            .mockResolvedValueOnce(new Response('', { status: 503 }))
            .mockResolvedValueOnce(Response.json({ ...status, stage: 'ready', plan }));
        vi.stubGlobal('fetch', fetcher);
        render(<FromProject language="cs" />);
        fireEvent.change(screen.getByRole('textbox'), { target: { value: preview.url } });
        await act(async () => { fireEvent.click(screen.getByText('Analyzovat projekt')); });
        expect(document.querySelector('iframe')).toBeNull();
        expect(screen.getByAltText('Náhled projektu').getAttribute('src')).toBe(image);
        expect(fetcher.mock.calls[2][1].headers['x-project-key']).toMatch(/^[a-f0-9]{64}$/);
        await advance(1200);
        expect(screen.queryByRole('alert')).toBeNull();
        await advance(1800);
        expect(screen.getByRole('heading', { name: 'Promptbook' })).toBeTruthy();
        expect(screen.getByAltText('Náhled projektu · Promptbook').getAttribute('src')).toBe(image);
        await advance(10000);
        expect(fetcher.mock.calls.filter(([, options]) => options?.method === 'POST')).toHaveLength(1);
        expect(fetcher).toHaveBeenCalledTimes(5);
    });
});
