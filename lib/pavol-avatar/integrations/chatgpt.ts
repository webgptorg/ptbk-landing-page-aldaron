import { isChatGPTOrigin } from './chatgptOrigin';
import { createHash, randomBytes, randomUUID } from 'node:crypto';
import { getAvatarPrincipal } from '@/lib/pavol-avatar/auth';
import { getAvatarAccess } from '@/lib/pavol-avatar/access';
import { assertAvatarRequest } from '@/lib/pavol-avatar/config';
import { getAvatarDatabase } from '@/lib/pavol-avatar/database';
import { hashCredential, integrationError, privateHeaders } from './credentials';

const origin = 'https://www.pavolhejny.com';
const issuer = origin + '/api/pavol-avatar/oauth';
const resource = origin + '/api/pavol-avatar/mcp';
const client = 'https://chatgpt.com/oauth/client.json';
const redirect = 'https://chatgpt.com/connector_platform_oauth_redirect';
const portalClient = 'https://chatgpt.com/oauth/-BSm7jE_Q7H2/client.json';
const portalRedirect = 'https://chatgpt.com/connector/oauth/-BSm7jE_Q7H2';
const scope = 'avatar.consult';
const lifetime = 30 * 86400;
const headers = { ...privateHeaders, 'Referrer-Policy': 'same-origin', 'X-Frame-Options': 'DENY',
    'Content-Security-Policy': "default-src 'none'; frame-ancestors 'none'; base-uri 'none'" };
const fail = (error = 'invalid_request', status = 400) => Response.json({ error }, { status, headers });

function check(request: Request, mutation = false) {
    assertAvatarRequest(request, mutation);
    return isChatGPTOrigin(request);
}

export function discovery(request: Request) {
    try {
        if (!check(request)) return fail('not_found', 404);
        const metadata = new URL(request.url).pathname.includes('oauth-protected-resource') ?
            { resource, authorization_servers: [issuer], scopes_supported: [scope], bearer_methods_supported: ['header'] } :
            { issuer, authorization_endpoint: issuer + '/authorize', token_endpoint: issuer + '/token',
                authorization_response_iss_parameter_supported: true, client_id_metadata_document_supported: true,
                grant_types_supported: ['authorization_code'], response_types_supported: ['code'],
                code_challenge_methods_supported: ['S256'], token_endpoint_auth_methods_supported: ['none'],
                scopes_supported: [scope] };
        return Response.json(metadata, { headers });
    } catch (error) { return integrationError(error); }
}

function valid(p: URLSearchParams) {
    return [...p.keys()].every(key => p.getAll(key).length === 1) &&
        (p.get('scope') ?? scope) === scope &&
        ((p.get('client_id') === client && p.get('redirect_uri') === redirect && p.get('resource') === resource) ||
        // This portal client is dedicated to our single MCP resource. Reject any other audience.
        (p.get('client_id') === portalClient && p.get('redirect_uri') === portalRedirect &&
            (p.get('resource') ?? resource) === resource));
}
function page(content: string) {
    return new Response('<!doctype html><html lang="cs"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Pavol Hejný AI · ChatGPT</title><main><h1>Pavol Hejný AI × ChatGPT</h1>' + content + '</main></html>',
        { headers: { ...headers, 'Content-Type': 'text/html; charset=utf-8' } });
}
function callback(redirect: string, state: string, values: Record<string,string>) {
    const url = new URL(redirect);
    url.search = new URLSearchParams({ state, iss: issuer, ...values }).toString();
    return new Response(null, { status: 303, headers: { ...headers, Location: url.href } });
}
async function form(request: Request) {
    if (request.headers.get('content-type')?.split(';')[0] !== 'application/x-www-form-urlencoded') return null;
    const reader = request.body?.getReader();
    if (!reader) return null;
    const chunks: Uint8Array[] = [];
    let size = 0;
    while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        if ((size += value.length) > 16384) { await reader.cancel(); return null; }
        chunks.push(value);
    }
    return new URLSearchParams(Buffer.concat(chunks).toString());
}

