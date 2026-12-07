export const CHAT_BROWSER_ID = /^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/i;
export const CHAT_BROWSER_LANGUAGE = /^[a-z]{2,3}(?:-[a-z0-9]{2,8}){0,3}$/i;
export const CHAT_VIEWPORTS = ['narrow', 'medium', 'wide'] as const;

export type ChatBrowserMode = 'anonymous' | 'account';
export type ChatBrowserSignal = {
    id?: string;
    language?: string;
    viewport?: (typeof CHAT_VIEWPORTS)[number];
};
export type ChatBrowserTelemetry = Omit<ChatBrowserSignal, 'id'> & {
    host?: string;
    browser?: string;
    browserMajor?: number;
    platform?: string;
    device?: 'desktop' | 'mobile' | 'tablet';
};

/** Called on send only. This ID has no authentication or conversation-resume role. */
export function getChatBrowserSignal(mode: ChatBrowserMode): ChatBrowserSignal {
    if (typeof window === 'undefined') return {};
    const signal: ChatBrowserSignal = {};
    try {
        // The authenticated avatar and anonymous widgets deliberately cannot be joined by this ID.
        const key = `pavol-chat:browser:v1:${mode}`;
        const stored = window.localStorage.getItem(key);
        if (stored && CHAT_BROWSER_ID.test(stored)) signal.id = stored.toLowerCase();
        else {
            const id = window.crypto?.randomUUID?.();
            if (id) {
                window.localStorage.setItem(key, id);
                signal.id = id;
            }
        }
    } catch { /* Storage restrictions must not prevent chat. */ }
    const language = window.navigator.language;
    if (language && CHAT_BROWSER_LANGUAGE.test(language)) signal.language = language;
    if (window.innerWidth > 0) signal.viewport = window.innerWidth < 640 ? 'narrow' : window.innerWidth < 1024 ? 'medium' : 'wide';
    return signal;
}
