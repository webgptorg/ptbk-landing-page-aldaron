// @vitest-environment jsdom
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { CHAT_BROWSER_ID, getChatBrowserSignal } from './chatBrowserTelemetry';
import { readChatBrowserTelemetry } from './readChatBrowserTelemetry';

beforeEach(() => window.localStorage.clear());

describe('chat-only browser telemetry', () => {
    it('reuses an ID across anonymous chats, never reuses it for the signed-in chat, and rotates when storage is cleared', () => {
        const light = getChatBrowserSignal('anonymous');
        expect(light.id).toMatch(CHAT_BROWSER_ID);
        expect(getChatBrowserSignal('anonymous').id).toBe(light.id);
        expect(getChatBrowserSignal('account').id).toMatch(CHAT_BROWSER_ID);
        expect(getChatBrowserSignal('account').id).not.toBe(light.id);
        window.localStorage.clear();
        expect(getChatBrowserSignal('anonymous').id).not.toBe(light.id);
    });

    it('leaves the chat usable if local storage is unavailable', () => {
        const storage = vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => { throw new Error('Forbidden'); });
        try { expect(getChatBrowserSignal('anonymous').id).toBeUndefined(); }
        finally { storage.mockRestore(); }
    });

    it('retains only coarse allowlisted signals, without an IP, referrer, or raw user agent', () => {
        const id = 'a7aa1210-a734-4d4e-9f35-79bc0eb7c93c';
        const request = new Request('https://www.pavolhejny.com/chat?secret=hidden', { headers: {
            'x-forwarded-for': '192.0.2.1', referer: 'https://other.example/private',
            'user-agent': 'Mozilla/5.0 (Linux; Android 15; DeviceName) Chrome/133.0.0.0 Mobile Safari/537.36',
        } });
        expect(readChatBrowserTelemetry(request, { id, language: 'en-US', viewport: 'narrow', resolution: '123x456', fingerprint: 'never' })).toEqual({
            browserId: id, telemetry: { host: 'pavolhejny.com', browser: 'Chrome', browserMajor: 133, platform: 'Android', device: 'mobile', language: 'en-US', viewport: 'narrow' },
        });
        expect(readChatBrowserTelemetry(new Request('https://preview.example/api'), { id: 'auth-token', language: 'a lot of personal data' })).toEqual({ browserId: null, telemetry: null });
    });
});
