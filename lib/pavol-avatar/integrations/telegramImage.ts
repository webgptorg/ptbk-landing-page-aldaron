import 'server-only';

const MAX_BYTES = 5 * 1024 * 1024;

/** The bot token occurs in both Telegram URLs. Never forward a URL to the model or log a fetch exception. */
export async function telegramImage(token: string, fileId: string, signal: AbortSignal): Promise<string> {
    const options = { signal: AbortSignal.any([signal, AbortSignal.timeout(15000)]), redirect: 'error' as const };
    try {
        const lookup = await fetch(`https://api.telegram.org/bot${token}/getFile`, {
            ...options, method: 'POST', body: new URLSearchParams({ file_id: fileId }),
        });
        if (!lookup.ok) throw new Error();
        const { ok, result } = await lookup.json();
        if (!ok || typeof result?.file_path !== 'string' || result.file_size > MAX_BYTES ||
            !/^(?:photos|stickers|documents)\/[\w-]+\.(?:jpg|jpeg|webp|png)$/i.test(result.file_path)) throw new Error();
        const file = await fetch(`https://api.telegram.org/file/bot${token}/${result.file_path}`, options);
        if (!file.ok || !file.body || Number(file.headers.get('content-length')) > MAX_BYTES) throw new Error();
        const chunks: Buffer[] = [];
        let size = 0;
        const reader = file.body.getReader();
        while (true) {
            const { done, value } = await reader.read();
            if (done) break;
            size += value.byteLength;
            if (size > MAX_BYTES) { await reader.cancel(); throw new Error(); }
            chunks.push(Buffer.from(value));
        }
        const data = Buffer.concat(chunks);
        const raster = data.subarray(0, 3).toString('hex') === 'ffd8ff' ||
            data.subarray(0, 8).toString('hex') === '89504e470d0a1a0a' ||
            (data.toString('latin1', 0, 4) === 'RIFF' && data.toString('latin1', 8, 12) === 'WEBP');
        if (!raster) throw new Error();
        const { default: sharp } = await import('sharp');
        const image = sharp(data, { limitInputPixels: 20000000, failOn: 'error' });
        const metadata = await image.metadata();
        if (!['jpeg', 'webp', 'png'].includes(metadata.format ?? '') || (metadata.pages ?? 1) > 1) throw new Error();
        const bytes = await image.rotate().resize(1600, 1600, { fit: 'inside', withoutEnlargement: true })
            .flatten({ background: 'white' }).jpeg({ quality: 88 }).toBuffer();
        return 'data:image/jpeg;base64,' + bytes.toString('base64');
    } catch { throw new Error('Telegram image unavailable'); }
}
