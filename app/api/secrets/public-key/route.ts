import { readActiveRecipientKey } from '@/lib/secrets/secretDatabase';
import { secretFailure, secretJson } from '@/lib/secrets/secretApi';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/** The recipient's current public key. Senders encrypt to it in their browser; it is not itself secret. */
export async function GET() {
    try {
        const key = await readActiveRecipientKey();
        return key ? secretJson({ key }) : secretJson({ error: 'not_ready' }, 503);
    } catch (error) { return secretFailure(error); }
}
