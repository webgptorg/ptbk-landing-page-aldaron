import { AvatarChatGPTPage, copy } from '@/businesses/pavol/AvatarChatGPTPage';
import { createPavolAvatarMetadata } from '@/businesses/pavol/pavolAvatarMetadata';

export const metadata = createPavolAvatarMetadata('cs', { path: '/avatar/chatgpt', ...copy.cs });
export default function Page() { return <AvatarChatGPTPage language="cs" />; }
