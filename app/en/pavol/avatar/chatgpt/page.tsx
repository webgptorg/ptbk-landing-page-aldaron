import { AvatarChatGPTPage, copy } from '@/businesses/pavol/AvatarChatGPTPage';
import { createPavolAvatarMetadata } from '@/businesses/pavol/pavolAvatarMetadata';

export const metadata = createPavolAvatarMetadata('en', { path: '/avatar/chatgpt', ...copy.en });
export default function Page() { return <AvatarChatGPTPage language="en" />; }
