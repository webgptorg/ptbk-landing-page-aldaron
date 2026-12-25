import { getUnauthorizedResponseOrNull } from '@/lib/admin/adminApiGuard';
import { readJsonObjectOrNull } from '@/lib/api/readJsonObjectOrNull';
import { MAX_ARTIFACT_HTML_BYTES } from '@/lib/artifacts/artifact';
import { createArtifact } from '@/lib/artifacts/artifactDatabase';
import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';

const createArtifactSchema = z.object({
    id: z.string().uuid(),
    title: z.string().trim().min(1).max(120),
    html: z.string().refine((value) => value.trim().length > 0),
});

export async function POST(request: NextRequest) {
    const unauthorized = await getUnauthorizedResponseOrNull(request);
    if (unauthorized) return unauthorized;

    const input = createArtifactSchema.safeParse(await readJsonObjectOrNull(request));
    if (!input.success) {
        return NextResponse.json({ error: 'Zadej název a HTML artefaktu.' }, { status: 400 });
    }
    if (Buffer.byteLength(input.data.html, 'utf8') > MAX_ARTIFACT_HTML_BYTES) {
        return NextResponse.json({ error: 'HTML může mít nejvýše 512 kB.' }, { status: 413 });
    }

    const artifact = await createArtifact(input.data);
    if (artifact === 'conflict') {
        return NextResponse.json({ error: 'Tento požadavek už vytvořil artefakt s jiným obsahem.' }, { status: 409 });
    }
    if (artifact === 'unavailable') {
        return NextResponse.json({ error: 'Artefakt teď nelze uložit. Zkus to znovu.' }, { status: 503 });
    }
    return NextResponse.json({ artifact }, { status: 201, headers: { 'Cache-Control': 'private, no-store' } });
}
