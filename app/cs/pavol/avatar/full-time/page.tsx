import { PavolAvatarFullTimePage, FULL_TIME_ENQUIRY_COPY } from '@/businesses/pavol/PavolAvatarFullTimePage';
import { createPavolAvatarMetadata } from '@/businesses/pavol/pavolAvatarMetadata';
import { AVATAR_FULL_TIME_CONTACT_HREF } from '@/lib/pavol-avatar/presentation';

export const metadata = createPavolAvatarMetadata('cs', { path: AVATAR_FULL_TIME_CONTACT_HREF, ...FULL_TIME_ENQUIRY_COPY.cs });
export default function Page() { return <PavolAvatarFullTimePage language="cs" />; }
