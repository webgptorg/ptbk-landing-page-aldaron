import 'server-only';
import type { NextRequest } from 'next/server';
import { readMemberEmailCookie } from '@/lib/promptbook-billing/memberAccess';
import { COMMUNITY_VERIFIED_EMAIL_COOKIE, readVerifiedCommunityEmail } from '@/lib/community-membership/communityMembershipIdentity';
import { runDatabaseTransaction } from '@/lib/database/runDatabaseTransaction';
import { getProjectBudgetKey, hashProjectKey } from './database';

function isTeamEmail(email: string | null) {
    return !!email && /^[^@\s]+@ptbk\.io$/i.test(email.trim());
}

/** An existing project session proves mailbox access. A draft key or shared project ID never does. */
async function hasTeamProjectSession(request: NextRequest) {
    const ids: string[] = [];
    const hashes: string[] = [];
    for (const { name, value } of request.cookies.getAll()) {
        const match = /^ptbk_from_project_([0-9a-f]{32})$/.exec(name);
        if (!match || !/^[0-9a-f]{64}$/.test(value)) continue;
        ids.push(match[1]);
        hashes.push(hashProjectKey(value));
    }
    if (!ids.length) return false;
    return runDatabaseTransaction('validate signed-in project mailbox', async tx => {
        const result = await tx.query<{ verified_email: string }>(
            `SELECT p.verified_email FROM unnest($1::uuid[], $2::text[]) AS sessions(id, token_hash)
             JOIN public.from_project_leads p ON p.id=sessions.id AND p.access_hash=sessions.token_hash
             WHERE p.email_verified_at > now() - interval '30 days' AND p.stage='ready'`, [ids, hashes],
        );
        return result.rows.some(row => isTeamEmail(row.verified_email));
    });
}

/** Only server-verified sessions can opt out of this page's usage quotas. */
export async function resolveProjectBudget(request: NextRequest): Promise<string | null> {
    if (isTeamEmail(readMemberEmailCookie(request)) ||
        isTeamEmail(readVerifiedCommunityEmail(request.cookies.get(COMMUNITY_VERIFIED_EMAIL_COOKIE)?.value)) ||
        await hasTeamProjectSession(request)) {
        return null;
    }
    return getProjectBudgetKey(request);
}
