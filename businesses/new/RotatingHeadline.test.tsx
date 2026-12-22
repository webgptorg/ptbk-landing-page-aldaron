// @vitest-environment jsdom
import { act, cleanup, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { RotatingHeadline } from './RotatingHeadline';

let motion: EventTarget & { matches: boolean };
let intersect: (visible: boolean) => void;
const wait = (ms: number) => act(() => { vi.advanceTimersByTime(ms); });

beforeEach(() => {
    vi.useFakeTimers();
    motion = Object.assign(new EventTarget(), { matches: false });
    vi.stubGlobal('matchMedia', () => motion);
    vi.stubGlobal('IntersectionObserver', class {
        constructor(callback: (entries: { isIntersecting: boolean }[]) => void) {
            intersect = visible => callback([{ isIntersecting: visible }]);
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

describe('homepage headline', () => {
    it('cycles the four inflected phrases without changing the accessible heading', () => {
        render(<RotatingHeadline locale="cs" />);
        const first = 'AI přímo ve Vašich systémech';
        const heading = screen.getByRole('heading', { level: 1, name: first });
        expect(heading.textContent).toBe(first);
        expect(heading.querySelector('svg')).toBeNull();
        wait(5000);
        expect(heading.textContent).toBe('AI přímo ve Vašem účetnictví');
        expect(screen.getByRole('heading', { name: first })).toBe(heading);
        wait(5000);
        expect(heading.textContent).toBe('AI přímo ve Vašich úkolech');
        wait(5000);
        expect(heading.textContent).toBe('AI přímo ve Vašem e-mailu');
        wait(5000);
        expect(heading.textContent).toBe(first);
    });

    it.each(['cs', 'en'] as const)('plays each original text effect in order (%s)', locale => {
        render(<RotatingHeadline locale={locale} />);
        const heading = screen.getByRole('heading');
        const letters = (motion: string) => {
            const word = heading.querySelector(`[data-hero-motion="${motion}"]`)!;
            const glyphs = Array.from(word.firstElementChild!.children) as HTMLElement[];
            expect(glyphs).toHaveLength(Array.from(word.textContent!).length);
            return glyphs.map(letter => letter.style);
        };
        expect(heading.querySelector('[data-hero-motion="assemble"]')).toBeTruthy();
        wait(5000);
        const delays = letters('ledger').map(style => parseFloat(style.getPropertyValue('--reel-delay')));
        expect(delays[0]).toBe(120);
        expect(delays.every((delay, i) => !i || delay > delays[i - 1])).toBe(true);
        expect(delays[delays.length - 1] + 460).toBeLessThanOrEqual(1320);
        wait(5000);
        letters('plan').forEach((style, i) => {
            expect(style.getPropertyValue('--pair-index')).toBe(String(Math.floor(i / 2)));
        });
        wait(5000);
        const keys = letters('transcribe');
        let next = 120;
        for (const style of keys) {
            expect(style.getPropertyValue('--transcribe-delay')).toBe(`${next}ms`);
            next += parseFloat(style.getPropertyValue('--caret-duration'));
        }
        expect(next).toBeLessThanOrEqual(1320);
        wait(5000);
        expect(heading.querySelector('[data-hero-motion="assemble"]')).toBeTruthy();
    });

    it('keeps cycling when the mouse rests on the headline', () => {
        render(<RotatingHeadline locale="cs" />);
        const heading = screen.getByRole('heading');
        wait(1800);
        const enter = Object.assign(new Event('pointerenter'), { pointerType: 'mouse' });
        act(() => { heading.dispatchEvent(enter); });
        wait(3200);
        expect(heading.textContent).toBe('AI přímo ve Vašem účetnictví');
        wait(5000);
        expect(heading.textContent).toBe('AI přímo ve Vašich úkolech');
    });

    it('keeps the text cycle available when CSS suppresses motion', () => {
        motion.matches = true;
        render(<RotatingHeadline locale="cs" />);
        const heading = screen.getByRole('heading');
        wait(5000);
        expect(heading.textContent).toBe('AI přímo ve Vašem účetnictví');
        motion.matches = false;
        act(() => { motion.dispatchEvent(new Event('change')); });
        wait(5000);
        expect(heading.textContent).toBe('AI přímo ve Vašich úkolech');
    });

    it('pauses offscreen and in hidden tabs without skipping phrases', () => {
        render(<RotatingHeadline locale="en" />);
        const heading = screen.getByRole('heading');
        wait(4900);
        act(() => intersect(false));
        expect(heading.hasAttribute('data-paused')).toBe(true);
        wait(30000);
        expect(heading.textContent).toBe('AI in the systems you already use');
        act(() => intersect(true));
        expect(heading.hasAttribute('data-paused')).toBe(false);
        wait(5000);
        expect(heading.textContent).toBe('AI in your accounting tools');
        const visibility = vi.spyOn(document, 'visibilityState', 'get').mockReturnValue('hidden');
        act(() => { document.dispatchEvent(new Event('visibilitychange')); });
        expect(heading.hasAttribute('data-paused')).toBe(true);
        wait(30000);
        expect(heading.textContent).toBe('AI in your accounting tools');
        visibility.mockReturnValue('visible');
        act(() => { document.dispatchEvent(new Event('visibilitychange')); });
        expect(heading.hasAttribute('data-paused')).toBe(false);
        wait(5000);
        expect(heading.textContent).toBe('AI in your task list');
        wait(5000);
        expect(heading.textContent).toBe('AI in your inbox');
        wait(5000);
        expect(heading.textContent).toBe('AI in the systems you already use');
    });
});
