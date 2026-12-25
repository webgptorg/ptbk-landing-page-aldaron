import { Analytics } from '@/components/analytics';
import { AudioPlayerProvider } from '@/components/audio-player/AudioPlayerProvider';
import { GlobalAudioPlayer } from '@/components/audio-player/GlobalAudioPlayer';
import { SiteStructuredData } from '@/components/site-structured-data';
import { PublicSiteNavigationProvider } from '@/components/public-site-navigation-provider';
import { PAVOL_QUIZ_HEADER } from '@/businesses/pavol/quiz/quizPaths';
import { PAVOL_SITE_STYLE } from '@/businesses/pavol/layout';
import { SITE_METADATA, SITE_VIEWPORT } from '@/lib/metadata/site-metadata';
import {
    getPublicDomainRouteByHostname,
    getPublicRequestHostname,
    PUBLIC_SITE_FAVICON_PATH_HEADER,
} from '@/lib/domains/publicDomainRouting';
import { Metadata, Viewport } from 'next';
import { headers } from 'next/headers';
import { Inter, Outfit } from 'next/font/google';
import { Chatbot } from '../components/chatbot';
import { ClientWrapper } from '../components/client-wrapper';
import { CookiesBar } from '../components/cookies-bar';
import '@/components/workshops/workshopRoomTheme.css';
import './globals.css';

const inter = Inter({ subsets: ['latin', 'latin-ext'], variable: '--font-inter' });
const outfit = Outfit({
    subsets: ['latin', 'latin-ext'],
    variable: '--font-outfit',
    weight: ['400', '500', '600', '700', '800'],
});

export const metadata: Metadata = SITE_METADATA;

export const viewport: Viewport = SITE_VIEWPORT;

export default async function RootLayout({ children }: { children: React.ReactNode }) {
    const requestHeaders = await headers();
    const publicHostname = getPublicRequestHostname(requestHeaders);
    const publicDomainRoute = getPublicDomainRouteByHostname(publicHostname);
    const isBrandedSite = publicDomainRoute !== undefined;
    const isPersonalSite = publicDomainRoute?.notFound.appearance === 'personal';
    const brandedFaviconPath = requestHeaders.get(PUBLIC_SITE_FAVICON_PATH_HEADER) || publicDomainRoute?.notFound.logoPath;
    if (requestHeaders.get(PAVOL_QUIZ_HEADER) === '1') {
        return (
            <html lang="cs" className="pavol-nebo-ai-document">
                <head>{brandedFaviconPath && <link rel="icon" type="image/svg+xml" href={brandedFaviconPath} />}</head>
                <body className={isPersonalSite ? 'pavol-theme' : undefined} style={isPersonalSite ? PAVOL_SITE_STYLE : undefined}>
                    <PublicSiteNavigationProvider hostname={publicHostname}>{children}</PublicSiteNavigationProvider>
                </body>
            </html>
        );
    }
    const marketingLanguage = requestHeaders.get('x-promptbook-page-language');
    // Secrets carry real credentials: no analytics, cookie panel or AI chat may be present on that page at all.
    const isSecretsPage = requestHeaders.get('x-promptbook-private-secrets') === '1';
    const isPrivatePage = isSecretsPage || requestHeaders.get('x-promptbook-private-message') === '1'
        || requestHeaders.get('x-promptbook-private-story') === '1'
        || requestHeaders.get('x-promptbook-private-avatar') === '1'
        || requestHeaders.get('x-promptbook-private-billing') === '1'
        || requestHeaders.get('x-promptbook-private-from-project') === '1';

    return (
        <html lang={publicDomainRoute?.notFound.language ?? (marketingLanguage === 'cs' ? 'cs' : 'en')} suppressHydrationWarning>
            <head>
                {/* Include the tab icons in the initial head, even when Next streams the page metadata. */}
                {brandedFaviconPath ? (
                    <link rel="icon" type="image/svg+xml" sizes="any" href={brandedFaviconPath} />
                ) : (
                    <>
                        <link
                            rel="icon" type="image/svg+xml" sizes="any" media="(prefers-color-scheme: light)"
                            href="/brand/promptbook-symbol-blue.svg"
                        />
                        <link
                            rel="icon" type="image/svg+xml" sizes="any" media="(prefers-color-scheme: dark)"
                            href="/brand/promptbook-symbol-white.svg"
                        />
                    </>
                )}
                <link rel="preconnect" href="https://fonts.googleapis.com" />
                <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />

                <SiteStructuredData isBrandedSite={isBrandedSite} />
            </head>
            <body className={`${inter.variable} ${outfit.variable} font-sans${isPersonalSite ? ' pavol-theme' : ''}`} style={isPersonalSite ? PAVOL_SITE_STYLE : undefined}>
                <ClientWrapper publicHostname={publicHostname}>
                    <AudioPlayerProvider>
                        {!isPrivatePage && <Analytics />}
                        {children}
                        {!isSecretsPage && <Chatbot isBrandedSite={isBrandedSite || isPrivatePage} />}
                        {!isPrivatePage && <CookiesBar
                            brandedLanguage={publicDomainRoute?.notFound.language}
                            isPodcastDomain={publicDomainRoute?.notFound.appearance === 'podcast'}
                        />}
                        <GlobalAudioPlayer />
                    </AudioPlayerProvider>
                </ClientWrapper>
            </body>
        </html>
    );
}
