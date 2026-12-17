/**
 * End-to-end encryption for Secrets, shared by the public sender page, administration and tests.
 *
 * - Senders encrypt in their browser to the recipient's current public key: an ephemeral ECDH P-256 key agreement,
 *   HKDF-SHA-256 and AES-256-GCM (an ECIES-style hybrid scheme built only from Web Crypto primitives).
 * - The ciphertext is bound to one stored item through `ctx`, which is also authenticated data, so a server cannot
 *   move a ciphertext to another item without decryption failing.
 * - The recipient's private key never reaches the server in usable form. It is stored wrapped by a passphrase
 *   (PBKDF2-SHA-256 → AES-256-GCM) and, independently, by a random recovery code shown once to the owner.
 *
 * Nothing here logs, persists or transmits plaintext. Callers keep unwrapped keys in memory only.
 */

export const SECRET_ENVELOPE_VERSION = 1;
export const SECRET_ENVELOPE_ALGORITHM = 'ECDH-P256+HKDF-SHA256+A256GCM';
export const SECRET_WRAP_ALGORITHM = 'PBKDF2-SHA256+A256GCM';
export const SECRET_PBKDF2_ITERATIONS = 600_000;
export const SECRET_MAX_PLAINTEXT_LENGTH = 16_000;
export const SECRET_MAX_NOTE_LENGTH = 2_000;

export type SecretPublicJwk = { kty: 'EC'; crv: 'P-256'; x: string; y: string };
export type SecretEnvelope = {
    v: 1; alg: typeof SECRET_ENVELOPE_ALGORITHM; kid: string; ctx: string;
    epk: SecretPublicJwk; salt: string; iv: string; ct: string;
};
export type WrappedPrivateKey = {
    v: 1; alg: typeof SECRET_WRAP_ALGORITHM; iterations: number; salt: string; iv: string; ct: string;
};
export type SecretPlaintext = { secret: string; note?: string };

const encoder = new TextEncoder();
const decoder = new TextDecoder('utf-8', { fatal: true });

function subtle(): SubtleCrypto {
    const value = globalThis.crypto?.subtle;
    if (!value) throw new Error('Tento prohlížeč nepodporuje bezpečné šifrování (Web Crypto).');
    return value;
}
export function randomBytes(length: number): Uint8Array<ArrayBuffer> {
    const bytes = new Uint8Array(length);
    globalThis.crypto.getRandomValues(bytes);
    return bytes;
}
export function toBase64Url(bytes: Uint8Array | ArrayBuffer): string {
    const view = bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes);
    let binary = '';
    for (let index = 0; index < view.length; index++) binary += String.fromCharCode(view[index]);
    return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}
export function fromBase64Url(value: string): Uint8Array<ArrayBuffer> {
    if (!/^[A-Za-z0-9_-]*$/.test(value)) throw new Error('Neplatné kódování.');
    const binary = atob(value.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((value.length + 3) % 4));
    const bytes = new Uint8Array(binary.length);
    for (let index = 0; index < binary.length; index++) bytes[index] = binary.charCodeAt(index);
    return bytes;
}
export async function sha256Hex(value: string | Uint8Array<ArrayBuffer>): Promise<string> {
    const digest = await subtle().digest('SHA-256', typeof value === 'string' ? encoder.encode(value) : value);
    return Array.from(new Uint8Array(digest), (byte) => byte.toString(16).padStart(2, '0')).join('');
}

function publicJwk(jwk: JsonWebKey): SecretPublicJwk {
    if (jwk.kty !== 'EC' || jwk.crv !== 'P-256' || typeof jwk.x !== 'string' || typeof jwk.y !== 'string') {
        throw new Error('Neplatný veřejný klíč.');
    }
    return { kty: 'EC', crv: 'P-256', x: jwk.x, y: jwk.y };
}
/** Canonical, human-comparable identity of a public key. */
export async function secretKeyFingerprint(key: SecretPublicJwk): Promise<string> {
    return sha256Hex(JSON.stringify({ crv: key.crv, kty: key.kty, x: key.x, y: key.y }));
}
export function formatFingerprint(fingerprint: string): string {
    return (fingerprint.slice(0, 32).toUpperCase().match(/.{4}/g) ?? []).join(' ');
}
export function isSecretPublicJwk(value: unknown): value is SecretPublicJwk {
    if (!value || typeof value !== 'object') return false;
    const key = value as Record<string, unknown>;
    return key.kty === 'EC' && key.crv === 'P-256' && typeof key.x === 'string' && typeof key.y === 'string' &&
        /^[A-Za-z0-9_-]{43}$/.test(key.x) && /^[A-Za-z0-9_-]{43}$/.test(key.y) && Object.keys(key).length === 4;
}

