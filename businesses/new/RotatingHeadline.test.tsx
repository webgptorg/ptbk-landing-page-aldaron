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
        wait(6200);
        expect(heading.textContent).toBe('AI přímo ve Vašem účetnictví');
        expect(screen.getByRole('heading', { name: first })).toBe(heading);
        wait(5000);
        expect(heading.textContent).toBe('AI přímo ve Vašich úkolech');
        wait(5000);
        expect(heading.textContent).toBe('AI přímo ve Vašem e-mailu');
        wait(5000);
        expect(heading.textContent).toBe(first);
    });

    it('pauses offscreen and in hidden tabs without skipping phrases, then honors reduced motion', () => {
        render(<RotatingHeadline locale="en" />);
        const heading = screen.getByRole('heading');
        wait(6100);
        act(() => intersect(false));
        wait(30000);
        expect(heading.textContent).toBe('AI in the systems you already use');
        act(() => intersect(true));
        wait(6200);
        expect(heading.textContent).toBe('AI in your accounting tools');
        const visibility = vi.spyOn(document, 'visibilityState', 'get').mockReturnValue('hidden');
        act(() => { document.dispatchEvent(new Event('visibilitychange')); });
        wait(30000);
        expect(heading.textContent).toBe('AI in your accounting tools');
        visibility.mockReturnValue('visible');
        act(() => { document.dispatchEvent(new Event('visibilitychange')); });
        wait(5000);
        expect(heading.textContent).toBe('AI in your task list');
        wait(5000);
        expect(heading.textContent).toBe('AI in your inbox');
        motion.matches = true;
        act(() => { motion.dispatchEvent(new Event('change')); });
        wait(30000);
        expect(heading.textContent).toBe('AI in the systems you already use');
    });
});
