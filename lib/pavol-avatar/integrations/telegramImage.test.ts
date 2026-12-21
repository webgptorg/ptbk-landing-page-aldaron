import { afterEach, expect, it, vi } from 'vitest';
vi.mock('server-only', () => ({}));
import { telegramImage } from './telegramImage';

afterEach(() => vi.unstubAllGlobals());
it.each(['../secrets.jpg', 'https://example.org/a.jpg', 'photos/image.svg', 'photos/a.jpg?key=1'])('rejects unexpected file paths %s', async path => {
    vi.stubGlobal('fetch', vi.fn(async () => Response.json({ ok: true, result: { file_path: path } })));
    await expect(telegramImage('private', 'file', new AbortController().signal)).rejects.toThrow('Telegram image unavailable');
    expect(fetch).toHaveBeenCalledTimes(1);
});

it('limits oversized downloads and hides errors containing private URLs', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValueOnce(Response.json({ ok: true,
        result: { file_path: 'photos/p.jpg', file_size: 6000000 } })).mockRejectedValue(new Error('private')));
    await expect(telegramImage('private', 'file', new AbortController().signal)).rejects.toThrow('Telegram image unavailable');
    expect(fetch).toHaveBeenCalledTimes(1);
    await expect(telegramImage('private', 'file', new AbortController().signal)).rejects.toThrow('Telegram image unavailable');
});
