'use client';

import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { useCallback, useEffect, useRef, useState } from 'react';
import { ArrowLeft, ChevronRight, Monitor, RotateCw, SlidersHorizontal } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { CopyTextButton } from '@/components/shortener/CopyTextButton';
import { useCanAccessAdminPath } from '@/components/admin/AdminAccessProvider';
import { requestAdminJson } from '@/lib/admin/requestAdminJson';
import { CHAT_CHANNELS, CHAT_SOURCES, adminChatsHref, type AdminChatAgent, type AdminChatListPage, type AdminChatDetailPage, type AdminChatSummary, type AdminChatTurn } from '@/lib/chats/adminChatModel';
import { AdminChatTranscript, chatDate, formatAdminChatTranscript } from './AdminChatTranscript';

type Filters = NonNullable<Parameters<typeof adminChatsHref>[0]>;
const filterNames = ['agentId', 'source', 'channel', 'language', 'messageId', 'browserId'] as const;
const fieldClass = 'mt-1 h-10 w-full rounded-lg border border-slate-300 bg-white px-2.5 text-sm text-slate-900 focus-visible:outline focus-visible:outline-2 focus-visible:outline-cyan-700';
const labelClass = 'text-xs font-medium text-slate-700';
const badgeClass = 'rounded-full bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-700';

