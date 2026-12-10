/** @vitest-environment jsdom */

import '@testing-library/jest-dom/vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { readContactSubmissionEvidence } from '@/lib/contacts/contactSubmissionPolicy';
import { AvatarFullTimeInquiry } from './AvatarFullTimeInquiry';

afterEach(() => {
    cleanup();
    vi.unstubAllGlobals();
});

describe('Full-time enquiry', () => {
    it('saves an otherwise blank Czech enquiry in the existing personal contacts without marketing consent', async () => {
        const fetchMock = vi.fn<typeof fetch>().mockResolvedValue(Response.json({ success: true }));
        vi.stubGlobal('fetch', fetchMock);
        render(<AvatarFullTimeInquiry language="cs" />);

        const email = screen.getByLabelText('E-mail');
        const phone = screen.getByLabelText('Telefon (nepovinné)');
        const description = screen.getByLabelText('Popis úkolu (nepovinné)');
        expect(email).toBeRequired();
        expect(phone).not.toBeRequired();
        expect(description).not.toBeRequired();
        for (const field of [email, phone, description]) expect(field).toHaveValue('');
        expect(fetchMock).not.toHaveBeenCalled();

        fireEvent.change(email, { target: { value: 'visitor@example.test' } });
        fireEvent.submit(email.closest('form')!);
        expect(await screen.findByRole('status')).toHaveFocus();
        expect(fetchMock).toHaveBeenCalledTimes(1);
        const [url, options] = fetchMock.mock.calls[0];
        expect(url).toBe('/api/waitlist');
        expect(options?.method).toBe('POST');
        const body = JSON.parse(String(options?.body));
        expect(body).toMatchObject({
            email: 'visitor@example.test',
            phone: '',
            fullname: '',
            placeName: 'PavolPersonalPage-cs',
            userNote: 'Language: cs\nSelected inquiry: agent-full-time',
        });
        if (!body || typeof body !== 'object' || !('placeName' in body) || typeof body.placeName !== 'string') {
            throw new Error('Expected the personal contact submission source');
        }
        expect(readContactSubmissionEvidence(body, body.placeName)).toMatchObject({ purpose: 'request', marketingConsent: false });
    });

    it('keeps entered details after an English enquiry fails and includes the optional fields on retry', async () => {
        const fetchMock = vi.fn<typeof fetch>()
            .mockResolvedValueOnce(Response.json({ error: 'Temporary failure' }, { status: 500 }))
            .mockResolvedValueOnce(Response.json({ success: true }));
        vi.stubGlobal('fetch', fetchMock);
        render(<AvatarFullTimeInquiry language="en" />);

        const email = screen.getByLabelText('Email');
        const phone = screen.getByLabelText('Phone (optional)');
        const description = screen.getByLabelText('Task description (optional)');
        fireEvent.change(email, { target: { value: 'visitor@example.test' } });
        fireEvent.change(phone, { target: { value: '+420 123 456 789' } });
        fireEvent.change(description, { target: { value: 'Review our onboarding docs.' } });
        fireEvent.submit(email.closest('form')!);

        expect(await screen.findByRole('alert')).toBeVisible();
        expect(email).toHaveValue('visitor@example.test');
        expect(phone).toHaveValue('+420 123 456 789');
        expect(description).toHaveValue('Review our onboarding docs.');
        fireEvent.submit(email.closest('form')!);

        expect(await screen.findByRole('status')).toBeVisible();
        expect(fetchMock).toHaveBeenCalledTimes(2);
        expect(JSON.parse(String(fetchMock.mock.calls[1][1]?.body))).toMatchObject({
            phone: '+420 123 456 789',
            placeName: 'PavolPersonalPage-en',
            userNote: 'Language: en\nSelected inquiry: agent-full-time\nMessage:\nReview our onboarding docs.',
        });
    });
});
