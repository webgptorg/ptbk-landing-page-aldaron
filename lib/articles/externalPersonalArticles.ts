import type { ArticleAuthor, ArticleLanguage, ArticleListing } from './types';

type ExternalPersonalArticle = {
    readonly id: string;
    readonly canonicalUrl: `https://${string}`;
    readonly publishedAt: string;
    readonly author: ArticleAuthor;
    readonly coverImage?: string;
    readonly sourceLanguage: ArticleLanguage;
    readonly readingMinutes?: number;
    readonly previews: Readonly<Partial<Record<ArticleLanguage, Pick<ArticleListing, 'title' | 'perex'>>>>;
};

const DOMIN: ArticleAuthor = {
    id: 'domin',
    name: 'Domin',
    photoUrl: 'https://www.thedomin.com/apple-touch-icon.png',
    bio: { cs: 'Magazín Vojtěcha Brandejse a Sebastiana Mensy.', en: 'A publication by Vojtěch Brandejs and Sebastian Mensa.' },
    domains: { en: 'https://www.thedomin.com' },
    socialLinks: [],
};

/** Editorial previews only. The publisher owns the full text and its canonical address. */
const EXTERNAL_PERSONAL_ARTICLES: readonly ExternalPersonalArticle[] = [
    {
        id: 'domin-github-streak',
        canonicalUrl: 'https://www.thedomin.com/story-github-streak.html',
        publishedAt: '2026-12-06',
        author: DOMIN,
        coverImage: 'https://www.thedomin.com/assets/photos/pavol-selfie.webp',
        sourceLanguage: 'en',
        readingMinutes: 10,
        previews: {
            cs: {
                title: '14 000 příspěvků na GitHubu a ani den volna (pro jeho agenta)',
                perex: 'Rozhovor s Pavolem Hejným o 14 356 příspěvcích na GitHubu za rok, přepisování softwaru podle specifikace a o tom, proč své agenty spouští na vlastním počítači.',
            },
            en: {
                title: '14,000 GitHub contributions and not one day (of his agent) off',
                perex: 'An interview with Pavol Hejný about a year of 14,356 GitHub contributions, rebuilding software from a specification, and running agents on his own computer.',
            },
        },
    },
];

export function getExternalPersonalArticleListings(language: ArticleLanguage): ArticleListing[] {
    return EXTERNAL_PERSONAL_ARTICLES.flatMap(({ previews, sourceLanguage, readingMinutes, ...article }) => {
        const preview = previews[language];
        return preview ? [{
            ...article, ...preview, language, authorId: article.author.id, slug: article.id,
            external: { sourceLanguage, readingMinutes },
        }] : [];
    });
}
