import { afterEach, describe, expect, it, vi } from 'vitest';

vi.mock('server-only', () => ({}));
vi.mock('react', async (load) => ({
    ...await load<typeof import('react')>(),
    cache: (fn: unknown) => fn,
}));
vi.mock('@/lib/community-membership/communityMembershipArticleAccess', () => ({
    canReadCommunityMemberArticle: vi.fn(),
}));
vi.mock('@/lib/supabase', () => ({ createSupabaseServiceRoleClient: () => null }));
vi.mock('./legacyArticlePlacements', async (load) => ({
    ...await load<typeof import('./legacyArticlePlacements')>(),
    getLegacyArticlePlacements: vi.fn(),
}));
vi.mock('./managedArticles', async (load) => ({
    ...await load<typeof import('./managedArticles')>(),
    readPublishedManagedArticle: vi.fn(),
    readPublishedManagedArticles: vi.fn(),
}));

import { canReadCommunityMemberArticle } from '@/lib/community-membership/communityMembershipArticleAccess';
import { GET as getPromptbookCommunityPodcast } from '@/app/cs/komunity/promptbook/podcast.xml/route';
import { getArticle } from './load';
import { getLegacyArticlePlacements } from './legacyArticlePlacements';
import { getManagedArticleContentHash, readPublishedManagedArticle, readPublishedManagedArticles, type ManagedArticleRow } from './managedArticles';
import {
    getLegacyArticleSitemapEntries, getManagedPublicCanonicalArticles, getPublishedArticle,
    getCommunityArticleCards, getCommunityArticleDetail, getPersonalArticleListings, getPublishedArticles, getPublishedCommunityArticle,
} from './publishedArticles';
import { getArticleListingHref } from './urls';

afterEach(() => vi.resetAllMocks());

