import type { TextMotion } from './ActivityText';
import type { automationCopy } from './automationCopy';
import type { SiteLocale } from './localization';

type Phrase = readonly [firstLine: string, qualifier: string, accent: string];
type Scene = Record<SiteLocale, Phrase> & {
    kind: (typeof automationCopy)[SiteLocale]['examples'][number]['kind'];
    motion: TextMotion;
};

// One order for the title, examples, details and share preview. The opening
// example is provisional: test the warehouse against receipts and meeting notes.
export const scenes = [
    { kind: 'internal', motion: 'assemble', cs: ['AI přímo ve', 'Vašich', 'systémech'], en: ['AI in the systems', '', 'you already use'] },
    { kind: 'accounting', motion: 'ledger', cs: ['AI přímo ve', 'Vašem', 'účetnictví'], en: ['AI in your', '', 'accounting tools'] },
    { kind: 'meeting', motion: 'plan', cs: ['AI přímo ve', 'Vašich', 'úkolech'], en: ['AI in your', '', 'task list'] },
    { kind: 'triage', motion: 'transcribe', cs: ['AI přímo ve', 'Vašem', 'e-mailu'], en: ['AI in your', '', 'inbox'] },
    { kind: 'order', motion: 'verify', cs: ['AI přímo', 'v', 'objednávkách'], en: ['AI in your', '', 'orders'] },
    { kind: 'risk', motion: 'ledger', cs: ['AI přímo ve', 'Vašich', 'fakturách'], en: ['AI in your', '', 'invoices'] },
    { kind: 'website', motion: 'transcribe', cs: ['AI přímo na', 'Vašem', 'webu'], en: ['AI on your', '', 'website'] },
    { kind: 'supplier', motion: 'scan', cs: ['AI přímo ve', 'Vašich', 'návodech'], en: ['AI in your', '', 'manuals'] },
    { kind: 'proposal', motion: 'assemble', cs: ['AI přímo ve', 'Vašem', 'CRM'], en: ['AI in your', '', 'CRM'] },
    { kind: 'podcast', motion: 'scan', cs: ['AI přímo na', 'Vašem', 'LinkedInu'], en: ['AI for your', '', 'LinkedIn posts'] },
] as const satisfies readonly Scene[];
