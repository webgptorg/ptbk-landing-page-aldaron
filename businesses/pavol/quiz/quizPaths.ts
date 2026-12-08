import { getPublicRequestHostname } from '@/lib/domains/publicDomainRouting';
import PUBLIC_DOMAIN_HOSTS from '@/lib/domains/publicDomainHosts.json';

export const PAVOL_QUIZ_PATH = '/pavol-nebo-ai';
export const PAVOL_QUIZ_INTERNAL_PATH = '/cs/pavol/pavol-nebo-ai';
export const PAVOL_QUIZ_API_PATH = '/api/pavol-nebo-ai';
export const PAVOL_QUIZ_ADMIN_PATH = '/admin/pavol-nebo-ai';
export const PAVOL_QUIZ_HEADER = 'x-pavol-nebo-ai-page';
export const PAVOL_QUIZ_CONTACT_SOURCE = 'Pavol nebo AI?';

export function getPavolQuizHost(headers: Pick<Headers, 'get'>, fallbackHostname = '') {
    const host = getPublicRequestHostname(headers, fallbackHostname);
    if (host === PUBLIC_DOMAIN_HOSTS.pavolCzech || host === PUBLIC_DOMAIN_HOSTS.pavolEnglish) return host;
    if (process.env.NODE_ENV !== 'production' && (host === 'localhost' || host === '127.0.0.1')) {
        return PUBLIC_DOMAIN_HOSTS.pavolCzech;
    }
    return null;
}