// Only the two pinned client/redirect pairs are supported. Never fetch a user-supplied URL.
async function verifyClient(client: string, redirect: string) {
    const response = await fetch(client, { redirect: 'error', signal: AbortSignal.timeout(5000) });
    if (!response.ok) return false;
    const doc = await response.json();
    return doc.client_id === client && Array.isArray(doc.redirect_uris) && doc.redirect_uris.includes(redirect) &&
        Array.isArray(doc.token_endpoint_auth_methods_supported) && doc.token_endpoint_auth_methods_supported.includes('none');
}

export async function authorize(request: Request) {
    try {
        const post = request.method === 'POST';
        if (!check(request, post) || (post && request.headers.get('origin') !== origin)) return fail();
        const p = new URL(request.url).searchParams;
        const state = p.get('state');
        const challenge = p.get('code_challenge');
        if (!valid(p) || p.get('response_type') !== 'code' || !state || state.length > 4096 ||
            p.get('code_challenge_method') !== 'S256' || !challenge || !/^[\w-]{43}$/.test(challenge)) return fail();
        const clientId = p.get('client_id')!;
        const callbackUrl = clientId === portalClient ? portalRedirect : redirect;
        const choice = post ? (await form(request))?.get('choice') : null;
        if (choice === 'deny') return callback(callbackUrl, state, { error: 'access_denied' });
        const user = await getAvatarPrincipal(request);
        if (!user || (await getAvatarAccess(user)).plan !== 'full') {
            return page('<p>Potřebujete aktivní tarif Agent. <a href="/avatar" target="_blank" rel="noopener">Přihlaste se na webu avatara</a> a poté se vraťte a obnovte tuto stránku.</p>');
        }
        const identity = hashCredential(clientId + ':' + user.id + ':' + state + ':' + challenge);
        if (!post) {
            const email = user.email.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;');
            return page('<p>Účet ' + email + '</p><p>ChatGPT bude moci posílat dotazy avatarovi a číst jeho odpovědi. Konzultace se ukládají do historie a čerpají společný limit webu, Telegramu a MCP. Přístup platí 30 dní. Odpojit ho můžete na stránce avatara.</p>' +
                '<form method="post"><button name="choice" value="' + identity + '">Připojit ChatGPT</button> <button name="choice" value="deny">Zrušit</button></form>');
        }
        if (choice !== identity) return fail();
        if (!await verifyClient(clientId, callbackUrl)) return fail('invalid_client');
        const db = getAvatarDatabase();
        const active = await db.from('pavol_avatar_tokens').select('id', { count:'exact', head:true })
            .eq('user_id', user.id).is('revoked_at', null);
        if (active.error) throw active.error;
        if ((active.count ?? 0) >= 20) return page('<p>Nejdřív odpojte některé připojení v účtu avatara.</p>');
        const code = randomBytes(32).toString('base64url');
        const { error } = await db.from('pavol_avatar_tokens').insert({
            id: randomUUID(), label: 'ChatGPT · čeká na propojení', user_id: user.id, token_hash: hashCredential('code:' + p.get('client_id') + ':' + code + ':' + challenge),
        });
        if (error) throw error;
        return callback(callbackUrl, state, { code });
    } catch (error) { return integrationError(error); }
}

export async function exchange(request: Request) {
    try {
        if (!check(request)) return fail();
        const p = await form(request);
        if (!p || !valid(p) || p.get('grant_type') !== 'authorization_code') return fail();
        const verifier = p.get('code_verifier') ?? '';
        const code = p.get('code') ?? '';
        if (!/^[\w.~-]{43,128}$/.test(verifier) || !/^[\w-]{43}$/.test(code)) return fail('invalid_grant');
        const challenge = createHash('sha256').update(verifier).digest('base64url');
        const token = 'phcg_' + randomBytes(32).toString('base64url');
        // One conditional UPDATE consumes the code atomically, including concurrent retries.
        const { data, error } = await getAvatarDatabase().from('pavol_avatar_tokens')
            .update({ token_hash: hashCredential(token), label: 'ChatGPT' })
            .eq('token_hash', hashCredential('code:' + p.get('client_id') + ':' + code + ':' + challenge))
            .gt('created_at', new Date(Date.now() - 120000).toISOString()).is('revoked_at', null)
            .select('id').maybeSingle();
        if (error) return fail('server_error', 503);
        if (!data) return fail('invalid_grant');
        return Response.json({ access_token: token, token_type: 'Bearer', scope, expires_in: lifetime - 120 }, { headers });
    } catch { return fail('server_error', 503); }
}
