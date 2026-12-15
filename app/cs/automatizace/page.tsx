import { AutomationLandingPage, automationPreviewMetadata } from '@/businesses/new/AutomationLandingPage';

export const metadata = automationPreviewMetadata('cs');

export default function Page() {
    return <AutomationLandingPage locale="cs" />;
}
