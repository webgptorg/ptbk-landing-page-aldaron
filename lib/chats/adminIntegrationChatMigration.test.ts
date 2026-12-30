import { randomUUID } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { PGlite } from '@electric-sql/pglite';
import { expect, it } from 'vitest';

const sql = (name: string) => readFileSync(`migrations/${name}.sql`, 'utf8');
const avatarId = 'cad89f1a-21bf-47f0-a93e-72bc33f5fe3f';
const period = '2026-12-01T00:00:00Z';

it('lists Telegram and MCP threads by channel, keeps quotas for everybody without an explicit grant, and keeps web keys stable', async () => {
    const db = new PGlite();
    try {
        await db.exec(`CREATE ROLE anon; CREATE ROLE authenticated; CREATE ROLE service_role BYPASSRLS;
            CREATE TABLE messages(id uuid PRIMARY KEY, title text, domain text, agent_id uuid);
            CREATE TABLE workshop_agents(id uuid PRIMARY KEY, name text, book_source text, is_enabled boolean, updated_at timestamptz DEFAULT now());
            CREATE TABLE promptbook_orders(id text PRIMARY KEY);
            GRANT SELECT ON messages TO service_role;`);
        for (const migration of ['2026-10-2800-admin-users', '2026-11-2000-licensing-api-admin-permissions',
            '2026-11-0200-message-chat-history', '2026-11-0201-personal-chat-sources', '2026-11-0302-message-chat-attachments',
            '2026-11-1600-pavol-full-avatar', '2026-11-1700-public-chat-voice', '2026-11-1700-pavol-avatar-commerce',
            '2026-11-1702-pavol-avatar-conversations', '2026-11-1703-pavol-avatar-integrations', '2026-12-0700-admin-website-chats']) await db.exec(sql(migration));

        const [pavol, member, webChat] = Array.from({ length: 3 }, randomUUID);
        await db.query('INSERT INTO avatar_principals(id,email) VALUES ($1,$2),($3,$4)', [pavol, 'owner@example.test', member, 'member@example.test']);
        const webRequest = randomUUID();
        await db.query("SELECT avatar_begin_website_chat_turn($1,$2,$3,'Web question','cs',$4,5,'[]',$5,NULL,NULL)", [member, webChat, webRequest, period, avatarId]);
        await db.exec(sql('2026-12-1701-avatar-integration-chats'));

        type Event = { isNew: boolean; turn: { id: string; quota_exempt: boolean } };
        const begin = (principal: string, conversation: string, request: string, channel: string, telegramUser: string | null, exempt: boolean, limit = 1) =>
            db.query<{ event: Event }>("SELECT avatar_begin_integration_chat_turn($1,$2,$3,'Integration question',$4,'cs',$5,$6,'[]',$7,$8,$9) AS event",
                [principal, conversation, request, channel, period, limit, avatarId, telegramUser, exempt]).then((result) => result.rows[0].event);
        const usage = async (principal: string) => (await db.query<{ used: number }>('SELECT used FROM avatar_usage WHERE principal_id=$1', [principal])).rows[0]?.used ?? 0;

        // Without a grant, exemption is refused by the database itself, whatever the server asks for.
        const ownerTelegram = randomUUID();
        await expect(begin(pavol, ownerTelegram, randomUUID(), 'telegram', '1001', true)).rejects.toThrow(/avatar_grant_missing/);
        await db.query("INSERT INTO pavol_avatar_channel_grants(email,channel,created_by) VALUES ('owner@example.test','telegram','admin')");
        await expect(db.query("INSERT INTO pavol_avatar_channel_grants(email,channel,created_by) VALUES ('owner@example.test','telegram','admin')")).rejects.toThrow();
        // MCP never becomes exempt through a Telegram grant.
        await expect(begin(pavol, randomUUID(), randomUUID(), 'mcp', null, true)).rejects.toThrow(/avatar_grant_missing/);

        for (let index = 0; index < 3; index++) {
            const event = await begin(pavol, ownerTelegram, randomUUID(), 'telegram', '1001', true);
            expect(event.isNew).toBe(true);
            await db.query("SELECT avatar_finish_chat_turn($1,NULL,'Provider outage',NULL,0,0)", [event.turn.id]);
        }
        expect(await usage(pavol)).toBe(0);
        const retried = randomUUID();
        expect((await begin(pavol, ownerTelegram, retried, 'telegram', '1001', true)).isNew).toBe(true);
        expect((await begin(pavol, ownerTelegram, retried, 'telegram', '1001', true)).isNew).toBe(false);

        // An ordinary Telegram user keeps the shared allowance, and failures return it as before.
        const memberTelegram = randomUUID();
        const first = await begin(member, memberTelegram, randomUUID(), 'telegram', '2002', false, 2);
        expect(await usage(member)).toBe(2);
        await expect(begin(member, memberTelegram, randomUUID(), 'telegram', '2002', false, 2)).rejects.toThrow(/avatar_quota_exceeded/);
        await db.query("SELECT avatar_finish_chat_turn($1,'Reply',NULL,'model',1,2)", [first.turn.id]);
        await db.query("SELECT avatar_begin_integration_chat_turn($1,$2,$3,'Via MCP','mcp','en',$4,10,'[]',$5,NULL,false)", [member, randomUUID(), randomUUID(), period, avatarId]);
        // Separate users never share a thread.
        await expect(begin(member, ownerTelegram, randomUUID(), 'telegram', '2002', false, 10)).rejects.toThrow(/avatar_conversation_forbidden/);

        await db.query("UPDATE pavol_avatar_channel_grants SET revoked_at=now(), revoked_by='admin'");
        await expect(begin(pavol, ownerTelegram, randomUUID(), 'telegram', '1001', true)).rejects.toThrow(/avatar_grant_missing/);

        await db.exec('SET ROLE service_role');
        const rows = (await db.query<{ chat_key: string; channel: string; external_identity: string | null; account_email: string; agent_id: string; turn_count: number }>(
            'SELECT chat_key,channel,external_identity,account_email,agent_id,turn_count FROM admin_chat_conversations ORDER BY channel, account_email')).rows;
        expect(rows).toEqual([
            { chat_key: `avatar-mcp:${rows[0].chat_key.split(':')[1]}`, channel: 'mcp', external_identity: null, account_email: 'member@example.test', agent_id: avatarId, turn_count: 1 },
            { chat_key: `avatar-telegram:${memberTelegram}`, channel: 'telegram', external_identity: 'telegram:2002', account_email: 'member@example.test', agent_id: avatarId, turn_count: 1 },
            { chat_key: `avatar-telegram:${ownerTelegram}`, channel: 'telegram', external_identity: 'telegram:1001', account_email: 'owner@example.test', agent_id: avatarId, turn_count: 4 },
            { chat_key: `avatar-account:${webChat}`, channel: 'web', external_identity: null, account_email: 'member@example.test', agent_id: avatarId, turn_count: 1 },
        ]);
        expect((await db.query("SELECT count(*) FILTER (WHERE quota_exempt)::int AS exempt FROM admin_chat_turns WHERE chat_key=$1", [`avatar-telegram:${ownerTelegram}`])).rows)
            .toEqual([{ exempt: 4 }]);
        // Anonymous Telegram uses the same atomic reservation with its own principal and daily period.
        const guest = randomUUID(), thread = randomUUID(), update = randomUUID();
        await db.query('INSERT INTO avatar_principals(id,email) VALUES ($1,$2)', [guest, 'telegram:' + 'b'.repeat(64)]);
        const reserve = (request = randomUUID() as string) => begin(guest, thread, request, 'telegram', '9988', false, 10);
        const initial = await reserve(update);
        expect((await reserve(update)).isNew).toBe(false);
        for (let i = 1; i < 10; i++) await reserve();
        await expect(reserve()).rejects.toThrow(/avatar_quota_exceeded/);
        await db.query("SELECT avatar_finish_chat_turn($1,NULL,'Provider outage',NULL,0,0)", [initial.turn.id]);
        await reserve();
        expect(await usage(guest)).toBe(10);
        await db.exec('RESET ROLE');
        for (const role of ['anon', 'authenticated']) {
            await db.exec(`SET ROLE ${role}`);
            await expect(db.query('SELECT * FROM admin_chat_conversations')).rejects.toThrow();
            await expect(db.query('SELECT * FROM pavol_avatar_channel_grants')).rejects.toThrow();
            await db.exec('RESET ROLE');
        }
    } finally { await db.close(); }
}, 60_000);


