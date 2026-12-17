import 'server-only';
import { createHmac } from 'node:crypto';
import type { SupabaseClient } from '@supabase/supabase-js';
import { z } from 'zod';
import { createSupabaseServiceRoleClient } from '@/lib/supabase';
import type { SecretEnvelope, SecretPublicJwk, WrappedPrivateKey } from './secretCrypto';
import {
    mapSecretItem, publicJwkSchema, secretEnvelopeSchema,
    type AdminSecretItem, type AdminSecretKey, type PublicSubmission, type SecretItemRow,
} from './secretModel';

/**
 * Server access to Secrets. Errors are deliberately reduced to fixed codes: database messages may echo parameters,
 * and nothing derived from a request body may reach logs, error reporting or responses.
 */
export class SecretStoreError extends Error {
    constructor(readonly code: 'unavailable' | 'not_found' | 'conflict' | 'invalid' | 'limited', readonly status: number) {
        super(code); this.name = 'SecretStoreError';
    }
}
const unavailable = () => new SecretStoreError('unavailable', 503);

function database(): SupabaseClient {
    const client = createSupabaseServiceRoleClient();
    if (!client) throw unavailable();
    return client;
}

export type ActiveRecipientKey = { id: string; publicKey: SecretPublicJwk; fingerprint: string };
export async function readActiveRecipientKey(): Promise<ActiveRecipientKey | null> {
    const { data, error } = await database().from('secret_recipient_keys').select('id,public_key,fingerprint').eq('status', 'active').maybeSingle();
    if (error) throw unavailable();
    if (!data) return null;
    const key = publicJwkSchema.safeParse(data.public_key);
    if (!key.success) throw unavailable();
    return { id: data.id, publicKey: key.data, fingerprint: data.fingerprint };
}

/**
 * Keys of fixed windows are HMACs of the client address: the table can limit abuse without storing addresses.
 * Fails closed when storage is unavailable.
 */
export async function hitSecretRateLimit(scope: 'lookup' | 'submit' | 'direct-global', subject: string, limit: number, windowSeconds: number): Promise<boolean> {
    const pepper = process.env.SUPABASE_SERVICE_ROLE_KEY ?? process.env.ADMIN_PASSWORD ?? '';
    if (!pepper) throw unavailable();
    const key = `${scope}:${createHmac('sha256', pepper).update('pavolhejny-secrets:rate:' + subject).digest('hex')}`;
    const { data, error } = await database().rpc('secret_rate_limit_hit', { p_key: key, p_limit: limit, p_window_seconds: windowSeconds });
    if (error || typeof data !== 'boolean') throw unavailable();
    return data;
}

export type PublicRequestView = { id: string; language: 'cs' | 'en'; title: string; instructions: string; expiresAt: string; state: 'pending' | 'received' | 'expired' | 'closed' };
const requestRow = z.object({
    id: z.string().uuid(), language: z.enum(['cs', 'en']), title: z.string(), instructions: z.string(), expires_at: z.string(),
    state: z.enum(['pending', 'received', 'expired', 'closed']),
});
export async function readPublicRequest(tokenHash: string): Promise<PublicRequestView | null> {
    const { data, error } = await database().rpc('secret_read_request', { p_token_hash: tokenHash });
    if (error) throw unavailable();
    const rows = z.array(requestRow).max(1).safeParse(data);
    if (!rows.success) throw unavailable();
    const row = rows.data[0];
    return row ? { id: row.id, language: row.language, title: row.title, instructions: row.instructions, expiresAt: row.expires_at, state: row.state } : null;
}

