import { randomUUID } from 'node:crypto';
import { NextRequest } from 'next/server';
import { beforeEach, describe, expect, it, vi } from 'vitest';
vi.mock('server-only', () => ({}));
const mocks = vi.hoisted(() => ({ limit: vi.fn(), read: vi.fn(), key: vi.fn(), submit: vi.fn(), identity: vi.fn() }));
vi.mock('./secretDatabase', async (load) => ({
    ...(await load<typeof import('./secretDatabase')>()),
    hitSecretRateLimit: mocks.limit, readPublicRequest: mocks.read, readActiveRecipientKey: mocks.key, submitSecret: mocks.submit,
}));
vi.mock('@/lib/admin/adminIdentity', () => ({ getAdminIdentityForSession: mocks.identity }));
import { encryptSecretForRecipient, generateRecipientKey, requestEnvelopeContext } from './secretCrypto';
import { handleSecretRequestLookup, handleSecretSubmission } from './secretPublicHandlers';
import { requireSecretsAdmin } from './secretApi';
import { canAccessAdminPath, ADMIN_PERMISSION_VALUES } from '@/lib/admin/adminPermissions';
import { getUnauthorizedResponseOrNull } from '@/lib/admin/adminApiGuard';

const post = (path: string, body: unknown, headers: Record<string, string> = {}) => new NextRequest(`https://pavolhejny.cz${path}`, {
    method: 'POST', headers: { 'Content-Type': 'application/json', 'sec-fetch-site': 'same-origin', 'x-forwarded-for': '203.0.113.9', ...headers },
    body: JSON.stringify(body),
});
const token = 'A'.repeat(43);
let key: Awaited<ReturnType<typeof generateRecipientKey>>;
beforeEach(async () => {
    vi.resetAllMocks();
    mocks.limit.mockResolvedValue(true);
    key ??= await generateRecipientKey('fictional passphrase 1', { iterations: 100_000 });
    mocks.key.mockResolvedValue({ id: key.id, publicKey: key.publicKey, fingerprint: key.fingerprint });
});

describe('public Secrets endpoints', () => {
    it('reads the capability only from the body and answers unknown, used and closed links identically', async () => {
        mocks.read.mockResolvedValue(null);
        const unknown = await handleSecretRequestLookup(post('/api/secrets/request', { token }));
        mocks.read.mockResolvedValue({ id: randomUUID(), language: 'cs', title: 't', instructions: '', expiresAt: new Date().toISOString(), state: 'closed' });
        const closed = await handleSecretRequestLookup(post('/api/secrets/request', { token }));
        const malformed = await handleSecretRequestLookup(post('/api/secrets/request', { token: 'short' }));
        for (const response of [unknown, closed, malformed]) {
            expect(response.status).toBe(200);
            expect(await response.json()).toEqual({ state: 'unavailable' });
            expect(response.headers.get('cache-control')).toContain('no-store');
            expect(response.headers.get('referrer-policy')).toBe('no-referrer');
        }
        const [hash] = mocks.read.mock.calls[0];
        expect(hash).toMatch(/^[a-f0-9]{64}$/);
        expect(hash).not.toContain(token);
    }, 20_000);

    it('refuses cross-site posts and rate-limited callers before touching storage', async () => {
        const cross = await handleSecretSubmission(post('/api/secrets/submit', {}, { 'sec-fetch-site': 'cross-site' }));
        expect(cross.status).toBe(403);
        mocks.limit.mockResolvedValue(false);
        expect((await handleSecretSubmission(post('/api/secrets/submit', {}))).status).toBe(429);
        expect((await handleSecretRequestLookup(post('/api/secrets/request', { token }))).status).toBe(429);
        expect(mocks.submit).not.toHaveBeenCalled();
        expect(mocks.read).not.toHaveBeenCalled();
        // The limiter key is derived from the address, never stored raw by the handler.
        expect(mocks.limit.mock.calls.every(([, subject]) => subject === '203.0.113.9')).toBe(true);
    });

    it('accepts only well-formed ciphertext envelopes and maps outcomes without echoing input', async () => {
        const id = randomUUID();
        const envelope = await encryptSecretForRecipient({ secret: 'FAKE-123' }, key, requestEnvelopeContext(id));
        expect((await handleSecretSubmission(post('/api/secrets/submit', { kind: 'request', token, submissionId: randomUUID(), envelope: { ...envelope, plaintext: 'FAKE-123' } }))).status).toBe(400);
        expect((await handleSecretSubmission(post('/api/secrets/submit', { kind: 'direct', id, language: 'cs', secret: 'FAKE-123' }))).status).toBe(400);
        expect(mocks.submit).not.toHaveBeenCalled();
        for (const [outcome, status] of [['received', 200], ['stale_key', 409], ['already_received', 410], ['expired', 410], ['not_found', 410]] as const) {
            mocks.submit.mockResolvedValueOnce(outcome);
            const response = await handleSecretSubmission(post('/api/secrets/submit', { kind: 'request', token, submissionId: randomUUID(), envelope }));
            expect(response.status).toBe(status);
            expect(JSON.stringify(await response.json())).not.toContain('FAKE');
        }
        mocks.submit.mockRejectedValueOnce(new Error('database said: FAKE-123'));
        const failed = await handleSecretSubmission(post('/api/secrets/submit', { kind: 'request', token, submissionId: randomUUID(), envelope }));
        expect(failed.status).toBe(503);
        expect(JSON.stringify(await failed.json())).not.toContain('FAKE');
    }, 20_000);
});

describe('Secrets administration access', () => {
    const delegated = { id: randomUUID(), username: 'delegate', isSuperAdmin: false, permissions: [...ADMIN_PERMISSION_VALUES] };
    const superadmin = { id: null, username: 'admin', isSuperAdmin: true, permissions: [] };
    const adminRequest = (path: string) => new NextRequest(`https://www.ptbk.io${path}`, { headers: { cookie: 'admin_session=x', 'sec-fetch-site': 'same-origin' } });

    it('is never opened by any delegated grant, page or API', async () => {
        expect(canAccessAdminPath(delegated, '/admin/secrets')).toBe(false);
        expect(canAccessAdminPath(superadmin, '/admin/secrets')).toBe(true);
        mocks.identity.mockResolvedValue(delegated);
        for (const path of ['/api/admin/secrets', '/api/admin/secrets/keys', `/api/admin/secrets/${randomUUID()}`, '/api/admin/pavol-avatar-telegram-grants']) {
            expect((await getUnauthorizedResponseOrNull(adminRequest(path)))?.status).toBe(403);
        }
        const denied = await requireSecretsAdmin(adminRequest('/api/admin/secrets'));
        expect('actor' in denied).toBe(false);
        mocks.identity.mockResolvedValue(superadmin);
        expect(await requireSecretsAdmin(adminRequest('/api/admin/secrets'))).toEqual({ actor: 'admin' });
        mocks.identity.mockResolvedValue(null);
        expect((await getUnauthorizedResponseOrNull(adminRequest('/api/admin/secrets')))?.status).toBe(401);
    });
});
