// @vitest-environment jsdom
import { cleanup, fireEvent, render, within } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { automationCopy } from './automationCopy';
import { scenes } from './automationHeadlines';
import { WorkDesk } from './WorkDesk';

afterEach(cleanup);

function show(locale: 'cs' | 'en') {
    const { container } = render(<><h2 id="control-title">{automationCopy[locale].control.title}</h2><WorkDesk locale={locale} /></>);
    const desk = container.querySelector<HTMLElement>('[data-work-desk]')!;
    return { container, desk, rows: within(desk).getAllByRole('button') };
}

describe('homepage work desk', () => {
    it.each(['cs', 'en'] as const)('uses the section heading as its accessible name and starts with a decision in %s', locale => {
        const { desk } = show(locale);
        expect(within(desk.parentElement!).getByRole('group', { name: automationCopy[locale].control.title })).toBe(desk);
        const active = desk.querySelectorAll('[data-active]');
        expect(active).toHaveLength(1);
        const risk = automationCopy[locale].examples.find(example => example.kind === 'risk')!;
        expect(active[0].textContent).toContain(risk.preview);
        expect(active[0].textContent).toContain(risk.review);
    });

    it('opens one example at a time with its own film', () => {
        const { desk, rows } = show('en');
        expect(rows).toHaveLength(6);
        for (const row of rows) {
            fireEvent.click(row);
            expect(rows.filter(item => item.getAttribute('aria-pressed') === 'true')).toEqual([row]);
            const active = desk.querySelectorAll('[data-active]');
            expect(Array.from(active, item => item.id)).toEqual([row.getAttribute('aria-controls')]);
            const link = active[0].querySelector('a[href="#examples"]')!;
            const scene = scenes.find(item => item.film === link.getAttribute('data-film'))!;
            const example = automationCopy.en.examples.find(item => item.kind === scene.kind)!;
            expect(row.textContent).toContain(example.title);
            expect(link.textContent).toContain(`0:${scene.seconds}`);
        }
    });

    it.each(['cs', 'en'] as const)('asks for a step only where work is waiting in %s', locale => {
        const { desk } = show(locale);
        const { reviewLabel } = automationCopy[locale];
        const labels = Array.from(desk.querySelectorAll('strong'), label => label.textContent);
        expect(labels.map(label => label === reviewLabel)).toEqual([true, true, false, false, false, false]);
    });

    it('marks only the work that waits for a person with the orange rays', () => {
        const { container } = show('cs');
        const withRays = Array.from(container.querySelectorAll('symbol'))
            .filter(symbol => symbol.querySelector('.rays')).map(symbol => symbol.id);
        expect(withRays).toEqual(['desk-object-09', 'desk-object-15']);
        expect(container.querySelectorAll('symbol')).toHaveLength(6);
    });

    it('keeps every drawing reference inside its own prefixed set', () => {
        const { container } = show('cs');
        const ids = Array.from(container.querySelectorAll('[id]'), element => element.id);
        expect(new Set(ids).size).toBe(ids.length);
        const references = Array.from(container.innerHTML.matchAll(/url\(#([^)]+)\)|href="#(desk-[^"]+)"/g), match => match[1] ?? match[2]);
        expect(references.length).toBeGreaterThan(20);
        for (const reference of references) expect(ids).toContain(reference);
    });
});