export type SubmissionOutcome = 'received' | 'already_received' | 'not_found' | 'closed' | 'expired' | 'stale_key' | 'invalid' | 'conflict';
const outcomeSchema = z.enum(['received', 'already_received', 'not_found', 'closed', 'expired', 'stale_key', 'invalid', 'conflict']);
export async function submitSecret(input: PublicSubmission, tokenHash: string | null): Promise<SubmissionOutcome> {
    const result = input.kind === 'direct'
        ? await database().rpc('secret_submit_direct', {
            p_id: input.id, p_ciphertext: input.envelope, p_purpose: input.purpose, p_sender_name: input.senderName,
            p_sender_contact: input.senderContact, p_language: input.language,
        })
        : await database().rpc('secret_submit_requested', {
            p_token_hash: tokenHash, p_submission_id: input.submissionId, p_ciphertext: input.envelope,
            p_sender_name: input.senderName, p_sender_contact: input.senderContact,
        });
    if (result.error) throw unavailable();
    const outcome = outcomeSchema.safeParse(result.data);
    if (!outcome.success) throw unavailable();
    return outcome.data;
}

const itemColumns = 'id,origin,language,title,instructions,purpose,sender_name,sender_contact,expires_at,key_id,request_link_key_id,has_ciphertext,has_link,created_by,created_at,received_at,first_viewed_at,last_viewed_at,view_count,revoked_at,deleted_at';
export async function listSecretItems(offset: number, limit = 50): Promise<{ items: AdminSecretItem[]; total: number; offset: number; limit: number }> {
    const { data, error, count } = await database().from('secret_admin_items').select(itemColumns, { count: 'exact' })
        .order('created_at', { ascending: false }).order('id').range(offset, offset + limit - 1);
    if (error) throw unavailable();
    const now = Date.now();
    return { items: (data as SecretItemRow[]).map((row) => mapSecretItem(row, now)), total: count ?? 0, offset, limit };
}

type KeyRow = {
    id: string; public_key: SecretPublicJwk; fingerprint: string; status: AdminSecretKey['status']; revision: number;
    wrapped_private_key: WrappedPrivateKey | null; recovery_wrapped_private_key: WrappedPrivateKey | null; created_by: string;
    created_at: string; retired_at: string | null; destroyed_at: string | null; secret_count: number; link_count: number;
};
export async function listRecipientKeys(): Promise<AdminSecretKey[]> {
    const { data, error } = await database().from('secret_admin_keys')
        .select('id,public_key,fingerprint,status,revision,wrapped_private_key,recovery_wrapped_private_key,created_by,created_at,retired_at,destroyed_at,secret_count,link_count')
        .order('created_at', { ascending: false });
    if (error) throw unavailable();
    return (data as KeyRow[]).map((row) => ({
        id: row.id, publicKey: row.public_key, fingerprint: row.fingerprint, status: row.status, revision: row.revision,
        wrappedPrivateKey: row.wrapped_private_key, recoveryWrappedPrivateKey: row.recovery_wrapped_private_key,
        createdBy: row.created_by, createdAt: row.created_at, retiredAt: row.retired_at, destroyedAt: row.destroyed_at,
        secretCount: row.secret_count, linkCount: row.link_count,
    }));
}

export async function createRecipientKey(input: { id: string; publicKey: SecretPublicJwk; fingerprint: string; wrappedPrivateKey: WrappedPrivateKey; recoveryWrappedPrivateKey: WrappedPrivateKey }, actor: string) {
    const { error } = await database().rpc('secret_create_recipient_key', {
        p_id: input.id, p_public_key: input.publicKey, p_fingerprint: input.fingerprint, p_wrapped: input.wrappedPrivateKey,
        p_recovery_wrapped: input.recoveryWrappedPrivateKey, p_actor: actor,
    });
    if (error) throw error.code === '23505' ? new SecretStoreError('conflict', 409) : unavailable();
}
export async function rewrapRecipientKey(id: string, revision: number, wrapped: WrappedPrivateKey, recoveryWrapped: WrappedPrivateKey, actor: string) {
    const { data, error } = await database().rpc('secret_rewrap_recipient_key', {
        p_id: id, p_revision: revision, p_wrapped: wrapped, p_recovery_wrapped: recoveryWrapped, p_actor: actor,
    });
    if (error) throw unavailable();
    if (data !== true) throw new SecretStoreError('conflict', 409);
}
export async function destroyRecipientKey(id: string, actor: string): Promise<'destroyed' | 'active' | 'in_use' | 'not_found'> {
    const { data, error } = await database().rpc('secret_destroy_recipient_key', { p_id: id, p_actor: actor });
    if (error) throw unavailable();
    const result = z.enum(['destroyed', 'active', 'in_use', 'not_found']).safeParse(data);
    if (!result.success) throw unavailable();
    return result.data;
}

