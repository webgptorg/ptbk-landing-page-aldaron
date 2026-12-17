import { randomUUID } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { PGlite } from '@electric-sql/pglite';
import { describe, expect, it } from 'vitest';
import {
    createRequestToken, decryptSecretEnvelope, directEnvelopeContext, encryptSecretForRecipient, generateRecipientKey,
    requestEnvelopeContext, requestLinkEnvelopeContext, requestTokenHash, unlockRecipientKey,
} from './secretCrypto';

const iterations = 100_000;
async function database() {
    const db = new PGlite();
    await db.exec('CREATE ROLE anon; CREATE ROLE authenticated; CREATE ROLE service_role BYPASSRLS;');
    await db.exec(readFileSync('migrations/2026-12-1700-secrets.sql', 'utf8'));
    await db.exec('SET ROLE service_role');
    return db;
}
async function createKey(db: PGlite, passphrase = 'fictional passphrase 1') {
    const key = await generateRecipientKey(passphrase, { iterations });
    await db.query('SELECT secret_create_recipient_key($1,$2,$3,$4,$5,$6)', [key.id, key.publicKey, key.fingerprint, key.wrappedPrivateKey, key.recoveryWrappedPrivateKey, 'admin']);
    return key;
}
async function createRequest(db: PGlite, key: { id: string; publicKey: Parameters<typeof encryptSecretForRecipient>[1]['publicKey'] }, hours = 24) {
    const id = randomUUID(), token = createRequestToken();
    const link = await encryptSecretForRecipient(token, key, requestLinkEnvelopeContext(id));
    await db.query(`SELECT secret_create_request($1,'cs','Fictional access','Paste the test key',now()+make_interval(hours=>$2),$3,$4,$5,'admin')`,
        [id, hours, await requestTokenHash(token), link, key.id]);
    return { id, token, hash: await requestTokenHash(token) };
}
const one = async <T,>(db: PGlite, query: string, parameters: unknown[]) => (await db.query<{ v: T }>(query, parameters)).rows[0].v;

