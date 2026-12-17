import { z } from 'zod';
import { isSecretPublicJwk, SECRET_ENVELOPE_ALGORITHM, SECRET_WRAP_ALGORITHM, type SecretEnvelope, type SecretPublicJwk, type WrappedPrivateKey } from './secretCrypto';

export const SECRETS_ADMIN_PATH = '/admin/secrets';
export const SECRETS_ADMIN_ENDPOINT = '/api/admin/secrets';
export const SECRETS_PUBLIC_PATH = '/secrets';
export const SECRETS_PUBLIC_ORIGINS = { cs: 'https://pavolhejny.cz', en: 'https://pavolhejny.com' } as const;
export const SECRET_REQUEST_FRAGMENT_PARAMETER = 'request';
/** Requests stay open for at most 31 days; the database enforces the same bound. */
export const SECRET_REQUEST_EXPIRY_OPTIONS = [
    { hours: 1, label: '1 hodina' }, { hours: 24, label: '24 hodin' }, { hours: 72, label: '3 dny' },
    { hours: 168, label: '7 dní' }, { hours: 720, label: '30 dní' },
] as const;

export function secretRequestUrl(language: 'cs' | 'en', token: string): string {
    return `${SECRETS_PUBLIC_ORIGINS[language]}${SECRETS_PUBLIC_PATH}#${SECRET_REQUEST_FRAGMENT_PARAMETER}=${token}`;
}

const base64Url = (maximum: number) => z.string().min(1).max(maximum).regex(/^[A-Za-z0-9_-]+$/);
export const publicJwkSchema = z.custom<SecretPublicJwk>(isSecretPublicJwk, 'Neplatný veřejný klíč.');
export const secretEnvelopeSchema: z.ZodType<SecretEnvelope> = z.object({
    v: z.literal(1), alg: z.literal(SECRET_ENVELOPE_ALGORITHM), kid: z.string().uuid(),
    ctx: z.string().regex(/^(?:request|direct|request-link):[0-9a-f-]{36}$/), epk: publicJwkSchema,
    salt: base64Url(32), iv: base64Url(24), ct: base64Url(60_000),
}).strict();
export const wrappedPrivateKeySchema: z.ZodType<WrappedPrivateKey> = z.object({
    v: z.literal(1), alg: z.literal(SECRET_WRAP_ALGORITHM), iterations: z.number().int().min(100_000).max(5_000_000),
    salt: base64Url(32), iv: base64Url(24), ct: base64Url(1_000),
}).strict();

const optionalText = (maximum: number) => z.string().trim().max(maximum).default('');
export const tokenSchema = z.string().regex(/^[A-Za-z0-9_-]{43}$/);
export const publicRequestLookupSchema = z.object({ token: tokenSchema }).strict();
export const publicSubmissionSchema = z.discriminatedUnion('kind', [
    z.object({
        kind: z.literal('direct'), id: z.string().uuid(), envelope: secretEnvelopeSchema, language: z.enum(['cs', 'en']),
        purpose: optionalText(500), senderName: optionalText(120), senderContact: optionalText(200),
    }).strict(),
    z.object({
        kind: z.literal('request'), token: tokenSchema, submissionId: z.string().uuid(), envelope: secretEnvelopeSchema,
        senderName: optionalText(120), senderContact: optionalText(200),
    }).strict(),
]);
export type PublicSubmission = z.infer<typeof publicSubmissionSchema>;

export const createRequestSchema = z.object({
    id: z.string().uuid(), language: z.enum(['cs', 'en']), title: z.string().trim().min(1).max(160),
    instructions: optionalText(2000), expiresInHours: z.number().int().min(1).max(744),
    tokenHash: z.string().regex(/^[a-f0-9]{64}$/), linkEnvelope: secretEnvelopeSchema,
}).strict();
export const createKeySchema = z.object({
    id: z.string().uuid(), publicKey: publicJwkSchema, fingerprint: z.string().regex(/^[a-f0-9]{64}$/),
    wrappedPrivateKey: wrappedPrivateKeySchema, recoveryWrappedPrivateKey: wrappedPrivateKeySchema,
}).strict();
export const rewrapKeySchema = z.object({
    revision: z.number().int().min(1), wrappedPrivateKey: wrappedPrivateKeySchema, recoveryWrappedPrivateKey: wrappedPrivateKeySchema,
}).strict();
export const itemActionSchema = z.discriminatedUnion('action', [
    z.object({ action: z.literal('reveal') }).strict(),
    z.object({ action: z.literal('revoke') }).strict(),
    z.object({ action: z.literal('delete') }).strict(),
    z.object({ action: z.literal('link') }).strict(),
    z.object({ action: z.literal('reencrypt'), fromKeyId: z.string().uuid(), envelope: secretEnvelopeSchema }).strict(),
    z.object({ action: z.literal('reencrypt-link'), fromKeyId: z.string().uuid(), envelope: secretEnvelopeSchema }).strict(),
]);

