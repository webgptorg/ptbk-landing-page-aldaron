import { z } from 'zod';
import type { ArticleWordTimings } from '@/businesses/articles/articleTiming';

export const PAVOL_MESSAGE_AGENT_ID = 'a3307473-e95b-4e34-9e84-1c15daecf238';
export const MESSAGE_DOMAINS = ['pavolhejny.cz', 'pavolhejny.com'] as const;
export const MESSAGE_CONTEXT_MAX_LENGTH = 1_500_000;

export const MESSAGE_GENERATED_PREFIX_MAX_LENGTH = 10;
const MESSAGE_MANUAL_PREFIX_MAX_LENGTH = 40;
const MESSAGE_PREFIX_STOP_WORDS = new Set([
    'a', 'an', 'and', 'at', 'for', 'from', 'in', 'of', 'on', 'the', 'to', 'with',
    'bez', 'do', 'i', 'k', 'ke', 'na', 'nebo', 'o', 'od', 'po', 'pro', 's', 'se', 'u', 'v', 've', 'z', 'za',
]);

function slugifyMessagePrefix(text: string): string {
    return text.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()
        .replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
}

/** Normalize a deliberately entered prefix without abbreviating it or invalidating legacy addresses. */
export function normalizeMessagePrefix(prefix: string): string {
    return slugifyMessagePrefix(prefix).slice(0, MESSAGE_MANUAL_PREFIX_MAX_LENGTH).replace(/-+$/g, '') || 'zprava';
}

/** Keep short subjects intact; abbreviate longer subjects deterministically without another AI request. */
export function createMessagePrefix(title: string): string {
    const slug = slugifyMessagePrefix(title) || 'zprava';
    if (slug.length <= MESSAGE_GENERATED_PREFIX_MAX_LENGTH) return slug;

    const words = Array.from(new Set(slug.split('-')));
    const significantWords = words.filter((word) => !MESSAGE_PREFIX_STOP_WORDS.has(word));
    const selected = (significantWords.length ? significantWords : words).slice(0, 3);
    const lengths = selected.map(() => 0);
    // Share the remaining character budget between up to three words. Short words and existing
    // abbreviations (e.g. AI) keep their spelling and unused space goes to other words.
    let remaining = MESSAGE_GENERATED_PREFIX_MAX_LENGTH - (selected.length - 1);
    while (remaining > 0 && selected.some((word, index) => lengths[index] < word.length)) {
        for (let index = 0; index < selected.length && remaining > 0; index++) {
            if (lengths[index] < selected[index].length) {
                lengths[index]++;
                remaining--;
            }
        }
    }
    return selected.map((word, index) => word.slice(0, lengths[index])).join('-');
}

export const MESSAGE_VALUES_SCHEMA = z.object({
    title: z.string().trim().min(1, 'Vyplňte titulek.').max(200),
    markdown: z.string().min(1, 'Vyplňte zprávu.').max(50_000),
    context: z.string().min(1, 'Vložte celý kontext.').max(MESSAGE_CONTEXT_MAX_LENGTH),
    introduction: z.string().max(4000),
    prefix: z.string().min(1).max(MESSAGE_MANUAL_PREFIX_MAX_LENGTH).regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, 'Prefix pište malými písmeny bez diakritiky a s pomlčkami.'),
    domain: z.enum(MESSAGE_DOMAINS),
    agentId: z.string().uuid(),
}).strict();

export type MessageValues = z.infer<typeof MESSAGE_VALUES_SCHEMA>;
export type MessageAudio = {
    readonly key: string;
    readonly duration: number;
    readonly byteLength: number;
    readonly voiceName: string;
    readonly textHash: string;
    readonly timings?: ArticleWordTimings;
};
export type ManagedMessage = MessageValues & {
    readonly id: string;
    readonly shortcodeLinkId: number;
    readonly shortcode: string;
    readonly createdAt: string;
    readonly updatedAt: string;
    readonly audio: MessageAudio | null;
    readonly audioIsCurrent: boolean;
};

export function getMessageUrl(message: Pick<ManagedMessage, 'shortcode' | 'domain'>): string {
    return `https://${message.domain}/${message.shortcode}`;
}

const MESSAGE_GREETING_START = /^(?:Ahoj|Dobrý den|Dobrý večer|Dobré ráno|Čau|Zdravím|Nazdar|Hi|Hello|Dear|Hey|Good morning|Good afternoon|Good evening|Vážen[áýé])(?=[\s,!:.]|$)/iu;

/** Recognize the optional greeting line in both generated and manually authored messages. */
export function isMessageGreetingLine(line: string): boolean {
    const greeting = line.trim();
    return greeting.length <= 100 && MESSAGE_GREETING_START.test(greeting);
}

/** Put a compact context link immediately after any authored greeting, without changing the stored message. */
export function createMessageShareText(markdown: string, url: string): string {
    const text = markdown.trimStart();
    const firstLine = /^([^\r\n]+)(?:\r?\n|$)/.exec(text);
    const inlineGreeting = /^([^\r\n.!?]{1,100}?[,!])/.exec(text);
    // Keep an entire standalone greeting, including any comma inside a formal address.
    const greeting = firstLine && text.length > firstLine[0].length && isMessageGreetingLine(firstLine[1]) && /[,!:]$/.test(firstLine[1].trimEnd())
        ? firstLine
        : inlineGreeting && isMessageGreetingLine(inlineGreeting[1]) ? inlineGreeting
        : firstLine && isMessageGreetingLine(firstLine[1]) ? firstLine : null;
    const body = (greeting ? text.slice(greeting[0].length) : text).trimStart();
    return [greeting?.[1].trimEnd(), `tldr: ${url}`, body].filter(Boolean).join('\n\n').trimEnd();
}

export type MessageListItem = Pick<ManagedMessage, 'id' | 'shortcodeLinkId' | 'shortcode' | 'title' | 'prefix' | 'domain' | 'createdAt' | 'updatedAt'>;
