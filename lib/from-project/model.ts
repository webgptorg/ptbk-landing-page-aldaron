import { z } from 'zod';

export const FROM_PROJECT_SOURCE = 'from-project';
export const FROM_PROJECT_AGENT_ID = '2824e861-4a80-4c7a-b555-d57c48eea30c';
export const MAX_PROJECT_INPUT = 10_000;
export const PROJECT_CATEGORIES = ['product','marketing','sales','support','business','legal','operations'] as const;
export type ProjectCategory = typeof PROJECT_CATEGORIES[number];
export const CATEGORY_LABELS: Record<ProjectLanguage,Record<ProjectCategory,string>> = {
    cs:{marketing:'Marketing a propagace',sales:'Prospecting a obchod',support:'Zákaznická péče a feedback',business:'Firma, příjmy a administrativa',legal:'Právní náležitosti',operations:'Provoz a infrastruktura',product:'Produkt'},
    en:{marketing:'Marketing and promotion',sales:'Prospecting and sales',support:'Customer care and feedback',business:'Business, revenue and administration',legal:'Legal and compliance',operations:'Operations and infrastructure',product:'Product'},
};
const logoSchema=z.string().max(32000).regex(/^data:image\/png;base64,[A-Za-z0-9+/=]+$/);
export const artworkSchema = z.object({
    logo: logoSchema.optional(),
    image: z.string().max(200000).regex(/^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/).optional(),
}).strict();
export type ProjectArtwork = z.infer<typeof artworkSchema>;
export const checklistCopy = {
    cs: {
        subtitle: 'Ze skvělého produktu k fungujícímu byznysu',
        offer: 'V Promptbooku vám zautomatizujeme důležité věci, do kterých se nikomu nechce.',
        checklist: 'Checklist', online: 'Checklist online', done: 'Hotovo', open: 'Zbývá', preview: 'Náhled projektu',
    },
    en: {
        subtitle: 'From a great product to a thriving business',
        offer: 'At Promptbook, we automate the essential work nobody wants to do.',
        checklist: 'Checklist', online: 'Online checklist', done: 'Done', open: 'To do', preview: 'Project preview',
    },
} as const;
const categorySchema=z.enum(PROJECT_CATEGORIES);
export const projectPreviewSchema=z.object({
    url:z.string().url(),title:z.string().max(200),description:z.string().max(500),logo:logoSchema.nullable(),frameAllowed:z.boolean().optional(),
}).strict();
export type ProjectPreview=z.infer<typeof projectPreviewSchema>;
export const checklistSchema = z.object({
    category: categorySchema.optional(),
    done: z.boolean().optional(),
    title: z.string().trim().min(1).max(100),
    detail: z.string().trim().min(1).max(300),
}).strict();
export const planSchema = z.object({
    title: z.string().trim().min(1).max(150),
    summary: z.string().trim().min(1).max(300),
    completed: z.string().trim().min(1).max(150).optional(),
    logo: logoSchema.optional(),
    accent: z.string().regex(/^#[0-9a-fA-F]{6}$/).optional(),
    items: z.array(checklistSchema).min(3).max(18),
}).strict();
export type ProjectPlan = z.infer<typeof planSchema>;
export const generatedSchema = z.object({
    plan: planSchema.omit({logo:true,accent:true}).extend({
        completed:z.string().trim().min(1).max(150),
        items:z.array(checklistSchema.omit({done:true}).extend({category:categorySchema,proof:z.string().trim().max(300).optional()})).min(7).max(18)
            .refine(items=>PROJECT_CATEGORIES.every(category=>items.some(item=>item.category===category)) && items.filter(item=>item.category==='product').length<=2,'Cover every business category; limit product polish'),
    }),
    context: z.string().trim().min(300).max(18000),
}).strict();
export const keySchema = z.string().regex(/^[a-f0-9]{64}$/);
export const projectIdSchema = z.string().uuid();
export type ProjectLanguage = 'cs' | 'en';
export const languageSchema = z.enum(['cs','en']);
export const inputSchema = z.string().trim().min(1).max(MAX_PROJECT_INPUT);
export const publicResultSchema = z.object({
    id: projectIdSchema,
    stage: z.enum(['draft','generating','ready','failed']),
    plan: planSchema.nullable(),
    shareUrl: z.string().nullable(),
    owner: z.boolean(),
    unlocked: z.boolean(),
    preview: projectPreviewSchema.nullable().optional(),
    suggestedEmail: z.string().nullable().optional(),
    pendingEmail: z.string().nullable().optional(),
    context: z.string().nullable().optional(),
});
export type ProjectResult = z.infer<typeof publicResultSchema>;

export function projectPath(language: ProjectLanguage, id: string) {
    return `/${language}/from-project?id=${id}`;
}
function legacyCategory(item:z.infer<typeof checklistSchema>):ProjectCategory {
    const title=item.title.toLowerCase();
    if(/bezpečnostní tvrzení|claim|text|copy|test|design|produkt|product|UX|slop/i.test(title)) return 'product';
    if(/práv|legal|cookie|gdpr|privacy|soukrom|licen[cč]|terms/i.test(title)) return 'legal';
    if(/marketing|komunit|communit|social|sociáln|propag|seo|launch/i.test(title)) return 'marketing';
    if(/prospect|lead|obchod|sales|outreach|oslov|pipeline/i.test(title)) return 'sales';
    if(/feedback|zpětn|support|podpor|zákaz|hlášení chyb|bug report/i.test(title)) return 'support';
    if(/firm|business|faktur|účet|administr|povinnost|revenue|payment|platb/i.test(title)) return 'business';
    return 'operations';
}
export function groupChecklist(plan:ProjectPlan,language:ProjectLanguage) {
    // The first achievement lives in the same list, including on previously issued links.
    const first = {category:'product' as const, title:completedMilestone(plan,language), detail:'', done:true};
    const items = [first, ...plan.items];
    return PROJECT_CATEGORIES.map(category=>({category,label:CATEGORY_LABELS[language][category],
        items:items.filter(item=>(item.category??legacyCategory(item))===category)})).filter(group=>group.items.length);
}
export function completedMilestone(plan:ProjectPlan,language:ProjectLanguage) {
    return plan.completed??(language==='cs'?`Vytvořit ${plan.title}`:`Create ${plan.title}`);
}
export function checklistMarkdown(plan: ProjectPlan,language:ProjectLanguage='en') {
    const sections = groupChecklist(plan,language).map(group=>{
        const lines=group.items.map(item=>`- [${item.done?'x':' '}] **${item.title}**${item.detail?' — '+item.detail:''}`);
        return `## ${group.label}\n\n${lines.join('\n')}`;
    });
    return `# ${plan.title}\n\n${checklistCopy[language].subtitle}\n\n${plan.summary}\n\n${sections.join('\n\n')}\n`;
}
/** Canonical literal fences prevent submitted context or model text becoming Book commands. */
export function projectContextExport(plan: ProjectPlan, context: string, shareUrl: string, format: 'book' | 'md', language: ProjectLanguage) {
    const body = `${checklistMarkdown(plan,language)}\n${context}\n\nPromptbook · ${shareUrl}\n`;
    if (format === 'md') return body;
    let fence = 3;
    for (const run of body.match(/`+/g) ?? []) fence = Math.max(fence, run.length + 1);
    const ticks = '`'.repeat(fence);
    return `AGENT ${language === 'cs' ? 'Provoz projektu' : 'Project operations'}\n\nPERSONA ${language === 'cs' ? 'Pomáháš zakladateli s opakovanými agendami kolem projektu. Před externími akcemi, právními kroky a nákupy vyžádej souhlas.' : 'Help the founder handle recurring operations around the project. Ask approval before external actions, legal steps and purchases.'}\n\nKNOWLEDGE\n${ticks}markdown\n${body}${ticks}\n`;
}
