import { readFileSync } from 'node:fs';
import { PGlite } from '@electric-sql/pglite';
import { expect, it } from 'vitest';
it('creates a service-only expiry-aware cache with atomic warm reservations', async () => {
    const db = new PGlite();
    try {
        await db.exec('CREATE ROLE anon; CREATE ROLE authenticated; CREATE ROLE service_role BYPASSRLS;');
        await db.exec(readFileSync('migrations/2026-12-3002-website-chat-reply-cache.sql', 'utf8'));
        const key = 'a'.repeat(64);
        const claim = () => db.query<{ claimed: boolean }>('SELECT claim_website_chat_reply_cache($1) AS claimed', [key]);
        await db.exec('SET ROLE service_role');
        expect((await claim()).rows[0].claimed).toBe(true);
        expect((await claim()).rows[0].claimed).toBe(false);
        await db.query("UPDATE website_chat_reply_cache SET reply='Answer',expires_at=now()+interval '1 hour' WHERE cache_key=$1", [key]);
        expect((await claim()).rows[0].claimed).toBe(false);
        await db.query("UPDATE website_chat_reply_cache SET expires_at=now()-interval '1 minute' WHERE cache_key=$1", [key]);
        expect((await claim()).rows[0].claimed).toBe(true);
        await db.exec('RESET ROLE');
        for (const role of ['anon', 'authenticated']) {
            await db.exec(`SET ROLE ${role}`);
            await expect(db.query('SELECT * FROM website_chat_reply_cache')).rejects.toThrow();
            await expect(claim()).rejects.toThrow();
            await db.exec('RESET ROLE');
        }
    } finally { await db.close(); }
}, 30_000);
