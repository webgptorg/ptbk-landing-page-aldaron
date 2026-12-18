import { z } from 'zod';
import { isMessageGreetingLine } from './messageModel';

export const MESSAGE_SUMMARY_SCHEMA = z.object({
    maxCharacters: z.number().int().min(100).max(50_000),
    format: z.enum(['paragraphs', 'bullets', 'sentence']),
}).strict();

export type MessageSummary = z.infer<typeof MESSAGE_SUMMARY_SCHEMA>;
export const DEFAULT_MESSAGE_SUMMARY = { maxCharacters: 600, format: 'bullets' } as const satisfies MessageSummary;

/** The generated bullet list may have one authored greeting before it. */
export function isMessageBulletList(markdown: string, allowGreeting = false): boolean {
    const lines = markdown.split(/\r?\n/).filter(line => Boolean(line.trim()));
    const isBullet = (line: string) => /^\s*[-*+]\s+\S/.test(line);
    if (allowGreeting && lines[0] && !isBullet(lines[0])) {
        if (isMessageGreetingLine(lines[0])) lines.shift();
    }
    // Markdown supports indented continuation lines within a list item.
    return Boolean(lines[0] && isBullet(lines[0])) && lines.every(line => isBullet(line) || /^[ \t]{2,}\S/.test(line));
}

export const MESSAGE_SUMMARY_FORMAT_LABELS: Record<MessageSummary['format'], string> = {
    paragraphs: 'Odstavce',
    bullets: 'Odrážky',
    sentence: 'Jedna věta',
};
