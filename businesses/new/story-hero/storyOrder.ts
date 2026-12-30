import type { HeroStory } from './stories';

/** One Fisher–Yates shuffle per page, leaving the picker in its authored order. */
export function shuffleStories(catalogue: readonly HeroStory[], initialFilm?: string, random = Math.random) {
    const stories = [...catalogue];
    for (let i = stories.length - 1; i > 0; i--) {
        const j = Math.floor(random() * (i + 1));
        [stories[i], stories[j]] = [stories[j], stories[i]];
    }

    // An explicit ?scene= link starts on that film without dropping or duplicating it.
    const requested = stories.findIndex(story => story.film === initialFilm);
    if (requested > 0) [stories[0], stories[requested]] = [stories[requested], stories[0]];
    return stories;
}

/** All navigation, including the picker, moves within the same circular sequence. */
export function createStoryCursor(count: number) {
    let index = 0;
    return {
        get index() {
            return index;
        },
        step(direction: 1 | -1) {
            index = (index + direction + count) % count;
        },
        select(position: number) {
            index = position;
        },
    };
}
