import { getPavolQuizHost } from '@/businesses/pavol/quiz/quizPaths';
import { parsePavolQuizAction, playPavolQuiz } from '@/businesses/pavol/quiz/quizServer';
import { getCrossSiteResponseOrNull } from '@/lib/api/getCrossSiteResponseOrNull';
import { createSupabaseServiceRoleClient } from '@/lib/supabase';
import { type NextRequest, NextResponse } from 'next/server';

const MAX_BODY_BYTES = 2048;
const errorStatus: Readonly<Record<string, number>> = {
    no_session: 404,
    invalid: 400,
    notice_changed: 400,
    id_unavailable: 409,
    out_of_order: 409,
    incomplete: 409,
};

function json(data: object, status = 200) {
    return NextResponse.json(data, { status, headers: { 'Cache-Control': 'private, no-store', 'X-Content-Type-Options': 'nosniff' } });
}

export async function POST(request: NextRequest) {
    const host = getPavolQuizHost(request.headers, request.nextUrl.hostname);
    if (!host) return json({ error: 'not_found' }, 404);
    if (getCrossSiteResponseOrNull(request)) return json({ error: 'origin' }, 403);
    if (request.headers.get('content-type')?.split(';')[0] !== 'application/json') {
        return json({ error: 'invalid' }, 415);
    }
    let input;
    try {
        if (Number(request.headers.get('content-length')) > MAX_BODY_BYTES) return json({ error: 'invalid' }, 413);
        const body = await request.text();
        if (Buffer.byteLength(body) > MAX_BODY_BYTES) return json({ error: 'invalid' }, 413);
        input = parsePavolQuizAction(JSON.parse(body));
    } catch {
        return json({ error: 'invalid' }, 400);
    }
    if (!input) return json({ error: 'invalid' }, 400);

    try {
        const db = createSupabaseServiceRoleClient();
        if (!db) return json({ error: 'unavailable' }, 503);
        const state = await playPavolQuiz(db, input, host);
        return json(state, 'error' in state ? errorStatus[state.error] ?? 503 : 200);
    } catch (error) {
        // The adapter's errors contain only operation names and database codes, never contact data.
        console.error('Pavol quiz request failed', input.action, error instanceof Error ? error.name : 'unknown');
        return json({ error: 'unavailable' }, 503);
    }
}
