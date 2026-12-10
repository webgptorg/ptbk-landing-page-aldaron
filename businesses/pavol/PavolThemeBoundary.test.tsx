/** @vitest-environment jsdom */

import '@testing-library/jest-dom/vitest';
import { getPublicDomainRouteByHostname } from '@/lib/domains/publicDomainRouting';
import { createPublicDomainNotFoundHtml } from '@/lib/domains/publicDomainNotFound';
import { render, screen } from '@testing-library/react';
import { expect, it } from 'vitest';
import { PavolThemeBoundary } from './PavolThemeBoundary';
import { PAVOL_COLORS } from './layout';

it('provides the selected palette to the personal route content rather than the document at large', () => {
    render(<PavolThemeBoundary><main>Personal page</main></PavolThemeBoundary>);
    const theme = screen.getByRole('main').closest<HTMLElement>('.pavol-theme')!;
    expect(theme.style.getPropertyValue('--pavol-paper')).toBe(PAVOL_COLORS.PAPER);
    expect(theme.style.getPropertyValue('--pavol-accent')).toBe(PAVOL_COLORS.ACCENT);
    expect(theme.style.getPropertyValue('--pavol-highlight')).toBe('#69dce3');
    expect(document.body.style.getPropertyValue('--pavol-paper')).toBe('');
});

it.each(['pavolhejny.cz', 'pavolhejny.com'])('matches the personal 404 for %s to the theme', (host) => {
    const html = createPublicDomainNotFoundHtml(getPublicDomainRouteByHostname(host)!);
    expect(html).toContain(`--surface: ${PAVOL_COLORS.PAPER}; --ink: ${PAVOL_COLORS.INK}`);
    expect(html).toContain('/logo/pavol-hejny-ph.svg');
});

it('keeps the other branded 404 on its own palette and logo', () => {
    const html = createPublicDomainNotFoundHtml(getPublicDomainRouteByHostname('ai-ta-krajta.cz')!);
    expect(html).toContain('body class="podcast"');
    expect(html).not.toContain(PAVOL_COLORS.PAPER);
    expect(html).not.toContain('/logo/pavol-hejny-ph.svg');
});
