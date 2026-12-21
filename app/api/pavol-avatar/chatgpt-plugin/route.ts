import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { Uint8ArrayReader, Uint8ArrayWriter, ZipWriter } from '@zip.js/zip.js';

// Generated at build time. Never include a directory recursively: only public
// plugin files, no deployment settings, user data or reviewer credentials.
export const dynamic = 'force-static';
export const runtime = 'nodejs';

export async function GET() {
    const src = join(process.cwd(), 'plugins/pavol-hejny-ai');
    const manifest = await readFile(join(src, 'plugin.json'));
    const { version, name } = JSON.parse(manifest.toString('utf8'));
    if (name !== 'pavol-hejny-ai' || !/^\d+\.\d+\.\d+$/.test(version)) throw new Error('Invalid plugin identity');
    const mcp = await readFile(join(src, 'mcp.json'));
    const server = JSON.parse(mcp.toString('utf8')).mcpServers['pavol-avatar'];
    if (server.headers || server.extensions['com.openai'].auth.type !== 'mixed') throw new Error('Unexpected MCP config');
    const files = [
        ['README.md', await readFile(join(src, 'README.md'))],
        ['assets/pavol-hejny.png', await readFile(join(process.cwd(), 'public/people/pavol-hejny-transparent-square.png'))],
        ['mcp.json', mcp],
        ['plugin.json', manifest],
        ['skills/consult-pavol/SKILL.md', await readFile(join(src, 'skills/consult-pavol/SKILL.md'))],
    ] as const;
    const zip = new ZipWriter(new Uint8ArrayWriter(), { useWebWorkers: false });
    for (const [path, bytes] of files) {
        await zip.add(path, new Uint8ArrayReader(bytes), {
            level: 0, lastModDate: new Date(2026, 0, 1), extendedTimestamp: false,
        });
    }
    const data = await zip.close();
    return new Response(new Uint8Array(data), { headers: {
        'Content-Type': 'application/zip',
        'Content-Disposition': `attachment; filename="pavol-hejny-ai-${version}.zip"`,
        'X-Content-Type-Options': 'nosniff',
        'X-Robots-Tag': 'noindex',
    } });
}
