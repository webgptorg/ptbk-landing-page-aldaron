/** @vitest-environment jsdom */
import { describe, it, expect } from 'vitest';
import { parsePodcastRssFeed } from '@/lib/podcast/parsePodcastRssFeed';
import { getExternalPersonalArticleListings } from '@/lib/articles/externalPersonalArticles';
import { createPavolFeed } from './pavolFeed';
import { getArticles } from '@/lib/articles/load';
import { PAVOL_KRAJTA_SHOW_ARTWORK_URL } from './pavolPodcastArtwork';
import { getPavolAiTaKrajtaPodcasts, type PavolPodcast } from './pavolPodcasts';

const appearance: PavolPodcast = {
    id: 'source:stable-id', source: 'A & B', title: 'A < B', description: 'English summary',
    href: 'https://example.org/episode', publishedAt: '2026-11-01T10:00:00Z', language: 'cs',
    audioUrl: 'https://example.org/recording.mp3?a=1&b=2', audioByteLength: 12345, durationInSeconds: 60,
};

describe('combined personal RSS', () => {
    it.each([
        ['cs', 'Od AI nápadu k reálným penězům: A jak škálovat byznys'],
        ['en', 'From an AI idea to revenue: scaling a business'],
    ] as const)('labels Krajta parts and specials and publishes their artwork in the %s feed', (language, multipartTopic) => {
        const feed = parsePodcastRssFeed(`<rss><channel><title>AI ta Krajta</title>
            <item><title>Od AI nápadu k reálným penězům: A jak škálovat byznys | AItaKrajta #71-2</title><enclosure url="https://example.org/71-2.mp3" /><itunes:image href="https://example.org/71-2.jpg" /></item>
            <item><title>AI ta Krajta #999 | Nový díl &amp; AI</title><enclosure url="https://example.org/999.mp3" /></item>
            <item><title>Rozhovor bez čísla | AItaKrajta speciál</title><enclosure url="https://example.org/special.mp3" /></item>
            </channel></rss>`, { showTitle: 'AI ta Krajta' });
        const podcasts = getPavolAiTaKrajtaPodcasts(feed.episodes.map(episode => ({
            ...episode,
            personIds: ['pavol-hejny'],
            videoUrl: episode.number === 999 ? 'https://www.youtube.com/watch?v=Yxy12aB3c4D' : null,
        })), language);
        const doc = new DOMParser().parseFromString(createPavolFeed([], [...podcasts, appearance], language), 'application/xml');
        const titles = Object.fromEntries(Array.from(doc.querySelectorAll('item')).map(item => [
            item.querySelector('guid')?.textContent, item.querySelector('title')?.textContent,
        ]));
        expect(titles).toEqual({
            'ai-ta-krajta:71': `AI ta Krajta #71-2: ${multipartTopic}`,
            'ai-ta-krajta:999': 'AI ta Krajta #999: Nový díl & AI',
            'ai-ta-krajta:rozhovor-bez-cisla-aitakrajta-special': 'AI ta Krajta: Rozhovor bez čísla',
            [appearance.id]: appearance.title,
        });

        const itunes = 'http://www.itunes.com/dtds/podcast-1.0.dtd';
        const artwork = Object.fromEntries(Array.from(doc.querySelectorAll('item')).map(item => [
            item.querySelector('guid')?.textContent, item.getElementsByTagNameNS(itunes, 'image')[0]?.getAttribute('href'),
        ]));
        const artworkBaseUrl = `https://pavolhejny.${language === 'cs' ? 'cz' : 'com'}/api/pavol/podcast-artwork/v1/`;
        expect(artwork).toEqual({
            'ai-ta-krajta:71': `${artworkBaseUrl}V1DKmqhDaHk.jpg`,
            'ai-ta-krajta:999': `${artworkBaseUrl}Yxy12aB3c4D.jpg`,
            'ai-ta-krajta:rozhovor-bez-cisla-aitakrajta-special': PAVOL_KRAJTA_SHOW_ARTWORK_URL,
            [appearance.id]: undefined,
        });
        const part = Array.from(doc.querySelectorAll('item')).find(item => item.querySelector('guid')?.textContent === 'ai-ta-krajta:71');
        expect(part?.querySelector('enclosure')?.getAttribute('url')).toBe('https://example.org/71-2.mp3');
        expect(doc.querySelector('channel')?.getElementsByTagNameNS(itunes, 'image')[0]?.getAttribute('href')).toBe('https://ptbk.io/article-podcasts/pavol-hejny-v2.png');
    });

    it('preserves existing article identity and canonical audio and includes source appearances once', () => {
        const articles = getArticles('cs', 'personal');
        const xml = createPavolFeed(articles, [appearance, appearance], 'cs');
        const doc = new DOMParser().parseFromString(xml, 'application/xml');
        expect(doc.querySelector('parsererror')).toBeNull();
        expect(doc.querySelectorAll('item')).toHaveLength(articles.length + 1);
        const podcast = doc.querySelector('item')!;
        expect(podcast.querySelector('title')?.textContent).toBe('A < B');
        expect(podcast.querySelector('enclosure')?.getAttribute('length')).toBe('12345');
        expect(xml).toContain('spec-driven-anchoring-cs');
        expect(xml).toContain(articles[0].audio!.url);
    });

    it('adds syndicated articles only with valid audio and links to their chosen canonical URLs', () => {
        const article = getArticles('cs', 'personal')[0];
        const canonicalUrl = 'https://ptbk.io/cs/komunity/promptbook/clanky/cs/komunitni-clanek';
        const syndicated = { ...article, id: 'community-id', syndicated: true, canonicalUrl } as const;
        const xml = createPavolFeed([
            syndicated, syndicated,
            { ...syndicated, id: 'member-preview', audio: undefined },
            { ...syndicated, id: 'unusable-audio', audio: { ...article.audio!, byteLength: 0 } },
        ], [], 'cs');
        const doc = new DOMParser().parseFromString(xml, 'application/xml');
        expect(doc.querySelector('parsererror')).toBeNull();
        expect(doc.querySelectorAll('item')).toHaveLength(1);
        expect(doc.querySelector('item guid')?.textContent).toBe('community-id');
        expect(doc.querySelector('item link')?.textContent).toBe(canonicalUrl);
        expect(doc.querySelector('item enclosure')?.getAttribute('url')).toBe(article.audio!.url);
    });

    it('includes readable articles while narration is pending, marks Czech recordings in English, and rejects unsafe links', () => {
        const articles = getArticles('en', 'personal');
        const xml = createPavolFeed(articles, [appearance, { ...appearance, id: 'unsafe', href: 'javascript:alert(1)' }], 'en');
        const doc = new DOMParser().parseFromString(xml, 'application/xml');
        expect(doc.querySelector('parsererror')).toBeNull();
        expect(doc.querySelectorAll('item')).toHaveLength(articles.length + 1);
        expect(xml).toContain('Audio in Czech');
        expect(xml).toContain('spec-driven-anchoring-en');
        expect(xml).not.toContain('unsafe');
        const article = Array.from(doc.querySelectorAll('item')).find(item => item.querySelector('guid')?.textContent === 'spec-driven-anchoring-en');
        expect(article?.querySelector('enclosure')).toBeNull();
    });

    it.each(['cs', 'en'] as const)('includes the external story as a text article in the %s feed', (language) => {
        const story = getExternalPersonalArticleListings(language).find(({ id }) => id === 'domin-github-streak')!;
        const articles = [...getArticles(language, 'personal'), story, story];
        const doc = new DOMParser().parseFromString(createPavolFeed(articles, [appearance], language), 'application/xml');
        expect(doc.querySelector('parsererror')).toBeNull();
        const storyItems = Array.from(doc.querySelectorAll('item'))
            .filter((item) => item.querySelector('guid')?.textContent === story.id);
        expect(storyItems).toHaveLength(1);
        const [item] = storyItems;
        expect(item.querySelector('title')?.textContent).toBe(story.title);
        expect(item.querySelector('description')?.textContent).toBe(story.perex);
        expect(item.querySelector('link')?.textContent).toBe('https://www.thedomin.com/story-github-streak.html');
        expect(item.getElementsByTagNameNS('http://purl.org/dc/elements/1.1/', 'language')[0]?.textContent).toBe('en');
        expect(item.getElementsByTagNameNS('http://www.itunes.com/dtds/podcast-1.0.dtd', 'author')[0]?.textContent).toBe('Domin');
        expect(item.querySelector('enclosure')).toBeNull();
    });
});
