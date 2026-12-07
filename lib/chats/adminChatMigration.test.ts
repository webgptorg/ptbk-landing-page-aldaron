import { randomUUID } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { PGlite } from '@electric-sql/pglite';
import { expect, it } from 'vitest';

const sql = (name: string) => readFileSync(`migrations/${name}.sql`, 'utf8');

it('unifies original private histories with exact new attribution and no duplicate storage', async () => {
    const db = new PGlite();
    try {
        await db.exec(`CREATE ROLE anon; CREATE ROLE authenticated; CREATE ROLE service_role BYPASSRLS;
            CREATE TABLE messages(id uuid PRIMARY KEY, title text, domain text, agent_id uuid);
            CREATE TABLE workshop_agents(id uuid PRIMARY KEY, name text, book_source text, is_enabled boolean);
            CREATE TABLE promptbook_orders(id text PRIMARY KEY);
            GRANT SELECT ON messages TO service_role;`);
        for (const migration of ['2026-10-2800-admin-users', '2026-11-2000-licensing-api-admin-permissions',
            '2026-11-0200-message-chat-history', '2026-11-0201-personal-chat-sources', '2026-11-0302-message-chat-attachments',
            '2026-11-1600-pavol-full-avatar', '2026-11-1700-public-chat-voice', '2026-11-1700-pavol-avatar-commerce',
            '2026-11-1702-pavol-avatar-conversations']) await db.exec(sql(migration));

        const [message, actualAgent, currentAgent, conversation, browser, principal, accountChat, mcpChat] = Array.from({ length: 8 }, randomUUID);
        const hash = 'a'.repeat(64);
        await db.query('INSERT INTO messages VALUES ($1,$2,$3,$4)', [message, 'Source title', 'pavolhejny.com', currentAgent]);
        await db.query('INSERT INTO avatar_principals(id,email) VALUES ($1,$2)', [principal, 'reader@example.test']);
        const insert = (source: string, messageId: string | null, question: string) => db.query(
            'INSERT INTO message_chat_turns(source_key,message_id,conversation_id,request_id,request_hash,question) VALUES ($1,$2,$3,$4,$5,$6)',
            [source, messageId, conversation, randomUUID(), hash, question]);
        await insert('pavol-en', null, 'Existing homepage');
        await insert('site-pavol-avatar-cs', null, 'Existing anonymous avatar');
        await insert('message', message, 'Existing message');
        await db.query('INSERT INTO admin_users(username,password_hash,permissions) VALUES ($1,$2,$3)', ['old-reader', `scrypt-32768-8-3:${'a'.repeat(32)}:${'a'.repeat(128)}`, ['messages']]);
        await db.exec(sql('2026-12-0700-admin-website-chats'));
        expect((await db.query('SELECT permissions FROM admin_users')).rows).toEqual([{ permissions: ['messages'] }]);
        await db.query('UPDATE admin_users SET permissions=$1', [['chats']]);

        const messageKey = `message:${message}:${conversation}`;
        const legacy = await db.query('SELECT agent_ids,legacy_attribution FROM admin_chat_conversations WHERE chat_key=$1', [messageKey]);
        expect(legacy.rows).toEqual([{ agent_ids: [currentAgent], legacy_attribution: true }]);
        await db.query(`INSERT INTO message_chat_turns(message_id,conversation_id,request_id,request_hash,question,agent_id,browser_id)
            VALUES ($1,$2,$3,$4,'Captured with real agent',$5,$6)`, [message, conversation, randomUUID(), hash, actualAgent, browser]);
        await db.query("UPDATE message_chat_turns SET browser_id=$1 WHERE source_key='pavol-en'", [browser]);

        const period = '2026-12-01T00:00:00Z';
        const request = randomUUID();
        const avatarId = 'cad89f1a-21bf-47f0-a93e-72bc33f5fe3f';
        const begin = (browserId: string) => db.query<{ event: { isNew: boolean; turn: { id: string } } }>(
            "SELECT avatar_begin_website_chat_turn($1,$2,$3,'Account question','en',$4,5,'[]',$5,$6,$7::jsonb) AS event",
            [principal, accountChat, request, period, avatarId, browserId, JSON.stringify({ platform: 'Linux', viewport: 'wide' })]);
        const accountBrowser = randomUUID();
        const first = (await begin(accountBrowser)).rows[0].event;
        expect(first.isNew).toBe(true);
        expect((await begin(randomUUID())).rows[0].event.isNew).toBe(false);
        await db.query("SELECT avatar_finish_chat_turn($1,'Stored reply',NULL,'model',10,20)", [first.turn.id]);
        await db.query("SELECT avatar_begin_chat_turn($1,$2,$3,'Integration question','mcp','cs',$4,5,'[]')", [principal, mcpChat, randomUUID(), period]);
        expect((await db.query('SELECT used FROM avatar_usage')).rows).toEqual([{ used: 2 }]);

        await db.exec('SET ROLE service_role');
        expect((await db.query('SELECT count(*)::int AS n FROM admin_chat_conversations')).rows).toEqual([{ n: 4 }]);
        expect((await db.query('SELECT source FROM admin_chat_conversations WHERE browser_ids @> ARRAY[$1::uuid] ORDER BY source', [browser])).rows)
            .toEqual([{ source: 'homepage' }, { source: 'message' }]);
        expect((await db.query('SELECT agent_ids,legacy_attribution FROM admin_chat_conversations WHERE chat_key=$1', [messageKey])).rows)
            .toEqual([{ agent_ids: [actualAgent], legacy_attribution: false }]);
        expect((await db.query('SELECT account_email, browser_id, reply, browser_telemetry FROM admin_chat_turns WHERE conversation_id=$1', [accountChat])).rows)
            .toEqual([{ account_email: 'reader@example.test', browser_id: accountBrowser, reply: 'Stored reply', browser_telemetry: { platform: 'Linux', viewport: 'wide' } }]);
        await db.exec('RESET ROLE');
        for (const role of ['anon', 'authenticated']) {
            await db.exec(`SET ROLE ${role}`);
            await expect(db.query('SELECT * FROM admin_chat_turns')).rejects.toThrow();
            await expect(db.query('SELECT * FROM admin_chat_conversations')).rejects.toThrow();
            await db.exec('RESET ROLE');
        }
        await db.query('DELETE FROM messages WHERE id=$1', [message]);
        await db.query('DELETE FROM avatar_chat_conversations WHERE id=$1', [accountChat]);
        expect((await db.query('SELECT count(*)::int AS n FROM admin_chat_conversations')).rows).toEqual([{ n: 2 }]);
    } finally { await db.close(); }
}, 30_000);
