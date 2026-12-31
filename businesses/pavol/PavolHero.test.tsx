/** @vitest-environment jsdom */

import '@testing-library/jest-dom/vitest';
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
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

it.each(['cs', 'en'] as const)('uses the selected portrait while preserving the %s hero actions', (language) => {
    const content = PAVOL_PAGE_CONTENT[language].hero;
    const onPrimaryAction = vi.fn();
    render(<PavolHero content={content} onPrimaryAction={onPrimaryAction} />);

    const hero = screen.getByRole('region', { name: content.title });
    expect(hero).toHaveAttribute('data-pavol-hero-treatment', 'lined-linen-drop');
    expect(within(hero).queryByText(/AI agenti a vývoj softwaru|AI agents and software development/i)).not.toBeInTheDocument();

    const figure = hero.querySelector<HTMLElement>('.pavol-drop')!;
    const clip = figure.querySelector('clipPath')!;
    expect(clip).toHaveAttribute('clipPathUnits', 'objectBoundingBox');
    expect(figure.style.getPropertyValue('--pavol-drop-mask')).toBe('url("#' + clip.id + '")');
    expect(figure.querySelector('.pavol-drop-cast')).toHaveAttribute('aria-hidden', 'true');
    expect(figure.querySelector('.pavol-drop-face')).toBeInTheDocument();
    expect(hero.querySelector('.pavol-hero-claim-accent')).toHaveTextContent(content.introduction.split('\n')[1]!);

    const contact = within(hero).getByRole('link', { name: content.primaryAction });
    expect(contact).toHaveAttribute('href', '#contact');
    fireEvent.click(contact);
    expect(onPrimaryAction).toHaveBeenCalledOnce();
    expect(within(hero).getByRole('link', { name: content.avatarAction })).toHaveAttribute('href', '/avatar');
    expect(within(hero).getByRole('link', { name: content.secondaryAction })).toHaveAttribute('href', '#projects');
});
