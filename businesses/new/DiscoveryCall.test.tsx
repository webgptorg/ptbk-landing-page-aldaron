// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { subscribeToWaitlist } from '@/lib/subscription/subscribeToWaitlist';
import { DiscoveryButton, DiscoveryCall } from './DiscoveryCall';
import { InlineContactForm } from './InlineContactForm';
import { SiteLocaleProvider } from './LocaleProvider';
import { automationCopy } from './automationCopy';
import type { SiteLocale } from './localization';

vi.mock('@/lib/subscription/subscribeToWaitlist', () => ({ subscribeToWaitlist: vi.fn() }));
vi.mock('./typography', () => ({ promptbookHeading: { variable: 'heading' }, promptbookBody: { variable: 'body' } }));

afterEach(() => {
    cleanup();
    vi.resetAllMocks();
});

function setup(locale: SiteLocale) {
    const { heroAction, form } = automationCopy[locale];
    render(
        <SiteLocaleProvider locale={locale}>
            <DiscoveryCall copy={form}>
                <DiscoveryButton className="top" label={heroAction} />
                <DiscoveryButton className="bottom" label={heroAction} />
            </DiscoveryCall>
        </SiteLocaleProvider>,
    );
    const buttons = screen.getAllByRole('button', { name: heroAction });
    expect(screen.queryByRole('dialog')).toBeNull();
    fireEvent.click(buttons[0]);
    return { form, buttons, dialog: within(screen.getByRole('dialog')) };
}

