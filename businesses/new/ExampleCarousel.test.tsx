// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ExampleCarousel } from './ExampleCarousel';

const slides = ['Accounting', 'Orders', 'Meetings'].map(title => ({
    title, preview: title, kind: title, card: <span>{title}</span>, detail: <p>{title}</p>,
}));

const wait = (ms: number) => act(() => { vi.advanceTimersByTime(ms); });
const current = () => document.querySelector('[data-example][aria-hidden="false"]')?.getAttribute('data-example');
const button = (name: string) => screen.getByRole('button', { name });
let intersect: (visible: boolean) => void;

beforeEach(() => {
    vi.useFakeTimers();
    vi.stubGlobal('matchMedia', () => Object.assign(new EventTarget(), { matches: false }));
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
    vi.unstubAllGlobals();
});

describe('homepage example carousel', () => {
    it('advances only in view and keeps the selected item until playback is requested', () => {
        render(<ExampleCarousel slides={slides} locale="en" detailLabel="How it works" />);
        wait(9000);
        expect(current()).toBe('Accounting');
        act(() => intersect(true));
        wait(9000);
        expect(current()).toBe('Orders');
        act(() => intersect(false));
        wait(9000);
        expect(current()).toBe('Orders');
        act(() => intersect(true));
        fireEvent.click(button('Previous example'));
        fireEvent.click(button('Previous example'));
        wait(18000);
        expect(current()).toBe('Meetings');
        fireEvent.click(button('Play examples'));
        wait(9000);
        expect(current()).toBe('Accounting');
        fireEvent.click(document.querySelector('details:not([hidden]) summary')!);
        wait(9000);
        expect(current()).toBe('Accounting');
        expect(document.querySelector('details[open]')).not.toBeNull();
        fireEvent.keyDown(button('Next example'), { key: 'ArrowRight' });
        expect(current()).toBe('Orders');
        expect(document.querySelector('details[open]')).toBeNull();
    });

    it('honours reduced motion and distinguishes horizontal swipes from vertical scrolling', () => {
        vi.stubGlobal('matchMedia', () => Object.assign(new EventTarget(), { matches: true }));
        render(<ExampleCarousel slides={slides} locale="cs" detailLabel="Jak to funguje" />);
        act(() => intersect(true));
        wait(9000);
        expect(current()).toBe('Accounting');
        const panel = document.getElementById('example-slides')!;
        function swipe(x: number, y: number) {
            fireEvent.touchStart(panel, { touches: [{ clientX: 120, clientY: 120 }] });
            fireEvent.touchEnd(panel, { changedTouches: [{ clientX: x, clientY: y }] });
        }
        swipe(45, 280);
        expect(current()).toBe('Accounting');
        swipe(22, 126);
        expect(current()).toBe('Orders');
        swipe(210, 115);
        expect(current()).toBe('Accounting');
        fireEvent.click(button('Další příklad'));
        expect(current()).toBe('Orders');
    });
});
