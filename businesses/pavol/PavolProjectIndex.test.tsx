/** @vitest-environment jsdom */
import { existsSync } from 'node:fs';
import path from 'node:path';
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import '@testing-library/jest-dom/vitest';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { ComponentProps } from 'react';
import { isSharedDeploymentAssetPath } from '@/lib/domains/publicDomainRouting';
import { PavolProjectIndex } from './PavolProjectIndex';
import { PavolProjectsSection } from './PavolProjectsSection';

vi.mock('next/image', () => ({
    default: ({ priority = false, ...props }: ComponentProps<'img'> & { priority?: boolean }) => (
        <img {...props} data-priority={priority} />
    ),
}));
vi.mock('@/businesses/articles/ArticleRssLink', () => ({ ArticleRssLink: () => null }));

afterEach(cleanup);

describe('personal project page', () => {
    it.each([
        { language: 'cs', earlier: 'Dřívější projekty', catalogue: 'Všechny projekty', search: 'Hledat projekt', details: 'Moje role a výsledek' },
        { language: 'en', earlier: 'Earlier projects', catalogue: 'All projects', search: 'Search projects', details: 'My role and the outcome' },
    ] as const)('shows current work separately from earlier projects in $language', ({ language, earlier, catalogue, search, details }) => {
        render(<PavolProjectIndex language={language} />);

        const spotlight = screen.getByRole('region', { name: 'Promptbook' });
        expect(within(spotlight).getByRole('heading', { level: 2, name: 'Promptbook' })).toBeVisible();
        expect(within(spotlight).queryByText('H-edu')).not.toBeInTheDocument();
        expect(within(spotlight).getByText(details).closest('details')).not.toHaveAttribute('open');

        const history = screen.getByRole('region', { name: earlier });
        expect(within(history).getByRole('heading', { level: 3, name: 'Collboard' })).toBeVisible();
        expect(within(history).getByRole('heading', { level: 3, name: 'H-edu' })).toBeVisible();
        expect(within(history).getByRole('link', { name: 'AI Supervize' })).toBeVisible();

        const previews = Array.from(document.querySelectorAll<HTMLAnchorElement>('main figure a'));
        expect(previews).toHaveLength(3);
        for (const preview of previews) {
            const image = within(preview).getByRole('img');
            const src = preview.getAttribute('href')!;
            expect(image).toHaveAttribute('alt', expect.stringMatching(/\S/));
            expect(image).toHaveAttribute('src', src);
            expect(existsSync(path.join(process.cwd(), 'public', src))).toBe(true);
            expect(isSharedDeploymentAssetPath(src)).toBe(true);
        }

        const directory = screen.getByRole('region', { name: catalogue });
        expect(directory).toHaveAttribute('id', 'project-catalog');
        expect(document.querySelector('main a[href="#project-catalog"]')).toBeVisible();
        fireEvent.change(within(directory).getByRole('searchbox', { name: search }), { target: { value: 'collboard' } });
        expect(within(directory).getByRole('heading', { name: 'Collboard' })).toBeVisible();
        expect(within(directory).queryByRole('heading', { name: 'H-edu' })).not.toBeInTheDocument();
    });

    it.each([
        { language: 'cs', title: 'Projekty', more: 'Více', moreLabel: 'Více projektů' },
        { language: 'en', title: 'Projects', more: 'More', moreLabel: 'More projects' },
    ] as const)('shows a compact homepage logo strip in $language', ({ language, title, more, moreLabel }) => {
        render(<PavolProjectsSection language={language} />);
        const strip = screen.getByRole('region', { name: title });
        expect(strip).toHaveAttribute('id', 'projects');

        const content = within(strip);
        expect(content.queryByRole('article')).not.toBeInTheDocument();
        expect(content.queryByRole('heading')).not.toBeInTheDocument();
        expect(content.getAllByRole('link')).toHaveLength(1);
        const link = content.getByRole('link', { name: moreLabel });
        expect(link).toHaveTextContent(more);
        expect(link).toHaveAttribute('href', '/projects');

        const marks = content.getAllByRole('listitem');
        expect(marks.map(mark => mark.textContent)).toEqual(['Promptbook', 'Collboard', 'H-edu']);
        for (const mark of marks) {
            const image = mark.querySelector('img');
            expect(image).toHaveAttribute('alt', '');
            const src = image?.getAttribute('src') ?? '';
            expect(isSharedDeploymentAssetPath(src)).toBe(true);
        }
    });
});
