// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { SiteLocaleProvider } from '../LocaleProvider';
import { ENGINE_REPOSITORY } from '../commercialTerms';
import { CoderPage } from './CoderPage';

vi.mock('next/navigation', () => ({ usePathname: () => '/en/coder' }));

afterEach(() => {
    cleanup();
    vi.unstubAllGlobals();
});

describe('Promptbook for developers', () => {
    it.each(['cs', 'en'] as const)('uses the %s installation path and source for each stage of the fix', (locale) => {
        render(
            <SiteLocaleProvider locale={locale}>
                <CoderPage />
            </SiteLocaleProvider>,
        );
        const cs = locale === 'cs';
        const start = screen.getByRole('link', { name: cs ? 'Začít v repozitáři' : 'Start in your repo' });
        expect(start.getAttribute('href')).toBe('#start');
        expect(document.getElementById('start')).toBeTruthy();
        expect(document.querySelector(`a[href="/${locale}/open-source"]`)).toBeTruthy();
        expect(document.querySelector('a[href*="coder.ptbk.io"]')).toBeNull();

        const stages = within(screen.getByRole('group', { name: cs ? 'Fáze opravy' : 'Stages of the fix' }));
        const files = ['specification-audit', 'src/engine/harnesses.ts', 'test/harness-refresh.test.mjs'];
        for (let index = 0; index < files.length; index++) {
            const file = files[index];
            const button = stages.getAllByRole('button')[index];
            fireEvent.click(button);
            expect(button.getAttribute('aria-pressed')).toBe('true');
            const source = screen.getByRole('link', { name: new RegExp(file) }).getAttribute('href');
            expect(source).toContain(`${ENGINE_REPOSITORY}/blob/`);
            expect(source).toContain(index === 0 ? 'e9c4ae7' : 'd54340f');
        }
    });

    it.each(['cs', 'en'] as const)('copies only the commands or the currently selected %s brief', async (locale) => {
        const writeText = vi.fn().mockResolvedValue(undefined);
        vi.stubGlobal('navigator', { clipboard: { writeText } });
        render(
            <SiteLocaleProvider locale={locale}>
                <CoderPage />
            </SiteLocaleProvider>,
        );
        const cs = locale === 'cs';
        const commands = screen.getByRole('button', { name: cs ? 'Kopírovat příkazy' : 'Copy commands' });
        fireEvent.click(commands);
        const copied = cs ? 'Zkopírováno' : 'Copied';
        await waitFor(() => expect(commands.textContent).toBe(copied));
        expect(writeText).toHaveBeenLastCalledWith('npm install --global ptbk\nptbk init');
        const choices = screen.getByRole('group', { name: cs ? 'První zadání' : 'First brief' });
        for (const option of within(choices).getAllByRole('button')) {
            fireEvent.click(option);
            const brief = document.querySelector('p[aria-live="polite"]')!.textContent;
            expect(brief).toContain(cs ? 'Nic nepublikuj' : 'Do not publish');
            const copyBrief = screen.getByRole('button', { name: cs ? 'Kopírovat zadání' : 'Copy brief' });
            fireEvent.click(copyBrief);
            await waitFor(() => expect(copyBrief.textContent).toBe(copied));
            expect(writeText).toHaveBeenLastCalledWith(brief);
        }
        expect(new Set(writeText.mock.calls.map(([text]) => text)).size).toBe(4);
    });
});
