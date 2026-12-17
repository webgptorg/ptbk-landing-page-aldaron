import { createPavolSecretsMetadata, PavolSecretsPage } from '@/businesses/pavol/secrets/PavolSecretsPage';

export const dynamic = 'force-dynamic';
export const metadata = createPavolSecretsMetadata('cs');
export default function Page() { return <PavolSecretsPage language="cs" />; }