export type SecretItemStatus = 'pending' | 'received' | 'viewed' | 'expired' | 'revoked' | 'deleted';
export const SECRET_STATUS_LABELS: Record<SecretItemStatus, string> = {
    pending: 'Čeká na vyplnění', received: 'Přijato', viewed: 'Zobrazeno', expired: 'Vypršelo', revoked: 'Odvoláno', deleted: 'Smazáno',
};
export const SECRET_ORIGIN_LABELS = { direct: 'Přímo zaslané', requested: 'Vyžádané' } as const;

export type SecretItemRow = {
    id: string; origin: 'direct' | 'requested'; language: 'cs' | 'en'; title: string; instructions: string; purpose: string;
    sender_name: string; sender_contact: string; expires_at: string | null; key_id: string | null; request_link_key_id: string | null;
    has_ciphertext: boolean; has_link: boolean; created_by: string; created_at: string; received_at: string | null;
    first_viewed_at: string | null; last_viewed_at: string | null; view_count: number; revoked_at: string | null; deleted_at: string | null;
};
export type AdminSecretItem = {
    id: string; origin: 'direct' | 'requested'; language: 'cs' | 'en'; title: string; instructions: string; purpose: string;
    senderName: string; senderContact: string; status: SecretItemStatus; createdBy: string; createdAt: string;
    receivedAt: string | null; firstViewedAt: string | null; lastViewedAt: string | null; viewCount: number;
    expiresAt: string | null; revokedAt: string | null; deletedAt: string | null;
    keyId: string | null; linkKeyId: string | null; hasCiphertext: boolean; hasLink: boolean;
};
export type AdminSecretKey = {
    id: string; publicKey: SecretPublicJwk; fingerprint: string; status: 'active' | 'retired' | 'destroyed'; revision: number;
    wrappedPrivateKey: WrappedPrivateKey | null; recoveryWrappedPrivateKey: WrappedPrivateKey | null;
    createdBy: string; createdAt: string; retiredAt: string | null; destroyedAt: string | null;
    secretCount: number; linkCount: number;
};

export function secretItemStatus(item: Pick<SecretItemRow, 'deleted_at' | 'revoked_at' | 'received_at' | 'first_viewed_at' | 'expires_at'>, now = Date.now()): SecretItemStatus {
    if (item.deleted_at) return 'deleted';
    if (item.received_at) return item.first_viewed_at ? 'viewed' : 'received';
    if (item.revoked_at) return 'revoked';
    if (item.expires_at && Date.parse(item.expires_at) <= now) return 'expired';
    return 'pending';
}
export function mapSecretItem(row: SecretItemRow, now = Date.now()): AdminSecretItem {
    return {
        id: row.id, origin: row.origin, language: row.language, title: row.title, instructions: row.instructions, purpose: row.purpose,
        senderName: row.sender_name, senderContact: row.sender_contact, status: secretItemStatus(row, now), createdBy: row.created_by,
        createdAt: row.created_at, receivedAt: row.received_at, firstViewedAt: row.first_viewed_at, lastViewedAt: row.last_viewed_at,
        viewCount: row.view_count, expiresAt: row.expires_at, revokedAt: row.revoked_at, deletedAt: row.deleted_at,
        keyId: row.key_id, linkKeyId: row.request_link_key_id, hasCiphertext: row.has_ciphertext, hasLink: row.has_link,
    };
}

/** Public, uniform answers. They deliberately do not distinguish an unknown link from a closed one. */
export const PUBLIC_SUBMISSION_MESSAGES = {
    cs: {
        received: 'Tajemství je bezpečně uložené. Pavol ho uvidí ve své administraci.',
        unavailable: 'Tento odkaz už nelze použít. Požádejte Pavla o nový.',
        stale: 'Šifrovací klíč se mezitím změnil. Odešlete prosím formulář znovu.',
        invalid: 'Formulář se nepodařilo ověřit. Obnovte stránku a zkuste to znovu.',
        limited: 'Příliš mnoho pokusů. Zkuste to prosím později.',
        failure: 'Odeslání se teď nepodařilo. Nic nebylo uloženo – zkuste to prosím znovu.',
        notReady: 'Příjem tajemství teď není aktivní. Kontaktujte prosím Pavla jinou cestou.',
    },
    en: {
        received: 'Your secret is stored securely. Pavol will see it in his administration.',
        unavailable: 'This link can no longer be used. Ask Pavol for a new one.',
        stale: 'The encryption key has changed in the meantime. Please submit the form again.',
        invalid: 'The form could not be verified. Reload the page and try again.',
        limited: 'Too many attempts. Please try again later.',
        failure: 'Sending failed. Nothing was stored – please try again.',
        notReady: 'Receiving secrets is not active right now. Please contact Pavol another way.',
    },
} as const;
