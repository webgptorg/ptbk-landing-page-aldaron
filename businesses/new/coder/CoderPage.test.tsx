// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { SiteLocaleProvider } from '../LocaleProvider';
import { ENGINE_REPOSITORY } from '../commercialTerms';
import { getCookieConsentTheme } from '@/lib/legal/cookieConsentAppearance';
import { NewSiteShell } from '../NewSiteShell';
import { PROMPTBOOK_BRAND } from '@/lib/promptbook-brand';
import { CoderPage } from './CoderPage';

const { currentPath } = vi.hoisted(() => ({ currentPath: vi.fn(() => '/en/coder') }));
vi.mock('next/navigation', () => ({ usePathname: currentPath, useSearchParams: () => new URLSearchParams() }));
vi.mock('../typography', () => ({
    promptbookHeading: { variable: 'heading' },
    promptbookBody: { variable: 'body' },
}));
vi.mock('../TechnologyIncubation', () => ({ TechnologyIncubation: () => null }));

afterEach(() => {
    cleanup();
    vi.unstubAllGlobals();
});

describe('Promptbook for developers', () => {
    it.each(['cs', 'en'] as const)('matches dark branding and cookie settings to the %s developer page', (locale) => {
        const path = `/${locale}/coder`;
        currentPath.mockReturnValue(path);
        render(
            <NewSiteShell>
                <CoderPage />
            </NewSiteShell>,
        );
        expect(screen.getByAltText('promptbook').getAttribute('src')).toBe(PROMPTBOOK_BRAND.assets.lockupDark);
        expect(document.querySelector('header a[aria-current="page"]')?.getAttribute('href')).toBe(path);
        expect(getCookieConsentTheme(path)).toBe('dark');
        expect(getCookieConsentTheme(`/${locale}/open-source`)).toBe('light');
    });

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
        expect(screen.getByText('HTTP 500 Internal Server Error')).toBeTruthy();
        const files = [
            'tasks/2026-10-27-1945-restore-and-verify-the-ptbk-publishing-workflow.book#L11-L15',
            'scripts/ensure-github-release.mjs#L26-L41',
            'test/github-release.test.mjs#L57-L64',
        ];
        const source = within(
            screen.getByRole('region', {
                name: cs ? 'Oprava v repozitáři Promptbooku' : 'A fix in the Promptbook repository',
            }),
        );
        for (let index = 0; index < files.length; index++) {
            const file = files[index];
            const button = stages.getAllByRole('button')[index];
            fireEvent.click(button);
            expect(button.getAttribute('aria-pressed')).toBe('true');
            const evidence = source.getAllByRole('link').map((link) => link.getAttribute('href'));
            expect(evidence).toContain(`${ENGINE_REPOSITORY}/blob/70b259b22969385bef8374fdc702433e99768cfe/${file}`);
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