describe('Secrets storage', () => {
    it('accepts a requested secret exactly once, idempotently for its own retry, and never stores plaintext', async () => {
        const db = await database();
        try {
            const key = await createKey(db);
            const request = await createRequest(db, key);
            const read = await db.query('SELECT id,title,state FROM secret_read_request($1)', [request.hash]);
            expect(read.rows).toEqual([{ id: request.id, title: 'Fictional access', state: 'pending' }]);

            const envelope = await encryptSecretForRecipient({ secret: 'FAKE-PASSWORD-123' }, key, requestEnvelopeContext(request.id));
            const submission = randomUUID();
            const submit = (sub: string, body: unknown) => one<string>(db, "SELECT secret_submit_requested($1,$2,$3,'Tester','tester@example.test') AS v", [request.hash, sub, body]);
            // A ciphertext bound to another item is refused.
            expect(await submit(submission, await encryptSecretForRecipient({ secret: 'x' }, key, requestEnvelopeContext(randomUUID())))).toBe('invalid');
            expect(await submit(submission, envelope)).toBe('received');
            expect(await submit(submission, envelope)).toBe('received');
            expect(await submit(randomUUID(), envelope)).toBe('already_received');
            expect((await db.query('SELECT state FROM secret_read_request($1)', [request.hash])).rows).toEqual([{ state: 'received' }]);

            const dump = JSON.stringify((await db.query('SELECT * FROM secret_items')).rows) + JSON.stringify((await db.query('SELECT * FROM secret_audit_events')).rows);
            expect(dump).not.toContain('FAKE-PASSWORD-123');
            expect(dump).not.toContain(request.token);
            expect((await db.query<{ action: string }>('SELECT action, actor FROM secret_audit_events ORDER BY id')).rows.map((row) => row.action))
                .toEqual(['key_created', 'request_created', 'secret_received']);

            const revealed = await one<unknown>(db, 'SELECT secret_reveal($1,$2) AS v', [request.id, 'admin']);
            const unlocked = await unlockRecipientKey(key, 'fictional passphrase 1');
            expect(await decryptSecretEnvelope(revealed as typeof envelope, unlocked, requestEnvelopeContext(request.id))).toEqual({ secret: 'FAKE-PASSWORD-123' });
            expect((await db.query('SELECT view_count, has_ciphertext FROM secret_admin_items WHERE id=$1', [request.id])).rows).toEqual([{ view_count: 1, has_ciphertext: true }]);

            expect(await one<boolean>(db, 'SELECT secret_delete($1,$2) AS v', [request.id, 'admin'])).toBe(true);
            expect((await db.query('SELECT ciphertext, request_token_hash, request_link_ciphertext, deleted_at IS NOT NULL AS deleted FROM secret_items WHERE id=$1', [request.id])).rows)
                .toEqual([{ ciphertext: null, request_token_hash: null, request_link_ciphertext: null, deleted: true }]);
            expect(await one<unknown>(db, 'SELECT secret_reveal($1,$2) AS v', [request.id, 'admin'])).toBeNull();
            expect(await submit(submission, envelope)).toBe('not_found');
        } finally { await db.close(); }
    }, 60_000);

    it('closes revoked and expired requests and refuses ciphertext for a retired key', async () => {
        const db = await database();
        try {
            const key = await createKey(db);
            const revoked = await createRequest(db, key);
            expect(await one<boolean>(db, 'SELECT secret_revoke_request($1,$2) AS v', [revoked.id, 'admin'])).toBe(true);
            expect(await one<boolean>(db, 'SELECT secret_revoke_request($1,$2) AS v', [revoked.id, 'admin'])).toBe(false);
            const envelope = await encryptSecretForRecipient({ secret: 'x' }, key, requestEnvelopeContext(revoked.id));
            expect(await one<string>(db, "SELECT secret_submit_requested($1,$2,$3,'','') AS v", [revoked.hash, randomUUID(), envelope])).toBe('closed');

            const expiring = await createRequest(db, key);
            await db.exec('RESET ROLE');
            await db.query("UPDATE secret_items SET expires_at = now() - interval '1 second' WHERE id=$1", [expiring.id]);
            await db.exec('SET ROLE service_role');
            const late = await encryptSecretForRecipient({ secret: 'x' }, key, requestEnvelopeContext(expiring.id));
            expect(await one<string>(db, "SELECT secret_submit_requested($1,$2,$3,'','') AS v", [expiring.hash, randomUUID(), late])).toBe('expired');
            await expect(db.query(`SELECT secret_create_request($1,'cs','x','',now()+interval '40 days',$2,$3,$4,'admin')`,
                [randomUUID(), 'a'.repeat(64), {}, key.id])).rejects.toThrow();

            const pending = await createRequest(db, key);
            const rotated = await createKey(db, 'fictional passphrase 2');
            expect((await db.query("SELECT id FROM secret_recipient_keys WHERE status='active'")).rows).toEqual([{ id: rotated.id }]);
            const stale = await encryptSecretForRecipient({ secret: 'x' }, key, requestEnvelopeContext(pending.id));
            expect(await one<string>(db, "SELECT secret_submit_requested($1,$2,$3,'','') AS v", [pending.hash, randomUUID(), stale])).toBe('stale_key');
            expect(await one<string>(db, 'SELECT secret_destroy_recipient_key($1,$2) AS v', [rotated.id, 'admin'])).toBe('active');
            expect(await one<string>(db, 'SELECT secret_destroy_recipient_key($1,$2) AS v', [key.id, 'admin'])).toBe('in_use');
            for (const item of [revoked, expiring, pending]) await db.query('SELECT secret_delete($1,$2)', [item.id, 'admin']);
            expect(await one<string>(db, 'SELECT secret_destroy_recipient_key($1,$2) AS v', [key.id, 'admin'])).toBe('destroyed');
            expect((await db.query('SELECT wrapped_private_key FROM secret_recipient_keys WHERE id=$1', [key.id])).rows).toEqual([{ wrapped_private_key: null }]);
        } finally { await db.close(); }
    }, 60_000);

    it('deduplicates direct submissions by their client ID and rejects a different payload under the same ID', async () => {
        const db = await database();
        try {
            const key = await createKey(db);
            const id = randomUUID();
            const envelope = await encryptSecretForRecipient({ secret: 'FAKE' }, key, directEnvelopeContext(id));
            const submit = (body: unknown) => one<string>(db, "SELECT secret_submit_direct($1,$2,'Test purpose','Tester','','cs') AS v", [id, body]);
            expect(await submit(envelope)).toBe('received');
            expect(await submit(envelope)).toBe('received');
            expect(await submit(await encryptSecretForRecipient({ secret: 'OTHER' }, key, directEnvelopeContext(id)))).toBe('conflict');
            expect(await one<string>(db, "SELECT secret_submit_direct($1,$2,'','','','cs') AS v", [randomUUID(), envelope])).toBe('invalid');
            expect((await db.query('SELECT count(*)::int AS n FROM secret_items')).rows).toEqual([{ n: 1 }]);
        } finally { await db.close(); }
    }, 60_000);

    it('limits by fixed windows and exposes nothing to public database roles', async () => {
        const db = await database();
        try {
            const key = 'submit:' + 'a'.repeat(64);
            const hits = [];
            for (let index = 0; index < 4; index++) hits.push(await one<boolean>(db, 'SELECT secret_rate_limit_hit($1,3,600) AS v', [key]));
            expect(hits).toEqual([true, true, true, false]);
            await db.exec('RESET ROLE');
            for (const role of ['anon', 'authenticated']) {
                const rows = await db.query<Record<string, boolean>>(`SELECT
                    has_table_privilege('${role}','secret_items','SELECT') AS items, has_table_privilege('${role}','secret_recipient_keys','SELECT') AS keys,
                    has_table_privilege('${role}','secret_audit_events','SELECT') AS audit, has_table_privilege('${role}','secret_admin_items','SELECT') AS view,
                    has_function_privilege('${role}','secret_read_request(text)','EXECUTE') AS read,
                    has_function_privilege('${role}','secret_submit_direct(uuid,jsonb,text,text,text,text)','EXECUTE') AS submit,
                    has_function_privilege('${role}','secret_reveal(uuid,text)','EXECUTE') AS reveal`);
                expect(Object.values(rows.rows[0]).every((value) => value === false)).toBe(true);
            }
            expect((await db.query("SELECT bool_and(relrowsecurity) AS rls FROM pg_class WHERE relname IN ('secret_items','secret_recipient_keys','secret_audit_events','secret_rate_limits')")).rows)
                .toEqual([{ rls: true }]);
        } finally { await db.close(); }
    }, 30_000);
});
