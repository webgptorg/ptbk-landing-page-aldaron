import { createAiTaKrajtaIconSvg } from '@/businesses/ai-ta-krajta/aiTaKrajtaIcon';
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import sharp from 'sharp';

export const dynamic = 'force-static';
export const dynamicParams = false;

export function generateStaticParams() {
    return ['promptbook', 'podcast', 'personal'].map((brand) => ({ brand }));
}

async function readBrandArtwork(brand: string): Promise<Buffer | undefined> {
    switch (brand) {
        case 'promptbook':
            return readFile(join(process.cwd(), 'public/brand/promptbook-symbol-blue.svg'));
        case 'podcast':
            return Buffer.from(createAiTaKrajtaIconSvg('rounded'));
        case 'personal':
            return readFile(join(process.cwd(), 'public/logo/pavol-hejny-ph.svg'));
    }
    return undefined;
}

/** Produces the actual ICO format used at /favicon.ico, with a transparent 48 px PNG in its single entry. */
export async function GET(_request: Request, { params }: { params: Promise<{ brand: string }> }): Promise<Response> {
    const artwork = await readBrandArtwork((await params).brand);
    if (!artwork) return new Response(null, { status: 404 });

    const size = 48;
    const png = await sharp(artwork).resize(size, size).png().toBuffer();
    const directory = Buffer.alloc(22);
    directory.writeUInt16LE(1, 2); // ICO format
    directory.writeUInt16LE(1, 4); // One image directory entry
    directory[6] = size;
    directory[7] = size;
    directory.writeUInt16LE(1, 10); // One color plane
    directory.writeUInt16LE(32, 12); // RGBA
    directory.writeUInt32LE(png.length, 14);
    directory.writeUInt32LE(directory.length, 18);

    return new Response(new Uint8Array(Buffer.concat([directory, png])), {
        headers: { 'Content-Type': 'image/vnd.microsoft.icon' },
    });
}
