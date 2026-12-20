import { getAvatarOrigin } from '@/lib/pavol-avatar/config';

export function isChatGPTOrigin(request: Request) {
    // The shared routing helper strips www. Check the original host too so
    // only the registered OAuth resource can accept ChatGPT credentials.
    const host = request.headers.get('x-forwarded-host')?.split(',')[0] ??
        request.headers.get('host') ?? new URL(request.url).host;
    return getAvatarOrigin(request) === 'https://pavolhejny.com' &&
        host.trim().toLowerCase().replace(/:443$/, '') === 'www.pavolhejny.com';
}
