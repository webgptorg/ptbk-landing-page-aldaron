import { describe, expect, it } from 'vitest';
import {
    createRequestToken, decryptSecretEnvelope, decryptSecretEnvelopeText, directEnvelopeContext, encryptSecretForRecipient,
    formatFingerprint, generateRecipientKey, isRequestToken, normalizeRecoveryCode, requestEnvelopeContext, requestTokenHash,
    rewrapRecipientKey, secretKeyFingerprint, unlockRecipientKey,
} from './secretCrypto';
import { secretEnvelopeSchema } from './secretModel';

// Fictional test values only. The minimum accepted work factor keeps the suite fast.
const iterations = 100_000;
const passphrase = 'correct horse battery staple';
const id = '11111111-1111-4111-8111-111111111111';
const other = '22222222-2222-4222-8222-222222222222';

describe('Secrets hybrid encryption', () => {
    it('encrypts in the sender browser and decrypts only with the unlocked private key and the same item', async () => {
        const recipient = await generateRecipientKey(passphrase, { iterations });
        expect(await secretKeyFingerprint(recipient.publicKey)).toBe(recipient.fingerprint);
        expect(formatFingerprint(recipient.fingerprint)).toMatch(/^([0-9A-F]{4} ){7}[0-9A-F]{4}$/);
        const envelope = await encryptSecretForRecipient({ secret: 'sk-test-FAKE-0000', note: 'fictional' }, recipient, requestEnvelopeContext(id));
        expect(secretEnvelopeSchema.safeParse(envelope).success).toBe(true);
        expect(JSON.stringify(envelope)).not.toContain('sk-test-FAKE-0000');
        expect(envelope.kid).toBe(recipient.id);

        const unlocked = await unlockRecipientKey(recipient, passphrase);
        expect(await decryptSecretEnvelope(envelope, unlocked, requestEnvelopeContext(id))).toEqual({ secret: 'sk-test-FAKE-0000', note: 'fictional' });
        // Bound to its item: a server cannot move the ciphertext to another row.
        await expect(decryptSecretEnvelope(envelope, unlocked, requestEnvelopeContext(other))).rejects.toThrow();
        await expect(decryptSecretEnvelope({ ...envelope, ctx: requestEnvelopeContext(other) }, unlocked, requestEnvelopeContext(other))).rejects.toThrow();
        await expect(decryptSecretEnvelope(envelope, unlocked, directEnvelopeContext(id))).rejects.toThrow();
        // Tampering with any authenticated part fails.
        const flipped = envelope.ct.slice(0, -2) + (envelope.ct.endsWith('A') ? 'B' : 'A') + envelope.ct.slice(-1);
        await expect(decryptSecretEnvelope({ ...envelope, ct: flipped }, unlocked, requestEnvelopeContext(id))).rejects.toThrow();
        // Another recipient's key cannot open it.
        const stranger = await generateRecipientKey(passphrase, { iterations });
        await expect(decryptSecretEnvelope(envelope, stranger.privateKey, requestEnvelopeContext(id))).rejects.toThrow();
    }, 30_000);

    it('protects the private key with the passphrase and an independent recovery code, and supports recovery and rewrapping', async () => {
        const recipient = await generateRecipientKey(passphrase, { iterations });
        const stored = { id: recipient.id, wrappedPrivateKey: recipient.wrappedPrivateKey, recoveryWrappedPrivateKey: recipient.recoveryWrappedPrivateKey };
        expect(JSON.stringify(stored)).not.toContain(passphrase);
        await expect(unlockRecipientKey(stored, 'wrong passphrase value')).rejects.toThrow('nesouhlasí');
        const envelope = await encryptSecretForRecipient('token-value', recipient, 'request-link:' + id);

        // Recovery tolerates formatting differences when the code is written down.
        const byCode = await unlockRecipientKey(stored, recipient.recoveryCode.toLowerCase().replace(/-/g, ' '), 'recovery');
        expect(await decryptSecretEnvelopeText(envelope, byCode, 'request-link:' + id)).toBe('token-value');
        expect(normalizeRecoveryCode(recipient.recoveryCode)).toBe(recipient.recoveryCode);

        const rewrapped = await rewrapRecipientKey(stored, { secret: recipient.recoveryCode, method: 'recovery' }, 'a brand new passphrase', { newRecoveryCode: true, iterations });
        expect(rewrapped.recoveryCode).not.toBe(recipient.recoveryCode);
        const next = { id: recipient.id, wrappedPrivateKey: rewrapped.wrappedPrivateKey, recoveryWrappedPrivateKey: rewrapped.recoveryWrappedPrivateKey };
        await expect(unlockRecipientKey(next, passphrase)).rejects.toThrow();
        await expect(unlockRecipientKey(next, recipient.recoveryCode, 'recovery')).rejects.toThrow();
        const reopened = await unlockRecipientKey(next, rewrapped.recoveryCode!, 'recovery');
        expect(await decryptSecretEnvelopeText(envelope, reopened, 'request-link:' + id)).toBe('token-value');
        // A wrapping cannot be transplanted to a different key ID.
        await expect(unlockRecipientKey({ ...next, id: other }, 'a brand new passphrase')).rejects.toThrow();
        await expect(generateRecipientKey('short')).rejects.toThrow();
    }, 30_000);

    it('creates unguessable request capabilities and only ever stores their hash', async () => {
        const tokens = new Set(Array.from({ length: 50 }, createRequestToken));
        expect(tokens.size).toBe(50);
        const list = Array.from(tokens);
        for (const token of list) expect(isRequestToken(token)).toBe(true);
        const token = list[0];
        expect(await requestTokenHash(token)).toMatch(/^[a-f0-9]{64}$/);
        expect(await requestTokenHash(token)).not.toContain(token);
    });
});
