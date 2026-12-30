'use client';

import { useEffect, useLayoutEffect, useRef, useState, type FormEvent, type ReactNode } from 'react';
import { ArrowDown, Check, ChevronRight, Copy, LoaderCircle, Maximize2, MessageSquarePlus, Mic, MicOff, Minimize2, Paperclip, PhoneOff, RotateCcw, Send, Square } from 'lucide-react';
import { FloatingConversation } from '@/components/floating/FloatingConversation';
import type { SupportedHomepageLanguage } from '@/lib/homepage-language';
import '@/businesses/messages/messageChat.css';
import { MarkdownContent } from '@/components/markdown-content';
import { useMessageChatSession } from '@/hooks/useMessageChatSession';
import type { MessageChatSession } from '@/lib/messages/messageChatSession';
import { MessageExportActions } from '@/businesses/messages/MessageExportActions';
import { createConversationExportTitle } from '@/lib/messages/messageExport';
import { MessageAttachments } from '@/components/messages/MessageAttachments';
import { useMessageChatAttachments } from '@/hooks/useMessageChatAttachments';
import { useCopyTextToClipboard } from '@/hooks/useCopyTextToClipboard';
import { CHAT_ATTACHMENT_ACCEPT } from '@/lib/messages/messageAttachments';
import { CHAT_QUESTION_MAX_CHARACTERS } from '@/lib/messages/messageChatLimits';
import { selectMessageChatContext } from '@/lib/messages/messageChatContext';
import { BrowserVoiceChat, type VoiceStatus } from '@/lib/voice-chat/BrowserVoiceChat';
import { voicePlaybackDescription } from '@/lib/voice-chat/voicePlaybackDescription';
import { getChatBrowserSignal, type ChatBrowserMode } from '@/lib/chats/chatBrowserTelemetry';

export type FloatingAgentChatProps = {
    readonly sourceKey: string; readonly endpoint: string; readonly attachmentEndpoint?: string;
    readonly introduction?: string; readonly language?: SupportedHomepageLanguage;
    readonly title: string; readonly icon: ReactNode; readonly launcherLabel: string;
    readonly conversationTitle: string; readonly id?: string; readonly brandLabel?: string;
    readonly variant?: 'floating' | 'page'; readonly subtitle?: string;
    readonly suggestions?: readonly string[];
    readonly sendSuggestionsImmediately?: boolean;
    readonly onResponse?: () => void;
    readonly onNewChat?: () => void;
    readonly enableVoice?: boolean;
    readonly pageLayout?: 'card' | 'plain';
    readonly renderPageTools?: (tools: ReactNode) => ReactNode;
    readonly showComposerHelp?: boolean;
    readonly showExportActions?: boolean;
    readonly showMessageCopy?: boolean;
    readonly suggestionAction?: ReactNode;
    /** Optional public first-question previews. They are never saved or accepted as the reply until the server confirms the recorded turn. */
    readonly preparedSuggestions?: { readonly receivedAt: number; readonly maxAgeMs: number; readonly answers: Readonly<Record<string,string>> };
    readonly previousIntroductions?: readonly string[];
    readonly plainIntroduction?: boolean;
    readonly composerPlaceholder?: string;
    readonly showIntroduction?: boolean;
    readonly suggestionsLabel?: string;
    readonly browserTelemetry?: ChatBrowserMode;
};

/** Shared chat behavior; each embed has its own server endpoint and browser conversation. */
export function FloatingAgentChat(props: FloatingAgentChatProps) {
    return <AgentChatSession key={props.sourceKey} {...props} />;
}

