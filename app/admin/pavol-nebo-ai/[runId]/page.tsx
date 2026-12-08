import { getQuizRun, quizAdminDate, quizPageNumber, quizStatuses } from '@/businesses/pavol/quiz/adminQuizData';
import { isQuizRunId } from '@/businesses/pavol/quiz/protocol';
import { PAVOL_QUIZ_ADMIN_PATH } from '@/businesses/pavol/quiz/quizPaths';
import { requireAdminSignedIn } from '@/lib/admin/requireAdminSignedIn';
import Link from 'next/link';
import { notFound } from 'next/navigation';

const author = { ai: 'AI', human: 'Pavol Hejný' } as const;

export default async function QuizRunPage({ params, searchParams }: {
    params: Promise<{ runId: string }>;
    searchParams: Promise<{ page?: string }>;
}) {
    const { runId } = await params;
    if (!isQuizRunId(runId)) notFound();
    const path = PAVOL_QUIZ_ADMIN_PATH + '/' + runId;
    await requireAdminSignedIn(path);
    const page = quizPageNumber((await searchParams).page);
    const data = await getQuizRun(runId, page);
    if (data && !data.run) notFound();
    const run = data?.run;

    return <main className="min-h-screen bg-slate-50 px-4 py-10 md:px-8">
        <div className="mx-auto max-w-3xl">
            <Link href={PAVOL_QUIZ_ADMIN_PATH} className="text-sm text-cyan-800 underline">Všechny průchody</Link>
            <h1 className="mt-4 text-2xl font-bold text-slate-950">Průchod kvízem</h1>
            {!data || !run ? <p role="alert" className="mt-4 rounded-lg bg-amber-50 p-4 text-amber-900">Průchod se nepodařilo načíst. Zkus to znovu.</p> : <>
                <p className="mt-2 break-all font-mono text-sm text-slate-600">{run.id}</p>
                <dl className="my-5 grid gap-3 rounded-xl border bg-white p-5 text-sm sm:grid-cols-2">
                    <div><dt className="text-slate-500">Stav</dt><dd>{quizStatuses[run.status]}</dd></div>
                    <div><dt className="text-slate-500">Správné odpovědi</dt><dd>{run.correct} z {run.answered} ({run.total} otázek otevřeno)</dd></div>
                    <div><dt className="text-slate-500">Zahájeno na {run.host}</dt><dd>{quizAdminDate.format(new Date(run.started_at))}</dd></div>
                    <div><dt className="text-slate-500">Poslední aktivita</dt><dd>{quizAdminDate.format(new Date(run.last_activity_at))}</dd></div>
                    <div className="sm:col-span-2"><dt className="text-slate-500">Kontakt</dt><dd className="break-all">
                        {run.email ? [run.fullname, run.email].filter(Boolean).join(' · ') : 'Anonymní průchod'}
                    </dd></div>
                </dl>
                <h2 className="mb-3 text-lg font-bold text-slate-950">Odpovědi</h2>
                {data.answers.length === 0 && <p className="text-sm text-slate-500">Na této stránce zatím nejsou žádné odpovědi.</p>}
                <ol className="space-y-3">{data.answers.map((answer) => <li key={answer.position} className="rounded-xl border bg-white p-4 text-sm">
                    <p className="font-medium">#{answer.position + 1} · {answer.guess === answer.kind ? 'Správně' : 'Vedle'}{answer.repeated ? ' · Opakovaný příspěvek' : ''}</p>
                    <p className="my-2 whitespace-pre-wrap break-words">{answer.text}</p>
                    <p className="text-slate-600">Tip {author[answer.guess]} · Autor {author[answer.kind]} · {quizAdminDate.format(new Date(answer.answered_at))}</p>
                    {answer.source && <a className="text-cyan-800 underline" href={answer.source.url} target="_blank" rel="noreferrer">
                        {answer.source.platform} · {answer.source.date}</a>}
                </li>)}</ol>
                {(page > 1 || data.more) && <nav aria-label="Stránky odpovědí" className="mt-5 flex gap-4 text-sm">
                    {page > 1 && <Link href={path + '?page=' + (page - 1)} className="text-cyan-800 underline">Předchozí</Link>}
                    <span>Stránka {page}</span>
                    {data.more && <Link href={path + '?page=' + (page + 1)} className="text-cyan-800 underline">Další</Link>}
                </nav>}
            </>}
        </div>
    </main>;
}
