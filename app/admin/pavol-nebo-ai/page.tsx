import { listQuizRuns, quizAdminDate, quizPageNumber, quizStatuses, type QuizStatus } from '@/businesses/pavol/quiz/adminQuizData';
import { PAVOL_QUIZ_ADMIN_PATH, PAVOL_QUIZ_PATH } from '@/businesses/pavol/quiz/quizPaths';
import { ADMIN_CONTACTS_PATH } from '@/lib/admin/adminConstants';
import { hasAdminPermission } from '@/lib/admin/adminPermissions';
import { requireAdminSignedIn } from '@/lib/admin/requireAdminSignedIn';
import Link from 'next/link';

export const metadata = { title: 'Pavol nebo AI? · Administrace', robots: { index: false, follow: false } };

const labels = [
    { status: null, label: 'Všechny' },
    { status: 'completed', label: 'Dokončené' },
    { status: 'in-progress', label: 'Rozehrané' },
    { status: 'reset', label: 'Resetované' },
] as const;

function listHref(page: number, status: QuizStatus | null) {
    const params = new URLSearchParams();
    if (page > 1) params.set('page', String(page));
    if (status) params.set('status', status);
    return PAVOL_QUIZ_ADMIN_PATH + (params.size ? '?' + params : '');
}

export default async function QuizRunsPage({ searchParams }: {
    searchParams: Promise<{ page?: string; status?: string }>;
}) {
    const identity = await requireAdminSignedIn(PAVOL_QUIZ_ADMIN_PATH);
    const query = await searchParams;
    const page = quizPageNumber(query.page);
    const status = labels.find((label) => label.status === query.status)?.status ?? null;
    const list = await listQuizRuns(page, status);

    return <main className="min-h-screen bg-slate-50 px-4 py-10 md:px-8">
        <div className="mx-auto max-w-6xl">
            <header className="mb-6">
                <h1 className="text-2xl font-bold text-slate-950">Pavol nebo AI?</h1>
                <p className="mt-2 text-sm text-slate-600">Průchody z osobního webu včetně anonymních a rozehraných. Časy jsou v pražském pásmu.</p>
                <div className="mt-3 flex flex-wrap gap-4 text-sm">
                    <a href={'https://www.pavolhejny.cz' + PAVOL_QUIZ_PATH} className="text-cyan-800 underline">Otevřít veřejný kvíz</a>
                    {hasAdminPermission(identity, 'contacts') && <Link href={ADMIN_CONTACTS_PATH} className="text-cyan-800 underline">Kontakty a leady</Link>}
                </div>
            </header>
            <nav aria-label="Filtr stavu" className="mb-4 flex flex-wrap gap-2">
                {labels.map((label) => <Link key={label.label} href={listHref(1, label.status)} aria-current={label.status === status ? 'page' : undefined}
                    className={label.status === status ? 'rounded-lg bg-slate-900 px-3 py-2 text-sm text-white' : 'rounded-lg border bg-white px-3 py-2 text-sm text-slate-800'}>
                    {label.label}</Link>)}
            </nav>
            {list === null ? <p role="alert" className="rounded-lg bg-amber-50 p-4 text-amber-900">Průchody se nepodařilo načíst. Zkus to znovu.</p> :
                list.rows.length === 0 ? <p className="rounded-lg border bg-white p-5 text-slate-600">Na této stránce nejsou žádné průchody.</p> :
                <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white">
                    <table className="w-full text-left text-sm">
                        <thead className="border-b bg-slate-50 text-slate-700">
                            <tr>{['Zahájení', 'Stav', 'Odpovědi', 'Správně', 'Kontakt', 'Průchod'].map((column) =>
                                <th key={column} scope="col" className="px-4 py-3">{column}</th>)}</tr>
                        </thead>
                        <tbody>{list.rows.map((run) => <tr key={run.id} className="border-b border-slate-100 last:border-0">
                            <td className="whitespace-nowrap px-4 py-3">
                                <time dateTime={run.started_at}>{quizAdminDate.format(new Date(run.started_at))}</time>
                                <span className="mt-1 block text-xs text-slate-500">{run.host}</span>
                            </td>
                            <td className="px-4 py-3">{quizStatuses[run.status]}</td>
                            <td className="whitespace-nowrap px-4 py-3 tabular-nums">{run.answered} / {run.total}</td>
                            <td className="whitespace-nowrap px-4 py-3 tabular-nums">
                                {run.answered ? `${run.correct} / ${run.answered} (${Math.round(100 * run.correct / run.answered)} %)` : '—'}
                            </td>
                            <td className="px-4 py-3">{run.email
                                ? <><span className="block font-medium">{run.fullname}</span><span className="break-all text-slate-600">{run.email}</span></>
                                : <span className="text-slate-500">Anonymní</span>}</td>
                            <td className="whitespace-nowrap px-4 py-3"><Link className="text-cyan-800 underline" href={PAVOL_QUIZ_ADMIN_PATH + '/' + run.id}
                                aria-label={`Detail průchodu ${run.id}`}>Detail</Link></td>
                        </tr>)}</tbody>
                    </table>
                </div>}
            {(page > 1 || list?.more) && <nav aria-label="Stránky průchodů" className="mt-5 flex items-center gap-4 text-sm">
                {page > 1 && <Link className="text-cyan-800 underline" href={listHref(page - 1, status)}>Předchozí</Link>}
                <span>Stránka {page}</span>
                {list?.more && <Link className="text-cyan-800 underline" href={listHref(page + 1, status)}>Další</Link>}
            </nav>}
        </div>
    </main>;
}
