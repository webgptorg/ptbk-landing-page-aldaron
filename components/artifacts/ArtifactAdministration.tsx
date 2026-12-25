'use client';

import { CopyTextButton } from '@/components/shortener/CopyTextButton';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { requestAdminJson } from '@/lib/admin/requestAdminJson';
import { ADMIN_ARTIFACTS_API_PATH, MAX_ARTIFACT_HTML_BYTES, type ArtifactSummary } from '@/lib/artifacts/artifact';
import { createPublicShortcodeLinkUrl } from '@/lib/shortener/shortcodeLink';
import { ExternalLink } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { type ChangeEvent, type FormEvent, useRef, useState } from 'react';

function ArtifactLink({ artifact }: { readonly artifact: ArtifactSummary }) {
    const url = createPublicShortcodeLinkUrl(artifact.shortcode);
    return (
        <div className="flex flex-wrap items-center gap-x-2">
            <a className="inline-flex items-center gap-1.5 break-all text-sm text-sky-800 underline" href={url} target="_blank" rel="noreferrer">
                {url} <ExternalLink className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            </a>
            <CopyTextButton text={url} label={`Kopírovat odkaz na ${artifact.title}`} />
        </div>
    );
}

export function ArtifactAdministration({ artifacts }: { readonly artifacts: readonly ArtifactSummary[] | null }) {
    const router = useRouter();
    const [title, setTitle] = useState('');
    const [html, setHtml] = useState('');
    const [error, setError] = useState('');
    const [created, setCreated] = useState<ArtifactSummary | null>(null);
    const [isBusy, setIsBusy] = useState(false);
    const requestId = useRef<string | null>(null);
    const isInFlight = useRef(false);

    async function readHtmlFile(event: ChangeEvent<HTMLInputElement>) {
        const file = event.currentTarget.files?.[0];
        event.currentTarget.value = '';
        if (!file || isInFlight.current) return;
        if (file.size > MAX_ARTIFACT_HTML_BYTES) {
            setError('HTML může mít nejvýše 512 kB.');
            return;
        }

        isInFlight.current = true;
        setIsBusy(true);
        setError('');
        try {
            setHtml(await file.text());
            setTitle((current) => current || file.name.replace(/\.html?$/i, '').slice(0, 120));
            requestId.current = null;
        } catch {
            setError('Soubor se nepodařilo načíst.');
        } finally {
            isInFlight.current = false;
            setIsBusy(false);
        }
    }

    async function publish(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        if (isInFlight.current || !title.trim() || !html.trim()) return;
        isInFlight.current = true;
        setIsBusy(true);
        setError('');
        setCreated(null);
        try {
            requestId.current ??= crypto.randomUUID();
            const { artifact } = await requestAdminJson<{ artifact: ArtifactSummary }>(
                ADMIN_ARTIFACTS_API_PATH,
                {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ id: requestId.current, title, html }),
                },
                'Artefakt se nepodařilo vytvořit.',
            );
            setCreated(artifact);
            setTitle('');
            setHtml('');
            requestId.current = null;
            router.refresh();
        } catch (failure) {
            setError(failure instanceof Error ? failure.message : 'Artefakt se nepodařilo vytvořit.');
        } finally {
            isInFlight.current = false;
            setIsBusy(false);
        }
    }

    return (
        <main className="min-h-screen bg-slate-50">
            <div className="mx-auto max-w-5xl space-y-6 px-4 py-8">
                <h1 className="text-3xl font-semibold tracking-tight text-slate-950">Artefakty</h1>
                <form onSubmit={publish} className="space-y-4 rounded-lg border bg-white p-5">
                    <fieldset disabled={isBusy} className="space-y-4">
                        <legend className="mb-3 text-lg font-semibold">Nový artefakt</legend>
                        <div className="space-y-1.5">
                            <Label htmlFor="artifact-title">Název</Label>
                            <Input id="artifact-title" value={title} required maxLength={120} onChange={(event) => {
                                requestId.current = null;
                                setTitle(event.target.value);
                            }} />
                        </div>
                        <div className="space-y-1.5">
                            <Label htmlFor="artifact-file">Nahrát HTML soubor</Label>
                            <Input type="file" id="artifact-file" accept=".html,.htm,text/html" onChange={readHtmlFile} />
                        </div>
                        <div className="space-y-1.5">
                            <Label htmlFor="artifact-html">Zdrojové HTML</Label>
                            <Textarea id="artifact-html" className="min-h-36 font-mono text-sm" required value={html} onChange={(event) => {
                                requestId.current = null;
                                setHtml(event.target.value);
                            }} />
                            <p className="text-sm text-slate-600">Samostatné HTML do 512 kB s vloženým CSS a JavaScriptem.</p>
                        </div>
                        <Button type="submit" disabled={!title.trim() || !html.trim()}>
                            {isBusy ? 'Pracuji…' : 'Zveřejnit a vytvořit krátký odkaz'}
                        </Button>
                    </fieldset>
                    {error && <p role="alert" className="text-sm text-red-700">{error}</p>}
                    {created && <div role="status"><p className="text-sm font-medium">Artefakt je zveřejněný.</p><ArtifactLink artifact={created} /></div>}
                </form>
                <section className="rounded-lg border bg-white p-5" aria-labelledby="latest-artifacts">
                    <h2 id="latest-artifacts" className="text-lg font-semibold">Poslední artefakty</h2>
                    {artifacts === null ? (
                        <p role="alert" className="mt-3 text-sm text-red-700">Seznam artefaktů se nepodařilo načíst.</p>
                    ) : artifacts.length === 0 ? (
                        <p className="mt-3 text-sm text-slate-600">Zatím tu nejsou žádné artefakty.</p>
                    ) : (
                        <ul className="mt-2 divide-y">
                            {artifacts.map((artifact) => (
                                <li key={artifact.id} className="flex flex-wrap items-center justify-between gap-x-4 py-2">
                                    <span className="font-medium">{artifact.title}</span><ArtifactLink artifact={artifact} />
                                </li>
                            ))}
                        </ul>
                    )}
                </section>
            </div>
        </main>
    );
}
