#!/usr/bin/env node
/**
 * Explicit operator command for the Pavol Hejný AI Telegram bot. Never run by build, deploy or tests.
 *
 *   node scripts/telegram/setupWebhook.mjs --env-file .env.production.local [--check]
 *
 * Reads PAVOL_AVATAR_TELEGRAM_BOT_TOKEN (or asks for it at a hidden prompt), PAVOL_AVATAR_TELEGRAM_WEBHOOK_SECRET and PAVOL_AVATAR_TELEGRAM_BOT_USERNAME from
 * the given private env file (or the process environment). It verifies the bot with getMe, and unless --check is given
 * registers the production webhook with its secret token and the bot's command list, then prints getWebhookInfo.
 * Neither the token nor the secret is ever printed.
 */
import { readFileSync } from 'node:fs';
import { createInterface } from 'node:readline';

const WEBHOOK_URL = 'https://www.pavolhejny.cz/api/pavol-avatar/telegram/webhook';
const COMMANDS = [
    { command: 'help', description: 'Co umím a jak se mnou mluvit' },
    { command: 'privacy', description: 'Upozornění: AI avatar, ukládání konverzací' },
    { command: 'disconnect', description: 'Odpojit Telegram od účtu' },
];

const args = process.argv.slice(2);
const envFile = args.includes('--env-file') ? args[args.indexOf('--env-file') + 1] : null;
const checkOnly = args.includes('--check');
const env = { ...process.env };
if (envFile) {
    for (const line of readFileSync(envFile, 'utf8').split(/\r?\n/)) {
        const match = /^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/.exec(line);
        if (match) env[match[1]] = match[2].replace(/^(['"])(.*)\1$/, '$2');
    }
}
/** Reads the token at a hidden terminal prompt when it is not supplied, so it never lands in a file or shell history. */
async function promptHidden(question) {
    if (!process.stdin.isTTY) return '';
    const readline = createInterface({ input: process.stdin, output: process.stdout, terminal: true });
    readline._writeToOutput = (text) => { if (text.includes(question)) process.stdout.write(text); };
    const answer = await new Promise((resolve) => readline.question(question, resolve));
    readline.close(); process.stdout.write('\n');
    return answer;
}
const token = (env.PAVOL_AVATAR_TELEGRAM_BOT_TOKEN?.trim() || (await promptHidden('Telegram bot token (hidden): ')).trim());
const secret = env.PAVOL_AVATAR_TELEGRAM_WEBHOOK_SECRET?.trim() ?? '';
const username = (env.PAVOL_AVATAR_TELEGRAM_BOT_USERNAME?.trim() ?? '').replace(/^@/, '');
if (!/^\d+:[A-Za-z0-9_-]{20,}$/.test(token)) fail('PAVOL_AVATAR_TELEGRAM_BOT_TOKEN is missing or malformed.');
if (!checkOnly && !/^[A-Za-z0-9_-]{32,256}$/.test(secret)) fail('PAVOL_AVATAR_TELEGRAM_WEBHOOK_SECRET is missing or malformed.');
if (!/^[A-Za-z0-9_]{5,32}$/.test(username)) fail('PAVOL_AVATAR_TELEGRAM_BOT_USERNAME is missing or malformed.');

function fail(message) { console.error(message); process.exit(1); }
async function call(method, body) {
    let response;
    try {
        response = await fetch(`https://api.telegram.org/bot${token}/${method}`, {
            method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body ?? {}), signal: AbortSignal.timeout(15_000),
        });
    } catch { fail(`${method}: Telegram API is unreachable.`); }
    const result = await response.json().catch(() => null);
    // Telegram error descriptions do not contain the token, but never print the request URL.
    if (!result?.ok) fail(`${method} failed: ${response.status} ${result?.description ?? ''}`.trim());
    return result.result;
}

const me = await call('getMe');
if (!me.is_bot || me.username?.toLowerCase() !== username.toLowerCase()) fail(`getMe returned @${me.username}, expected @${username}. Nothing was changed.`);
console.log(`getMe: @${me.username} (id ${me.id}, ${me.first_name})`);
if (!checkOnly) {
    await call('setWebhook', { url: WEBHOOK_URL, secret_token: secret, allowed_updates: ['message'], drop_pending_updates: false, max_connections: 10 });
    await call('setMyCommands', { commands: COMMANDS });
    console.log('setWebhook and setMyCommands: ok');
}
const info = await call('getWebhookInfo');
console.log(JSON.stringify({
    url: info.url, matchesProduction: info.url === WEBHOOK_URL, pendingUpdates: info.pending_update_count,
    allowedUpdates: info.allowed_updates ?? null, lastErrorDate: info.last_error_date ? new Date(info.last_error_date * 1000).toISOString() : null,
    lastErrorMessage: info.last_error_message ?? null, maxConnections: info.max_connections ?? null,
}, null, 2));
if (info.url !== WEBHOOK_URL && !checkOnly) process.exit(1);
