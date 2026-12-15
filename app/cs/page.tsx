import { HOMEPAGE_METADATA } from '@/businesses/homepage/homepageMetadata';
import { AutomationLandingPage } from '@/businesses/new/AutomationLandingPage';

export const metadata = HOMEPAGE_METADATA.cs;

export default function Page() {
    return <AutomationLandingPage locale="cs" />;
}
