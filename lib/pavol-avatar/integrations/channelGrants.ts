import 'server-only';
import { z } from 'zod';
import { getAvatarDatabase } from '@/lib/pavol-avatar/database';
import { AvatarIntegrationError } from './credentials';

/**
 * Explicit, individually administered unlimited access to the full avatar over Telegram (for Pavol and approved
 * accounts). This is separate from paid plans: it changes no quota, order or price for anybody else, and the
 * database re-checks the live grant atomically with every exempt turn.
 */
export type AvatarChannelGrant = {
    id: string; email: string; channel: 'telegram'; note: string; createdBy: string; createdAt: string;
    principalExists: boolean; telegramLinked: boolean;
};
export const channelGrantInputSchema = z.object({
    email: z.string().trim().toLowerCase().email().max(254),
    note: z.string().trim().max(200).default(''),
}).strict();

export async function hasAvatarTelegramGrant(principalId: string): Promise<boolean> {
    const { data, error } = await getAvatarDatabase().rpc('avatar_has_channel_grant', { p_principal_id: principalId, p_channel: 'telegram' });
    if (error || typeof data !== 'boolean') throw new AvatarIntegrationError('Přístup teď nelze ověřit.', 503);
    return data;
}

export async function listAvatarTelegramGrants(): Promise<AvatarChannelGrant[]> {
    const db = getAvatarDatabase();
    const grants = await db.from('pavol_avatar_channel_grants').select('id,email,channel,note,created_by,created_at')
        .eq('channel', 'telegram').is('revoked_at', null).order('created_at', { ascending: false }).limit(200);
    if (grants.error) throw new AvatarIntegrationError('Přístupy teď nelze načíst.', 503);
    const emails = (grants.data ?? []).map((grant) => grant.email);
    const principals = emails.length ? await db.from('avatar_principals').select('id,email').in('email', emails) : { data: [], error: null };
    if (principals.error) throw new AvatarIntegrationError('Přístupy teď nelze načíst.', 503);
    const ids = (principals.data ?? []).map((principal) => principal.id);
    const links = ids.length ? await db.from('pavol_avatar_telegram_links').select('user_id').in('user_id', ids) : { data: [], error: null };
    if (links.error) throw new AvatarIntegrationError('Přístupy teď nelze načíst.', 503);
    return (grants.data ?? []).map((grant) => {
        const principal = principals.data?.find((item) => item.email === grant.email);
        return {
            id: grant.id, email: grant.email, channel: 'telegram', note: grant.note, createdBy: grant.created_by, createdAt: grant.created_at,
            principalExists: !!principal, telegramLinked: !!principal && !!links.data?.some((link) => link.user_id === principal.id),
        };
    });
}

export async function createAvatarTelegramGrant(input: z.infer<typeof channelGrantInputSchema>, actor: string) {
    const { error } = await getAvatarDatabase().from('pavol_avatar_channel_grants')
        .insert({ email: input.email, channel: 'telegram', note: input.note, created_by: actor });
    if (error) throw new AvatarIntegrationError(error.code === '23505' ? 'Tento účet už přístup má.' : 'Přístup se nepodařilo uložit.', error.code === '23505' ? 409 : 503);
}

export async function revokeAvatarTelegramGrant(id: string, actor: string): Promise<boolean> {
    const { data, error } = await getAvatarDatabase().from('pavol_avatar_channel_grants')
        .update({ revoked_at: new Date().toISOString(), revoked_by: actor }).eq('id', id).is('revoked_at', null).select('id');
    if (error) throw new AvatarIntegrationError('Přístup se nepodařilo odebrat.', 503);
    return (data ?? []).length === 1;
}
