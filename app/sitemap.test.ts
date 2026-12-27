import { getAllArticles } from '@/lib/articles/load';
import sitemap from '@/app/sitemap';
import { INDEXED_PAGE_METADATA_DEFINITIONS } from '@/lib/metadata/page-registry';
import { PRIMARY_SITE_URL, createPublicUrl } from '@/lib/domains/publicDomainRouting';
import { describe, expect, it, vi } from 'vitest';

vi.mock('@/lib/articles/publishedArticles', async () => ({
    getManagedPublicCanonicalArticles: vi.fn().mockResolvedValue([]),
    getLegacyArticleSitemapEntries: (await import('@/lib/articles/load')).getAllArticles,
}));

describe('sitemap', () => {
    it('contains every and only indexable Promptbook page definition', async () => {
        const entries = await sitemap();
        const primaryDefinitions = INDEXED_PAGE_METADATA_DEFINITIONS.filter(
            (definition) => new URL(createPublicUrl(definition.path)).origin === PRIMARY_SITE_URL,
        );

        const urls = entries.map(entry => entry.url);
        expect(new Set(urls).size).toBe(urls.length);
        for (const definition of primaryDefinitions) expect(urls).toContain(createPublicUrl(definition.path));
        for (const path of ['/cs', '/en', '/cs/coder', '/en/coder', '/cs/licence', '/en/licence', '/cs/pricing', '/en/pricing', '/cs/agendy/email', '/en/srovnani/chatgpt']) {
            const entry = entries.find(entry => entry.url === `https://ptbk.io${path}`);
            expect(entry).toBeDefined();
            expect(entry?.alternates?.languages).toHaveProperty('cs');
            expect(entry?.alternates?.languages).toHaveProperty('en');
        }
        expect(urls.some(url => new URL(url).pathname.startsWith('/new'))).toBe(false);
        expect(urls.some(url => new URL(url).pathname.endsWith('/cenik'))).toBe(false);
        expect(entries.map((entry) => entry.url)).not.toContain('https://ai-ta-krajta.cz/');
        expect(entries.map((entry) => entry.url)).not.toContain('https://pavolhejny.cz/');
        expect(entries.map((entry) => entry.url)).not.toContain('https://pavolhejny.com/');
        expect(entries.map((entry) => entry.url)).not.toContain('https://ptbk.io/cs/komunita');
        expect(entries.map((entry) => entry.url)).not.toContain('https://ptbk.io/cs/online-workshop/participant');
    });

    it('does not pretend that every page changed when the site is deployed', async () => {
        const entries = await sitemap();
        expect(entries.filter((entry) => !entry.url.includes('/articles/')).every((entry) => entry.lastModified === undefined)).toBe(true);
        for (const article of getAllArticles()) {
            expect(entries.find((entry) => entry.url.endsWith(`/articles/${article.slug}`))?.lastModified).toBe(article.updatedAt ?? article.publishedAt);
        }
    });

    it('excludes readable legal discussion drafts from search discovery in both languages', async () => {
        const paths = (await sitemap()).map((page) => new URL(page.url).pathname);
        for (const language of ['cs', 'en']) {
            expect(paths).toContain(`/${language}`);
            expect(paths).toContain(`/${language}/legal/${language === 'cs' ? 'ochrana-osobnich-udaju' : 'privacy-policy'}`);
            expect(paths).toContain(`/${language}/legal/${language === 'cs' ? 'licence' : 'engine-license'}`);
            expect(paths).not.toContain(language === 'cs' ? '/cs/automatizace' : '/en/automation');
            expect(paths).toContain(`/${language}/releases`);
            expect(paths).not.toContain(`/${language}/o-nas`);
            expect(paths).not.toContain(`/${language}/soukromi`);
            for (const draft of ['partnerske-podminky', 'podminky-produktu']) {
                expect(paths).not.toContain(`/${language}/${draft}`);
            }
        }
    });
});
