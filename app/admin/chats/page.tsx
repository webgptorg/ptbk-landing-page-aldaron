import { Suspense } from 'react';
import { ChatsAdmin } from '@/components/chats/ChatsAdmin';
import { TelegramGrantsPanel } from '@/components/chats/TelegramGrantsPanel';
import { requireAdminSignedIn } from '@/lib/admin/requireAdminSignedIn';

export const metadata = { title: 'Chaty · Administrace', robots: { index: false, follow: false } };

export default async function ChatsPage() {
    const identity = await requireAdminSignedIn('/admin/chats');
    return <main className="min-h-screen bg-slate-50"><Suspense><ChatsAdmin grants={identity.isSuperAdmin ? <TelegramGrantsPanel /> : undefined} /></Suspense></main>;
}