function ChatTurn({ turn, title, cs, introduction = false, plainIntroduction = false, showMessageCopy = true, revealText }: {
    readonly turn: MessageChatSession['turns'][number]; readonly title: string;
    readonly cs: boolean; readonly introduction?: boolean; readonly plainIntroduction?: boolean; readonly showMessageCopy?: boolean; readonly revealText?: string;
}) {
    const { copyText, copyStatus } = useCopyTextToClipboard();
    const user = turn.role === 'user';
    const copyLabel = cs ? user ? 'Kopírovat otázku' : 'Kopírovat odpověď' : user ? 'Copy question' : 'Copy answer';
    return <div className={`message-chat-turn message-chat-${turn.role}${introduction ? ' message-chat-introduction' : ''}`}>
        <div className="message-chat-turn-heading">
            <span className="message-chat-speaker">{user ? cs ? 'Ty' : 'You' : title}</span>
            {turn.createdAt && <time dateTime={turn.createdAt} title={new Date(turn.createdAt).toLocaleString(cs ? 'cs-CZ' : 'en-GB')}>
                {new Date(turn.createdAt).toLocaleTimeString(cs ? 'cs-CZ' : 'en-GB', { hour: '2-digit', minute: '2-digit' })}
            </time>}
        </div>
        {revealText !== undefined ? <p className="message-chat-markdown message-chat-cache-reveal">{revealText}</p> : introduction && plainIntroduction ? <p className="message-chat-markdown">{turn.content}</p> : <MarkdownContent className="message-chat-markdown" content={turn.content} />}
        {turn.voice && <p className="message-chat-voice-note">{voicePlaybackDescription(turn.voice, cs ? 'cs' : 'en')}</p>}
        <MessageAttachments files={turn.attachments} language={cs ? 'cs' : 'en'} />
        {!introduction && showMessageCopy && revealText === undefined && <div className="message-chat-turn-actions">
            <button type="button" onClick={() => void copyText(turn.content)} aria-label={copyLabel} title={copyLabel}>
                {copyStatus === 'copied' ? <Check size={14} aria-hidden="true" /> : <Copy size={14} aria-hidden="true" />}
                <span>{copyStatus === 'copied' ? cs ? 'Zkopírováno' : 'Copied' : cs ? 'Kopírovat' : 'Copy'}</span>
            </button>
            <span role="status" className={copyStatus === 'failed' ? 'message-chat-copy-error' : 'sr-only'}>
                {copyStatus === 'failed' ? cs ? 'Kopírování se nepodařilo. Text můžeš označit a zkopírovat ručně.' : 'Copy failed. You can select and copy the text manually.' : copyStatus === 'copied' ? cs ? 'Zkopírováno.' : 'Copied.' : ''}
            </span>
        </div>}
    </div>;
}

