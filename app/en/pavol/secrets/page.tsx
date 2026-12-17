import { createPavolSecretsMetadata, PavolSecretsPage } from '@/businesses/pavol/secrets/PavolSecretsPage';

export const dynamic = 'force-dynamic';
export const metadata = createPavolSecretsMetadata('en');
export default function Page() { return <PavolSecretsPage language="en" />; }
