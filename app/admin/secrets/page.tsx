import { Suspense } from 'react';
import { SecretsAdministration } from '@/components/admin/secrets/SecretsAdministration';
import { requireAdminSignedIn } from '@/lib/admin/requireAdminSignedIn';
import { SECRETS_ADMIN_PATH } from '@/lib/secrets/secretModel';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Secrets · Administrace', robots: { index: false, follow: false }, referrer: 'no-referrer' as const };

export default async function Page() {
    await requireAdminSignedIn(SECRETS_ADMIN_PATH);
    return <Suspense fallback={<p className="p-8">Načítám Secrets…</p>}><SecretsAdministration /></Suspense>;
}
