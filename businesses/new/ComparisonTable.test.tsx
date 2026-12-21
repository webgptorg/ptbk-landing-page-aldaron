// @vitest-environment jsdom
import { afterEach, describe, expect, it } from 'vitest';
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { ComparisonTable } from './ComparisonTable';
import { SiteLocaleProvider } from './LocaleProvider';
import { FEATURED_COMPARISONS, SHEET_COMPARISONS, SHEET_PROMPTBOOK, SHEET_STATUS_LABELS } from './sheetComparisonData';

afterEach(cleanup);

describe('sheet comparison controls', () => {
    it.each(['cs', 'en'] as const)('adds one tool or expands all in %s without changing reviewed values', locale => {
        const cs = locale === 'cs';
        const { container } = render(<SiteLocaleProvider locale={locale}><ComparisonTable /></SiteLocaleProvider>);
        const table = screen.getByRole('table');
        const headers = () => within(table).getAllByRole('columnheader');
        expect(headers()).toHaveLength(FEATURED_COMPARISONS.length + 2);
        const selector = screen.getByRole('combobox');
        fireEvent.change(selector, { target: { value: 'chatgpt' } });
        expect(headers()).toHaveLength(FEATURED_COMPARISONS.length + 3);
        expect(within(table).getByRole('link', {name:'ChatGPT',exact:true})).toBeTruthy();
        fireEvent.click(screen.getByRole('button', { name: cs ? 'Všech 65 alternativ' : 'All 65 alternatives' }));
        expect(headers()).toHaveLength(SHEET_COMPARISONS.length + 2);
        const priceRow = screen.getByRole('row', {name: new RegExp(cs ? '^Příklad ceny licence' : '^Example licence price')});
        expect(priceRow.querySelector('td')?.textContent).toBe(SHEET_PROMPTBOOK.price[locale]);
        expect(container.querySelectorAll('[data-status="unknown"]').length).toBeGreaterThan(0);
        expect(container.querySelector('[data-status="unknown"]')?.textContent).toContain(SHEET_STATUS_LABELS.unknown[locale]);
        fireEvent.click(screen.getByRole('button', { name: cs ? 'Méně nástrojů' : 'Fewer tools' }));
        expect(headers()).toHaveLength(FEATURED_COMPARISONS.length + 3);
    });
});
