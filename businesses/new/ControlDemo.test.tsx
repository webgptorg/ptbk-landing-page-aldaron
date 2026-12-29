// @vitest-environment jsdom
import { cleanup, fireEvent, render } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { ControlDemo, getStepStatuses } from './ControlDemo';

afterEach(cleanup);

const statuses = () => Array.from(document.querySelectorAll('li'), step => step.getAttribute('data-status'));
const setMode = (step: number, mode: 'auto' | 'ask') =>
    fireEvent.click(document.querySelectorAll('li')[step].querySelector(`input[value="${mode}"]`)!);
const button = () => document.querySelector('button')!;

describe('homepage approval rules', () => {
    it('never runs a step behind an undecided one', () => {
        expect(getStepStatuses(['auto', 'ask', 'auto'], [false, false, false])).toEqual(['done', 'waiting', 'queued']);
        expect(getStepStatuses(['ask', 'ask', 'auto'], [true, false, false])).toEqual(['done', 'waiting', 'queued']);
        expect(getStepStatuses(['ask', 'ask', 'ask'], [true, true, true])).toEqual(['done', 'done', 'done']);
    });

    it.each(['cs', 'en'] as const)('stops, continues after approval and asks again when the rule returns (%s)', locale => {
        render(<ControlDemo locale={locale} />);
        expect(statuses()).toEqual(['done', 'done', 'waiting']);
        setMode(0, 'ask');
        expect(statuses()).toEqual(['waiting', 'queued', 'queued']);
        const approve = button();
        fireEvent.click(approve);
        expect(statuses()).toEqual(['done', 'done', 'waiting']);
        fireEvent.click(approve);
        expect(statuses()).toEqual(['done', 'done', 'done']);
        expect(document.querySelector('[role="status"]')?.textContent).toMatch(locale === 'cs' ? /kompletní/ : /complete/);
        // The same button remains, so keyboard focus is not lost on completion.
        expect(button()).toBe(approve);
        expect(approve.getAttribute('aria-disabled')).toBe('true');
        setMode(2, 'auto');
        setMode(2, 'ask');
        expect(statuses()).toEqual(['done', 'done', 'waiting']);
    });

    it('names every rule by its step', () => {
        render(<ControlDemo locale="en" />);
        for (const group of Array.from(document.querySelectorAll('[role="radiogroup"]'))) {
            expect(document.getElementById(group.getAttribute('aria-labelledby')!)?.textContent).toBeTruthy();
            expect(group.querySelectorAll('input:checked')).toHaveLength(1);
        }
    });
});
