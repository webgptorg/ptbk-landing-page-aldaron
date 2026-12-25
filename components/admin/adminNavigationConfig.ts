import { COMMUNITY_ADMIN_PATH } from '@/businesses/community/config';
import { PAVOL_QUIZ_ADMIN_PATH } from '@/businesses/pavol/quiz/quizPaths';
import {
    ADMIN_CONTACTS_PATH,
    ADMIN_DASHBOARD_PATH,
    ADMIN_DISCOUNT_CODES_PATH,
    ADMIN_FEEDS_PATH,
    ADMIN_WORKSHOPS_PATH,
} from '@/lib/admin/adminConstants';
import { ADMIN_ARTIFACTS_PATH } from '@/lib/artifacts/artifact';
import { ADMIN_SHORTENER_PATH } from '@/lib/shortener/shortcodeLinkConstants';
import { STUDIO_PATH } from '@/lib/recording-studio/studioProjectTypes';
import { ADMIN_USERS_PATH } from '@/lib/admin/adminUserSchemas';
import { Bot, CircleHelp, KeyRound, LockKeyhole, MessageCircle, MessageSquareText, ContactRound, FileCode, FileText, LayoutDashboard, Link2, Radio, Rss, ShieldCheck, TicketPercent, UsersRound, Video, type LucideIcon } from 'lucide-react';

export type AdminNavigationItem = {
    readonly path: string;
    readonly label: string;
    readonly title?: string;
    readonly description: string;
    readonly icon: LucideIcon;
};

/**
 * The administration's pages in the order in which they are offered in the shared navigation and dashboard.
 *
 * Keeping the route, copy and icon together means a new admin page only needs one entry here to appear in both
 * places, instead of maintaining two lists which can drift apart.
 */
export const ADMIN_NAVIGATION_ITEMS: readonly AdminNavigationItem[] = [
    {
        path: ADMIN_DASHBOARD_PATH,
        label: 'Dashboard',
        title: 'Administrační dashboard',
        description: 'Všechny interní stránky na jednom místě.',
        icon: LayoutDashboard,
    },
    {
        path: ADMIN_WORKSHOPS_PATH,
        label: 'Živé workshopy',
        description: 'Stream, časovaný Markdown obsah, účastníci a moderace chatu.',
        icon: Radio,
    },
    {
        path: COMMUNITY_ADMIN_PATH,
        label: 'Komunita',
        title: 'Komunita Promptbooku',
        description: 'Stálá komunitní místnost, její jeviště, účastníci a moderace.',
        icon: UsersRound,
    },
    {
        path: '/admin/articles',
        label: 'Články',
        description: 'Obsah, autoři a publikování na webech a v komunitách.',
        icon: FileText,
    },
    {
        path: ADMIN_FEEDS_PATH,
        label: 'Feeds',
        description: 'Veřejné RSS a odběry kalendářů napříč weby.',
        icon: Rss,
    },
    {
        path: STUDIO_PATH,
        label: 'Studio',
        description: 'Nahrávání workshopů, propojená multitrack Střižna a volitelné soukromé CDN.',
        icon: Video,
    },
    {
        path: ADMIN_CONTACTS_PATH,
        label: 'Kontakty a leady',
        description: 'Kontakty získané z registračních a poptávkových formulářů.',
        icon: ContactRound,
    },
    {
        path: ADMIN_ARTIFACTS_PATH,
        label: 'Artefakty',
        description: 'Zveřejňování HTML ukázek s krátkým odkazem na ptbk.io.',
        icon: FileCode,
    },
    {
        path: ADMIN_SHORTENER_PATH,
        label: 'Zkracovač odkazů',
        description: 'Vytváření veřejných krátkých odkazů a QR kódů.',
        icon: Link2,
    },
    {
        path: ADMIN_DISCOUNT_CODES_PATH,
        label: 'Slevové kódy',
        description: 'Platnost, místa a použití slevových kódů pro placené registrace.',
        icon: TicketPercent,
    },
    { path: '/admin/promptbook-licensing', label: 'Licence', description: 'Licence z nákupů, zkoušky, ruční přidělení bez objednávky a historie změn.', icon: ShieldCheck },
    { path: '/admin/promptbook-subscriptions', label: 'Předplatná a objednávky', description: 'Licence, komunitní členství a avatar s propojenými platbami.', icon: ShieldCheck },
    { path: '/admin/api-keys', label: 'API klíče', description: 'Vytváření a zneplatňování klíčů ke společnému API všech webů.', icon: KeyRound },
    { path: '/admin/secrets', label: 'Secrets', description: 'Šifrovaně přijatá a vyžádaná přístupová tajemství. Jen pro hlavního administrátora.', icon: LockKeyhole },
    { path: '/admin/messages', label: 'Messages', description: 'Zprávy s širším kontextem, hlasem a rozhovorem.', icon: MessageSquareText },
    { path: '/admin/agents', label: 'Agents', description: 'Sdílení Book agenti pro zprávy i workshopy.', icon: Bot },
    { path: '/admin/chats', label: 'Chaty', description: 'Konverzace na webu, přepisy a přílohy podle agenta a zdroje.', icon: MessageCircle },
    { path: PAVOL_QUIZ_ADMIN_PATH, label: 'Pavol nebo AI?', description: 'Všechny průchody kvízem, skóre a dobrovolně zanechané kontakty.', icon: CircleHelp },
    {
        path: ADMIN_USERS_PATH,
        label: 'Administrátoři',
        description: 'Účty administrátorů a jejich přístup do jednotlivých sekcí.',
        icon: ShieldCheck,
    },
];