it('seeds the editable homepage Book and adds independent private website histories without changing old sources', async () => {
    const db = new PGlite();
    try {
        await db.exec(`CREATE ROLE anon; CREATE ROLE authenticated; CREATE ROLE service_role BYPASSRLS;
            CREATE TABLE messages(id uuid PRIMARY KEY, title text, domain text, agent_id uuid);
            CREATE TABLE workshop_agents(id uuid PRIMARY KEY, name text, book_source text, is_enabled boolean, updated_at timestamptz DEFAULT now());
            CREATE TABLE promptbook_orders(id text PRIMARY KEY);
            GRANT SELECT ON messages TO service_role;`);
        for (const migration of ['2026-10-2800-admin-users', '2026-11-2000-licensing-api-admin-permissions',
            '2026-11-0200-message-chat-history', '2026-11-0201-personal-chat-sources', '2026-11-0302-message-chat-attachments',
            '2026-11-1102-comparison-adviser', '2026-11-1600-pavol-full-avatar', '2026-11-1700-public-chat-voice',
            '2026-11-1700-pavol-avatar-commerce', '2026-11-1702-pavol-avatar-conversations', '2026-11-1703-pavol-avatar-integrations',
            '2026-12-0700-admin-website-chats', '2026-12-1701-avatar-integration-chats']) await db.exec(sql(migration));
        const migration = sql('2026-12-3000-promptbook-homepage-agent');
        const id = '8c9b3d2c-7c06-4bc3-9c2b-28bdb3d197ea';
        const conversation = randomUUID(), request = randomUUID();
        const insert = (source: string, agent: string | null = null) => db.query("INSERT INTO message_chat_turns(source_key,conversation_id,request_id,request_hash,question,agent_id) VALUES ($1,$2,$3,$4,'Question',$5)", [source, conversation, request, 'a'.repeat(64), agent]);
        await insert('pavol-cs'); await insert('site-comparison-en');
        await db.exec(migration);
        const book = await db.query<{ book_source: string; is_enabled: boolean }>('SELECT book_source,is_enabled FROM workshop_agents WHERE id=$1', [id]);
        expect(book.rows[0].is_enabled).toBe(true);
        const { createAgentModelRequirements } = await import('@promptbook/core');
        const compiled = await createAgentModelRequirements(book.rows[0].book_source as Parameters<typeof createAgentModelRequirements>[0]);
        expect(compiled.systemMessage).toContain('managed implementation');
        await db.query("UPDATE workshop_agents SET book_source='Edited Book', is_enabled=false WHERE id=$1", [id]);
        await db.exec(migration);
        expect((await db.query('SELECT book_source,is_enabled FROM workshop_agents WHERE id=$1', [id])).rows).toEqual([{ book_source: 'Edited Book', is_enabled: false }]);
        // Update the dedicated Book, preserving any editor changes and its disabled state.
        const otherAgents = (await db.query('SELECT id,book_source,is_enabled FROM workshop_agents WHERE id<>$1 ORDER BY id', [id])).rows;
        const productMigration = sql('2026-12-3001-promptbook-homepage-product-agent');
        await db.exec(productMigration);
        const updated = (await db.query<{ book_source: string; is_enabled: boolean }>('SELECT book_source,is_enabled FROM workshop_agents WHERE id=$1', [id])).rows[0];
        expect(updated.book_source).toMatch(/^Edited Book/);
        expect(updated.book_source).toContain('product and business adviser');
        expect(updated.book_source).toContain('discovery call');
        expect(updated.is_enabled).toBe(false);
        await db.exec(productMigration);
        expect((await db.query('SELECT book_source,is_enabled FROM workshop_agents WHERE id=$1', [id])).rows).toEqual([updated]);
        expect((await db.query('SELECT id,book_source,is_enabled FROM workshop_agents WHERE id<>$1 ORDER BY id', [id])).rows).toEqual(otherAgents);
        const businessMigration = sql('2026-12-3003-homepage-business-offer');
        await db.exec(businessMigration);
        const business = (await db.query<{ book_source: string; is_enabled: boolean }>('SELECT book_source,is_enabled FROM workshop_agents WHERE id=$1', [id])).rows[0];
        expect(business.book_source).toMatch(/^Edited Book/);
        expect(business.book_source).toContain('CZK 50,000 pilot');
        expect(business.book_source).toContain('CZK 50,000 annual licence');
        expect(business.is_enabled).toBe(false);
        await db.exec(businessMigration);
        expect((await db.query('SELECT book_source,is_enabled FROM workshop_agents WHERE id=$1', [id])).rows).toEqual([business]);
        expect((await db.query('SELECT id,book_source,is_enabled FROM workshop_agents WHERE id<>$1 ORDER BY id', [id])).rows).toEqual(otherAgents);

        await insert('site-homepage-cs', id); await insert('site-homepage-en', id);
        await expect(insert('site-homepage-cs', id)).rejects.toThrow();
        await expect(insert('site-arbitrary-cs', id)).rejects.toThrow();
        const rows = (await db.query<{ source_key: string; source: string; agent_id: string }>('SELECT source_key,source,agent_id FROM admin_chat_conversations ORDER BY source_key')).rows;
        expect(rows.map(({ source_key, source }) => ({ source_key, source }))).toEqual([
            { source_key: 'pavol-cs', source: 'homepage' }, { source_key: 'site-comparison-en', source: 'comparison' },
            { source_key: 'site-homepage-cs', source: 'promptbook-homepage' }, { source_key: 'site-homepage-en', source: 'promptbook-homepage' },
        ]);
        expect(rows.slice(2).every(row => row.agent_id === id)).toBe(true);
        for (const role of ['anon', 'authenticated']) {
            await db.exec(`SET ROLE ${role}`);
            await expect(db.query('SELECT * FROM admin_chat_conversations')).rejects.toThrow();
            await expect(db.query('SELECT * FROM message_chat_turns')).rejects.toThrow();
            await db.exec('RESET ROLE');
        }
    } finally { await db.close(); }
}, 60_000);