function useChatPages<Page>(href: string) {
    const [pages, setPages] = useState<Page[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    const active = useRef<AbortController | null>(null);
    const load = useCallback(async (offset = 0) => {
        active.current?.abort();
        const controller = new AbortController(); active.current = controller;
        const query = new URLSearchParams(href.split('?')[1]);
        query.set('offset', String(offset));
        setLoading(true); setError('');
        try {
            const page = await requestAdminJson<Page>(`/api/admin/chats?${query}`, { signal: controller.signal });
            if (!controller.signal.aborted) setPages(current => offset === 0 ? [page] : [...current, page]);
        } catch (failure) {
            if (!controller.signal.aborted) setError(failure instanceof Error ? failure.message : 'Chaty se nepodařilo načíst.');
        } finally {
            if (!controller.signal.aborted) setLoading(false);
        }
    }, [href]);
    useEffect(() => { void load(); return () => active.current?.abort(); }, [load]);
    return { pages, loading, error, load };
}

function AgentLabel({ chat, name }: { chat: AdminChatSummary; name: (id: string | null) => string }) {
    const names = Array.from(new Set([chat.agentId, ...chat.agentIds])).filter(id => id !== null).map(name);
    if (names.length === 0) return <>Agent neznámý</>;
    return <>{names.join(', ')}{chat.legacyAttribution && <span className="text-slate-500" title="Ve starším záznamu ID agenta chybí. Jméno je odvozené ze zdroje, u Messages z dnešního přiřazení."> · odvozené přiřazení</span>}</>;
}

function chatAgentName(agents: AdminChatAgent[], id: string | null) {
    return id ? agents.find(agent => agent.id === id)?.name ?? `Agent · ${id.slice(0, 8)}` : 'Agent neznámý';
}

function ChatBadges({ chat, showParticipant = true }: { chat: AdminChatSummary; showParticipant?: boolean }) {
    return <div className="flex flex-wrap items-center gap-1.5">
        <span className={badgeClass}>{CHAT_SOURCES[chat.source]}</span>
        <span className={badgeClass}>{CHAT_CHANNELS[chat.channel]}</span>
        <span className={badgeClass}>{chat.language.toUpperCase()}</span>
        {showParticipant && <span className="min-w-0 break-all text-xs text-slate-600">{chat.accountEmail ?? 'Bez přihlášení'}{chat.externalIdentity && ` · ${chat.externalIdentity.replace(/^telegram:/, 'Telegram ID ')}`}</span>}
    </div>;
}

function Loading({ loading, error, retry }: { loading: boolean; error: string; retry: () => void }) {
    if (error) return <div role="alert" className="flex flex-wrap items-center gap-3 rounded-xl bg-red-50 px-4 py-3 text-sm text-red-800">
        <p>{error}</p><Button variant="outline" size="sm" onClick={retry}>Zkusit znovu</Button>
    </div>;
    return loading ? <p role="status" className="px-2 text-sm text-slate-600">Načítám chaty…</p> : null;
}

function ChatList({ filters, href }: { filters: Filters; href: string }) {
    const router = useRouter();
    const { pages, loading, error, load } = useChatPages<AdminChatListPage>(href);
    const rows = pages.flatMap(page => page.chats);
    const chats = Array.from(new Map(rows.map(chat => [chat.key, chat])).values());
    const agents = pages[0]?.agents ?? [];
    const filter = (key: (typeof filterNames)[number], value: string) => router.push(adminChatsHref({ ...filters, [key]: value }), { scroll: false });
    const isFiltered = filterNames.some(key => !!filters[key]);
    return <>
        <section aria-label="Filtry chatů" className="space-y-3 rounded-xl border border-slate-200 bg-white p-4">
            <div className="flex items-center justify-between gap-3">
                <p className="flex items-center gap-2 text-sm font-semibold text-slate-800"><SlidersHorizontal size={16} aria-hidden="true" /> Filtry</p>
                <div className="flex items-center gap-2">
                    {isFiltered && <Button variant="ghost" size="sm" asChild><Link href="/admin/chats">Zrušit filtry</Link></Button>}
                    <Button variant="outline" size="sm" disabled={loading} onClick={() => void load()}><RotateCw size={15} aria-hidden="true" /> Obnovit</Button>
                </div>
            </div>
            <div className="grid gap-3 sm:grid-cols-[minmax(0,2fr)_minmax(0,1.3fr)_minmax(0,1fr)_minmax(0,1fr)]">
                <label className={labelClass}>Agent<select className={fieldClass} value={filters.agentId ?? ''} onChange={event => filter('agentId', event.target.value)}>
                    <option value="">Všichni agenti</option>
                    {filters.agentId && !agents.some(agent => agent.id === filters.agentId) && <option value={filters.agentId}>{chatAgentName(agents, filters.agentId)}</option>}
                    {agents.map(agent => <option key={agent.id} value={agent.id}>{agent.name}</option>)}
                </select></label>
                <label className={labelClass}>Zdroj<select className={fieldClass} value={filters.source ?? ''} onChange={event => filter('source', event.target.value)}>
                    <option value="">Všechny zdroje</option>
                    {Object.entries(CHAT_SOURCES).map(([id, name]) => <option key={id} value={id}>{name}</option>)}
                </select></label>
                <label className={labelClass}>Kanál<select className={fieldClass} value={filters.channel ?? ''} onChange={event => filter('channel', event.target.value)}>
                    <option value="">Všechny kanály</option>
                    {Object.entries(CHAT_CHANNELS).map(([id, name]) => <option key={id} value={id}>{name}</option>)}
                </select></label>
                <label className={labelClass}>Jazyk<select className={fieldClass} value={filters.language ?? ''} onChange={event => filter('language', event.target.value)}>
                    <option value="">Všechny jazyky</option><option value="cs">Čeština</option><option value="en">Angličtina</option>
                </select></label>
            </div>
            {(filters.messageId || filters.browserId) && <div className="flex flex-wrap gap-2">
                {filters.messageId && <Button variant="outline" size="sm" onClick={() => filter('messageId', '')}>Message{chats[0]?.messageTitle ? ` · ${chats[0].messageTitle}` : ''} ×</Button>}
                {filters.browserId && <Button variant="outline" size="sm" title={filters.browserId} onClick={() => filter('browserId', '')}>Prohlížeč · {filters.browserId.slice(0, 8)} ×</Button>}
            </div>}
        </section>
        <Loading loading={loading} error={error} retry={() => void load()} />
        {chats.length > 0 && <ul aria-label="Vlákna" className="divide-y divide-slate-100 overflow-hidden rounded-xl border border-slate-200 bg-white">
            {chats.map(chat => <li key={chat.key}>
                <Link prefetch={false} href={adminChatsHref({ ...filters, chat: chat.key })} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-3 gap-y-2 p-4 hover:bg-slate-50 focus-visible:outline focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-cyan-700 md:grid-cols-[minmax(0,1fr)_12rem_1.5rem]">
                    <div className="min-w-0 space-y-1.5">
                        <ChatBadges chat={chat} />
                        <p className="line-clamp-2 break-words text-sm font-semibold text-slate-900">{chat.preview}</p>
                        <div className="break-words text-xs text-slate-700"><AgentLabel chat={chat} name={id => chatAgentName(agents, id)} />{chat.messageTitle ? ` · ${chat.messageTitle}` : ''}</div>
                    </div>
                    <div className="col-span-2 row-start-2 text-xs text-slate-600 md:col-span-1 md:col-start-2 md:row-start-1 md:text-right">
                        <time dateTime={chat.lastActivityAt} className="font-medium text-slate-700">{chatDate(chat.lastActivityAt)}</time>
                        <p>{chat.turnCount} dotazů{chat.failedCount > 0 && <span className="text-red-700"> · {chat.failedCount} bez odpovědi</span>}</p>
                    </div>
                    <ChevronRight className="col-start-2 row-start-1 text-slate-500 md:col-start-3" size={17} aria-hidden="true" />
                </Link>
            </li>)}
        </ul>}
        {!loading && !error && !chats.length && <p className="rounded-xl border border-slate-200 bg-white p-6 text-sm text-slate-600">{isFiltered ? 'Žádný chat neodpovídá filtrům.' : 'Zatím tu nejsou žádné odeslané chaty.'}</p>}
        {pages.at(-1)?.hasMore && <Button variant="outline" disabled={loading} onClick={() => void load(rows.length)}>Načíst další chaty</Button>}
    </>;
}

const viewportLabels = { narrow: 'úzké', medium: 'střední', wide: 'široké' };
const deviceLabels = { mobile: 'mobil', tablet: 'tablet', desktop: 'počítač' };

function TurnTechnical({ turn, name }: { turn: AdminChatTurn; name: (id: string | null) => string }) {
    const telemetry = turn.telemetry;
    const browser = telemetry?.browser ? [telemetry.browser, telemetry.browserMajor].filter(value => value != null).join(' ') : null;
    const entries = [
        ['Agent při odeslání', turn.agentId ? name(turn.agentId) : 'Nezaznamenán'],
        ['ID požadavku', turn.requestId], ['ID prohlížeče', turn.browserId], ['Web', telemetry?.host],
        ['Prohlížeč', browser], ['Systém', telemetry?.platform], ['Zařízení', telemetry?.device && deviceLabels[telemetry.device]],
        ['Jazyk prohlížeče', telemetry?.language], ['Okno prohlížeče', telemetry?.viewport && viewportLabels[telemetry.viewport]],
        ['Kanál', turn.quotaExempt ? 'Neomezený přístup (mimo kvótu)' : null],
        ['Model', turn.usage?.model], ['Tokeny', turn.usage?.model ? `${turn.usage.inputTokens} vstup · ${turn.usage.outputTokens} výstup` : null],
    ];
    return <details className="text-xs text-slate-600"><summary className="w-fit cursor-pointer font-medium">Technické údaje požadavku</summary>
        <dl className="mt-2 grid gap-2 rounded-lg bg-slate-50 p-3 sm:grid-cols-2">{entries.map(([label, value]) => value && <div key={label} className="min-w-0"><dt className="font-semibold">{label}</dt><dd className="break-words">{value}</dd></div>)}</dl>
    </details>;
}

function ChatDetail({ filters, chatKey }: { filters: Filters; chatKey: string }) {
    const { pages, loading, error, load } = useChatPages<AdminChatDetailPage>(adminChatsHref({ chat: chatKey }));
    const canOpenAgents = useCanAccessAdminPath('/admin/agents');
    const canOpenMessages = useCanAccessAdminPath('/admin/messages');
    const current = pages.at(-1);
    const turns = pages.flatMap(page => page.turns);
    const agents = pages[0]?.agents ?? [];
    const name = (id: string | null) => chatAgentName(agents, id);
    const chat = current?.chat;
    const transcriptName = (turn: AdminChatTurn) => turn.agentId ? name(turn.agentId) : 'Asistent';
    const participant = chat?.accountEmail ?? 'Návštěvník';
    return <>
        <div className="flex flex-wrap items-center justify-between gap-2">
            <Button variant="outline" size="sm" asChild><Link href={adminChatsHref(filters)}><ArrowLeft size={16} aria-hidden="true" /> Zpět na chaty</Link></Button>
            <Button variant="outline" size="sm" disabled={loading} onClick={() => void load()}><RotateCw size={15} aria-hidden="true" /> Obnovit</Button>
        </div>
        <Loading loading={loading} error={error} retry={() => void load()} />
        {chat && <article className="space-y-5 rounded-xl border border-slate-200 bg-white p-4 sm:p-6">
            <header className="space-y-3 border-b border-slate-200 pb-5">
                <ChatBadges chat={chat} />
                <h2 className="break-words text-xl font-semibold text-slate-950">{chat.preview || 'Konverzace'}</h2>
                <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-sm text-slate-700">
                    <span><AgentLabel chat={chat} name={name} /></span>
                    <span>Zahájeno <time dateTime={chat.startedAt}>{chatDate(chat.startedAt)}</time></span>
                    <span>{chat.turnCount} dotazů{chat.pendingCount > 0 && ` · ${chat.pendingCount} nedokončeno`}</span>
                </div>
                <div className="flex flex-wrap gap-2">
                    {canOpenAgents && chat.agentIds.map(id => <Button key={id} variant="outline" size="sm" asChild><Link href={`/admin/agents?agentId=${encodeURIComponent(id)}`}>{name(id)} v Agents</Link></Button>)}
                    {chat.messageId && (canOpenMessages ? <Button variant="outline" size="sm" asChild><Link href={`/admin/messages?messageId=${encodeURIComponent(chat.messageId)}`}>Message · {chat.messageTitle ?? 'Zdrojová zpráva'}</Link></Button> : <span className="text-sm text-slate-700">{chat.messageTitle}</span>)}
                    {turns.length > 0 && !current?.hasMore && <CopyTextButton label="Kopírovat konverzaci" text={formatAdminChatTranscript(turns, participant, transcriptName, typeof window === 'undefined' ? '' : window.location.origin)} />}
                </div>
                <details className="text-sm text-slate-700">
                    <summary className="w-fit cursor-pointer font-medium"><Monitor className="mr-1 inline-block" size={15} aria-hidden="true" /> Údaje o vlákně a prohlížeči</summary>
                    <dl className="mt-2 space-y-2 break-words rounded-lg bg-slate-50 p-3 text-xs">
                        <div><dt className="font-semibold">ID vlákna</dt><dd>{chat.conversationId}</dd></div>
                        <div><dt className="font-semibold">Kanál</dt><dd>{CHAT_CHANNELS[chat.channel]}{chat.externalIdentity && ` · ${chat.externalIdentity}`}</dd></div>
                        <div><dt className="font-semibold">ID prohlížeče</dt><dd>{chat.browserIds.length > 0 ? <ul className="space-y-1">
                            {chat.browserIds.map(id => <li key={id}><Link href={adminChatsHref({ browserId: id })} className="font-medium text-cyan-800 underline" title="Zobrazit vlákna ze stejného prohlížeče">{id}</Link></li>)}
                        </ul> : 'Nezaznamenáno'}</dd></div>
                    </dl>
                </details>
            </header>
            <AdminChatTranscript turns={turns} participant={participant} assistantName={transcriptName} renderTechnical={turn => <TurnTechnical turn={turn} name={name} />} />
            {current?.hasMore && <Button variant="outline" disabled={loading} onClick={() => void load(turns.length)}>Načíst další část rozhovoru</Button>}
        </article>}
    </>;
}

export function ChatsAdmin({ grants }: { grants?: React.ReactNode } = {}) {
    const search = useSearchParams();
    const filters = Object.fromEntries(filterNames.flatMap(key => {
        const value = search.get(key);
        return value ? [[key, value]] : [];
    }));
    const chatKey = search.get('chat');
    const href = adminChatsHref(filters);
    return <div className="mx-auto max-w-6xl space-y-5 px-4 py-8 sm:px-6">
        <header><h1 className="text-3xl font-bold text-slate-950">Chaty</h1><p className="mt-2 text-sm text-slate-600">Konverzace z webu, Telegramu a MCP podle agenta, zdroje a kanálu. Časy jsou v pásmu Prahy.</p></header>
        {!chatKey && grants}
        {chatKey ? <ChatDetail key={chatKey} filters={filters} chatKey={chatKey} /> : <ChatList key={href} filters={filters} href={href} />}
    </div>;
}
