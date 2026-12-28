import type { SiteLocale } from '../localization';

// The generic headline belongs to the first impression, not to any film.
export const openingHeadline = (locale: SiteLocale) =>
    locale === 'cs' ? { preposition: 've', topic: 'Vašich systémech' } : { preposition: 'in', topic: 'your systems' };

/** Shuffle only positions. The picker, translations and film IDs keep their stable order. */
export function createStoryOrder(count: number, random = Math.random) {
    const indices = Array.from({ length: count }, (_, i) => i);

    function shuffle(items: number[]) {
        for (let i = items.length - 1; i > 0; i--) {
            const j = Math.floor(random() * (i + 1));
            [items[i], items[j]] = [items[j], items[i]];
        }
        return items;
    }
    function roundAfter(last: number) {
        const round = shuffle([...indices]);
        if (count > 1 && round[0] === last) {
            const j = 1 + Math.floor(random() * (count - 1));
            [round[0], round[j]] = [round[j], round[0]];
        }
        return round;
    }

    // The initial parcel is server-rendered. A new round uses each film once.
    let order = [0, ...shuffle(indices.slice(1))];
    let cursor = 0;
    let opening = true;
    return {
        get opening() {
            return opening;
        },
        get index() {
            return order[cursor];
        },
        step(direction: 1 | -1) {
            opening = false;
            if (direction === 1 && cursor === order.length - 1) {
                order.push(...roundAfter(order[cursor]));
                if (order.length > 3 * count) {
                    order.splice(0, count);
                    cursor -= count;
                }
            } else if (direction === -1 && cursor === 0) {
                order.unshift(...roundAfter(order[0]).reverse());
                cursor += count;
                order.length = Math.min(order.length, 3 * count);
            }
            cursor += direction;
        },
        select(index: number) {
            opening = false;
            if (order[cursor] === index) return;
            // Direct selection starts a fresh set, with the selected film already seen.
            order = [
                ...order.slice(Math.max(0, cursor + 1 - count), cursor + 1),
                index,
                ...shuffle(indices.filter((i) => i !== index)),
            ];
            cursor = order.length - count;
        },
    };
}
