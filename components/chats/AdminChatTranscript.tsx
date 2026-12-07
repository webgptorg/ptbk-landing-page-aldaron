import type { ReactNode } from 'react';
import { MessageAttachments } from '@/components/messages/MessageAttachments';
import { chatAttachmentHref } from '@/lib/messages/messageAttachments';
import type { RecordedMessageChatTurn } from '@/lib/messages/messageConversationTypes';
import { voicePlaybackDescription } from '@/lib/voice-chat/voicePlaybackDescription';

const formatter = new Intl.DateTimeFormat('cs-CZ', { dateStyle: 'medium', timeStyle: 'medium', timeZone: 'Europe/Prague' });
export const chatDate = (value: string) => formatter.format(new Date(value));

const spokenExcerpt = (turn: RecordedMessageChatTurn) => turn.voice?.spokenText && turn.voice.spokenText !== turn.reply ? turn.voice.spokenText : null;

export function formatAdminChatTranscript<T extends RecordedMessageChatTurn>(turns: readonly T[], participant: string,
    assistantName: (turn: T) => string, origin: string): string {
    const [first] = turns;
    return [first?.introduction ? `${assistantName(first)}: ${first.introduction}` : '', ...turns.map(turn => [
        chatDate(turn.createdAt), `${participant}: ${turn.question}`,
        ...(turn.attachments ?? []).map(file => `${file.name}: ${origin}${chatAttachmentHref(file.id, true)}`),
        turn.reply ? `${assistantName(turn)}: ${turn.reply}` : turn.status === 'failed' ? `Chyba: ${turn.errorMessage}` : 'Odpověď není dokončená.',
        turn.voice ? voicePlaybackDescription(turn.voice, 'cs') : '', spokenExcerpt(turn) ? `Přehraná část: ${spokenExcerpt(turn)}` : '',
    ].filter(Boolean).join('\n'))].filter(Boolean).join('\n\n');
}

export function AdminChatTranscript<T extends RecordedMessageChatTurn>({ turns, participant = 'Návštěvník', assistantName, renderTechnical }: {
    turns: readonly T[];
    participant?: string;
    assistantName: (turn: T) => string;
    renderTechnical?: (turn: T) => ReactNode;
}) {
    const [first] = turns;
    return <>
        {first?.introduction && <div className="rounded-xl bg-slate-50 p-4">
            <p className="mb-1 text-xs font-semibold text-slate-600">{assistantName(first)} · úvod chatu</p>
            <p className="whitespace-pre-wrap break-words text-sm">{first.introduction}</p>
        </div>}
        <ol className="space-y-5" aria-label="Zaznamenaný rozhovor">
            {turns.map(turn => <li key={turn.id} className="space-y-3 border-b border-slate-200 pb-5">
                <div className="rounded-xl bg-cyan-50 p-4"><p className="mb-1 break-words text-xs font-semibold text-slate-600">{participant} · <time dateTime={turn.createdAt}>{chatDate(turn.createdAt)}</time></p><p className="whitespace-pre-wrap break-words text-sm">{turn.question}</p><MessageAttachments files={turn.attachments} admin /></div>
                {turn.reply ? <div className="rounded-xl bg-slate-50 p-4"><p className="mb-1 text-xs font-semibold text-slate-600">{assistantName(turn)}{turn.completedAt && <> · <time dateTime={turn.completedAt}>{chatDate(turn.completedAt)}</time></>}</p><p className="whitespace-pre-wrap break-words text-sm">{turn.reply}</p></div>
                    : <p className="text-sm text-slate-600">{turn.status === 'failed' ? `Odpověď se nezdařila: ${turn.errorMessage}` : 'Odpověď se připravuje nebo byla přerušena. Dotaz je uložený.'}</p>}
                {turn.voice && <p className="text-xs text-slate-600">{voicePlaybackDescription(turn.voice, 'cs')}</p>}
                {spokenExcerpt(turn) && <details className="text-sm text-slate-600"><summary className="cursor-pointer">Přehraná část odpovědi</summary><p className="mt-1 whitespace-pre-wrap break-words">{spokenExcerpt(turn)}</p></details>}
                {renderTechnical?.(turn)}
            </li>)}
        </ol>
    </>;
}
