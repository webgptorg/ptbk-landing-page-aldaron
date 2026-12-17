// @vitest-environment jsdom
import '@testing-library/jest-dom/vitest';
import { webcrypto } from 'node:crypto';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeAll, expect, it, vi } from 'vitest';
import { generateRecipientKey, decryptSecretEnvelope, requestEnvelopeContext, type GeneratedRecipientKey } from '@/lib/secrets/secretCrypto';
import { PavolSecretForm } from './PavolSecretForm';

let key: GeneratedRecipientKey;
const requestId = '44444444-4444-4444-8444-444444444444';
const token = 'B'.repeat(43);
beforeAll(async () => {
    if (!globalThis.crypto?.subtle) vi.stubGlobal('crypto', webcrypto);
    key = await generateRecipientKey('fictional passphrase 1', { iterations: 100_000 });
});
afterEach(() => { cleanup(); vi.unstubAllGlobals(); window.history.replaceState(null, '', '/'); });

it('takes the request capability from the fragment, removes it from the address bar and sends only ciphertext', async () => {
    window.history.replaceState(null, '', `/secrets#request=${token}`);
    const publicKey = { id: key.id, publicKey: key.publicKey, fingerprint: key.fingerprint };
    const bodies: string[] = [];
    let attempt = 0;
    vi.stubGlobal('fetch', vi.fn(async (url: string, init?: RequestInit) => {
        if (init?.body) bodies.push(String(init.body));
        if (url === '/api/secrets/request') return Response.json({ state: 'pending', key: publicKey, request: { id: requestId, title: 'Fictional access', instructions: 'Paste the test key', expiresAt: '2030-01-01T00:00:00Z' } });
        // The first submission loses its response; the retry must resend the same ciphertext and submission ID.
        if (attempt++ === 0) throw new TypeError('network');
        return Response.json({ state: 'received' });
    }));
    render(<PavolSecretForm language="cs" />);
    expect(await screen.findByText('Fictional access')).toBeInTheDocument();
    expect(window.location.hash).toBe('');
    expect(window.location.href).not.toContain(token);
    expect(vi.mocked(fetch).mock.calls[0][0]).toBe('/api/secrets/request');

    fireEvent.change(screen.getByLabelText('Tajemství'), { target: { value: 'FAKE-SECRET-VALUE' } });
    fireEvent.click(screen.getByRole('button', { name: 'Zašifrovat a odeslat' }));
    expect(await screen.findByRole('alert')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Zkusit odeslat znovu' }));
    await waitFor(() => expect(screen.getByRole('status')).toHaveTextContent('Tajemství je bezpečně uložené'));

    const [first, second] = bodies.slice(1);
    expect(second).toBe(first);
    expect(bodies.join('')).not.toContain('FAKE-SECRET-VALUE');
    const sent = JSON.parse(first) as { envelope: Parameters<typeof decryptSecretEnvelope>[0] };
    expect(sent).toMatchObject({ kind: 'request', token });
    expect(await decryptSecretEnvelope(sent.envelope, key.privateKey, requestEnvelopeContext(requestId))).toEqual({ secret: 'FAKE-SECRET-VALUE' });
    expect(window.localStorage.length + window.sessionStorage.length).toBe(0);
}, 30_000);

it('refuses a public key whose fingerprint does not match what it claims', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => Response.json({ key: { id: key.id, publicKey: key.publicKey, fingerprint: 'f'.repeat(64) } })));
    render(<PavolSecretForm language="en" />);
    expect(await screen.findByText(/^Sending failed/)).toBeInTheDocument();
    expect(screen.queryByLabelText('Secret')).not.toBeInTheDocument();
});