async function importPublicKey(key: SecretPublicJwk): Promise<CryptoKey> {
    return subtle().importKey('jwk', { ...key, ext: true }, { name: 'ECDH', namedCurve: 'P-256' }, false, []);
}
async function deriveContentKey(privateKey: CryptoKey, publicKey: CryptoKey, salt: Uint8Array<ArrayBuffer>, info: string, usage: KeyUsage) {
    const shared = await subtle().deriveBits({ name: 'ECDH', public: publicKey }, privateKey, 256);
    const material = await subtle().importKey('raw', shared, 'HKDF', false, ['deriveKey']);
    return subtle().deriveKey({ name: 'HKDF', hash: 'SHA-256', salt, info: encoder.encode(info) }, material,
        { name: 'AES-GCM', length: 256 }, false, [usage]);
}
const envelopeInfo = (kid: string, ctx: string) => `pavolhejny-secrets:v1:${kid}:${ctx}`;
const envelopeAad = (kid: string, ctx: string) => encoder.encode(JSON.stringify({ v: 1, alg: SECRET_ENVELOPE_ALGORITHM, kid, ctx }));

export function validateSecretPlaintext(input: SecretPlaintext): SecretPlaintext {
    const secret = input.secret;
    const note = input.note?.trim() || undefined;
    if (!secret.trim()) throw new Error('Vyplňte tajemství.');
    if (secret.length > SECRET_MAX_PLAINTEXT_LENGTH) throw new Error('Tajemství je příliš dlouhé.');
    if (note && note.length > SECRET_MAX_NOTE_LENGTH) throw new Error('Poznámka je příliš dlouhá.');
    return note ? { secret, note } : { secret };
}

/** Encrypts to the recipient. `ctx` names the stored item, e.g. `request:<uuid>` or `direct:<uuid>`. */
export async function encryptSecretForRecipient(
    plaintext: SecretPlaintext | string, recipient: { id: string; publicKey: SecretPublicJwk }, ctx: string,
): Promise<SecretEnvelope> {
    const content = typeof plaintext === 'string' ? plaintext : JSON.stringify(validateSecretPlaintext(plaintext));
    const ephemeral = await subtle().generateKey({ name: 'ECDH', namedCurve: 'P-256' }, true, ['deriveBits']) as CryptoKeyPair;
    const salt = randomBytes(16), iv = randomBytes(12);
    const key = await deriveContentKey(ephemeral.privateKey, await importPublicKey(recipient.publicKey), salt, envelopeInfo(recipient.id, ctx), 'encrypt');
    const ciphertext = await subtle().encrypt({ name: 'AES-GCM', iv, additionalData: envelopeAad(recipient.id, ctx) }, key, encoder.encode(content));
    return {
        v: 1, alg: SECRET_ENVELOPE_ALGORITHM, kid: recipient.id, ctx,
        epk: publicJwk(await subtle().exportKey('jwk', ephemeral.publicKey)),
        salt: toBase64Url(salt), iv: toBase64Url(iv), ct: toBase64Url(ciphertext),
    };
}

