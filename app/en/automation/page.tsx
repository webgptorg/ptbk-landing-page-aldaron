import { AutomationLandingPage, automationPreviewMetadata } from '@/businesses/new/AutomationLandingPage';

export const metadata = automationPreviewMetadata('en');

export default function Page() {
    return <AutomationLandingPage locale="en" />;
}
