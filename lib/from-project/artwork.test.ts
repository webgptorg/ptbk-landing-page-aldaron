import { describe, expect, it } from 'vitest';
import { fallbackIcon, isProjectHomepage, stylesheetUrl } from './artwork';

describe('Project preview fallback', () => {
    it('captures localized homepages without exposing arbitrary paths or forwarding stylesheet parameters', () => {
        for (const path of ['/', '/cs', '/en/']) expect(isProjectHomepage(path)).toBe(true);
        for (const path of ['/en/room', '/abc123', '/cs/from-project']) expect(isProjectHomepage(path)).toBe(false);
        const site = 'https://www.ptbk.io/en';
        const css = 'https://www.ptbk.io/_next/static/css/main.css';
        expect(stylesheetUrl(css+'?dpl=private', site)).toBe(css);
        expect(stylesheetUrl('https://cdn.example/theme.css?key=private',site)).toBeNull();
        expect(stylesheetUrl('https://www.ptbk.io/room?key=private',site)).toBeNull();
    });
    it('rasterizes a geometric SVG without exposing its source', async () => {
        const image = await fallbackIcon(Buffer.from('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><circle cx="12" cy="12" r="10" fill="#abc"/></svg>'), 'image/svg+xml');
        expect(image).toMatch(/^data:image\/png;base64,/);
    });
    it('rejects active content, external references and oversized icons', async () => {
        for (const extra of ['<script/>', '<style/>', '<image href="https://example.com/image"/>',
            '<path fill="url(https://example.com)"/>', '<rect onload="bad()"/>', '<g>'+ ' '.repeat(100000) +'</g>']) {
            const svg = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24">'+extra+'</svg>';
            expect(await fallbackIcon(Buffer.from(svg),'image/svg+xml')).toBeUndefined();
        }
    });
});