function AgentChatSession({ sourceKey, endpoint, attachmentEndpoint, introduction = '', language = 'cs',
    title, icon, launcherLabel, conversationTitle, id = sourceKey, brandLabel, variant = 'floating', subtitle, suggestions = [], onResponse, onNewChat, enableVoice = true,
    pageLayout = 'card', renderPageTools, showComposerHelp = true, showIntroduction = true, suggestionsLabel, browserTelemetry, sendSuggestionsImmediately = true, showExportActions = true, previousIntroductions, composerPlaceholder, plainIntroduction = false, showMessageCopy = true, suggestionAction, preparedSuggestions }: FloatingAgentChatProps) {
    const cs = language === 'cs';
    const [open, setOpen] = useState(false);
    const visible = variant === 'page' || open;
    const { session, updateSession, reset, ready, storageFailed } = useMessageChatSession(sourceKey, introduction, previousIntroductions);
    const { turns, draft, attachments } = session;
    const [pendingQuestion, setPendingQuestion] = useState<string | null>(null);
    const [error, setError] = useState('');
    const [requestFailed, setRequestFailed] = useState(false);
    const [slowReply, setSlowReply] = useState(false);
    const [expanded, setExpanded] = useState(false);
    const [confirmReset, setConfirmReset] = useState(false);
    const [dragging, setDragging] = useState(false);
    const [awayFromLatest, setAwayFromLatest] = useState(false);
    const [voiceStatus, setVoiceStatus] = useState<VoiceStatus>('off');
    const [voiceMuted, setVoiceMuted] = useState(false);
    const [voicePartial, setVoicePartial] = useState('');
    const [streamingReply, setStreamingReply] = useState('');
    const [previewing, setPreviewing] = useState(false);
    const [cacheReveal, setCacheReveal] = useState<{ index: number; full: string; length: number } | null>(null);
    const recoveryAttempt = useRef<string | null>(null);
    const voice = useRef<BrowserVoiceChat | null>(null);
    const submitPromise = useRef<Promise<void>>(Promise.resolve());
    const latestSession = useRef(session);
    latestSession.current = session;
    const sendCurrent = useRef(sendQuestion);
    sendCurrent.current = sendQuestion;
    const input = useRef<HTMLTextAreaElement>(null);
    const form = useRef<HTMLFormElement>(null);
    const fileInput = useRef<HTMLInputElement>(null);
    const contentElement = useRef<HTMLDivElement>(null);
    const composerElement = useRef<HTMLDivElement>(null);
    const historyElement = useRef<HTMLDivElement>(null);
    const historyContent = useRef<HTMLDivElement>(null);
    const followLatest = useRef(true);
    const dragDepth = useRef(0);
    const inFlight = useRef<AbortController | null>(null);
    const pending = pendingQuestion !== null;
    const hasConversation = turns.some(turn => turn.role === 'user');
    const { uploading, uploadFiles } = useMessageChatAttachments({ session, updateSession, ready, pending,
        onError: message => { setError(message); setRequestFailed(false); }, endpoint: attachmentEndpoint ?? '' });

    useEffect(() => () => { voice.current?.stop(); inFlight.current?.abort(); }, []);
    useEffect(() => { if (!visible) voice.current?.stop(); }, [visible]);
    const revealIndex = cacheReveal?.index, revealFull = cacheReveal?.full;
    useEffect(() => {
        if (revealIndex === undefined || !revealFull) return;
        const start = performance.now(), duration = Math.min(850, Math.max(300, revealFull.length * 2));
        const timer = setInterval(() => {
            const progress = (performance.now() - start) / duration;
            if (progress >= 1) { clearInterval(timer); setCacheReveal(null); }
            else setCacheReveal(previous => previous?.index === revealIndex
                ? { ...previous, length: Math.max(previous.length, Math.ceil(revealFull.length * progress)) } : previous);
        }, 32);
        return () => clearInterval(timer);
    }, [revealIndex, revealFull]);
    // Resume exactly the same request after refresh, not a second visitor turn.
    useEffect(() => {
        if (!ready || !visible || !session.retry?.autoResume || recoveryAttempt.current === session.retry.id || pending) return;
        recoveryAttempt.current = session.retry.id;
        submitPromise.current = sendCurrent.current();
    }, [ready, visible, session.retry, pending]);
    useEffect(() => { if (open) input.current?.focus(); }, [open]);
    useEffect(() => {
        setSlowReply(false);
        if (!pending) return;
        const timer = setTimeout(() => setSlowReply(true), 15000);
        return () => clearTimeout(timer);
    }, [pending]);
    useLayoutEffect(() => {
        if (!visible) return;
        const resize = () => {
            const element = input.current;
            if (!element) return;
            let limit = Math.max(64, Math.min(expanded ? 420 : 200, window.innerHeight * (expanded ? .5 : .28)));
            element.style.height = '48px';
            if (variant === 'page' && contentElement.current && composerElement.current) {
                const content = contentElement.current;
                const composer = composerElement.current;
                const otherHeight = Array.from(content.children).reduce((height, child) => {
                    if (child === composer || child.classList.contains('message-chat-transcript') || child.classList.contains('message-chat-drop-target')) return height;
                    const style = window.getComputedStyle(child);
                    return height + child.getBoundingClientRect().height + parseFloat(style.marginTop || '0') + parseFloat(style.marginBottom || '0');
                }, 0);
                // Leave a readable portion of history above the editor, including on short screens.
                const available = content.clientHeight - composer.offsetHeight - otherHeight - 96 + element.offsetHeight;
                limit = Math.min(limit, Math.max(48, available));
            }
            element.style.height = `${Math.min(limit, Math.max(48, element.scrollHeight))}px`;
        };
        resize();
        const observer = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(resize);
        if (variant === 'page' && contentElement.current) observer?.observe(contentElement.current);
        if (variant === 'page' && composerElement.current) observer?.observe(composerElement.current);
        window.addEventListener('resize', resize);
        return () => { observer?.disconnect(); window.removeEventListener('resize', resize); };
    }, [draft, visible, expanded, pending, variant, attachments.length, error, storageFailed, confirmReset, uploading, session.retry]);
    useEffect(() => {
        const element = historyElement.current;
        if (!visible || !element) return;
        if (followLatest.current) element.scrollTo({ top: element.scrollHeight });
        else if (hasConversation) setAwayFromLatest(true);
    }, [turns, pendingQuestion, streamingReply, cacheReveal, voicePartial, visible, hasConversation]);
    useEffect(() => {
        if (!visible || !historyContent.current || typeof ResizeObserver === 'undefined') return;
        const observer = new ResizeObserver(() => {
            const element = historyElement.current;
            if (element && followLatest.current) element.scrollTo({ top: element.scrollHeight });
        });
        observer.observe(historyContent.current);
        return () => observer.disconnect();
    }, [visible]);

    function jumpToLatest() {
        followLatest.current = true;
        setAwayFromLatest(false);
        historyElement.current?.scrollTo({ top: historyElement.current.scrollHeight });
    }
    function newChat() {
        voice.current?.stop();
        reset(); setCacheReveal(null); setError(''); setRequestFailed(false); setConfirmReset(false); setExpanded(false);
        jumpToLatest(); input.current?.focus();
    }
    function stopWaiting() {
        const current = latestSession.current;
        if (current.retry) { const next = { ...current, retry: { ...current.retry, autoResume: false } }; latestSession.current = next; updateSession(next); }
        inFlight.current?.abort();
        setError(cs ? 'Čekání bylo přerušeno. Otázka i přílohy zůstaly zachované.' : 'Waiting was stopped. Your question and attachments are still here.');
        setRequestFailed(true);
    }
    function submit(event: FormEvent) {
        event.preventDefault();
        submitPromise.current = sendQuestion(undefined, voice.current?.active ? voice.current.sessionToken : undefined);
    }
    async function sendQuestion(spokenQuestion?: string, voiceSession?: string) {
        const current = latestSession.current, { turns, attachments } = current;
        const question = spokenQuestion?.trim() || current.draft.trim() || (attachments.length ? cs ? 'Podívej se prosím na přiložené soubory.' : 'Please look at the attached files.' : '');
        if (!question || inFlight.current || !ready) return;
        if (uploading || question.length > CHAT_QUESTION_MAX_CHARACTERS) {
            voice.current?.stop();
            setError(cs ? 'Otázku teď nelze odeslat. Dokonči nahrávání příloh a případně otázku zkrať.' : 'Finish uploading attachments and shorten the question if needed.');
            if (spokenQuestion && question.length <= CHAT_QUESTION_MAX_CHARACTERS && !current.draft.trim()) {
                const next = { ...current, draft: question }; latestSession.current = next; updateSession(next);
            }
            return;
        }
        const createdAt = new Date().toISOString(), controller = new AbortController();
        inFlight.current = controller; if (voiceSession) voice.current?.beginTurn();
        followLatest.current = true; setAwayFromLatest(false);
        setPendingQuestion(question); setStreamingReply(''); setCacheReveal(null); setError(''); setRequestFailed(false); setConfirmReset(false);
        const questionTurn = { role: 'user' as const, content: question, ...(attachments.length ? { attachments } : {}) };
        const history = selectMessageChatContext(turns, questionTurn), serializedHistory = JSON.stringify(history);
        const retry = { ...(current.retry?.history === serializedHistory ? current.retry : { history: serializedHistory, id: crypto.randomUUID() }), autoResume: !spokenQuestion };
        // Do not immediately resume our own just-submitted request in the recovery effect.
        recoveryAttempt.current = retry.id;
        const submitted = { ...current, retry };
        latestSession.current = submitted; updateSession(submitted);
        const firstQuestion = turns.length === 0 || (turns.length === 1 && turns[0].role === 'assistant' && turns[0].content === introduction);
        const prepared = !voiceSession && !attachments.length && firstQuestion && preparedSuggestions &&
            Date.now() - preparedSuggestions.receivedAt < preparedSuggestions.maxAgeMs && Object.hasOwn(preparedSuggestions.answers, question)
            ? preparedSuggestions.answers[question] : undefined;
        let previewTimer: ReturnType<typeof setInterval> | undefined;
        if (prepared) {
            setPreviewing(true);
            const reduced = typeof window.matchMedia === 'function' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
            setStreamingReply(reduced ? prepared : prepared.slice(0, 24));
            if (!reduced) {
                const start = performance.now(), duration = Math.min(850, Math.max(300, prepared.length * 2));
                previewTimer = setInterval(() => {
                    if (controller.signal.aborted) { clearInterval(previewTimer); return; }
                    const progress = Math.min(1, (performance.now() - start) / duration);
                    setStreamingReply(prepared.slice(0, Math.max(24, Math.ceil(prepared.length * progress))));
                    if (progress === 1) { clearInterval(previewTimer); setPreviewing(false); }
                }, 32);
            } else setPreviewing(false);
        }
        let voiceResult: Awaited<ReturnType<BrowserVoiceChat['readReply']>> | undefined;
        try {
            const response = await fetch(endpoint, {
                method: 'POST', headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ messages: history, conversationId: current.conversationId, requestId: retry.id,
                    ...(browserTelemetry ? { browser: getChatBrowserSignal(browserTelemetry) } : {}), ...(voiceSession ? { voiceSession } : {}) }),
                signal: controller.signal,
            });
            if (response.ok && response.headers.get('Content-Type')?.includes('application/x-ndjson') && voice.current) {
                voiceResult = await voice.current.readReply(response, controller.signal, text => setStreamingReply(text));
            }
            const result = (voiceResult ?? await response.json().catch(() => null)) as { reply?: unknown; error?: unknown; retryAsNew?: unknown; cached?: unknown } | null;
            if (!response.ok || typeof result?.reply !== 'string' || !result.reply.trim()) {
                const next = { ...submitted, retry: result && (result.retryAsNew === true || (response.status !== 409 && response.status !== 503))
                    ? null : { ...retry, autoResume: false } };
                latestSession.current = next; updateSession(next);
                throw new Error(typeof result?.error === 'string' ? result.error : cs ? 'Spojení se přerušilo nebo server neodpověděl. Zkus otázku znovu.' : 'The connection was interrupted or the server did not reply. Please try again.');
            }
            if (controller.signal.aborted && !voiceResult?.reply) return;
            const next: MessageChatSession = { ...submitted, retry: null, draft: spokenQuestion ? current.draft : '', attachments: [], turns: [...turns,
                { ...questionTurn, createdAt }, { role: 'assistant', content: result.reply, createdAt: new Date().toISOString(),
                    ...(voiceResult ? { turnId: voiceResult.turnId, voice: voiceResult.voice } : {}) }] };
            if (result.cached === true && !prepared && !voiceResult && !(typeof window.matchMedia === 'function' && window.matchMedia('(prefers-reduced-motion: reduce)').matches)) {
                setCacheReveal({ index: next.turns.length - 1, full: result.reply, length: Math.min(18, result.reply.length) });
            }
            latestSession.current = next; updateSession(next); setExpanded(false);
            onResponse?.();
        } catch (failure) {
            if (spokenQuestion) {
                // A spoken question remains visible even if its reply never began. Preserve any typed draft.
                const next: MessageChatSession = { ...submitted, retry: null, attachments: [], turns: [...turns, { ...questionTurn, createdAt }] };
                latestSession.current = next; updateSession(next);
            }
            if (!controller.signal.aborted) {
                const preserved = latestSession.current;
                if (preserved.retry?.autoResume) {
                    const next = { ...preserved, retry: { ...preserved.retry, autoResume: false } };
                    latestSession.current = next; updateSession(next);
                }
                setError(failure instanceof TypeError ? cs ? 'Spojení se přerušilo. Otázka i přílohy zůstaly zachované.' : 'The connection was interrupted. Your question and attachments are still here.'
                    : failure instanceof Error ? failure.message : cs ? 'Odpověď se nepodařilo načíst.' : 'The reply could not be loaded.');
                setRequestFailed(!spokenQuestion);
                if (voiceSession) voice.current?.stop();
            }
        } finally {
            clearInterval(previewTimer);
            setPreviewing(false);
            if (inFlight.current === controller) { inFlight.current = null; setPendingQuestion(null); setStreamingReply(''); }
        }
    }
    function startVoice() {
        if (voice.current?.active || pending || !ready || uploading) return;
        setError(''); setVoiceMuted(false);
        const instance = new BrowserVoiceChat({ endpoint, conversationId: session.conversationId, language,
            onStatus: setVoiceStatus, onPartial: setVoicePartial,
            onError: message => { setError(message); setRequestFailed(false); },
            onInterrupt: () => inFlight.current?.abort(),
            async onUtterance(text, token) {
                await submitPromise.current;
                const sending = sendCurrent.current(text, token); submitPromise.current = sending; await sending;
            },
            onPlayback(turnId, playback) {
                const current = latestSession.current;
                if (!current.turns.some(turn => turn.turnId === turnId)) return;
                const next = { ...current, turns: current.turns.map(turn => turn.turnId === turnId ? { ...turn, voice: playback } : turn) };
                latestSession.current = next; updateSession(next);
            },
        });
        voice.current = instance; void instance.start();
    }

    const tools = <div className="message-chat-tools">
        <button type="button" disabled={pending || uploading || !ready} aria-label={cs ? 'Nový chat' : 'New chat'} title={cs ? 'Nový chat' : 'New chat'} onClick={() => {
            onNewChat?.();
            if (variant === 'page' && (hasConversation || draft.trim() || attachments.length)) setConfirmReset(true);
            else newChat();
        }}><MessageSquarePlus size={16} aria-hidden="true" /><span>{cs ? 'Nový chat' : 'New chat'}</span></button>
        {showExportActions && <MessageExportActions subject={cs ? 'konverzaci' : 'conversation'} language={language} disabled={pending || !ready || turns.length === 0}
            loadDocument={async () => ({ kind: 'chat', title: createConversationExportTitle(turns, conversationTitle), sourceTitle: conversationTitle,
                conversationId: session.conversationId, language, assistantName: title, brandLabel,
                createdAt: turns.find(turn => turn.createdAt)?.createdAt ?? new Date().toISOString(), sourceUrl: `${window.location.origin}${window.location.pathname}`, turns })} />}
    </div>;
    const content = <div ref={contentElement} data-empty={!hasConversation || undefined} className={`message-chat-content${dragging ? ' message-chat-is-dragging' : ''}`}
        onDragEnter={event => { if (attachmentEndpoint && event.dataTransfer.types.includes('Files')) { event.preventDefault(); dragDepth.current++; if (!pending && !uploading) setDragging(true); } }}
        onDragLeave={event => { if (event.currentTarget.contains(event.relatedTarget as Node | null)) return; dragDepth.current = 0; setDragging(false); }}
        onDragOver={event => { if (attachmentEndpoint && event.dataTransfer.types.includes('Files')) event.preventDefault(); }}
        onDrop={event => { if (attachmentEndpoint && event.dataTransfer.files.length) { event.preventDefault(); dragDepth.current = 0; setDragging(false); void uploadFiles(Array.from(event.dataTransfer.files)); } }}>
        {dragging && <div className="message-chat-drop-target" aria-hidden="true"><Paperclip size={28} /><strong>{cs ? 'Pusť soubory sem' : 'Drop files here'}</strong>{showComposerHelp && <span>{cs ? 'Obrázky, PDF nebo text · až 4 soubory po 4 MB' : 'Images, PDFs or text · up to 4 files, 4 MB each'}</span>}</div>}
        {confirmReset && <div className="message-chat-reset" role="group" aria-label={cs ? 'Začít nový chat?' : 'Start a new chat?'}>
            <p>{cs ? 'Začít znovu? Tato konverzace zmizí z tohoto okna. Rozepsaný text a přílohy se vyprázdní.' : 'Start fresh? This conversation will leave this window. Your draft and attached files will be cleared.'}</p>
            <div><button type="button" onClick={newChat}>{cs ? 'Začít nový chat' : 'Start new chat'}</button><button type="button" onClick={() => { setConfirmReset(false); input.current?.focus(); }}>{cs ? 'Pokračovat tady' : 'Keep this chat'}</button></div>
        </div>}
        <div className="message-chat-transcript">
            <div ref={historyElement} className="message-chat-history" role="log" aria-live="polite" aria-busy={pending} aria-label={conversationTitle} tabIndex={0}
                onScroll={event => { const el = event.currentTarget; const nearBottom = el.scrollHeight - el.clientHeight - el.scrollTop < 64; followLatest.current = nearBottom; setAwayFromLatest(hasConversation && !nearBottom); }}>
                <div ref={historyContent} className="message-chat-history-content">
                    {turns.map((turn, index) => !showIntroduction && index === 0 && turn.role === 'assistant' ? null
                        : <ChatTurn key={index} turn={turn} cs={cs} title={title} showMessageCopy={showMessageCopy} revealText={cacheReveal?.index === index ? cacheReveal.full.slice(0, cacheReveal.length) : undefined} plainIntroduction={plainIntroduction} introduction={index === 0 && turn.role === 'assistant' && turn.content === introduction} />)}
                    {!hasConversation && !pending && !draft.trim() && suggestions.length > 0 && <div className="message-chat-suggestions" aria-label={cs ? 'Zkus se zeptat' : 'Try a question'}>
                        {suggestionsLabel !== '' && <p>{suggestionsLabel ?? (cs ? 'Třeba…' : 'For example…')}</p>}
                        {suggestions.map(suggestion => <button type="button" key={suggestion} disabled={!ready} onClick={() => {
                            if (sendSuggestionsImmediately) {
                                const next = { ...latestSession.current, draft: suggestion };
                                latestSession.current = next; updateSession(next);
                                submitPromise.current = sendQuestion();
                            } else {
                                updateSession({ ...session, draft: suggestion }); input.current?.focus();
                            }
                        }}>
                            {suggestion}<ChevronRight size={16} aria-hidden="true" />
                        </button>)}
                        {suggestionAction}
                    </div>}
                    {pendingQuestion && <>
                        <ChatTurn turn={{ role: 'user', content: pendingQuestion, attachments }} title={title} cs={cs} showMessageCopy={showMessageCopy} />
                        {streamingReply && <ChatTurn turn={{ role: 'assistant', content: streamingReply }} title={title} cs={cs} showMessageCopy={showMessageCopy && !previewing} revealText={previewing ? streamingReply : undefined} />}
                        {!streamingReply && <div className="message-chat-pending" role="status"><LoaderCircle size={17} className="message-chat-loading" aria-hidden="true" />
                            <span>{slowReply ? cs ? 'Delší odpověď může chvíli trvat…' : 'A longer answer may take a moment…' : cs ? 'Připravuji odpověď…' : 'Preparing a reply…'}</span>
                        </div>}
                    </>}
                </div>
            </div>
            {hasConversation && awayFromLatest && <button type="button" className="message-chat-jump" onClick={jumpToLatest}><ArrowDown size={15} aria-hidden="true" />{cs ? 'K nejnovější zprávě' : 'Latest message'}</button>}
        </div>
        <div ref={composerElement} className={`message-chat-composer${expanded ? ' message-chat-composer-expanded' : ''}`}>
            {voiceStatus !== 'off' && <div className="message-chat-voice" role="group" aria-label={cs ? 'Hlasový chat' : 'Voice chat'}>
                <div><strong>{cs ? 'AI avatar · Pavolův hlas' : 'AI avatar · Pavol’s voice'}</strong><span role="status">{voiceStatus === 'connecting' ? cs ? 'Připojuji mikrofon…' : 'Connecting microphone…' : voiceMuted ? cs ? 'Mikrofon ztlumen' : 'Microphone muted' : voiceStatus === 'speaking' ? cs ? 'Mluvím · můžeš mi skočit do řeči' : 'Speaking · you can interrupt' : voiceStatus === 'thinking' ? cs ? 'Přemýšlím…' : 'Thinking…' : cs ? 'Poslouchám…' : 'Listening…'}</span></div>
                <button type="button" onClick={() => { const value = !voiceMuted; setVoiceMuted(value); voice.current?.mute(value); }} aria-label={voiceMuted ? cs ? 'Zapnout mikrofon' : 'Unmute microphone' : cs ? 'Ztlumit mikrofon' : 'Mute microphone'} aria-pressed={voiceMuted}>{voiceMuted ? <MicOff size={17} /> : <Mic size={17} />}</button>
                <button type="button" onClick={() => voice.current?.stop()} aria-label={cs ? 'Ukončit hlasový chat' : 'End voice chat'}><PhoneOff size={17} /></button>
            </div>}
            {voicePartial && <p className="message-chat-live-transcript" aria-live="off">{voicePartial}</p>}
            {error && <div className="message-chat-error-card" role="alert"><p>{error}</p>
                {requestFailed && <button type="button" disabled={pending || uploading || !ready} onClick={() => form.current?.requestSubmit()}><RotateCcw size={14} aria-hidden="true" />{cs ? 'Zkusit znovu' : 'Try again'}</button>}
            </div>}
            {!error && !pending && session.retry && <div className="message-chat-recovery" role="status"><span>{cs ? 'Předchozí odeslání se přerušilo. Otázka zůstala uložená.' : 'The previous request was interrupted. Your question is saved.'}</span><button type="button" onClick={() => form.current?.requestSubmit()}>{cs ? 'Zkusit znovu' : 'Try again'}</button></div>}
            {!pending && <div className="message-chat-draft-files"><MessageAttachments files={attachments} language={language}
                onRemove={uploading ? undefined : fileId => updateSession({ ...session, attachments: attachments.filter(file => file.id !== fileId) })} /></div>}
            {uploading && <p className="message-chat-uploading" role="status"><LoaderCircle size={14} className="message-chat-loading" aria-hidden="true" />{cs ? 'Nahrávám přílohu…' : 'Uploading attachment…'}</p>}
            <form ref={form} onSubmit={submit} className="message-chat-form" aria-busy={pending || uploading}>
                <textarea ref={input} aria-label={cs ? 'Tvoje otázka' : 'Your question'} aria-describedby={showComposerHelp ? `${id}-composer-help` : undefined} placeholder={pending ? cs ? 'Počkej na odpověď…' : 'Waiting for the reply…' : composerPlaceholder ?? (cs ? 'Na co se chceš zeptat?' : 'What would you like to know?')} rows={2} maxLength={CHAT_QUESTION_MAX_CHARACTERS} value={pending ? '' : draft} disabled={pending || !ready}
                    onPaste={event => { const files = Array.from(event.clipboardData.files); if (attachmentEndpoint && files.length) { event.preventDefault(); void uploadFiles(files); } }}
                    onChange={event => updateSession({ ...session, draft: event.target.value })} onKeyDown={event => {
                        const touch = typeof window.matchMedia === 'function' && window.matchMedia('(pointer: coarse)').matches;
                        if (event.key === 'Enter' && !event.shiftKey && !event.nativeEvent.isComposing && (!touch || event.ctrlKey || event.metaKey)) { event.preventDefault(); event.currentTarget.form?.requestSubmit(); }
                    }} />
                <div className="message-chat-composer-controls">
                    <div className="message-chat-composer-options">
                        {enableVoice && voiceStatus === 'off' && <button type="button" className="message-chat-voice-start" onClick={startVoice} disabled={pending || uploading || !ready} aria-label={cs ? 'Mluvit s AI avatarem Pavlovým hlasem' : 'Talk to the AI avatar in Pavol’s voice'} title={cs ? 'Mluvit s AI avatarem Pavlovým hlasem' : 'Talk to the AI avatar in Pavol’s voice'}><Mic size={18} aria-hidden="true" /><span>{cs ? 'Mluvit' : 'Talk'}</span></button>}
                        {attachmentEndpoint && <><input ref={fileInput} type="file" multiple accept={CHAT_ATTACHMENT_ACCEPT} className="sr-only" tabIndex={-1} aria-label={cs ? 'Vybrat přílohy' : 'Choose attachments'}
                            onChange={event => { void uploadFiles(Array.from(event.target.files ?? [])); event.target.value = ''; }} />
                        <button type="button" className="message-chat-attach" disabled={pending || uploading || !ready || attachments.length >= 4} aria-label={cs ? 'Přiložit soubor' : 'Attach file'}
                            title={showComposerHelp ? cs ? 'Obrázky, PDF nebo text · až 4 soubory po 4 MB' : 'Images, PDFs or text · up to 4 files, 4 MB each' : cs ? 'Přiložit soubor' : 'Attach file'} onClick={() => fileInput.current?.click()}><Paperclip size={18} aria-hidden="true" /><span>{cs ? 'Přiložit' : 'Attach'}</span></button></>}
                        {(draft.length > 200 || draft.includes('\n')) && !pending && <button type="button" className="message-chat-expand" onClick={() => { setExpanded(!expanded); input.current?.focus(); }} aria-expanded={expanded} aria-label={expanded ? cs ? 'Zmenšit pole zprávy' : 'Collapse message editor' : cs ? 'Zvětšit pole zprávy' : 'Expand message editor'} title={cs ? 'Velikost pole zprávy' : 'Message editor size'}>
                            {expanded ? <Minimize2 size={16} aria-hidden="true" /> : <Maximize2 size={16} aria-hidden="true" />}
                        </button>}
                    </div>
                    {pending ? <button type="button" className="message-chat-stop" onClick={stopWaiting} aria-label={cs ? 'Zastavit čekání' : 'Stop waiting'} title={cs ? 'Zastavit čekání' : 'Stop waiting'}><Square size={15} fill="currentColor" aria-hidden="true" /></button>
                        : <button type="submit" disabled={uploading || !ready || (!draft.trim() && !attachments.length)} aria-label={cs ? 'Odeslat otázku' : 'Send question'} title={cs ? 'Odeslat otázku' : 'Send question'}><Send size={19} aria-hidden="true" /></button>}
                </div>
            </form>
            {showComposerHelp && <div className="message-chat-composer-help" id={`${id}-composer-help`}><span className="message-chat-keyboard-hint">{cs ? 'Enter odešle · Shift + Enter nový řádek' : 'Enter to send · Shift + Enter for a new line'}</span>
                {!pending && draft.length > 0 && <span className={draft.length >= CHAT_QUESTION_MAX_CHARACTERS ? 'message-chat-limit' : ''} aria-label={cs ? 'Délka otázky' : 'Question length'}>{draft.length.toLocaleString(cs ? 'cs-CZ' : 'en-GB')} / 4 000</span>}
            </div>}
            {browserTelemetry && <details className="message-chat-privacy"><summary>{cs ? 'Co se ukládá' : 'What is saved'}</summary><p>{cs
                ? 'Oprávnění správci si mohou přečíst odeslaný chat a přílohy. Záznam obsahuje základní údaje o prohlížeči a jeho náhodné ID v rámci tohoto webu.'
                : 'Authorized admins can read the submitted chat and attachments. Its record includes basic browser details and a random browser ID for this site.'}</p></details>}
            {storageFailed && <p className="message-chat-error" role="status">{showExportActions ? cs ? 'Konverzaci se nepodařilo uložit v tomto prohlížeči. Před zavřením si ji stáhni.' : 'This browser could not save the conversation. Download it before closing.' : cs ? 'Historii se nepodařilo uložit v tomto prohlížeči.' : 'This browser could not save the chat history.'}</p>}
        </div>
    </div>;
    if (variant === 'page') return <section id={id} className={`message-chat message-chat-page${pageLayout === 'plain' ? ' message-chat-plain' : ''}`} aria-label={conversationTitle}>
        {renderPageTools ? renderPageTools(tools) : <header className="message-chat-page-heading"><div className="message-chat-identity"><span className="message-chat-avatar">{icon}</span><div><h2>{title}</h2>{subtitle && <p>{subtitle}</p>}</div></div>{tools}</header>}
        {content}
    </section>;
    return <FloatingConversation id={id} open={open} onOpenChange={setOpen} title={title} icon={icon}
        launcherLabel={launcherLabel} closeLabel={cs ? 'Zavřít chat' : 'Close chat'} panelClassName="message-chat" headerActions={tools}>
        {content}
    </FloatingConversation>;
}
