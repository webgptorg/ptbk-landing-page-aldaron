// @vitest-environment jsdom
import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { RotatingHeadline } from './RotatingHeadline';

let active = 0;
vi.mock('./ExampleSequence', () => ({ useExampleSequence: () => ({ active }) }));
afterEach(() => { cleanup(); active = 0; });

describe('homepage headline', () => {
    it.each(['cs', 'en'] as const)('plays each original text effect in order (%s)', locale => {
        const { rerender } = render(<RotatingHeadline locale={locale} />);
        const heading = screen.getByRole('heading');
        const first = locale === 'cs' ? 'AI přímo ve Vašich systémech' : 'AI in the systems you already use';
        expect(heading.textContent).toBe(first);
        expect(heading.querySelector('svg')).toBeNull();
        const letters = (motion: string) => {
            const word = heading.querySelector(`[data-hero-motion="${motion}"]`)!;
            const glyphs = Array.from(word.firstElementChild!.children) as HTMLElement[];
            expect(glyphs).toHaveLength(Array.from(word.textContent!).length);
            return glyphs.map(letter => letter.style);
        };
        expect(heading.querySelector('[data-hero-motion="assemble"]')).toBeTruthy();
        active = 1;
        rerender(<RotatingHeadline locale={locale} />);
        const delays = letters('ledger').map(style => parseFloat(style.getPropertyValue('--reel-delay')));
        expect(delays[0]).toBe(120);
        expect(delays.every((delay, i) => !i || delay > delays[i - 1])).toBe(true);
        expect(delays[delays.length - 1] + 460).toBeLessThanOrEqual(1320);
        active = 2;
        rerender(<RotatingHeadline locale={locale} />);
        letters('plan').forEach((style, i) => {
            expect(style.getPropertyValue('--pair-index')).toBe(String(Math.floor(i / 2)));
        });
        active = 3;
        rerender(<RotatingHeadline locale={locale} />);
        expect(screen.getByRole('heading', { name: first })).toBe(heading);
        const keys = letters('transcribe');
        let next = 120;
        for (const style of keys) {
            expect(style.getPropertyValue('--transcribe-delay')).toBe(`${next}ms`);
            next += parseFloat(style.getPropertyValue('--caret-duration'));
        }
        expect(next).toBeLessThanOrEqual(1320);
        active = 0;
        rerender(<RotatingHeadline locale={locale} />);
        expect(heading.querySelector('[data-hero-motion="assemble"]')).toBeTruthy();
    });

});
