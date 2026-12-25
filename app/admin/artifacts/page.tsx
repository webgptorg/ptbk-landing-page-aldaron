import { ArtifactAdministration } from '@/components/artifacts/ArtifactAdministration';
import { requireAdminSignedIn } from '@/lib/admin/requireAdminSignedIn';
import { ADMIN_ARTIFACTS_PATH } from '@/lib/artifacts/artifact';
import { listArtifacts } from '@/lib/artifacts/artifactDatabase';

export const metadata = { title: 'Artefakty' };

export default async function AdminArtifactsPage() {
    await requireAdminSignedIn(ADMIN_ARTIFACTS_PATH);
    return <ArtifactAdministration artifacts={await listArtifacts()} />;
}
