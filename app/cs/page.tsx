import { HOMEPAGE_METADATA } from '@/businesses/homepage/homepageMetadata';
import { AutomationLandingPage } from '@/businesses/new/AutomationLandingPage';
import { loadHomepageWorkshops } from '@/businesses/new/homepageWorkshops';
import { readFirstSearchParameter, type SearchParameterValue } from '@/lib/api/readFirstSearchParameter';

export const metadata = HOMEPAGE_METADATA.cs;

export default async function Page({ searchParams }: { searchParams: Promise<{ scene?: SearchParameterValue }> }) {
    const [{ scene }, workshops] = await Promise.all([searchParams, loadHomepageWorkshops()]);
    return <AutomationLandingPage locale="cs" workshops={workshops} initialFilm={readFirstSearchParameter(scene) ?? undefined} />;
}
