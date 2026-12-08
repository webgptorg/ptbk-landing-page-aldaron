import 'server-only';
import { createSupabaseServiceRoleClient } from '@/lib/supabase';
import type { Kind, Source } from './protocol';

export const QUIZ_ADMIN_PAGE_SIZE = 40;
export const quizStatuses = { completed: 'Dokončený', 'in-progress': 'Rozehraný', reset: 'Resetovaný' } as const;
export type QuizStatus = keyof typeof quizStatuses;

export type AdminQuizRun = {
    id: string;
    host: string;
    started_at: string;
    last_activity_at: string;
    total: number;
    answered: number;
    correct: number;
    status: QuizStatus;
    contact_id: number | null;
    fullname: string | null;
    email: string | null;
};

export type AdminQuizAnswer = {
    position: number;
    text: string;
    kind: Kind;
    guess: Kind;
    source: Source | null;
    repeated: boolean;
    answered_at: string;
};

const runColumns = 'id,host,started_at,last_activity_at,total,answered,correct,status,contact_id,fullname,email';

export async function listQuizRuns(page: number, status: QuizStatus | null) {
    const db = createSupabaseServiceRoleClient();
    if (!db) return null;
    const first = (page - 1) * QUIZ_ADMIN_PAGE_SIZE;
    let query = db.from('pavol_quiz_admin_runs').select(runColumns);
    if (status) query = query.eq('status', status);
    const { data, error } = await query.order('started_at', { ascending: false }).order('id', { ascending: false })
        .range(first, first + QUIZ_ADMIN_PAGE_SIZE);
    if (error || !data) return null;
    return { rows: (data as AdminQuizRun[]).slice(0, QUIZ_ADMIN_PAGE_SIZE), more: data.length > QUIZ_ADMIN_PAGE_SIZE };
}

export async function getQuizRun(runId: string, page: number) {
    const db = createSupabaseServiceRoleClient();
    if (!db) return null;
    const { data, error } = await db.from('pavol_quiz_admin_runs').select(runColumns).eq('id', runId).maybeSingle();
    if (error) return null;
    if (!data) return { run: null, answers: [], more: false };

    const first = (page - 1) * QUIZ_ADMIN_PAGE_SIZE;
    const answers = await db.from('pavol_quiz_questions')
        .select('position,text,kind,guess,source,repeated,answered_at').eq('run_id', runId).not('guess', 'is', null)
        .order('position').range(first, first + QUIZ_ADMIN_PAGE_SIZE);
    if (answers.error || !answers.data) return null;
    return { run: data as AdminQuizRun, answers: (answers.data as AdminQuizAnswer[]).slice(0, QUIZ_ADMIN_PAGE_SIZE),
        more: answers.data.length > QUIZ_ADMIN_PAGE_SIZE };
}

export function quizPageNumber(value: string | undefined) {
    const page = Number(value ?? 1);
    return Number.isInteger(page) && page >= 1 && page <= 1_000_000 ? page : 1;
}

export const quizAdminDate = new Intl.DateTimeFormat('cs-CZ', {
    dateStyle: 'medium', timeStyle: 'short', timeZone: 'Europe/Prague',
});
