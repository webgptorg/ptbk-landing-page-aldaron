import { createHash } from 'node:crypto';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
vi.mock('server-only', () => ({}));
const mocks = vi.hoisted(() => ({ from: vi.fn(), access: vi.fn(), user: vi.fn() }));
vi.mock('@/lib/pavol-avatar/config', () => ({
    assertAvatarRequest: vi.fn(), getAvatarOrigin: (req: Request) => new URL(req.url).origin.replace('www.', ''),
}));
vi.mock('@/lib/pavol-avatar/access', () => ({ getAvatarAccess: mocks.access }));
vi.mock('@/lib/pavol-avatar/auth', () => ({ getAvatarPrincipal: mocks.user }));
vi.mock('@/lib/pavol-avatar/database', () => ({ getAvatarDatabase: () => ({ from: mocks.from }) }));
import { authorize, exchange, discovery } from './chatgpt';
import { readConnectorPrincipal } from './credentials';
const origin = 'https://www.pavolhejny.com';
const issuer = origin + '/api/pavol-avatar/oauth';
const verifier = 'x'.repeat(43);
const common = { client_id: 'https://chatgpt.com/oauth/client.json', resource: origin + '/api/pavol-avatar/mcp',
    redirect_uri: 'https://chatgpt.com/connector_platform_oauth_redirect' };
const url = issuer + '/authorize?' + new URLSearchParams({ ...common, state:'abc', response_type:'code',
    code_challenge_method:'S256', code_challenge:createHash('sha256').update(verifier).digest('base64url') });
const post = (values: Record<string,string>, source = origin) => new Request(url, {
    method:'POST', headers:{ origin:source }, body:new URLSearchParams(values),
});
const redeem = (code:string, key = verifier) => exchange(new Request(issuer + '/token', {
    method:'POST', body:new URLSearchParams({ ...common, code, code_verifier:key, grant_type:'authorization_code' }),
}));
const user = { id:'one', email:'member@example.org' };
let row: Record<string,string|null>;
afterEach(() => { vi.unstubAllGlobals(); });
beforeEach(() => {
    vi.stubGlobal('fetch', async () => Response.json({
        client_id:common.client_id, redirect_uris:[common.redirect_uri], token_endpoint_auth_methods_supported:['none'],
    }));
    row = {};
    mocks.user.mockResolvedValue(user);
    mocks.access.mockResolvedValue({ plan:'full' });
    mocks.from.mockImplementation((table:string) => {
        let matches = true;
        let patch = {};
        const query = {
            select: () => query, count:0,
            insert: (data:typeof row) => { row = { ...data, created_at:new Date().toISOString(), revoked_at:null }; return {}; },
            update: (data:typeof row) => { patch = data; return query; },
            eq: (field:string, value:string) => { matches &&= row[field] === value; return query; },
            gt: (field:string, value:string) => { matches &&= (row[field] ?? '') > value; return query; },
            is: (field:string, value:null) => { matches &&= row[field] === value; return query; },
            maybeSingle: () => {
                if (table === 'avatar_principals') return { data:user };
                if (matches) Object.assign(row,patch);
                return { data:matches ? row : null };
            },
        };
        return query;
    });
});
async function consent() {
    const html = await (await authorize(new Request(url))).text();
    const choice = html.match(/value="([a-f0-9]{64})"/)?.[1] ?? '';
    const response = await authorize(post({ choice }));
    expect(response.status).toBe(303);
    const target = new URL(response.headers.get('location')!);
    expect(target.searchParams.get('iss')).toBe(issuer);
    expect(target.searchParams.get('state')).toBe('abc');
    return target.searchParams.get('code')!;
}
it('pins the callback, audience, issuer and PKCE method', async () => {
    for (const field of ['redirect_uri','client_id','resource','code_challenge_method','response_type']) {
        const bad = new URL(url);
        bad.searchParams.set(field,'invalid');
        expect((await authorize(new Request(bad))).status).toBe(400);
    }
    const meta = await discovery(new Request(origin + '/.well-known/oauth-protected-resource/api/pavol-avatar/mcp')).json();
    expect(meta.authorization_servers).toEqual([issuer]);
});
it('requires explicit same-origin consent with current entitlement', async () => {
    expect((await authorize(post({choice:'yes'}))).status).toBe(400);
    expect((await authorize(post({choice:'deny'},'https://example.org'))).status).toBe(400);
    expect((await authorize(post({choice:'deny'}))).headers.get('location')).toContain('access_denied');
    mocks.access.mockResolvedValue({ plan:'free' });
    expect(await (await authorize(new Request(url))).text()).not.toContain('<form');
    expect(row).toEqual({});
});
it('exchanges once and enforces revocation, audience and expiry', async () => {
    const code = await consent();
    expect((await redeem(code,'z'.repeat(43))).status).toBe(400);
    const { access_token } = await (await redeem(code)).json();
    expect((await redeem(code)).status).toBe(400);
    const check = (endpoint = common.resource) => readConnectorPrincipal(new Request(endpoint,
        { headers:{ Authorization:'Bearer ' + access_token } }));
    expect(await check()).toEqual(user);
    expect(await check(common.resource.replace('.com','.cz'))).toBeNull();
    row.revoked_at = 'revoked';
    expect(await check()).toBeNull();
    row.revoked_at = null;
    row.created_at = new Date(0).toISOString();
    expect(await check()).toBeNull();
});
it('rejects stale grants', async () => {
    const code = await consent();
    row.created_at = new Date(0).toISOString();
    expect((await redeem(code)).status).toBe(400);
});
it('recognizes the www host even when domain routing strips the prefix', async () => {
    const path = '/.well-known/oauth-authorization-server/api/pavol-avatar/oauth';
    const forwarded = new Request(origin + path, { headers:{ 'x-forwarded-host':'www.pavolhejny.com' } });
    expect((await discovery(forwarded).json()).issuer).toBe(issuer);
    expect(discovery(new Request('https://pavolhejny.com' + path)).status).toBe(404);
});

it('supports the dashboard CIMD pair without resource and binds grants to that pair', async () => {
    const client_id = 'https://chatgpt.com/oauth/-BSm7jE_Q7H2/client.json';
    const redirect_uri = 'https://chatgpt.com/connector/oauth/-BSm7jE_Q7H2';
    vi.stubGlobal('fetch', async () => Response.json({
        client_id, redirect_uris:[redirect_uri], token_endpoint_auth_methods_supported:['none'],
    }));
    const target = new URL(url);
    target.searchParams.set('client_id', client_id);
    target.searchParams.delete('resource');
    expect((await authorize(new Request(target))).status).toBe(400);
    target.searchParams.set('redirect_uri', redirect_uri);
    const html = await (await authorize(new Request(target))).text();
    const choice = html.match(/value="([a-f0-9]{64})"/)?.[1] ?? '';
    const grant = await authorize(new Request(target,{method:'POST',headers:{origin},body:new URLSearchParams({choice})}));
    const callback = new URL(grant.headers.get('location')!);
    expect(callback.origin + callback.pathname).toBe(redirect_uri);
    const code = callback.searchParams.get('code')!;
    expect((await redeem(code)).status).toBe(400);
    const body = new URLSearchParams({ code, client_id, redirect_uri, code_verifier:verifier, grant_type:'authorization_code' });
    expect((await exchange(new Request(issuer + '/token', { method:'POST', body }))).status).toBe(200);
    target.searchParams.set('resource', origin + '/other');
    expect((await authorize(new Request(target))).status).toBe(400);
});