describe('automation discovery call', () => {
    it.each(['cs', 'en'] as const)('keeps one draft, validates and retries with the selected answers in %s', async locale => {
        const { form, buttons, dialog } = setup(locale);
        expect(dialog.getByRole('progressbar').getAttribute('aria-valuenow')).toBe('1');
        fireEvent.click(dialog.getByText(form.options[0].label));
        fireEvent.click(dialog.getByText(form.frequencies[2]));
        fireEvent.click(dialog.getByText(form.back));
        expect(dialog.getByText(form.frequencies[2]).getAttribute('aria-pressed')).toBe('true');
        fireEvent.click(dialog.getByText(form.frequencies[1]));
        expect(dialog.getByPlaceholderText(form.options[0].placeholder)).toBe(dialog.getByLabelText(form.messageLabel));
        const submit = locale === 'cs' ? 'Odeslat' : 'Send';
        fireEvent.click(dialog.getByText(submit));
        expect(dialog.getByRole('alert').textContent).toBe(form.invalidEmail);
        expect(document.activeElement).toBe(dialog.getByLabelText(form.email));
        fireEvent.change(dialog.getByLabelText(form.email), { target: { value: 'test@example.invalid' } });
        fireEvent.change(dialog.getByLabelText(form.messageLabel), { target: { value: '100 orders' } });
        fireEvent.click(dialog.getByLabelText(form.close));
        await waitFor(() => expect(document.activeElement).toBe(buttons[0]));
        fireEvent.click(buttons[1]);
        expect(screen.getByDisplayValue('100 orders')).toBeTruthy();
        expect(subscribeToWaitlist).not.toHaveBeenCalled();
        vi.mocked(subscribeToWaitlist).mockRejectedValueOnce(new Error('offline')).mockResolvedValueOnce(undefined);
        fireEvent.click(screen.getByText(submit));
        expect((await screen.findByRole('alert')).textContent).toBe(form.error);
        fireEvent.click(screen.getByText(submit));
        expect(await screen.findByText(form.successDetails)).toBeTruthy();
        expect(subscribeToWaitlist).toHaveBeenCalledTimes(2);
        const [request] = vi.mocked(subscribeToWaitlist).mock.calls[1];
        expect(request).toMatchObject({ email: 'test@example.invalid', language: locale, placeName: 'new-website-contact' });
        expect(request.note).toContain(form.options[0].label);
        expect(request.note).not.toContain(form.options[0].placeholder);
        expect(request.note).toContain(form.frequencies[1]);
        expect(request.note).toContain('100 orders');
        expect(request.marketingConsent).not.toBe(true);
        fireEvent.keyDown(document, { key: 'Escape' });
        await waitFor(() => expect(document.activeElement).toBe(buttons[1]));
        fireEvent.click(buttons[0]);
        expect(screen.getByText(form.agenda)).toBeTruthy();
        expect(screen.queryByDisplayValue('100 orders')).toBeNull();
    });

    it.each(['cs', 'en'] as const)('offers all five workflows and carries each selection into the contact note in %s', async locale => {
        const { options } = automationCopy[locale].form;
        expect(options).toHaveLength(5);
        expect(new Set(options.map(option => option.label)).size).toBe(5);
        for (const answer of options) {
            const { form, dialog } = setup(locale);
            expect(dialog.getByRole('heading', { name: form.agenda })).toBeTruthy();
            expect(dialog.getByText(form.description)).toBeTruthy();
            fireEvent.click(dialog.getByRole('button', { name: answer.label, exact: true }));
            fireEvent.click(dialog.getByText(form.frequencies[0]));
            expect(dialog.getByPlaceholderText(answer.placeholder)).toBe(dialog.getByLabelText(form.messageLabel));
            fireEvent.change(dialog.getByLabelText(form.email), { target: { value: 'test@example.invalid' } });
            vi.mocked(subscribeToWaitlist).mockResolvedValueOnce(undefined);
            fireEvent.click(dialog.getByRole('button', { name: form.submitLabel }));
            expect(await dialog.findByText(form.successDetails)).toBeTruthy();
            expect(vi.mocked(subscribeToWaitlist).mock.lastCall?.[0].note).toBe(
                [form.noteTopic, form.agenda, answer.label, form.frequency, form.frequencies[0]].join('\n'),
            );
            cleanup();
        }
    });

    it.each(['cs', 'en'] as const)('lets visitors ask for help without inventing a frequency in %s', async locale => {
        const { form, dialog } = setup(locale);
        fireEvent.click(dialog.getByText(form.advice.label));
        expect(dialog.getByText(form.contact)).toBeTruthy();
        expect(dialog.getByRole('progressbar').getAttribute('aria-valuemax')).toBe('2');
        expect(dialog.getByPlaceholderText(form.advice.placeholder)).toBeTruthy();
        fireEvent.change(dialog.getByLabelText(form.email), { target: { value: 'test@example.invalid' } });
        fireEvent.click(dialog.getByText(form.back));
        expect(dialog.getByText(form.agenda)).toBeTruthy();
        fireEvent.click(dialog.getByText(form.options[2].label));
        fireEvent.click(dialog.getByText(form.frequencies[0]));
        expect(dialog.getByPlaceholderText(form.options[2].placeholder)).toBeTruthy();
        fireEvent.click(dialog.getByText(form.back));
        fireEvent.click(dialog.getByText(form.back));
        fireEvent.click(dialog.getByText(form.advice.label));
        expect(dialog.getByDisplayValue('test@example.invalid')).toBeTruthy();
        expect(subscribeToWaitlist).not.toHaveBeenCalled();
        vi.mocked(subscribeToWaitlist).mockResolvedValueOnce(undefined);
        fireEvent.click(dialog.getByText(form.submitLabel));
        expect(await dialog.findByText(form.successDetails)).toBeTruthy();
        const [request] = vi.mocked(subscribeToWaitlist).mock.calls[0];
        expect(request.note).toContain(form.advice.label);
        expect(request.note).not.toContain(form.options[2].label);
        expect(request.note).not.toContain(form.frequency);
        expect(request.note).not.toContain(form.frequencies[0]);
    });

    it.each(['cs', 'en'] as const)('records a standalone message with a distinct lead topic in %s', async locale => {
        const { contact, form } = automationCopy[locale];
        render(<SiteLocaleProvider locale={locale}>
            <InlineContactForm sectionId="discovery" copy={contact} showName={false} />
        </SiteLocaleProvider>);
        const element = screen.getByRole('form');
        expect(screen.getByRole('link', { name: contact.privacyLink }).getAttribute('href')).toBe(`/${locale}/soukromi`);
        const email = element.querySelector('input')!;
        fireEvent.submit(element);
        expect(subscribeToWaitlist).not.toHaveBeenCalled();
        fireEvent.change(email, { target: { value: 'test@example.invalid' } });
        fireEvent.change(screen.getByLabelText(contact.messageLabel), { target: { value: '100 orders' } });
        vi.mocked(subscribeToWaitlist).mockRejectedValueOnce(new Error('offline')).mockResolvedValueOnce(undefined);
        fireEvent.click(screen.getByText(contact.submitLabel));
        expect(await screen.findByRole('alert')).toBeTruthy();
        expect(screen.getByDisplayValue('100 orders')).toBeTruthy();
        fireEvent.submit(element);
        fireEvent.submit(element);
        expect(await screen.findByText(contact.successDetails)).toBeTruthy();
        expect(subscribeToWaitlist).toHaveBeenCalledTimes(2);
        const [request] = vi.mocked(subscribeToWaitlist).mock.calls[1];
        expect(request).toMatchObject({ email: 'test@example.invalid', language: locale, placeName: 'new-website-contact' });
        expect(request.note).toContain(contact.noteTopic);
        expect(request.note).not.toContain(form.noteTopic);
        expect(request.note).toContain('100 orders');
        expect(request.marketingConsent).not.toBe(true);
    });

    it('sends a single request while the email-only contact step is pending', async () => {
        const { form, dialog } = setup('cs');
        fireEvent.click(dialog.getByText(form.options[form.options.length - 1].label));
        fireEvent.click(dialog.getByText(form.frequencies[4]));
        fireEvent.change(dialog.getByLabelText(form.email), { target: { value: 'test@example.invalid' } });
        const element = dialog.getByText(form.submitLabel).closest('form')!;
        vi.mocked(subscribeToWaitlist).mockResolvedValueOnce(undefined);
        fireEvent.submit(element);
        fireEvent.submit(element);
        expect(await screen.findByText(form.successTitle)).toBeTruthy();
        expect(subscribeToWaitlist).toHaveBeenCalledTimes(1);
    });
});

