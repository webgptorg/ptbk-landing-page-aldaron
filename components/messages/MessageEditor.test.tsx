/** @vitest-environment jsdom */
import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import '@testing-library/jest-dom/vitest';
const mocks = vi.hoisted(() => ({ request: vi.fn(), transcribe: vi.fn(), prepare: vi.fn() }));
vi.mock('@/lib/admin/requestAdminJson', () => ({ requestAdminJson: mocks.request }));
vi.mock('@/lib/messages/messageTranscriptionClient', () => ({ transcribeMessageFile: mocks.transcribe, prepareMessageTranscriptionAudio: mocks.prepare }));
vi.mock('./MessageMeetingRecorder', () => ({ MessageMeetingRecorder: () => null }));
import { MessageEditor } from './MessageEditor';
import { TEST_MESSAGE } from '@/lib/messages/messageTestFixtures';
import type { MessageTranscriptionReport } from '@/lib/messages/messageTranscriptionClient';
const agent = { id: TEST_MESSAGE.agentId, name: 'Pavol Hejný', isEnabled: true };
function openMediaImport() {
    fireEvent.click(screen.getByRole('button', { name: 'Importovat audio nebo video' }));
    return screen.getByLabelText('Audio nebo video soubory');
}
afterEach(() => { cleanup(); vi.resetAllMocks(); vi.unstubAllGlobals(); });
describe('two-step message editor', () => {
    it('repeatedly rewrites from the entire original context and preserves the other fields', async () => {
        const original = { ...TEST_MESSAGE, context: `${TEST_MESSAGE.context}\n${'Full original detail. '.repeat(100)}` };
        const variants = ['- První krátká varianta.', 'Další varianta z původních podkladů.'];
        mocks.request.mockImplementation(async (url, options) => url === '/api/admin/messages/generate'
            ? { markdown: variants.shift() }
            : { message: { ...original, ...(JSON.parse(options.body) as Partial<typeof original>) } });
        render(<MessageEditor message={original} agents={[agent]} audioConfigured={false} transcriptionConfigured={false} onSaved={() => undefined} onBusy={() => undefined} />);
        expect(screen.getByLabelText('Limit znaků')).toHaveValue('600');
        expect(screen.getByLabelText('Formát')).toHaveValue('bullets');
        fireEvent.click(screen.getByRole('button', { name: '300 znaků' }));
        await waitFor(() => expect(screen.getByLabelText('Krátká zpráva')).toHaveValue('- První krátká varianta.'));
        fireEvent.change(screen.getByLabelText('Formát'), { target: { value: 'paragraphs' } });
        fireEvent.change(screen.getByLabelText('Limit znaků'), { target: { value: '450' } });
        fireEvent.click(screen.getByRole('button', { name: 'Upravit zprávu' }));
        await waitFor(() => expect(screen.getByLabelText('Krátká zpráva')).toHaveValue('Další varianta z původních podkladů.'));
        const generations = mocks.request.mock.calls.filter(([url]) => url === '/api/admin/messages/generate');
        expect(generations.map(([, options]) => JSON.parse(options.body))).toEqual([
            { context: original.context, agentId: agent.id, summary: { maxCharacters: 300, format: 'bullets' } },
            { context: original.context, agentId: agent.id, summary: { maxCharacters: 450, format: 'paragraphs' } },
        ]);
        expect(screen.getByLabelText('Titulek')).toHaveValue(original.title);
        expect(screen.getByLabelText('Úvodní zpráva chatu')).toHaveValue(original.introduction);
        expect(screen.getByLabelText('Prefix adresy')).toHaveValue(original.prefix);
        fireEvent.click(screen.getByRole('button', { name: 'Vrátit předchozí text' }));
        expect(screen.getByLabelText('Krátká zpráva')).toHaveValue('- První krátká varianta.');
        fireEvent.click(screen.getByRole('button', { name: '1. Celý kontext' }));
        expect(screen.getByLabelText('Celý kontext')).toHaveValue(original.context);
        await screen.findByText('Uloženo', {}, { timeout: 2000 });
    });
    it('keeps the current summary when shortening fails and prevents overlapping generation', async () => {
        let fail!: (error: Error) => void;
        mocks.request.mockReturnValueOnce(new Promise((_resolve, reject) => { fail = reject; }));
        render(<MessageEditor message={TEST_MESSAGE} agents={[agent]} audioConfigured={false} transcriptionConfigured={false} onSaved={() => undefined} onBusy={() => undefined} />);
        fireEvent.click(screen.getByRole('button', { name: '160 znaků' }));
        expect(screen.getByRole('button', { name: '300 znaků' })).toBeDisabled();
        expect(screen.getByLabelText('Krátká zpráva')).toBeDisabled();
        fail(new Error('Agent překročil limit.'));
        expect(await screen.findByRole('alert')).toHaveTextContent('Agent překročil limit.');
        expect(screen.getByLabelText('Krátká zpráva')).toHaveValue(TEST_MESSAGE.markdown);
        expect(mocks.request).toHaveBeenCalledOnce();
    });
    it('validates custom limits without blocking ordinary message autosave', async () => {
        mocks.request.mockResolvedValue({ message: { ...TEST_MESSAGE, markdown: 'Ručně upravená zpráva.' } });
        render(<MessageEditor message={TEST_MESSAGE} agents={[agent]} audioConfigured={false} transcriptionConfigured={false} onSaved={() => undefined} onBusy={() => undefined} />);
        fireEvent.change(screen.getByLabelText('Limit znaků'), { target: { value: '50' } });
        expect(screen.getByRole('button', { name: 'Upravit zprávu' })).toBeDisabled();
        fireEvent.change(screen.getByLabelText('Krátká zpráva'), { target: { value: 'Ručně upravená zpráva.' } });
        await waitFor(() => expect(mocks.request).toHaveBeenCalledOnce(), { timeout: 2000 });
        expect(mocks.request.mock.calls[0][0]).toBe(`/api/admin/messages/${TEST_MESSAGE.id}`);
    });
    it('adopts prepared server links without replacing text typed while the save was pending', async () => {
        let complete!: (value: unknown) => void;
        const raw = 'Viz https://example.com/doc';
        const prepared = 'Viz [Dokument](https://ptbk.io/AbCd1234)';
        mocks.request.mockReturnValueOnce(new Promise((resolve) => { complete = resolve; }));
        mocks.request.mockResolvedValue({ message: { ...TEST_MESSAGE, markdown: 'Novější text.' } });
        render(<MessageEditor message={TEST_MESSAGE} agents={[agent]} audioConfigured={false} transcriptionConfigured={false} onSaved={() => undefined} onBusy={() => undefined} />);
        fireEvent.change(screen.getByLabelText('Krátká zpráva'), { target: { value: raw } });
        await waitFor(() => expect(mocks.request).toHaveBeenCalledOnce(), { timeout: 2000 });
        fireEvent.change(screen.getByLabelText('Krátká zpráva'), { target: { value: 'Novější text.' } });
        complete({ message: { ...TEST_MESSAGE, markdown: prepared } });
        await waitFor(() => expect(mocks.request).toHaveBeenCalledTimes(2));
        expect(screen.getByLabelText('Krátká zpráva')).toHaveValue('Novější text.');
        const options = mocks.request.mock.calls[1][1] as { body: string };
        const body = JSON.parse(options.body) as { markdown: string };
        expect(body.markdown).toBe('Novější text.');
    });
    it('shows server-prepared links in both the editable draft and share text', async () => {
        const prepared = 'Viz [Dokument](https://ptbk.io/AbCd1234)';
        mocks.request.mockResolvedValue({ message: { ...TEST_MESSAGE, markdown: prepared } });
        render(<MessageEditor message={TEST_MESSAGE} agents={[agent]} audioConfigured={false} transcriptionConfigured={false} onSaved={() => undefined} onBusy={() => undefined} />);
        fireEvent.change(screen.getByLabelText('Krátká zpráva'), { target: { value: 'Viz https://example.com/doc' } });
        await waitFor(() => expect(screen.getByLabelText('Krátká zpráva')).toHaveValue(prepared), { timeout: 2000 });
        expect((screen.getByLabelText('Zpráva k odeslání včetně odkazu') as HTMLTextAreaElement).value).toContain(prepared);
    });
    it('generates three texts only on request, keeps the draft editable and requires explicit creation', async () => {
        mocks.request.mockResolvedValueOnce({ title: 'První použití', markdown: 'Ahoj týme,\n\n- Dokončíme registraci.', introduction: 'Můžeme probrat první použití.' });
        const saved = vi.fn();
        render(<MessageEditor message={null} agents={[agent]} audioConfigured={false} transcriptionConfigured={false} onSaved={saved} onBusy={() => undefined} />);
        fireEvent.change(screen.getByLabelText('Celý kontext'), { target: { value: 'The intended decision and full reasoning.' } });
        expect(mocks.request).not.toHaveBeenCalled();
        fireEvent.click(screen.getByRole('button', { name: 'Vygenerovat a pokračovat' }));
        expect(await screen.findByLabelText('Titulek')).toHaveValue('První použití');
        expect(screen.getByLabelText('Krátká zpráva')).toHaveValue('Ahoj týme,\n\n- Dokončíme registraci.');
        expect(screen.getByLabelText('Limit znaků')).toHaveValue('600');
        expect(screen.getByLabelText('Formát')).toHaveValue('bullets');
        expect(screen.getByLabelText('Prefix adresy')).toHaveValue('prvni-pouz');
        expect(screen.getByLabelText('Úvodní zpráva chatu')).toHaveValue('Můžeme probrat první použití.');
        expect(saved).not.toHaveBeenCalled();
        expect(mocks.request).toHaveBeenCalledTimes(1);
        mocks.request.mockResolvedValueOnce({ message: TEST_MESSAGE });
        fireEvent.click(screen.getByRole('button', { name: 'Vytvořit zprávu' }));
        await waitFor(() => expect(saved).toHaveBeenCalledWith(TEST_MESSAGE));
        expect(mocks.request.mock.calls[1][0]).toBe('/api/admin/messages');
        expect(mocks.request.mock.calls.some(([url]) => String(url).endsWith('/audio'))).toBe(false);
    });
    it('keeps a manually selected prefix when a new message title changes or is regenerated', async () => {
        mocks.request.mockResolvedValueOnce({ title: 'První použití', markdown: 'Dokončíme registraci.', introduction: 'Proberme registraci.' });
        render(<MessageEditor message={null} agents={[agent]} audioConfigured={false} transcriptionConfigured={false} onSaved={() => undefined} onBusy={() => undefined} />);
        fireEvent.change(screen.getByLabelText('Celý kontext'), { target: { value: 'Notes for the message.' } });
        fireEvent.click(screen.getByRole('button', { name: 'Vygenerovat a pokračovat' }));
        expect(await screen.findByLabelText('Titulek')).toHaveValue('První použití');
        const prefix = screen.getByLabelText('Prefix adresy');
        expect(prefix).toHaveValue('prvni-pouz');
        fireEvent.change(screen.getByLabelText('Titulek'), { target: { value: 'Nový titulek' } });
        expect(prefix).toHaveValue('novy-titul');
        fireEvent.change(prefix, { target: { value: 'Vlastní delší adresa' } });
        fireEvent.blur(prefix);
        expect(prefix).toHaveValue('vlastni-delsi-adresa');
        fireEvent.change(screen.getByLabelText('Titulek'), { target: { value: 'Upravený titulek' } });
        expect(prefix).toHaveValue('vlastni-delsi-adresa');
        mocks.request.mockResolvedValueOnce({ title: 'Přegenerovaný titulek', markdown: 'Nový text.', introduction: 'Proberme nový text.' });
        fireEvent.click(screen.getByRole('button', { name: 'Přegenerovat texty' }));
        await waitFor(() => expect(screen.getByLabelText('Titulek')).toHaveValue('Přegenerovaný titulek'));
        expect(prefix).toHaveValue('vlastni-delsi-adresa');
    });
    it.each(['prvni-pouz', 'prvni-pouziti'])('does not silently rename a saved link (%s) when its title changes or its prefix input loses focus', (savedPrefix) => {
        const original = { ...TEST_MESSAGE, title: 'První použití', prefix: savedPrefix };
        render(<MessageEditor message={original} agents={[agent]} audioConfigured={false} transcriptionConfigured={false} onSaved={() => undefined} onBusy={() => undefined} />);
        const prefix = screen.getByLabelText('Prefix adresy');
        fireEvent.blur(prefix);
        expect(prefix).toHaveValue(original.prefix);
        fireEvent.change(screen.getByLabelText('Titulek'), { target: { value: 'Nový titulek' } });
        expect(prefix).toHaveValue(original.prefix);
    });
    it('keeps authored text when explicit regeneration fails', async () => {
        mocks.request.mockRejectedValueOnce(new Error('Generation unavailable.'));
        render(<MessageEditor message={TEST_MESSAGE} agents={[agent]} audioConfigured={false} transcriptionConfigured={false} onSaved={() => undefined} onBusy={() => undefined} />);
        fireEvent.click(screen.getByRole('button', { name: 'Přegenerovat texty' }));
        expect(await screen.findByRole('alert')).toHaveTextContent('Generation unavailable.');
        expect(screen.getByLabelText('Krátká zpráva')).toHaveValue(TEST_MESSAGE.markdown);
    });
    it('autosaves existing text without publishing controls or automatically generating speech', async () => {
        mocks.request.mockResolvedValue({ message: { ...TEST_MESSAGE, markdown: 'Updated decision.' } });
        render(<MessageEditor message={TEST_MESSAGE} agents={[agent]} audioConfigured transcriptionConfigured onSaved={() => undefined} onBusy={() => undefined} />);
        fireEvent.change(screen.getByLabelText('Krátká zpráva'), { target: { value: 'Updated decision.' } });
        await waitFor(() => expect(mocks.request).toHaveBeenCalledTimes(1), { timeout: 2000 });
        expect(mocks.request.mock.calls[0][0]).toBe(`/api/admin/messages/${TEST_MESSAGE.id}`);
        const body = JSON.parse(mocks.request.mock.calls[0][1].body) as { context: string; markdown: string };
        expect(body.context).toBe(TEST_MESSAGE.context); expect(body.markdown).toBe('Updated decision.');
        expect(screen.queryByRole('button', { name: /Publikovat/ })).toBeNull();
    });
    it('imports mixed recordings in the chosen order and generates one message from the combined context', async () => {
        const video = new File(['video'], 'Začátek.mp4', { type: 'video/mp4' });
        const audio = new File(['audio'], 'Pokračování.m4a', { type: 'audio/mp4' });
        const opening = 'Následuje přepsané audio: Začátek.mp4\n\nMluvčí 1:\nZačínáme.';
        const continuation = 'Následuje přepsané audio: Pokračování.m4a\n\nMluvčí 1:\nDokončíme registraci.';
        mocks.transcribe.mockResolvedValueOnce(opening).mockResolvedValueOnce(continuation);
        render(<MessageEditor message={null} agents={[agent]} audioConfigured={false} transcriptionConfigured onSaved={() => undefined} onBusy={() => undefined} />);
        fireEvent.change(screen.getByLabelText('Celý kontext'), { target: { value: 'Moje další poznámky.' } });
        const input = openMediaImport();
        expect(input).toHaveAttribute('multiple');
        fireEvent.change(input, { target: { files: [audio, video] } });
        fireEvent.change(input, { target: { files: [new File(['audio'], 'Omylem.wav')] } });
        fireEvent.click(screen.getByRole('button', { name: 'Odebrat „Omylem.wav“' }));
        fireEvent.click(screen.getByRole('button', { name: 'Posunout „Začátek.mp4“ nahoru' }));
        expect(mocks.transcribe).not.toHaveBeenCalled();
        fireEvent.click(screen.getByRole('button', { name: 'Přepsat nahrávky' }));
        const context = `Moje další poznámky.\n\n${opening}\n\n${continuation}`;
        await waitFor(() => expect(screen.getByLabelText('Celý kontext')).toHaveValue(context));
        expect(mocks.transcribe.mock.calls.map(([file]) => file)).toEqual([video, audio]);
        expect(mocks.request).not.toHaveBeenCalled();
        expect(screen.queryByLabelText('Titulek')).toBeNull();
        mocks.request.mockResolvedValueOnce({ title: 'Registrace', markdown: '- Dokončíme registraci.', introduction: 'Proberme registraci.' });
        fireEvent.click(screen.getByRole('button', { name: 'Vygenerovat a pokračovat' }));
        await screen.findByLabelText('Titulek');
        expect(mocks.request).toHaveBeenCalledOnce();
        expect(JSON.parse(mocks.request.mock.calls[0][1].body)).toEqual({ context, agentId: agent.id });
    });
    it('resumes a failed batch without retranscribing completed recordings', async () => {
        mocks.transcribe.mockResolvedValueOnce('První část.').mockRejectedValueOnce(new Error('Provider unavailable.'));
        render(<MessageEditor message={null} agents={[agent]} audioConfigured={false} transcriptionConfigured onSaved={() => undefined} onBusy={() => undefined} />);
        fireEvent.change(screen.getByLabelText('Celý kontext'), { target: { value: 'Původní kontext.' } });
        const first = new File(['audio'], '1.m4a');
        const second = new File(['audio'], '2.m4a');
        const third = new File(['audio'], '3.m4a');
        fireEvent.change(openMediaImport(), { target: { files: [first, second, third] } });
        fireEvent.click(screen.getByRole('button', { name: 'Přepsat nahrávky' }));
        expect(await screen.findByRole('alert')).toHaveTextContent('„2.m4a“ · Provider unavailable.');
        expect(screen.getByLabelText('Celý kontext')).toHaveValue('Původní kontext.\n\nPrvní část.');
        expect(mocks.transcribe.mock.calls.map(([file]) => file)).toEqual([first, second]);
        mocks.transcribe.mockResolvedValueOnce('Druhá část.').mockResolvedValueOnce('Třetí část.');
        fireEvent.click(screen.getByRole('button', { name: 'Přepsat nahrávky' }));
        await waitFor(() => expect(screen.getByLabelText('Celý kontext')).toHaveValue('Původní kontext.\n\nPrvní část.\n\nDruhá část.\n\nTřetí část.'));
        expect(mocks.transcribe.mock.calls.map(([file]) => file)).toEqual([first, second, second, third]);
        expect(mocks.request).not.toHaveBeenCalled();
    });
    it('queues dropped files, blocks overlapping transcription and keeps summary narration independent', async () => {
        let finish!: (value: string) => void;
        mocks.transcribe.mockImplementationOnce(() => new Promise<string>((resolve) => { finish = resolve; }));
        const busy = vi.fn();
        mocks.request.mockResolvedValue({ message: TEST_MESSAGE });
        render(<MessageEditor message={TEST_MESSAGE} agents={[agent]} audioConfigured transcriptionConfigured onSaved={() => undefined} onBusy={busy} />);
        fireEvent.click(screen.getByRole('button', { name: '1. Celý kontext' }));
        openMediaImport();
        const dropzone = screen.getByRole('region', { name: 'Kontext z audia' });
        const dataTransfer = { files: [new File(['audio'], 'Call.mp3'), new File(['video'], 'Call2.mp4')] };
        mocks.transcribe.mockResolvedValueOnce('Následuje přepsané audio: Call2.mp4\n\nDalší poznámky.');
        fireEvent.drop(dropzone, { dataTransfer });
        fireEvent.click(screen.getByRole('button', { name: 'Přepsat nahrávky' }));
        fireEvent.drop(dropzone, { dataTransfer });
        expect(mocks.transcribe).toHaveBeenCalledOnce();
        expect(screen.getByLabelText('Celý kontext')).toBeDisabled();
        expect(busy).toHaveBeenLastCalledWith(true);
        finish('Následuje přepsané audio: Call.mp3\n\nPoznámky.');
        await waitFor(() => expect(screen.getByLabelText('Celý kontext')).toHaveValue(`${TEST_MESSAGE.context}\n\nNásleduje přepsané audio: Call.mp3\n\nPoznámky.\n\nNásleduje přepsané audio: Call2.mp4\n\nDalší poznámky.`));
        expect(mocks.transcribe).toHaveBeenCalledTimes(2);
        expect(busy).toHaveBeenLastCalledWith(false);
        await waitFor(() => expect(mocks.request).toHaveBeenCalledOnce(), { timeout: 2000 });
        const body = JSON.parse(mocks.request.mock.calls[0][1].body) as { markdown: string; context: string };
        expect(body.markdown).toBe(TEST_MESSAGE.markdown); expect(body.context).toContain('Call.mp3');
        expect(mocks.request.mock.calls[0][0]).toBe(`/api/admin/messages/${TEST_MESSAGE.id}`);
    });
    it('retains a completed transcript for manual recovery if the combined context is too long', async () => {
        const original = 'a'.repeat(1_500_000);
        const transcript = 'Následuje přepsané audio: meeting.m4a\n\nDokončený přepis.';
        mocks.transcribe.mockResolvedValueOnce(transcript);
        render(<MessageEditor message={null} agents={[agent]} audioConfigured={false} transcriptionConfigured onSaved={() => undefined} onBusy={() => undefined} />);
        fireEvent.change(screen.getByLabelText('Celý kontext'), { target: { value: original } });
        const remaining = new File(['audio'], 'meeting-part2.m4a');
        fireEvent.change(openMediaImport(), { target: { files: [new File(['audio'], 'meeting.m4a'), remaining] } });
        fireEvent.click(screen.getByRole('button', { name: 'Přepsat nahrávky' }));
        expect(await screen.findByRole('alert')).toHaveTextContent('Zkraťte kontext');
        expect(screen.getByLabelText('Dokončený přepis')).toHaveValue(transcript);
        expect(screen.getByLabelText('Celý kontext')).toHaveValue(original);
        fireEvent.change(screen.getByLabelText('Celý kontext'), { target: { value: 'Kratší poznámky.' } });
        fireEvent.click(screen.getByRole('button', { name: 'Přidat přepis do kontextu' }));
        await waitFor(() => expect(screen.queryByLabelText('Dokončený přepis')).toBeNull());
        expect(screen.getByLabelText('Celý kontext')).toHaveValue(`Kratší poznámky.\n\n${transcript}`);
        expect(mocks.transcribe).toHaveBeenCalledOnce();
        mocks.transcribe.mockResolvedValueOnce('Pokračování přepisu.');
        fireEvent.click(screen.getByRole('button', { name: 'Přepsat nahrávku' }));
        await waitFor(() => expect(screen.getByLabelText('Celý kontext')).toHaveValue(`Kratší poznámky.\n\n${transcript}\n\nPokračování přepisu.`));
        expect(mocks.transcribe).toHaveBeenLastCalledWith(remaining, expect.any(Function), expect.any(Function), expect.any(Function));
    });
    it('shows and copies the complete diagnostic history across a failed attempt and an explicit retry', async () => {
        const writeText = vi.fn().mockResolvedValue(undefined);
        vi.stubGlobal('navigator', { clipboard: { writeText } });
        const report: MessageTranscriptionReport = {
            attemptId: 'attempt-1', startedAt: '2026-11-11T08:00:00Z', outcome: 'failed', stage: 'transcript-formatting',
            source: { name: 'call.mp4', size: 1234, type: 'video/mp4', lastModified: 0 },
            browser: { userAgent: 'Chrome Android', language: 'cs', online: true },
            request: { endpoint: 'https://api.elevenlabs.io/v1/speech-to-text' }, events: [],
            response: { status: 200, statusText: 'OK', contentType: 'application/json', requestId: 'request-123', body: '{"unexpected":"raw response"}' },
        };
        mocks.transcribe.mockImplementationOnce(async (_file, _progress, onDiagnostics) => {
            onDiagnostics(report); throw new Error('Nečitelný přepis.');
        });
        render(<MessageEditor message={null} agents={[agent]} audioConfigured={false} transcriptionConfigured onSaved={() => undefined} onBusy={() => undefined} />);
        fireEvent.change(openMediaImport(), { target: { files: [new File(['video'], 'call.mp4')] } });
        fireEvent.click(screen.getByRole('button', { name: 'Přepsat nahrávku' }));
        await screen.findByRole('alert');
        const raw = screen.getByLabelText('Surový technický report přepisu') as HTMLTextAreaElement;
        expect(raw.closest('details')).toHaveAttribute('open');
        expect(raw.value).toContain('request-123');
        expect(screen.getByLabelText('Celý kontext')).toHaveValue('');
        mocks.transcribe.mockImplementationOnce(async (_file, _progress, onDiagnostics) => {
            onDiagnostics({ ...report, attemptId: 'attempt-2', outcome: 'completed', stage: 'complete' });
            return 'Dokončený přepis.';
        });
        fireEvent.click(screen.getByRole('button', { name: 'Přepsat nahrávku' }));
        await waitFor(() => expect(screen.getByLabelText('Celý kontext')).toHaveValue('Dokončený přepis.'));
        fireEvent.click(screen.getByText('Technický report přepisu'));
        fireEvent.click(screen.getByRole('button', { name: 'Kopírovat technický report' }));
        await waitFor(() => expect(writeText).toHaveBeenCalledOnce());
        const copied = JSON.parse(writeText.mock.calls[0][0]) as { attempts: MessageTranscriptionReport[] };
        expect(copied.attempts.map(attempt => attempt.attemptId)).toEqual(['attempt-1', 'attempt-2']);
        expect(mocks.request).not.toHaveBeenCalled();
    });
    it('provides local audio playback and download without starting transcription', async () => {
        const createUrl = vi.fn().mockReturnValue('blob:local-preview');
        const revokeUrl = vi.fn();
        const OriginalUrl = URL;
        vi.stubGlobal('URL', class extends OriginalUrl {
            static createObjectURL = createUrl;
            static revokeObjectURL = revokeUrl;
        });
        const audio = new File(['audio'], 'call.m4a', { type: 'audio/mp4' });
        mocks.prepare.mockResolvedValue({ file: audio, analysis: { status: 'signal-detected', decodedSeconds: 0.02, peak: 0.5 } });
        render(<MessageEditor message={null} agents={[agent]} audioConfigured={false} transcriptionConfigured onSaved={() => undefined} onBusy={() => undefined} />);
        fireEvent.change(openMediaImport(), { target: { files: [new File(['video'], 'call.mp4')] } });
        fireEvent.click(screen.getByRole('button', { name: 'Zkontrolovat audio' }));
        expect(await screen.findByLabelText('Kontrola audia – call.m4a')).toHaveAttribute('src', 'blob:local-preview');
        expect(screen.getByRole('link', { name: 'Stáhnout audio ke kontrole' })).toHaveAttribute('download', 'call.m4a');
        expect(mocks.transcribe).not.toHaveBeenCalled();
        expect(mocks.request).not.toHaveBeenCalled();
        fireEvent.click(screen.getByRole('button', { name: 'Odebrat „call.mp4“' }));
        expect(revokeUrl).toHaveBeenCalledWith('blob:local-preview');
    });
});