export async function createSecretRequest(input: { id: string; language: 'cs' | 'en'; title: string; instructions: string; expiresAt: string; tokenHash: string; linkEnvelope: SecretEnvelope }, actor: string) {
    const { error } = await database().rpc('secret_create_request', {
        p_id: input.id, p_language: input.language, p_title: input.title, p_instructions: input.instructions, p_expires_at: input.expiresAt,
        p_token_hash: input.tokenHash, p_link_ciphertext: input.linkEnvelope, p_link_key_id: input.linkEnvelope.kid, p_actor: actor,
    });
    if (!error) return;
    if (error.code === '23505') throw new SecretStoreError('conflict', 409);
    if (/secret_(?:invalid_expiry|invalid_envelope|key_not_active)/.test(error.message ?? '')) throw new SecretStoreError('invalid', 400);
    throw unavailable();
}

/** Returns ciphertext only through the auditing function, so every reveal or copy is recorded. */
export async function revealSecretCiphertext(id: string, actor: string): Promise<SecretEnvelope | null> {
    const { data, error } = await database().rpc('secret_reveal', { p_id: id, p_actor: actor });
    if (error) throw unavailable();
    if (data === null) return null;
    const envelope = secretEnvelopeSchema.safeParse(data);
    if (!envelope.success) throw unavailable();
    return envelope.data;
}
export async function readRequestLinkEnvelope(id: string): Promise<SecretEnvelope | null> {
    const { data, error } = await database().from('secret_items').select('request_link_ciphertext').eq('id', id)
        .is('deleted_at', null).is('received_at', null).is('revoked_at', null).maybeSingle();
    if (error) throw unavailable();
    if (!data?.request_link_ciphertext) return null;
    const envelope = secretEnvelopeSchema.safeParse(data.request_link_ciphertext);
    if (!envelope.success) throw unavailable();
    return envelope.data;
}
/** Re-encryption needs the current ciphertext without counting as a display. */
export async function readCiphertextForReencryption(id: string): Promise<{ secret: SecretEnvelope | null; link: SecretEnvelope | null }> {
    const { data, error } = await database().from('secret_items').select('ciphertext,request_link_ciphertext').eq('id', id).is('deleted_at', null).maybeSingle();
    if (error) throw unavailable();
    const parse = (value: unknown) => value ? secretEnvelopeSchema.safeParse(value).data ?? null : null;
    return { secret: parse(data?.ciphertext), link: parse(data?.request_link_ciphertext) };
}
async function callBoolean(name: string, parameters: Record<string, unknown>): Promise<boolean> {
    const { data, error } = await database().rpc(name, parameters);
    if (error) throw unavailable();
    return data === true;
}
export const revokeSecretRequest = (id: string, actor: string) => callBoolean('secret_revoke_request', { p_id: id, p_actor: actor });
export const deleteSecretItem = (id: string, actor: string) => callBoolean('secret_delete', { p_id: id, p_actor: actor });
export const reencryptSecretItem = (id: string, fromKeyId: string, envelope: SecretEnvelope, actor: string) =>
    callBoolean('secret_reencrypt', { p_id: id, p_from_key: fromKeyId, p_ciphertext: envelope, p_actor: actor });
export const reencryptSecretLink = (id: string, fromKeyId: string, envelope: SecretEnvelope, actor: string) =>
    callBoolean('secret_reencrypt_link', { p_id: id, p_from_key: fromKeyId, p_link_ciphertext: envelope, p_actor: actor });
