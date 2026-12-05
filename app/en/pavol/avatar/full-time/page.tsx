import { PavolAvatarFullTimePage, FULL_TIME_ENQUIRY_COPY } from '@/businesses/pavol/PavolAvatarFullTimePage';
import { createPavolAvatarMetadata } from '@/businesses/pavol/pavolAvatarMetadata';
import { AVATAR_FULL_TIME_CONTACT_HREF } from '@/lib/pavol-avatar/presentation';

export const metadata = createPavolAvatarMetadata('en', { path: AVATAR_FULL_TIME_CONTACT_HREF, ...FULL_TIME_ENQUIRY_COPY.en });
export default function Page() { return <PavolAvatarFullTimePage language="en" />; }