export async function decryptSecretEnvelopeText(envelope: SecretEnvelope, privateKey: CryptoKey, expectedCtx: string): Promise<string> {
    if (envelope.v !== 1 || envelope.alg !== SECRET_ENVELOPE_ALGORITHM || envelope.ctx !== expectedCtx) {
        throw new Error('Šifrovaný obsah nepatří k této položce.');
    }
    try {
        const key = await deriveContentKey(privateKey, await importPublicKey(envelope.epk), fromBase64Url(envelope.salt),
            envelopeInfo(envelope.kid, envelope.ctx), 'decrypt');
        const plain = await subtle().decrypt({ name: 'AES-GCM', iv: fromBase64Url(envelope.iv), additionalData: envelopeAad(envelope.kid, envelope.ctx) },
            key, fromBase64Url(envelope.ct));
        return decoder.decode(plain);
    } catch {
        throw new Error('Obsah nelze dešifrovat tímto klíčem.');
    }
}
export async function decryptSecretEnvelope(envelope: SecretEnvelope, privateKey: CryptoKey, expectedCtx: string): Promise<SecretPlaintext> {
    const parsed: unknown = JSON.parse(await decryptSecretEnvelopeText(envelope, privateKey, expectedCtx));
    if (!parsed || typeof parsed !== 'object' || typeof (parsed as SecretPlaintext).secret !== 'string') throw new Error('Neplatný obsah.');
    const value = parsed as SecretPlaintext;
    return typeof value.note === 'string' ? { secret: value.secret, note: value.note } : { secret: value.secret };
}

async function passphraseKey(secret: string, salt: Uint8Array<ArrayBuffer>, iterations: number, usage: KeyUsage) {
    const material = await subtle().importKey('raw', encoder.encode(secret.normalize('NFC')), 'PBKDF2', false, ['deriveKey']);
    return subtle().deriveKey({ name: 'PBKDF2', hash: 'SHA-256', salt, iterations }, material, { name: 'AES-GCM', length: 256 }, false, [usage]);
}
const wrapAad = (kid: string) => encoder.encode(`pavolhejny-secrets:private-key:v1:${kid}`);

async function wrapPkcs8(pkcs8: Uint8Array<ArrayBuffer>, secret: string, kid: string, iterations = SECRET_PBKDF2_ITERATIONS): Promise<WrappedPrivateKey> {
    const salt = randomBytes(16), iv = randomBytes(12);
    const key = await passphraseKey(secret, salt, iterations, 'encrypt');
    const ct = await subtle().encrypt({ name: 'AES-GCM', iv, additionalData: wrapAad(kid) }, key, pkcs8);
    return { v: 1, alg: SECRET_WRAP_ALGORITHM, iterations, salt: toBase64Url(salt), iv: toBase64Url(iv), ct: toBase64Url(ct) };
}
async function unwrapPkcs8(wrapped: WrappedPrivateKey, secret: string, kid: string): Promise<Uint8Array<ArrayBuffer>> {
    if (wrapped.v !== 1 || wrapped.alg !== SECRET_WRAP_ALGORITHM || wrapped.iterations < 100_000 || wrapped.iterations > 5_000_000) {
        throw new Error('Neznámý formát chráněného klíče.');
    }
    try {
        const key = await passphraseKey(secret, fromBase64Url(wrapped.salt), wrapped.iterations, 'decrypt');
        return new Uint8Array(await subtle().decrypt({ name: 'AES-GCM', iv: fromBase64Url(wrapped.iv), additionalData: wrapAad(kid) }, key, fromBase64Url(wrapped.ct)));
    } catch {
        throw new Error('Heslo nebo obnovovací kód nesouhlasí.');
    }
}
async function importPrivatePkcs8(pkcs8: Uint8Array<ArrayBuffer>): Promise<CryptoKey> {
    // Non-extractable: once unlocked, the page can use the key but script cannot read it out again.
    return subtle().importKey('pkcs8', pkcs8, { name: 'ECDH', namedCurve: 'P-256' }, false, ['deriveBits']);
}

/** A random 160-bit recovery code, grouped for writing down. */
export function createRecoveryCode(): string {
    const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
    const bytes = randomBytes(32);
    const characters = Array.from(bytes, (byte) => alphabet[byte % 32]);
    return (characters.join('').match(/.{4}/g) ?? []).join('-');
}
export function normalizeRecoveryCode(code: string): string {
    const compact = code.toUpperCase().replace(/[^A-Z0-9]/g, '');
    return (compact.match(/.{1,4}/g) ?? []).join('-');
}
export const MINIMUM_PASSPHRASE_LENGTH = 14;

