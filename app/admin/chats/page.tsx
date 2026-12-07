import { Suspense } from 'react';
import { ChatsAdmin } from '@/components/chats/ChatsAdmin';
import { requireAdminSignedIn } from '@/lib/admin/requireAdminSignedIn';

export const metadata = { title: 'Chaty · Administrace', robots: { index: false, follow: false } };

export default async function ChatsPage() {
    await requireAdminSignedIn('/admin/chats');
    return <main className="min-h-screen bg-slate-50"><Suspense><ChatsAdmin /></Suspense></main>;
}
