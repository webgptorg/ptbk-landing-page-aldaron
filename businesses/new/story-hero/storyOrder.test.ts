import { describe, it, expect } from 'vitest';
import { createStoryCursor, shuffleStories } from './storyOrder';
import { heroStories } from './stories';
import { heroActions } from './heroGestures';

const stories = heroStories('cs');
const count = stories.length;

describe('homepage stories', () => {
    it.each(['cs', 'en'] as const)('gives each film a distinct benefit in %s', locale => {
        const benefits = heroStories(locale).map(story => story.benefit);
        expect(new Set(benefits).size).toBe(count);
        expect(benefits.every(benefit => benefit.trim().length > 0)).toBe(true);
    });

    it('can open on every story and leaves the picker untouched', () => {
        const catalogue = Object.freeze(heroStories('cs'));
        for (let first = 0; first < count; first++) {
            // Keep every other position still, swapping just the requested one with zero.
            let i = count - 1;
            const order = shuffleStories(catalogue, undefined, () => i-- === first ? 0 : 0.999);
            expect(order[0]).toBe(catalogue[first]);
            expect(new Set(order)).toEqual(new Set(catalogue));
        }
    });

    it.each([0, 0.42, 0.999])('repeats one full order in both directions (%s)', sample => {
        const order = shuffleStories(stories, undefined, () => sample);
        const cursor = createStoryCursor(count);
        for (const direction of [1, -1] as const) {
            for (let i = 0; i < 3 * count; i++) {
                expect(order[cursor.index]).toBe(order[(3 * count + direction * i) % count]);
                cursor.step(direction);
            }
        }
    });

    it('keeps the same neighbours when selecting a film from the picker', () => {
        const order = shuffleStories(stories, undefined, () => 0.42);
        const cursor = createStoryCursor(count);
        cursor.select(order.indexOf(stories[8]));
        expect(order[cursor.index]).toBe(stories[8]);
        cursor.step(1);
        expect(order[cursor.index]).toBe(order[(order.indexOf(stories[8]) + 1) % count]);
        cursor.step(-1);
        expect(order[cursor.index]).toBe(stories[8]);
    });

    it('honours a scene link once and ignores unknown film IDs', () => {
        const linked = shuffleStories(stories, '09', () => 0);
        expect(linked[0].film).toBe('09');
        expect(linked).toHaveLength(count);
        expect(new Set(linked)).toEqual(new Set(stories));
        expect(shuffleStories(stories, 'invalid', () => 0)).toEqual(shuffleStories(stories, undefined, () => 0));
    });

    it('wraps a single story in either direction', () => {
        const cursor = createStoryCursor(1);
        cursor.step(1);
        expect(cursor.index).toBe(0);
        cursor.step(-1);
        expect(cursor.index).toBe(0);
    });

    it('assigns a different implement to every film', () => {
        expect(new Set(stories.map((s) => heroActions[s.film][0])).size).toBe(count);
        expect(heroActions['01'][0]).toBe('glass');
        expect(heroActions['02'][0]).toBe('handset');
        expect(heroActions['08'][0]).toBe('wrench');
        expect(heroActions['13'][0]).toBe('scanner');
    });
});
