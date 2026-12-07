import { AgentsAdmin } from '@/components/agents/AgentsAdmin';
import { requireAdminSignedIn } from '@/lib/admin/requireAdminSignedIn';
export const metadata = { title: 'Agents · Administrace', robots: { index: false, follow: false } };
export default async function AgentsPage({ searchParams }: { searchParams: Promise<{ agentId?: string | string[] }> }) {
    await requireAdminSignedIn('/admin/agents');
    const { agentId } = await searchParams;
    return <main className="min-h-screen bg-slate-50"><AgentsAdmin selectedAgentId={typeof agentId === 'string' ? agentId : undefined} /></main>;
}