export type GeneratedRecipientKey = {
    id: string; publicKey: SecretPublicJwk; fingerprint: string;
    wrappedPrivateKey: WrappedPrivateKey; recoveryWrappedPrivateKey: WrappedPrivateKey;
    recoveryCode: string; privateKey: CryptoKey;
};
export async function generateRecipientKey(passphrase: string, options: { iterations?: number; id?: string } = {}): Promise<GeneratedRecipientKey> {
    if (passphrase.length < MINIMUM_PASSPHRASE_LENGTH) throw new Error(`Heslo musí mít alespoň ${MINIMUM_PASSPHRASE_LENGTH} znaků.`);
    const id = options.id ?? globalThis.crypto.randomUUID();
    const pair = await subtle().generateKey({ name: 'ECDH', namedCurve: 'P-256' }, true, ['deriveBits']) as CryptoKeyPair;
    const pkcs8 = new Uint8Array(await subtle().exportKey('pkcs8', pair.privateKey));
    const publicKey = publicJwk(await subtle().exportKey('jwk', pair.publicKey));
    const recoveryCode = createRecoveryCode();
    try {
        return {
            id, publicKey, fingerprint: await secretKeyFingerprint(publicKey),
            wrappedPrivateKey: await wrapPkcs8(pkcs8, passphrase, id, options.iterations),
            recoveryWrappedPrivateKey: await wrapPkcs8(pkcs8, normalizeRecoveryCode(recoveryCode), id, options.iterations),
            recoveryCode, privateKey: await importPrivatePkcs8(pkcs8),
        };
    } finally { pkcs8.fill(0); }
}

export async function unlockRecipientKey(stored: { id: string; wrappedPrivateKey: WrappedPrivateKey; recoveryWrappedPrivateKey?: WrappedPrivateKey | null },
    secret: string, method: 'passphrase' | 'recovery' = 'passphrase'): Promise<CryptoKey> {
    const wrapped = method === 'passphrase' ? stored.wrappedPrivateKey : stored.recoveryWrappedPrivateKey;
    if (!wrapped) throw new Error('Pro tento klíč není uložená obnova.');
    const pkcs8 = await unwrapPkcs8(wrapped, method === 'recovery' ? normalizeRecoveryCode(secret) : secret, stored.id);
    try { return await importPrivatePkcs8(pkcs8); } finally { pkcs8.fill(0); }
}

/** Replaces the passphrase (e.g. after recovery); the recovery wrapping is kept unless a new code is requested. */
export async function rewrapRecipientKey(stored: { id: string; wrappedPrivateKey: WrappedPrivateKey; recoveryWrappedPrivateKey?: WrappedPrivateKey | null },
    current: { secret: string; method: 'passphrase' | 'recovery' }, nextPassphrase: string, options: { newRecoveryCode?: boolean; iterations?: number } = {}) {
    if (nextPassphrase.length < MINIMUM_PASSPHRASE_LENGTH) throw new Error(`Heslo musí mít alespoň ${MINIMUM_PASSPHRASE_LENGTH} znaků.`);
    const wrapped = current.method === 'passphrase' ? stored.wrappedPrivateKey : stored.recoveryWrappedPrivateKey;
    if (!wrapped) throw new Error('Pro tento klíč není uložená obnova.');
    const pkcs8 = await unwrapPkcs8(wrapped, current.method === 'recovery' ? normalizeRecoveryCode(current.secret) : current.secret, stored.id);
    try {
        const recoveryCode = options.newRecoveryCode ? createRecoveryCode() : null;
        return {
            wrappedPrivateKey: await wrapPkcs8(pkcs8, nextPassphrase, stored.id, options.iterations),
            recoveryWrappedPrivateKey: recoveryCode ? await wrapPkcs8(pkcs8, normalizeRecoveryCode(recoveryCode), stored.id, options.iterations) : stored.recoveryWrappedPrivateKey ?? null,
            recoveryCode,
        };
    } finally { pkcs8.fill(0); }
}

/** Request links carry a random capability in the URL fragment, which browsers never send to a server. */
export function createRequestToken(): string { return toBase64Url(randomBytes(32)); }
export const isRequestToken = (value: string) => /^[A-Za-z0-9_-]{43}$/.test(value);
export const requestTokenHash = (token: string) => sha256Hex('pavolhejny-secrets:request-token:v1:' + token);
export const requestEnvelopeContext = (id: string) => `request:${id}`;
export const directEnvelopeContext = (id: string) => `direct:${id}`;
export const requestLinkEnvelopeContext = (id: string) => `request-link:${id}`;
