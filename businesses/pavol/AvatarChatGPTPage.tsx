import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import Image from 'next/image';
import { marked } from 'marked';
import { PavolAvatarOfferPage } from './PavolAvatarOfferPage';

export const copy = {
    cs: { title: 'Pavol Hejný AI v ChatGPT', description: 'Druhý názor na váš návrh automatizace přímo v rozhovoru s ChatGPT.' },
    en: { title: 'Pavol Hejný AI in ChatGPT', description: 'A second opinion on your automation plan, right inside your ChatGPT conversation.' },
};

export function AvatarChatGPTPage({ language }: { language: 'cs' | 'en' }) {
    // Only render checked-in Markdown. No visitor content or remote HTML.
    const filename = language === 'cs' ? 'chatgpt.cs.md' : 'chatgpt.en.md';
    const source = readFileSync(join(process.cwd(), 'businesses/pavol', filename), 'utf8');
    return (
        <PavolAvatarOfferPage language={language} path="/avatar/chatgpt" {...copy[language]}>
            <div className="mb-9 flex items-end justify-between rounded-2xl bg-[var(--pavol-panel)] px-6 pt-4">
                <Image src="/people/pavol-hejny-transparent-square.png" alt="Pavol Hejný" width={184} height={184} unoptimized className="h-auto w-2/5 max-w-48" />
                <div className="mb-5 text-right">
                    <Image src="/logo/pavol-hejny-ph-ai.svg" alt="" width={92} height={74} unoptimized className="ml-auto mb-2" />
                    <p className="text-sm text-[var(--pavol-muted)]">AI Web s.r.o.</p>
                </div>
            </div>
            <article className="space-y-5 leading-relaxed [&_h2]:text-3xl [&_h2]:font-semibold [&_h3]:pt-4 [&_h3]:text-xl [&_h3]:font-semibold [&_blockquote]:border-l-4 [&_blockquote]:border-[var(--pavol-accent)] [&_blockquote]:bg-[var(--pavol-panel)] [&_blockquote]:p-5 [&_a]:text-[var(--pavol-accent)] [&_a]:underline [&_a]:underline-offset-4"
                dangerouslySetInnerHTML={{ __html: marked.parse(source, { async: false }) }} />
        </PavolAvatarOfferPage>
    );
}
