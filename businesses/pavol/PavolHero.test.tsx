/** @vitest-environment jsdom */

import '@testing-library/jest-dom/vitest';
import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import { PavolHero } from './PavolHero';
import { PAVOL_PAGE_CONTENT } from './pavolContent';

vi.mock('@/components/people/PavolPortrait', () => ({ PavolPortrait: () => null }));
afterEach(cleanup);

it.each([
    ['cs', '16+ let vývoje · 4+ roky s AI v praxi'],
    ['en', '16+ years building software · 4+ years applying AI'],
] as const)('shows both experience figures on the %s homepage', (language, experience) => {
    render(<PavolHero content={PAVOL_PAGE_CONTENT[language].hero} />);
    expect(screen.getByText(experience)).toBeVisible();
});
