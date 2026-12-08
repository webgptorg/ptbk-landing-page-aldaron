import 'server-only';
import { APP_NAME } from '@/config';
import { readContactSubmissionEvidence } from '@/lib/contacts/contactSubmissionPolicy';
import { isEmailAddressValid } from '@/lib/isEmailAddressValid';
import type { SupabaseClient } from '@supabase/supabase-js';
import { createHash, randomUUID } from 'node:crypto';
import { corpus } from './corpus';
import { isQuizRunId, QUESTIONS_PER_PART, type Action, type ContactSaved, type QuizAccess, type QuizState, type Result, type Review } from './protocol';
import { PAVOL_QUIZ_CONTACT_SOURCE } from './quizPaths';
import { classifyScore, drawPosts, type SeenPost } from './sampling';

type StoredState = Exclude<QuizState, Result> | Omit<Result, 'partSize' | 'tone'> | Review | ContactSaved | { error: string };
const MAX_POSITION = 2147483647;

function isIndex(value: unknown): value is number {
    return typeof value === 'number' && Number.isInteger(value) && value >= 0 && value <= MAX_POSITION;
}

function parseAccess(body: unknown): QuizAccess | null {
    if (!body || typeof body !== 'object') return null;
    const { id, key } = body as Record<string, unknown>;
    return isQuizRunId(id) && typeof key === 'string' && /^[a-f0-9]{64}$/.test(key) ? { id, key } : null;
}

export function parsePavolQuizAction(body: unknown): Action | null {
    if (!body || typeof body !== 'object') return null;
    const input = body as Record<string, unknown>;
    const { action, position, ticket, guess, total, offset } = input;
    const access = parseAccess(input.access);
    if (!access) return null;
    if (action === 'start' || action === 'resume') return { action, access };
    if (action === 'reset') {
        const next = parseAccess(input.next);
        return next && next.id !== access.id ? { action, access, next } : null;
    }
    if (action === 'continue' && isIndex(total) && total > 0 && total <= MAX_POSITION - QUESTIONS_PER_PART) {
        return { action, access, total };
    }
    if (action === 'review' && isIndex(total) && total > 0 && isIndex(offset)) return { action, access, total, offset };
    if (action === 'answer' && isIndex(position) && isQuizRunId(ticket) && (guess === 'human' || guess === 'ai')) {
        return { action, access, position, ticket, guess };
    }
    if (action === 'contact' && isIndex(total) && total > 0) {
        const { noticeVersion, noticeLanguage, marketingConsent } = input;
        const fullname = typeof input.fullname === 'string' ? input.fullname.trim() : null;
        const email = typeof input.email === 'string' ? input.email.trim() : '';
        if (fullname === null || fullname.length > 120 || email.length > 254 || !isEmailAddressValid(email) ||
            typeof noticeVersion !== 'string' || noticeLanguage !== 'cs' || marketingConsent !== false) return null;
        return { action, access, total, fullname, email, noticeVersion, noticeLanguage, marketingConsent };
    }
    return null;
}

function keyHash(key: string) {
    return createHash('sha256').update(key).digest('hex');
}

function drawSlots(history: readonly SeenPost[] = []) {
    const seen = new Set(history.map((post) => post.kind + '\0' + post.text));
    return drawPosts(corpus, QUESTIONS_PER_PART, undefined, history).map((post) => {
        const key = post.kind + '\0' + post.text;
        const repeated = seen.has(key);
        seen.add(key);
        return { ...post, ticket: randomUUID(), repeated };
    });
}

export async function playPavolQuiz(db: SupabaseClient, input: Action, host: string): Promise<QuizState | Review | ContactSaved | { error: string }> {
    const access = input.action === 'reset' ? input.next : input.access;
    const params = {
        p_action: input.action,
        p_run_id: access.id,
        p_key_hash: keyHash(access.key),
        p_payload: {} as Record<string, unknown>,
    };

    switch (input.action) {
        case 'start':
            params.p_payload = { host, slots: drawSlots() };
            break;
        case 'reset':
            params.p_payload = { host, slots: drawSlots(), previousId: input.access.id, previousHash: keyHash(input.access.key) };
            break;
        case 'answer':
            params.p_payload = { position: input.position, ticket: input.ticket, guess: input.guess };
            break;
        case 'continue': {
            const { data, error } = await db.rpc('pavol_quiz_history', {
                p_run_id: params.p_run_id,
                p_key_hash: params.p_key_hash,
                p_total: input.total,
            });
            if (error) throw new Error('Quiz history unavailable: ' + error.code);
            params.p_payload = { total: input.total, slots: drawSlots((data ?? []) as SeenPost[]) };
            break;
        }
        case 'review':
            params.p_payload = { total: input.total, offset: input.offset };
            break;
        case 'contact': {
            const evidence = readContactSubmissionEvidence(input, PAVOL_QUIZ_CONTACT_SOURCE);
            if (!evidence) return { error: 'notice_changed' };
            params.p_payload = { total: input.total, fullname: input.fullname, email: input.email,
                evidence, source: PAVOL_QUIZ_CONTACT_SOURCE, appName: APP_NAME };
            break;
        }
        case 'resume':
            break;
    }

    const { data, error } = await db.rpc('pavol_quiz_turn', params);
    if (error || !data) throw new Error('Quiz database unavailable: ' + (error?.code ?? 'no_response'));
    const state = data as StoredState;
    if ('error' in state || state.phase !== 'result') return state;
    return { ...state, partSize: QUESTIONS_PER_PART, tone: classifyScore(state.score, state.total) };
}