describe('article destination resolution', () => {
    it.each(['cs', 'en'] as const)('lists the Domin story exactly once on the %s personal site without publishing a local copy', async (language) => {
        vi.mocked(getLegacyArticlePlacements).mockResolvedValue({});
        vi.mocked(readPublishedManagedArticles).mockResolvedValue([]);

        const listings = await getPersonalArticleListings(language);
        const story = listings.filter((article) => article.id === 'domin-github-streak');
        expect(story).toHaveLength(1);
        expect(listings[0]).toBe(story[0]);
        expect(story[0]).toMatchObject({ language, external: { sourceLanguage: 'en', readingMinutes: 10 } });
        expect(story[0]).not.toHaveProperty('markdown');
        expect(getArticleListingHref(story[0], 'personal')).toBe('https://www.thedomin.com/story-github-streak.html');
        expect(await getPublishedArticle(language, story[0].slug, 'personal')).toBeUndefined();
        expect((await getPublishedArticles(language, 'promptbook')).some((article) => article.id === story[0].id)).toBe(false);
    });

    it('adds a Git article to both communities with its existing source and recording', async () => {
        const slug = 'co-prichazi-po-generovani-kodu';
        const legacy = getArticle(slug, 'cs')!;
        vi.mocked(getLegacyArticlePlacements).mockResolvedValue({
            [legacy.id]: { communities: ['vyvojari', 'promptbook'], canonicalDestination: 'promptbook' },
        });
        vi.mocked(readPublishedManagedArticles).mockResolvedValue([]);
        const canonicalUrl = `https://ptbk.io/cs/komunity/promptbook/clanky/cs/${slug}`;

        expect(await getPublishedArticle('cs', slug, 'personal')).toMatchObject({
            id: legacy.id, audio: legacy.audio, pdfUrl: legacy.pdfUrl, canonicalUrl,
        });
        expect(await getPublishedCommunityArticle('vyvojari', 'cs', slug)).toMatchObject({
            visibility: 'public', article: { id: legacy.id, markdown: legacy.markdown, canonicalUrl },
        });
        expect(await getCommunityArticleCards('promptbook', true)).toEqual([expect.objectContaining({ id: legacy.id, authorName: legacy.author.name })]);
        expect(await getManagedPublicCanonicalArticles(['promptbook'])).toEqual([expect.objectContaining({ id: legacy.id, canonicalUrl })]);
        expect((await getLegacyArticleSitemapEntries('personal', 'cs')).some((article) => article.id === legacy.id)).toBe(false);
        expect(canReadCommunityMemberArticle).not.toHaveBeenCalled();
    });

    it('authorizes a gated detail and listing only for the destination’s entitlement', async () => {
        const row: ManagedArticleRow = {
            id: '3082c899-26ad-418e-b638-e15f3c47d9cc', revision: '00000000-0000-4000-8000-000000000000',
            language: 'cs', slug: 'skryty-clanek', title: 'Členský článek', perex: 'Perex.', markdown: 'Celý text.',
            author_id: 'pavol-hejny', placements: [{ destination: 'vyvojari', visibility: 'members' }],
            canonical_destination: 'vyvojari', published_at: '2026-11-09T19:00:00Z',
            created_at: '2026-11-09T19:00:00Z', updated_at: '2026-11-09T19:00:00Z',
            audio_asset: null, pdf_asset: null, words_asset: null, subtitles_asset: null,
        };
        vi.mocked(getLegacyArticlePlacements).mockResolvedValue({});
        vi.mocked(readPublishedManagedArticle).mockResolvedValue(row);
        vi.mocked(readPublishedManagedArticles).mockResolvedValue([row]);
        vi.mocked(canReadCommunityMemberArticle).mockResolvedValue(false);
        expect(await getPublishedCommunityArticle('vyvojari', 'cs', row.slug)).toBeNull();
        expect(await getCommunityArticleCards('vyvojari')).toEqual([]);
        vi.mocked(canReadCommunityMemberArticle).mockResolvedValue(true);
        expect(await getPublishedCommunityArticle('promptbook', 'cs', row.slug)).toBeNull();
        expect(await getCommunityArticleCards('vyvojari', true)).toEqual([]);
        expect(await getPublishedCommunityArticle('vyvojari', 'cs', row.slug)).toMatchObject({
            article: { title: 'Členský článek' }, visibility: 'members',
        });
        expect(canReadCommunityMemberArticle).toHaveBeenLastCalledWith('vyvojari', 'members');
        expect(await getManagedPublicCanonicalArticles(['vyvojari'])).toEqual([]);
    });

    it('exposes only a free Promptbook article opening until the same community session is authorized', async () => {
        const row: ManagedArticleRow = {
            id: '3082c899-26ad-418e-b638-e15f3c47d9cc', revision: '00000000-0000-4000-8000-000000000000',
            language: 'cs', slug: 'clanek-s-uvodem', title: 'Článek s úvodem', perex: 'Perex.',
            markdown: '# Článek s úvodem\n\nPerex.\n\nOtevírací **odstavec**.\n\n## Neveřejná kapitola\n\nSoukromý zbytek.',
            author_id: 'pavol-hejny', placements: [{ destination: 'promptbook', visibility: 'members' }],
            canonical_destination: 'promptbook', published_at: '2026-11-09T19:00:00Z',
            created_at: '2026-11-09T19:00:00Z', updated_at: '2026-11-09T19:00:00Z',
            audio_asset: null, pdf_asset: null, words_asset: null, subtitles_asset: null,
        };
        vi.mocked(getLegacyArticlePlacements).mockResolvedValue({});
        vi.mocked(readPublishedManagedArticle).mockResolvedValue(row);
        vi.mocked(readPublishedManagedArticles).mockResolvedValue([row]);
        vi.mocked(canReadCommunityMemberArticle).mockResolvedValue(false);

        expect(await getCommunityArticleDetail('promptbook', 'cs', row.slug)).toEqual({
            kind: 'teaser', title: row.title, perex: row.perex, openingMarkdown: 'Otevírací **odstavec**.',
            canonicalUrl: 'https://ptbk.io/cs/komunity/promptbook/clanky/cs/clanek-s-uvodem',
        });
        const cards = await getCommunityArticleCards('promptbook', true);
        expect(cards).toHaveLength(1);
        expect(cards[0]).not.toHaveProperty('markdown');
        expect(await getCommunityArticleDetail('vyvojari', 'cs', row.slug)).toBeNull();

        vi.mocked(canReadCommunityMemberArticle).mockResolvedValue(true);
        expect(await getCommunityArticleDetail('promptbook', 'cs', row.slug)).toMatchObject({
            kind: 'article', visibility: 'members', article: { markdown: row.markdown },
        });
        expect(canReadCommunityMemberArticle).toHaveBeenLastCalledWith('promptbook', 'members');

        const paid = { ...row, placements: [{ destination: 'promptbook', visibility: 'paid' }] } satisfies ManagedArticleRow;
        vi.mocked(readPublishedManagedArticle).mockResolvedValue(paid);
        vi.mocked(readPublishedManagedArticles).mockResolvedValue([paid]);
        vi.mocked(canReadCommunityMemberArticle).mockResolvedValue(false);
        expect(await getCommunityArticleDetail('promptbook', 'cs', row.slug)).toBeNull();
        expect(await getCommunityArticleCards('promptbook', true)).toEqual([]);
    });

    it('syndicates only eligible Promptbook articles by Pavol, preserving access and canonical URLs', async () => {
        const row: ManagedArticleRow = {
            id: 'public', revision: 'revision', language: 'cs', slug: 'verejny-clanek', title: 'Veřejný článek',
            perex: 'Perex.', markdown: 'Celý text.', author_id: 'pavol-hejny',
            placements: [{ destination: 'promptbook', visibility: 'public' }], canonical_destination: 'promptbook',
            published_at: '2026-11-10T11:00:00Z', created_at: '2026-11-10T11:00:00Z', updated_at: '2026-11-10T11:00:00Z',
            audio_asset: null, pdf_asset: null, words_asset: null, subtitles_asset: null,
        };
        const audio = { key: 'recording.mp3', byteLength: 4096, duration: 60, contentHash: getManagedArticleContentHash(row) };
        const member: ManagedArticleRow = {
            ...row, id: 'member', slug: 'clensky-clanek', placements: [{ destination: 'promptbook', visibility: 'members' }],
            audio_asset: audio,
        };
        const both: ManagedArticleRow = {
            ...row, id: 'both', slug: 'clanek-na-obou-webech',
            placements: [...row.placements, { destination: 'personal-blog', visibility: 'public' }],
        };
        const alternateCanonical: ManagedArticleRow = {
            ...row, id: 'alternate', slug: 'jina-kanonicka-adresa',
            placements: [...member.placements, { destination: 'promptbook-blog', visibility: 'public' }],
            canonical_destination: 'promptbook-blog',
        };
        vi.mocked(getLegacyArticlePlacements).mockResolvedValue({});
        vi.mocked(readPublishedManagedArticles).mockImplementation(async (_language, destination) => destination === 'personal-blog'
            ? [both]
            : [{ ...row, audio_asset: audio }, member, both, alternateCanonical,
                { ...row, id: 'other-author', author_id: 'other' },
                { ...row, id: 'other-language', language: 'en' },
                { ...row, id: 'draft', canonical_destination: null },
                { ...row, id: 'paid', placements: [{ destination: 'promptbook', visibility: 'paid' }] }]);

        const listings = await getPersonalArticleListings('cs');
        expect(vi.mocked(readPublishedManagedArticles)).toHaveBeenCalledWith('cs', 'promptbook', false, 'pavol-hejny');
        expect(listings.filter((article) => article.managed).map((article) => article.id)).toEqual(['alternate', 'both', 'member', 'public']);
        const publicListing = listings.find((article) => article.id === row.id)!;
        expect(getArticleListingHref(publicListing, 'personal')).toBe('https://ptbk.io/cs/komunity/promptbook/clanky/cs/verejny-clanek');
        expect(publicListing.audio?.url).toBe('https://ptbk.io/api/articles/media/public/audio');
        const memberListing = listings.find((article) => article.id === member.id)!;
        expect(getArticleListingHref(memberListing, 'personal')).toBe('https://ptbk.io/cs/komunity/promptbook/clanky/cs/clensky-clanek');
        expect(memberListing).not.toHaveProperty('markdown');
        expect(memberListing).not.toHaveProperty('audio');
        expect(getArticleListingHref(listings.find((article) => article.id === alternateCanonical.id)!, 'personal'))
            .toBe('https://ptbk.io/cs/articles/jina-kanonicka-adresa');
        expect(canReadCommunityMemberArticle).not.toHaveBeenCalled();
    });

    it('publishes only playable public Promptbook community articles in its independent podcast', async () => {
        const row: ManagedArticleRow = {
            id: 'public', revision: 'revision', language: 'en', slug: 'community-article', title: 'Public article',
            perex: 'Public summary.', markdown: 'Full article.', author_id: 'pavol-hejny',
            placements: [{ destination: 'promptbook', visibility: 'public' }, { destination: 'personal-blog', visibility: 'public' }],
            canonical_destination: 'personal-blog',
            published_at: '2026-11-10T11:00:00Z', created_at: '2026-11-10T11:00:00Z', updated_at: '2026-11-10T11:00:00Z',
            audio_asset: null, pdf_asset: null, words_asset: null, subtitles_asset: null,
        };
        const audio = { key: 'recording.mp3', byteLength: 4096, duration: 60, contentHash: getManagedArticleContentHash(row) };
        const legacy = getArticle('co-prichazi-po-generovani-kodu', 'cs')!;
        vi.mocked(getLegacyArticlePlacements).mockResolvedValue({
            [legacy.id]: { communities: ['promptbook'], canonicalDestination: 'promptbook' },
        });
        vi.mocked(readPublishedManagedArticles).mockResolvedValue([
            { ...row, audio_asset: audio },
            { ...row, id: 'pending', slug: 'pending' },
            { ...row, id: 'members', slug: 'members', audio_asset: audio,
                placements: [{ destination: 'promptbook', visibility: 'members' }, { destination: 'personal-blog', visibility: 'public' }] },
            { ...row, id: 'elsewhere', slug: 'elsewhere', audio_asset: audio, placements: [{ destination: 'personal-blog', visibility: 'public' }] },
        ]);

        const response = await getPromptbookCommunityPodcast();
        const xml = await response.text();
        expect(response.headers.get('Content-Type')).toBe('application/rss+xml; charset=utf-8');
        expect(xml).toContain('<atom:link href="https://ptbk.io/cs/komunity/promptbook/podcast.xml"');
        expect(xml).toContain('<link>https://pavolhejny.com/articles/community-article</link>');
        expect(xml).toContain('<enclosure url="https://ptbk.io/api/articles/media/public/audio"');
        expect(xml).toContain(`<link>https://ptbk.io/cs/komunity/promptbook/clanky/cs/${legacy.slug}</link>`);
        expect(Array.from(xml.matchAll(/<guid isPermaLink="false">([^<]+)<\/guid>/g), ([, id]) => id)).toEqual(['public', legacy.id]);
        expect(readPublishedManagedArticles).toHaveBeenCalledWith(undefined, 'promptbook', true);
        expect(canReadCommunityMemberArticle).not.toHaveBeenCalled();
    });
});
