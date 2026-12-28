import { describe, it, expect } from 'vitest';
import { createStoryOrder, openingHeadline } from './storyOrder';
import { heroStories } from './stories';
import { heroActions } from './heroGestures';

const stories = heroStories('cs');
const count = stories.length;

describe('homepage stories', () => {
    it('never includes the opening headline in the rotation', () => {
        for (const locale of ['cs', 'en'] as const) {
            expect(heroStories(locale).map((story) => story.topic)).not.toContain(openingHeadline(locale).topic);
        }
        const order = createStoryOrder(count);
        expect(order.opening).toBe(true);
        expect(order.index).toBe(0);
        order.step(1);
        const first = order.index;
        order.step(-1);
        expect(order.index).toBe(0);
        expect(order.opening).toBe(false);
        order.step(1);
        expect(order.index).toBe(first);
    });

    it.each([0, 0.42, 0.999])(
        'shuffles complete rounds without adjacent repeats, even at boundaries (%s)',
        (sample) => {
            const order = createStoryOrder(count, () => sample);
            let last = -1;
            for (let round = 0; round < 12; round++) {
                const picked = new Set<number>();
                for (let i = 0; i < count; i++) {
                    expect(order.index).not.toBe(last);
                    expect(order.opening).toBe(round === 0 && i === 0);
                    picked.add(order.index);
                    last = order.index;
                    order.step(1);
                }
                expect(picked.size).toBe(count);
            }
        },
    );
    it('uses a fresh draw and can step backward through a boundary', () => {
        const first = createStoryOrder(count, () => 0);
        const other = createStoryOrder(count, () => 0.99);
        first.step(1);
        other.step(1);
        expect(first.index).not.toBe(other.index);
        first.step(-1);
        first.step(-1);
        expect(first.index).not.toBe(0);
        first.step(1);
        expect(first.index).toBe(0);
        expect(first.opening).toBe(false);
    });
    it('keeps the previous story after choosing a film from the list', () => {
        const order = createStoryOrder(count);
        order.select(0);
        expect(order.opening).toBe(false);
        order.select(8);
        expect(order.index).toBe(8);
        order.step(-1);
        expect(order.index).toBe(0);
        expect(order.opening).toBe(false);
        order.step(1);
        expect(order.index).toBe(8);
        order.step(1);
        expect(order.index).not.toBe(8);
    });
    it('assigns a different implement to every film', () => {
        expect(new Set(stories.map((s) => heroActions[s.film][0])).size).toBe(count);
        expect(heroActions['01'][0]).toBe('glass');
        expect(heroActions['02'][0]).toBe('handset');
        expect(heroActions['08'][0]).toBe('wrench');
        expect(heroActions['13'][0]).toBe('scanner');
    });
});
