import type { TextMotion } from './ActivityText';
import type { automationCopy } from './automationCopy';
import type { SiteLocale } from './localization';

type Phrase = readonly [firstLine: string, qualifier: string, accent: string];
type Scene = Record<SiteLocale, Phrase> & {
    kind: (typeof automationCopy)[SiteLocale]['examples'][number]['kind'];
    film: string;
    seconds: number;
    motion: TextMotion;
};

// The same scene drives the headline, player, text, selector and workflow.
export const scenes = [
    { kind: 'internal', film: '08', seconds: 24, motion: 'assemble',
        cs: ['AI přímo ve', 'Vašich', 'systémech'], en: ['AI in the systems', '', 'you already use'] },
    { kind: 'accounting', film: '01', seconds: 18, motion: 'ledger',
        cs: ['AI přímo ve', 'Vašem', 'účetnictví'], en: ['AI in your', '', 'accounting tools'] },
    { kind: 'meeting', film: '02', seconds: 18, motion: 'plan',
        cs: ['AI přímo ve', 'Vašich', 'úkolech'], en: ['AI in your', '', 'task list'] },
    { kind: 'triage', film: '10', seconds: 32, motion: 'transcribe',
        cs: ['AI přímo ve', 'Vašem', 'e-mailu'], en: ['AI in your', '', 'inbox'] },
    { kind: 'order', film: '11', seconds: 20, motion: 'verify',
        cs: ['AI přímo', 'v', 'objednávkách'], en: ['AI in your', '', 'orders'] },
    { kind: 'risk', film: '09', seconds: 15, motion: 'ledger',
        cs: ['AI přímo ve', 'Vašich', 'fakturách'], en: ['AI in your', '', 'invoices'] },
    { kind: 'website', film: '15', seconds: 17, motion: 'transcribe',
        cs: ['AI přímo na', 'Vašem', 'webu'], en: ['AI on your', '', 'website'] },
    { kind: 'supplier', film: '12', seconds: 12, motion: 'scan',
        cs: ['AI přímo ve', 'Vašich', 'návodech'], en: ['AI in your', '', 'manuals'] },
    { kind: 'proposal', film: '14', seconds: 26, motion: 'assemble',
        cs: ['AI přímo ve', 'Vašem', 'CRM'], en: ['AI in your', '', 'CRM'] },
    { kind: 'shipment', film: '13', seconds: 38, motion: 'verify',
        cs: ['AI přímo', 'v', 'logistice'], en: ['AI in your', '', 'logistics'] },
    { kind: 'onboarding', film: '16', seconds: 30, motion: 'plan',
        cs: ['AI přímo', 'v', 'personalistice'], en: ['AI in your', '', 'HR tools'] },
    { kind: 'production', film: '17', seconds: 42, motion: 'assemble',
        cs: ['AI přímo', 've', 'výrobě'], en: ['AI on the', '', 'factory floor'] },
    { kind: 'grant', film: '03', seconds: 18, motion: 'scan',
        cs: ['AI přímo ve', 'Vašich', 'projektech'], en: ['AI in your', '', 'projects'] },
    { kind: 'prospect', film: '04', seconds: 18, motion: 'scan',
        cs: ['AI přímo', 'v', 'obchodě'], en: ['AI in your', '', 'sales pipeline'] },
    { kind: 'report', film: '05', seconds: 18, motion: 'ledger',
        cs: ['AI přímo ve', 'Vašich', 'číslech'], en: ['AI in your', '', 'reports'] },
    { kind: 'maintenance', film: '06', seconds: 18, motion: 'verify',
        cs: ['AI přímo na', 'Vašem', 'webu'], en: ['AI on your', '', 'website'] },
    { kind: 'podcast', film: '07', seconds: 18, motion: 'transcribe',
        cs: ['AI přímo', 'u', 'Vašich videí'], en: ['AI for your', '', 'videos'] },
] as const satisfies readonly Scene[];
