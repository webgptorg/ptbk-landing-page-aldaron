import { PavolAvatarContextPage, WORKING_CONTEXT_COPY } from '@/businesses/pavol/PavolAvatarContextPage';
import { createPavolAvatarMetadata } from '@/businesses/pavol/pavolAvatarMetadata';
import { AVATAR_WORKING_CONTEXT_HREF } from '@/lib/pavol-avatar/presentation';

const { title, description } = WORKING_CONTEXT_COPY.en;
export const metadata = createPavolAvatarMetadata('en', { path: AVATAR_WORKING_CONTEXT_HREF, title, description });
export default function Page() { return <PavolAvatarContextPage language="en" />; }
