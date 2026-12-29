// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { AutomationExamples } from './AutomationExamples';
import { ExampleSequence } from './ExampleSequence';
import { RotatingHeadline } from './RotatingHeadline';
import { scenes } from './automationHeadlines';
import type { SiteLocale } from './localization';

const wait = (ms: number) => act(() => { vi.advanceTimersByTime(ms); });
const button = (name: string) => screen.getByRole('button', { name });
let intersect: (visible: boolean) => void;

function show(locale: SiteLocale = 'en') {
    render(<ExampleSequence>
        <RotatingHeadline locale={locale} />
        <AutomationExamples locale={locale} />
    </ExampleSequence>);
}

function check(index: number, locale: SiteLocale = 'en') {
    const scene = scenes[index];
    expect(document.querySelectorAll('video')).toHaveLength(1);
    const video = document.querySelector('video')!;
    expect(video.getAttribute('src')).toBe('/showcase/v1/' + scene.film + '.mp4');
    expect(video.getAttribute('poster')).toBe('/showcase/v1/' + scene.film + '.webp');
    expect(video.querySelectorAll('track')).toHaveLength(locale === 'en' ? 1 : 0);
    expect(document.querySelector('select')?.selectedIndex).toBe(index);
    expect(document.querySelector('h1')?.textContent).toBe(scene[locale].filter(Boolean).join(' '));
    expect(document.querySelector('[data-example][aria-hidden="false"]')?.getAttribute('data-example')).toBe(scene.kind);
    expect(document.querySelector('#examples details:not([hidden])')?.getAttribute('data-detail')).toBe(scene.kind);
}

beforeEach(() => {
    vi.useFakeTimers();
    vi.stubGlobal('matchMedia', () => Object.assign(new EventTarget(), { matches: false }));
    vi.spyOn(HTMLMediaElement.prototype, 'play').mockResolvedValue(undefined);
    vi.spyOn(HTMLMediaElement.prototype, 'pause').mockImplementation(() => {});
    vi.stubGlobal('IntersectionObserver', class {
        constructor(callback: (entries: Partial<IntersectionObserverEntry>[]) => void) {
            intersect = visible => callback([{ isIntersecting: visible, intersectionRatio: visible ? 1 : 0 }]);
        }
        observe() {}
        disconnect() {}
    });
});

afterEach(() => {
    cleanup();
    vi.useRealTimers();
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
});

describe('synchronised homepage examples', () => {
    it.each(['cs', 'en'] as const)('wraps all matching titles, previews and details in either direction (%s)', locale => {
        show(locale);
        check(0, locale);
        const next = document.querySelector('[data-move="next"]')!;
        const previous = document.querySelector('[data-move="previous"]')!;
        for (let i = 1; i <= scenes.length; i++) {
            fireEvent.click(next);
            check(i % scenes.length, locale);
        }
        fireEvent.click(previous);
        check(scenes.length - 1, locale);
        fireEvent.keyDown(previous, { key: 'ArrowRight' });
        check(0, locale);
        fireEvent.keyDown(next, { key: 'ArrowLeft' });
        check(scenes.length - 1, locale);
    });

    it('advances only at the end of the visible film and pauses when hidden', () => {
        show();
        const film = document.querySelector('video')!;
        expect(film.play).not.toHaveBeenCalled();
        act(() => intersect(true));
        expect(film.play).toHaveBeenCalled();
        wait(18000);
        check(0);
        const pause = vi.mocked(film.pause);
        pause.mockClear();
        act(() => intersect(false));
        expect(pause).toHaveBeenCalled();
        act(() => intersect(true));
        const hidden = vi.spyOn(document, 'hidden', 'get').mockReturnValue(true);
        fireEvent(document, new Event('visibilitychange'));
        fireEvent.ended(film);
        check(0);
        hidden.mockReturnValue(false);
        fireEvent(document, new Event('visibilitychange'));
        fireEvent.ended(film);
        check(1);
    });

    it('keeps a manually selected example and lets range keys seek without changing it', () => {
        show();
        fireEvent.change(screen.getByRole('combobox'), { target: { value: '4' } });
        check(4);
        fireEvent.keyDown(screen.getByRole('slider'), { key: 'ArrowRight' });
        fireEvent.ended(document.querySelector('video')!);
        check(4);
        fireEvent.click(document.querySelector('details:not([hidden]) summary')!);
        expect(document.querySelector('details[open]')).not.toBeNull();
        fireEvent.click(button('Next example'));
        expect(document.querySelector('details[open]')).toBeNull();
        check(5);
    });

    it('selects the matching example from the strip and moves focus with the arrow keys', () => {
        show();
        const stills = document.querySelectorAll<HTMLButtonElement>('[data-rail]');
        expect(stills).toHaveLength(scenes.length);
        fireEvent.click(stills[6]);
        check(6);
        expect(Array.from(document.querySelectorAll('[data-rail][aria-current]'))).toEqual([stills[6]]);
        stills[6].focus();
        fireEvent.keyDown(stills[6], { key: 'ArrowRight' });
        check(7);
        expect(document.activeElement).toBe(stills[7]);
        fireEvent.ended(document.querySelector('video')!);
        check(7);
    });

    it('does not autoplay with reduced motion and allows explicit playback', () => {
        vi.stubGlobal('matchMedia', () => Object.assign(new EventTarget(), { matches: true }));
        show();
        act(() => intersect(true));
        const film = document.querySelector('video')!;
        expect(film.play).not.toHaveBeenCalled();
        fireEvent.click(button('Play video'));
        expect(film.play).toHaveBeenCalledOnce();
        fireEvent.ended(film);
        check(0);
    });
});
