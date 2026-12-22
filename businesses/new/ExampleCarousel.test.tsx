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
let intersect: (id: string, visible: boolean) => void;

function show(locale: SiteLocale = 'en') {
    render(<ExampleSequence>
        <RotatingHeadline locale={locale} />
        <AutomationExamples locale={locale} />
    </ExampleSequence>);
}

function check(index: number, locale: SiteLocale = 'en') {
    const scene = scenes[index];
    expect(document.querySelector('h1')?.textContent).toBe(scene[locale].filter(Boolean).join(' '));
    expect(document.querySelector('[data-example][aria-hidden="false"]')?.getAttribute('data-example')).toBe(scene.kind);
    expect(document.querySelector('#examples details:not([hidden])')?.getAttribute('data-detail')).toBe(scene.kind);
}

beforeEach(() => {
    vi.useFakeTimers();
    vi.stubGlobal('matchMedia', () => Object.assign(new EventTarget(), { matches: false }));
    vi.stubGlobal('ResizeObserver', class { observe() {} disconnect() {} });
    vi.stubGlobal('IntersectionObserver', class {
        constructor(callback: (entries: Partial<IntersectionObserverEntry>[]) => void, options?: IntersectionObserverInit) {
            if (!options?.root) intersect = (id, visible) => callback([{ target: document.getElementById(id)!, isIntersecting: visible }]);
        }
        observe() {}
        disconnect() {}
    });
    // Supply the geometry missing from jsdom, then use the real carousel engine.
    vi.spyOn(HTMLElement.prototype, 'offsetWidth', 'get').mockReturnValue(320);
    vi.spyOn(HTMLElement.prototype, 'offsetHeight', 'get').mockReturnValue(240);
    vi.spyOn(HTMLElement.prototype, 'offsetLeft', 'get').mockImplementation(function (this: HTMLElement) {
        if (!this.hasAttribute('data-example')) return 0;
        this.style.marginRight = '0px';
        return Array.from(this.parentElement!.children).indexOf(this) * 320;
    });
});

afterEach(() => {
    cleanup();
    vi.useRealTimers();
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
});

describe('synchronised homepage examples', () => {
    it.each(['cs', 'en'] as const)('wraps all ten matching titles, previews and details in either direction (%s)', locale => {
        show(locale);
        check(0, locale);
        const next = document.querySelector('[data-move="next"]')!;
        const previous = document.querySelector('[data-move="previous"]')!;
        for (let i = 1; i <= 10; i++) {
            fireEvent.click(next);
            check(i % 10, locale);
        }
        fireEvent.click(previous);
        check(9, locale);
        fireEvent.keyDown(previous, { key: 'ArrowRight' });
        check(0, locale);
        fireEvent.keyDown(next, { key: 'ArrowLeft' });
        check(9, locale);
    });

    it('runs one clock while either part is visible, including with a stationary pointer', () => {
        show();
        wait(7000);
        check(0);
        act(() => intersect('automation-title', true));
        wait(4000);
        fireEvent.pointerEnter(document.querySelector('h1')!, { pointerType: 'mouse' });
        act(() => intersect('example-slides', true));
        act(() => intersect('automation-title', false));
        wait(2000);
        check(1);
        act(() => intersect('example-slides', false));
        wait(12000);
        check(1);
        act(() => intersect('automation-title', true));
        wait(6000);
        check(2);
        const hidden = vi.spyOn(document, 'hidden', 'get').mockReturnValue(true);
        fireEvent(document, new Event('visibilitychange'));
        wait(9000);
        check(2);
        hidden.mockReturnValue(false);
        fireEvent(document, new Event('visibilitychange'));
        wait(6000);
        check(3);
    });

    it('keeps both parts paused after interaction, until explicitly restarted', () => {
        show();
        act(() => intersect('example-slides', true));
        wait(5900);
        fireEvent.pointerDown(document.getElementById('example-slides')!);
        wait(18000);
        check(0);
        fireEvent.click(button('Next example'));
        wait(18000);
        check(1);
        fireEvent.click(button('Play examples'));
        act(() => intersect('example-slides', true));
        wait(6000);
        check(2);
        fireEvent.click(document.querySelector('details:not([hidden]) summary')!);
        wait(9000);
        check(2);
        expect(document.querySelector('details[open]')).not.toBeNull();
        fireEvent.keyDown(button('Next example'), { key: 'ArrowRight' });
        check(3);
        expect(document.querySelector('details[open]')).toBeNull();
    });
});
