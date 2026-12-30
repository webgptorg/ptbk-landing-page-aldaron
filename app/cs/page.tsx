import { HOMEPAGE_METADATA } from '@/businesses/homepage/homepageMetadata';
import { AutomationLandingPage } from '@/businesses/new/AutomationLandingPage';
import { loadHomepageWorkshops } from '@/businesses/new/homepageWorkshops';

export const metadata = HOMEPAGE_METADATA.cs;

export default async function Page() {
    return <AutomationLandingPage locale="cs" workshops={await loadHomepageWorkshops()} />;
}
