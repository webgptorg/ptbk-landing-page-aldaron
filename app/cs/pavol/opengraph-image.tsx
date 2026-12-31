import { PAVOL_PAGE_DEFINITIONS } from '@/businesses/pavol/pavolMetadata';
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';

export const alt = PAVOL_PAGE_DEFINITIONS.cs.socialPreviewImageAlt!;
export const contentType = 'image/png';
export const size = { width: 1200, height: 630 };

/** The approved Linen conference-photo card, typeset in Fraunces and Manrope. */
export default async function OpenGraphImage() {
    const png = await readFile(join(process.cwd(), 'public/pavol/brand/social-cs-linen-2026-12.png'));
    return new Response(new Uint8Array(png), { headers: { 'Content-Type': contentType } });
}
