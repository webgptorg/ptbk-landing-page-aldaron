import { z } from 'zod';

export const FROM_PROJECT_SOURCE = 'from-project';
export const FROM_PROJECT_AGENT_ID = '2824e861-4a80-4c7a-b555-d57c48eea30c';
export const MAX_PROJECT_INPUT = 10_000;
export const checklistSchema = z.object({
    title: z.string().trim().min(1).max(100),
    detail: z.string().trim().min(1).max(300),
}).strict();
export const planSchema = z.object({
    title: z.string().trim().min(1).max(150),
    summary: z.string().trim().min(1).max(300),
    items: z.array(checklistSchema).min(3).max(10),
}).strict();
export type ProjectPlan = z.infer<typeof planSchema>;
export const generatedSchema = z.object({
    plan: planSchema,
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
    suggestedEmail: z.string().nullable().optional(),
    pendingEmail: z.string().nullable().optional(),
    context: z.string().nullable().optional(),
});
export type ProjectResult = z.infer<typeof publicResultSchema>;

export function projectPath(language: ProjectLanguage, id: string) {
    return `/${language}/from-project?id=${id}`;
}
export function checklistMarkdown(plan: ProjectPlan) {
    return `# ${plan.title}\n\n${plan.summary}\n\n${plan.items.map(item => `- [ ] **${item.title}** — ${item.detail}`).join('\n')}\n`;
}
/** Canonical literal fences prevent submitted context or model text becoming Book commands. */
export function projectContextExport(plan: ProjectPlan, context: string, shareUrl: string, format: 'book' | 'md', language: ProjectLanguage) {
    const body = `${checklistMarkdown(plan)}\n${context}\n\nPromptbook · ${shareUrl}\n`;
    if (format === 'md') return body;
    let fence = 3;
    for (const run of body.match(/`+/g) ?? []) fence = Math.max(fence, run.length + 1);
    const ticks = '`'.repeat(fence);
    return `AGENT ${language === 'cs' ? 'Provoz projektu' : 'Project operations'}\n\nPERSONA ${language === 'cs' ? 'Pomáháš zakladateli s opakovanými agendami kolem projektu. Před externími akcemi, právními kroky a nákupy vyžádej souhlas.' : 'Help the founder handle recurring operations around the project. Ask approval before external actions, legal steps and purchases.'}\n\nKNOWLEDGE\n${ticks}markdown\n${body}${ticks}\n`;
}
