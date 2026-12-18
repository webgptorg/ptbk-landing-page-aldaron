'use client';

import { useCallback, useRef, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { AdminAutosaveStatus } from '@/components/admin/AdminAutosaveStatus';
import { useAdminAutosave } from '@/hooks/useAdminAutosave';
import { useAdminDraftProtection } from '@/hooks/useAdminDraftProtection';
import { useCopyTextToClipboard } from '@/hooks/useCopyTextToClipboard';
import { AdminSaveValidationError } from '@/lib/admin/AdminSaveQueue';
import { requestAdminJson } from '@/lib/admin/requestAdminJson';
import { appendMessageTranscript } from '@/lib/messages/messageTranscription';
import { MESSAGE_MEDIA_ACCEPT } from '@/lib/messages/messageVideoImport';
import { prepareMessageTranscriptionAudio, transcribeMessageFile, type MessageTranscriptionReport, type PreparedMessageAudio } from '@/lib/messages/messageTranscriptionClient';
import { createMessagePrefix, normalizeMessagePrefix, createMessageShareText, getMessageUrl, MESSAGE_CONTEXT_MAX_LENGTH, MESSAGE_DOMAINS, MESSAGE_VALUES_SCHEMA,
    PAVOL_MESSAGE_AGENT_ID, type ManagedMessage, type MessageValues } from '@/lib/messages/messageModel';
import type { ManagedAgent } from '@/lib/agents/agentModel';
import { DEFAULT_MESSAGE_SUMMARY, MESSAGE_SUMMARY_FORMAT_LABELS, MESSAGE_SUMMARY_SCHEMA, type MessageSummary } from '@/lib/messages/messageSummary';
import { MessageMeetingRecorder } from './MessageMeetingRecorder';
import { MessageTranscriptionDiagnostics } from './MessageTranscriptionDiagnostics';
import { MessageImportedAudioPreview } from './MessageImportedAudioPreview';
import { ArrowDown, ArrowLeft, ArrowRight, ArrowUp, Copy, ExternalLink, LoaderCircle, Sparkles, Volume2, X } from 'lucide-react';

type AgentChoice = Pick<ManagedAgent, 'id' | 'name' | 'isEnabled'>;
type Props = { message: ManagedMessage | null; agents: readonly AgentChoice[]; audioConfigured: boolean; transcriptionConfigured: boolean;
    onSaved: (message: ManagedMessage) => void; onBusy: (busy: boolean) => void };

export function MessageEditor({ message, agents, audioConfigured, transcriptionConfigured, onSaved, onBusy }: Props) {
    const [values, setValues] = useState<MessageValues>(() => message ? {
        title: message.title, markdown: message.markdown, context: message.context, introduction: message.introduction,
        prefix: message.prefix, domain: message.domain, agentId: message.agentId,
    } : { title: '', markdown: '', context: '', introduction: '', prefix: 'zprava', domain: 'pavolhejny.cz', agentId: PAVOL_MESSAGE_AGENT_ID });
    const [saved, setSaved] = useState(message);
    const [step, setStep] = useState(message ? 2 : 1);
    const [operation, setOperation] = useState('');
    const [error, setError] = useState('');
    const [summaryLimit, setSummaryLimit] = useState(String(DEFAULT_MESSAGE_SUMMARY.maxCharacters));
    const [summaryFormat, setSummaryFormat] = useState<MessageSummary['format']>(DEFAULT_MESSAGE_SUMMARY.format);
    const [previousMarkdown, setPreviousMarkdown] = useState<string | null>(null);
    const [transcriptionNotice, setTranscriptionNotice] = useState('');
    const [transcriptionReports, setTranscriptionReports] = useState<MessageTranscriptionReport[]>([]);
    const [queuedFiles, setQueuedFiles] = useState<{ id: number; file: File; prepared?: PreparedMessageAudio }[]>([]);
    const nextFileId = useRef(0);
    const [pendingTranscript, setPendingTranscript] = useState('');
    const [recordingBusy, setRecordingBusy] = useState(false);
    const [contextSource, setContextSource] = useState<'meeting' | 'file' | 'text'>(message ? 'text' : 'meeting');
    const recordingBusyRef = useRef(false);
    const valuesRef = useRef(values); valuesRef.current = values;
    useAdminDraftProtection(pendingTranscript);
    const operationRef = useRef(false);
    const { copyStatus, copyText } = useCopyTextToClipboard();
    const update = <K extends keyof MessageValues>(field: K, value: MessageValues[K]) => setValues((old) => ({ ...old, [field]: value }));
    const save = async () => {
        const parsed = MESSAGE_VALUES_SCHEMA.safeParse(values);
        if (!parsed.success) throw new AdminSaveValidationError(parsed.error.issues[0]?.message ?? 'Zkontrolujte vyplněná pole.');
        const result = await requestAdminJson<{ message: ManagedMessage }>(saved ? `/api/admin/messages/${saved.id}` : '/api/admin/messages', {
            method: saved ? 'PATCH' : 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(parsed.data),
        });
        setSaved(result.message);
        // Adopt server-prepared links only while this field still contains the submitted draft.
        if (valuesRef.current.markdown === parsed.data.markdown) {
            const normalized = { ...valuesRef.current, markdown: result.message.markdown };
            valuesRef.current = normalized;
            setValues(normalized);
        }
        if (!saved) autosave.acceptDraftValue();
        onSaved(result.message);
        return true;
    };
    const autosave = useAdminAutosave({ value: values, onSave: save, isEnabled: saved !== null });
    const run = async (name: string, action: () => Promise<void>) => {
        if (operationRef.current) return;
        operationRef.current = true; setOperation(name); setError(''); onBusy(true);
        try { await action(); }
        catch (e) { setError(e instanceof Error ? e.message : 'Požadavek se nepodařilo dokončit.'); }
        finally { operationRef.current = false; setOperation(''); onBusy(recordingBusyRef.current); }
    };
    const captureBusy = useCallback((value: boolean) => {
        recordingBusyRef.current = value; setRecordingBusy(value); onBusy(value || operationRef.current);
    }, [onBusy]);
    const appendTranscript = (transcript: string) => {
        const context = appendMessageTranscript(valuesRef.current.context, transcript);
        valuesRef.current = { ...valuesRef.current, context };
        update('context', context);
    };
    const acceptRecordedTranscript = (transcript: string) => {
        // Cached results can be re-applied after a reload without duplicating existing text.
        if (valuesRef.current.context.includes(transcript)) return;
        appendTranscript(transcript);
        setContextSource('text');
    };
    const generate = () => run('Generuji texty…', async () => {
        if (!values.context.trim()) throw new Error('Nejprve vložte celý kontext.');
        const result = await requestAdminJson<Pick<MessageValues, 'title' | 'markdown' | 'introduction'>>('/api/admin/messages/generate', {
            method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ context: values.context, agentId: values.agentId }),
        });
        setValues((current) => ({ ...current, ...result, prefix: !saved && current.prefix === createMessagePrefix(current.title) ? createMessagePrefix(result.title) : current.prefix }));
        setPreviousMarkdown(null);
        setStep(2);
    });
    const rewriteSummary = (maxCharacters: number) => run('Upravuji zprávu z celého kontextu…', async () => {
        const current = valuesRef.current;
        if (!current.context.trim()) throw new Error('Nejprve vložte celý kontext.');
        const summary = MESSAGE_SUMMARY_SCHEMA.parse({ maxCharacters, format: summaryFormat });
        const result = await requestAdminJson<Pick<MessageValues, 'markdown'>>('/api/admin/messages/generate', {
            method: 'POST', headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ context: current.context, agentId: current.agentId, summary }),
        });
        setPreviousMarkdown(current.markdown);
        update('markdown', result.markdown);
    });
    const generateAudio = () => run('Generuji nahrávku…', async () => {
        if (!saved || !(await autosave.saveNow())) throw new Error('Nejprve dokončete uložení zprávy.');
        const result = await requestAdminJson<{ message: ManagedMessage }>(`/api/admin/messages/${saved.id}/audio`, { method: 'POST' });
        setSaved(result.message); onSaved(result.message);
    });
    const busy = Boolean(operation) || recordingBusy;
    const importDisabled = busy || !transcriptionConfigured || Boolean(pendingTranscript);
    const queueFiles = (files: File[]) => {
        if (importDisabled || operationRef.current || !files.length) return;
        const entries = files.map(file => ({ id: nextFileId.current++, file }));
        setQueuedFiles(current => [...current, ...entries]);
        setError('');
        setTranscriptionNotice('');
    };
    const moveFile = (index: number, destination: number) => {
        setQueuedFiles(current => {
            const reordered = [...current];
            [reordered[index], reordered[destination]] = [reordered[destination], reordered[index]];
            return reordered;
        });
    };
    const acceptPreparedAudio = (id: number, prepared: PreparedMessageAudio) => {
        setQueuedFiles(current => current.map(entry => entry.id === id ? { ...entry, prepared } : entry));
    };
    const inspectAudio = (id: number, file: File) => run('Připravuji audio ke kontrole…', async () => {
        const prepared = await prepareMessageTranscriptionAudio(file, setOperation);
        acceptPreparedAudio(id, prepared);
    });
    const transcribe = () => run('Připravuji přepis…', async () => {
        setTranscriptionNotice('');
        for (let index = 0; index < queuedFiles.length; index++) {
            const { id, file } = queuedFiles[index];
            const progress = (status: string) => setOperation(`${index + 1}/${queuedFiles.length} · ${file.name} · ${status}`);
            progress('Připravuji přepis…');
            let transcript: string;
            try {
                transcript = await transcribeMessageFile(file, progress, report => setTranscriptionReports(current => [...current, report]),
                    prepared => acceptPreparedAudio(id, prepared));
            } catch (failure) {
                const reason = failure instanceof Error ? failure.message : 'Přepis se nepodařilo dokončit.';
                throw new Error(`„${file.name}“ · ${reason}`);
            }
            // Retain the paid result even if the combined context exceeds its limit.
            setQueuedFiles(queuedFiles.slice(index + 1));
            setPendingTranscript(transcript);
            appendTranscript(transcript);
            setPendingTranscript('');
        }
        setContextSource('text');
        setTranscriptionNotice(queuedFiles.length === 1 ? 'Přepis byl přidán do kontextu.' : 'Přepisy byly přidány do kontextu.');
    });
    const publicUrl = saved ? getMessageUrl({ domain: values.domain, shortcode: `${values.prefix}-${saved.shortcode.split('-').at(-1)}` }) : '';
    const shareText = saved ? createMessageShareText(values.markdown, publicUrl) : '';
    const summaryOptionsValid = MESSAGE_SUMMARY_SCHEMA.safeParse({ maxCharacters: Number(summaryLimit), format: summaryFormat }).success;
    return <form ref={autosave.formRef} className="space-y-5" onSubmit={(event) => { event.preventDefault(); if (!saved && step === 2) void run('Vytvářím zprávu…', async () => { await save(); }); }}>
        <nav aria-label="Kroky zprávy" className="flex gap-2 border-b border-slate-200 pb-4">
            <Button type="button" variant={step === 1 ? 'default' : 'outline'} disabled={busy} onClick={() => setStep(1)}>1. Celý kontext</Button>
            <Button type="button" variant={step === 2 ? 'default' : 'outline'} disabled={busy || !values.context.trim()} onClick={() => setStep(2)}>2. Zpráva</Button>
        </nav>
        <div hidden={step !== 1}>
            <MessageMeetingRecorder scope={saved?.id ?? 'new'} agentName={agents.find(agent => agent.id === values.agentId)?.name ?? 'Vybraný agent'} disabled={Boolean(operation) || Boolean(pendingTranscript)}
                transcriptionConfigured={transcriptionConfigured} onBusy={captureBusy} onTranscript={acceptRecordedTranscript} />
        </div>
        {step === 1 ? <>
            <div className="flex flex-wrap gap-2" aria-label="Další zdroje kontextu">
                <Button type="button" variant={contextSource === 'file' ? 'secondary' : 'ghost'} disabled={busy} onClick={() => setContextSource(contextSource === 'file' ? 'meeting' : 'file')}>Importovat audio nebo video</Button>
                <Button type="button" variant={contextSource === 'text' ? 'secondary' : 'ghost'} disabled={busy} onClick={() => setContextSource(contextSource === 'text' ? 'meeting' : 'text')}>Napsat nebo upravit kontext{values.context ? ` (${new Intl.NumberFormat('cs-CZ').format(values.context.length)} znaků)` : ''}</Button>
            </div>
            <section hidden={contextSource !== 'file'} aria-label="Kontext z audia" className="space-y-3 rounded-xl border border-dashed border-slate-300 p-4"
                onDragOver={(event) => { event.preventDefault(); event.dataTransfer.dropEffect = importDisabled ? 'none' : 'copy'; }}
                onDrop={(event) => {
                    event.preventDefault();
                    queueFiles(Array.from(event.dataTransfer.files));
                }}>
                <label className="block text-sm font-medium">Audio nebo video soubory
                    <Input type="file" multiple accept={MESSAGE_MEDIA_ACCEPT} disabled={importDisabled}
                        className="mt-2" onChange={(event) => {
                            const files = Array.from(event.currentTarget.files ?? []);
                            event.currentTarget.value = '';
                            queueFiles(files);
                        }} aria-describedby="message-context-audio-help" />
                </label>
                <p id="message-context-audio-help" className="text-xs text-slate-500">{transcriptionConfigured
                    ? 'Vyberte nebo přetáhněte nahrávky a seřaďte je podle průběhu schůzky. Z videa se zvuk oddělí na zařízení. Do ElevenLabs se odešle jen audio (do 2 GB na soubor). Přepis spotřebuje kredity.'
                    : 'Pro přepis chybí serverové nastavení ElevenLabs.'}</p>
                {queuedFiles.length > 0 && <>
                    <ol aria-label="Pořadí nahrávek" className="space-y-1 text-sm">
                        {queuedFiles.map(({ id, file, prepared }, index) => <li key={id} className="space-y-2">
                            <div className="flex items-center gap-2">
                            <span className="min-w-0 flex-1 break-words">{index + 1}. {file.name}</span>
                            <Button type="button" variant="ghost" size="icon" disabled={importDisabled || index === 0}
                                aria-label={`Posunout „${file.name}“ nahoru`} onClick={() => moveFile(index, index - 1)}><ArrowUp className="h-4 w-4" /></Button>
                            <Button type="button" variant="ghost" size="icon" disabled={importDisabled || index === queuedFiles.length - 1}
                                aria-label={`Posunout „${file.name}“ dolů`} onClick={() => moveFile(index, index + 1)}><ArrowDown className="h-4 w-4" /></Button>
                            <Button type="button" variant="ghost" size="icon" disabled={importDisabled} aria-label={`Odebrat „${file.name}“`}
                                onClick={() => setQueuedFiles(current => current.filter(entry => entry.id !== id))}><X className="h-4 w-4" /></Button>
                            </div>
                            <Button type="button" variant="outline" size="sm" disabled={busy} onClick={() => void inspectAudio(id, file)}>Zkontrolovat audio</Button>
                            {prepared && <MessageImportedAudioPreview audio={prepared} />}
                        </li>)}
                    </ol>
                    <Button type="button" disabled={importDisabled} onClick={() => void transcribe()}>
                        {queuedFiles.length === 1 ? 'Přepsat nahrávku' : 'Přepsat nahrávky'}
                    </Button>
                </>}
            </section>
            {transcriptionNotice && <p role="status" className="text-sm text-green-800">{transcriptionNotice}</p>}
            <div hidden={contextSource !== 'text' && !pendingTranscript} className="space-y-2"><label className="block text-sm font-medium">Celý kontext
                <Textarea value={values.context} onChange={(e) => update('context', e.target.value)} disabled={busy}
                    rows={17} maxLength={MESSAGE_CONTEXT_MAX_LENGTH} className="mt-2 font-mono text-sm" placeholder="Vložte konverzaci, podklady nebo celé myšlenky…" required />
            </label>
            <p className="text-xs text-slate-500">{new Intl.NumberFormat('cs-CZ').format(values.context.length)} znaků</p></div>
            {pendingTranscript && <section className="space-y-3 rounded-xl border border-slate-200 p-4">
                <label className="block text-sm font-medium">Dokončený přepis
                    <Textarea value={pendingTranscript} readOnly rows={8} className="mt-2 font-mono text-sm" />
                </label>
                <Button type="button" variant="outline" disabled={busy} onClick={() => void run('Přidávám přepis…', async () => {
                    appendTranscript(pendingTranscript);
                    setPendingTranscript('');
                    setContextSource(queuedFiles.length ? 'file' : 'text');
                    setTranscriptionNotice('Dokončený přepis byl přidán do kontextu.');
                })}>Přidat přepis do kontextu</Button>
            </section>}
            <label className="block text-sm font-medium">Agent
                <select value={values.agentId} disabled={busy} onChange={(e) => update('agentId', e.target.value)} className="mt-2 w-full rounded-md border border-slate-200 bg-white p-2">
                    {agents.map((agent) => <option key={agent.id} value={agent.id}>{agent.name}{agent.isEnabled ? '' : ' (vypnutý)'}</option>)}
                </select>
            </label>
            <div className="flex flex-wrap gap-2">
                <Button type="button" disabled={busy || !values.context.trim()} onClick={generate}><Sparkles className="mr-2 h-4 w-4" />Vygenerovat a pokračovat</Button>
                <Button type="button" variant="outline" disabled={busy || !values.context.trim()} onClick={() => setStep(2)}>Pokračovat ručně<ArrowRight className="ml-2 h-4 w-4" /></Button>
            </div>
        </> : <>
            <div className="flex flex-wrap justify-between gap-2">
                <Button type="button" variant="ghost" disabled={busy} onClick={() => setStep(1)}><ArrowLeft className="mr-2 h-4 w-4" />Kontext</Button>
                <Button type="button" variant="outline" disabled={busy} onClick={generate}><Sparkles className="mr-2 h-4 w-4" />Přegenerovat texty</Button>
            </div>
            <label className="block text-sm font-medium">Titulek
                <Input value={values.title} disabled={busy} maxLength={200} required className="mt-2" onChange={(e) => {
                    const title = e.target.value;
                    setValues((current) => ({ ...current, title, prefix: !saved && current.prefix === createMessagePrefix(current.title) ? createMessagePrefix(title) : current.prefix }));
                }} />
            </label>
            <section className="space-y-2" aria-label="Úprava krátké zprávy">
                <div className="flex flex-wrap items-center justify-between gap-2">
                    <label htmlFor="message-summary" className="text-sm font-medium">Krátká zpráva</label>
                    <span className={`text-xs ${values.markdown.length > Number(summaryLimit) ? 'text-amber-700' : 'text-slate-500'}`}>
                        {new Intl.NumberFormat('cs-CZ').format(values.markdown.length)} znaků
                    </span>
                </div>
                <div className="space-y-2 rounded-lg bg-slate-50 p-3">
                    <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Rychlé zkrácení">
                        <span className="text-xs text-slate-600">Zkrátit na:</span>
                        {[160, 300, 600, 1000].map(limit => <Button key={limit} type="button" variant="outline" size="sm" disabled={busy || !values.context.trim()}
                            onClick={() => { setSummaryLimit(String(limit)); void rewriteSummary(limit); }}>
                            {new Intl.NumberFormat('cs-CZ').format(limit)} znaků
                        </Button>)}
                    </div>
                    <div className="flex flex-wrap items-end gap-2">
                        <label className="text-xs text-slate-600">Formát
                            <select value={summaryFormat} disabled={busy} onChange={event => setSummaryFormat(event.target.value as MessageSummary['format'])}
                                className="mt-1 block h-9 rounded-md border border-slate-200 bg-white px-2 text-sm text-slate-900">
                                {Object.entries(MESSAGE_SUMMARY_FORMAT_LABELS).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
                            </select>
                        </label>
                        <label className="text-xs text-slate-600">Limit znaků
                            <Input value={summaryLimit} disabled={busy} inputMode="numeric" className="mt-1 h-9 w-28 bg-white text-slate-900"
                                onChange={event => setSummaryLimit(event.target.value)} />
                        </label>
                        <Button type="button" variant="outline" size="sm" disabled={busy || !values.context.trim() || !summaryOptionsValid}
                            onClick={() => void rewriteSummary(Number(summaryLimit))}><Sparkles className="mr-2 h-4 w-4" />Upravit zprávu</Button>
                        {previousMarkdown !== null && <Button type="button" variant="ghost" size="sm" disabled={busy} onClick={() => {
                            update('markdown', previousMarkdown); setPreviousMarkdown(null);
                        }}>Vrátit předchozí text</Button>}
                    </div>
                    <p id="message-summary-help" className="text-xs text-slate-500">Vždy z celého kontextu. Limit 100–50 000 znaků včetně mezer a formátování.</p>
                </div>
                <Textarea id="message-summary" aria-describedby="message-summary-help" value={values.markdown} disabled={busy} required maxLength={50_000} rows={12} onChange={(e) => update('markdown', e.target.value)} />
            </section>
            <label className="block text-sm font-medium">Úvodní zpráva chatu
                <Textarea value={values.introduction} disabled={busy} maxLength={4000} rows={3} className="mt-2" onChange={(e) => update('introduction', e.target.value)} />
            </label>
            <div className="grid gap-4 sm:grid-cols-[1fr_2fr]">
                <label className="text-sm font-medium">Doména
                    <select value={values.domain} disabled={busy} onChange={(e) => update('domain', e.target.value as MessageValues['domain'])} className="mt-2 w-full rounded-md border border-slate-200 bg-white p-2">
                        {MESSAGE_DOMAINS.map((domain) => <option key={domain}>{domain}</option>)}
                    </select>
                </label>
                <label className="text-sm font-medium">Prefix adresy
                    <Input value={values.prefix} disabled={busy} required maxLength={40} pattern="[a-z0-9]+(-[a-z0-9]+)*" className="mt-2 font-mono" onChange={(e) => update('prefix', e.target.value)} onBlur={() => update('prefix', normalizeMessagePrefix(values.prefix))} />
                </label>
            </div>
            {saved && <p className="break-all text-xs text-slate-500">{publicUrl} · Změna prefixu nebo domény mění sdílenou adresu.</p>}
            {saved ? <>
                <section className="space-y-3 rounded-xl border border-slate-200 p-4">
                    <div className="flex flex-wrap items-center justify-between gap-2"><h3 className="font-medium">Zpráva k odeslání</h3>
                        <Button type="button" disabled={busy} variant="outline" onClick={() => void run('Ukládám před kopírováním…', async () => { if (await autosave.saveNow()) await copyText(createMessageShareText(valuesRef.current.markdown, publicUrl)); })}><Copy className="mr-2 h-4 w-4" />{copyStatus === 'copied' ? 'Zkopírováno' : 'Kopírovat zprávu s odkazem'}</Button>
                    </div>
                    <Textarea aria-label="Zpráva k odeslání včetně odkazu" value={shareText} readOnly rows={6} className="bg-slate-50" />
                    {copyStatus === 'failed' && <p role="alert" className="text-sm text-red-700">Kopírování se nepodařilo. Označte a zkopírujte text z pole.</p>}
                    <Button asChild variant="ghost" size="sm"><a href={publicUrl} target="_blank" rel="noreferrer"><ExternalLink className="mr-2 h-4 w-4" />Otevřít zprávu</a></Button>
                </section>
                <section className="space-y-3 rounded-xl border border-slate-200 p-4">
                    <h3 className="font-medium">Hlasová nahrávka</h3>
                    {saved.audio && <p className="text-sm text-slate-600">{saved.audio.voiceName} · {Math.round(saved.audio.duration)} s{values.markdown !== saved.markdown || !saved.audioIsCurrent ? ' · Text se změnil, nahrávka se na stránce nezobrazuje.' : ''}</p>}
                    <div className="flex flex-wrap gap-2">
                        <Button type="button" variant="outline" disabled={busy || !audioConfigured} onClick={generateAudio}><Volume2 className="mr-2 h-4 w-4" />{saved.audio ? 'Přegenerovat hlas přes ElevenLabs' : 'Vygenerovat hlas přes ElevenLabs'}</Button>
                        {saved.audio && <Button type="button" variant="ghost" disabled={busy} onClick={() => void run('Odstraňuji nahrávku…', async () => {
                            const result = await requestAdminJson<{ message: ManagedMessage }>(`/api/admin/messages/${saved.id}/audio`, { method: 'DELETE' }); setSaved(result.message); onSaved(result.message);
                        })}>Odstranit nahrávku</Button>}
                    </div>
                    <p className="text-xs text-slate-500">{audioConfigured ? 'Generování spotřebovává ElevenLabs kredity. Spouští se pouze tímto tlačítkem.' : 'Pro generování chybí serverové nastavení ElevenLabs. Zpráva funguje i bez nahrávky.'}</p>
                </section>
            </> : <Button type="submit" disabled={busy}>Vytvořit zprávu</Button>}
        </>}
        {error && <p role="alert" className="break-words rounded-lg bg-red-50 p-3 text-sm text-red-700 [overflow-wrap:anywhere]">{error}</p>}
        <MessageTranscriptionDiagnostics reports={transcriptionReports} />
        {operation && <p role="status" className="flex items-center gap-2 text-sm text-slate-600"><LoaderCircle className="h-4 w-4 shrink-0 animate-spin" /><span className="min-w-0 break-words">{operation}</span></p>}
        {saved && <AdminAutosaveStatus {...autosave} />}
    </form>;
}
