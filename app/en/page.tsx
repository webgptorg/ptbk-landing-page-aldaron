import { HOMEPAGE_METADATA } from '@/businesses/homepage/homepageMetadata';
import { AutomationLandingPage } from '@/businesses/new/AutomationLandingPage';
import { loadHomepageWorkshops } from '@/businesses/new/homepageWorkshops';

export const metadata = HOMEPAGE_METADATA.en;

export default async function Page() {
    return <AutomationLandingPage locale="en" workshops={await loadHomepageWorkshops()} />;
}
