import { createHash } from 'node:crypto';

export const TELEGRAM_DAILY_LIMIT = 10;

// The unique principal key also owns history and atomic usage reservations.
// This namespace contains no @ and cannot be a verified login email.
export function telegramGuestKey(userId: string): string {
    if (!/^[1-9][0-9]{0,19}$/.test(userId)) throw new Error('Invalid Telegram sender');
    return 'telegram:' + createHash('sha256').update('avatar-guest:v1:' + userId).digest('hex');
}

const pragueDate = new Intl.DateTimeFormat('sv-SE', {
    timeZone: 'Europe/Prague', year: 'numeric', month: '2-digit', day: '2-digit',
});

// avatar_usage needs a stable timestamptz key, not the actual instant of local midnight.
export function telegramDayKey(now = new Date()): string {
    return pragueDate.format(now) + 'T00:00:00.000Z';
}
