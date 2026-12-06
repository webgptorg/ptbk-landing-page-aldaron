import type { SupportedHomepageLanguage } from '@/lib/homepage-language';

export const FULL_TIME_WORKFLOW_ID = 'full-time-workflow';
const PILOT_LIABILITY_CAP_CZK = 50_000;

const workflow = {
    cs: {
        title: 'Jak spolupráce s agentem funguje',
        items: [
            {
                title: 'Co agent zvládne samostatně',
                detail: 'Agent řeší domluvené úkoly s přístupy, na kterých se shodneme. Může třeba projít podklady, připravit návrh řešení nebo otevřít pull request ke kontrole.',
            },
            {
                title: 'Co schvaluje člověk',
                detail: 'Předem si domluvíme, které kroky vyžadují schválení a kdo je schvaluje. Typicky jde o nasazení do produkce nebo nevratnou změnu dat.',
            },
            {
                title: 'Co když výstup nesedí',
                detail: 'Ozvěte se mi. Projdeme, co neodpovídá zadání, a domluvíme konkrétní opravu.',
            },
            {
                title: 'Smluvní odpovědnost a limity',
                detail: `Dodavatelem je AI Web s.r.o. Ve smlouvě sjednáváme souhrnný limit náhrady škody ${PILOT_LIABILITY_CAP_CZK.toLocaleString('cs-CZ')} Kč za celý pilot. Limit platí od prvního dne v rozsahu dovoleném zákonem.`,
            },
        ],
    },
    en: {
        title: 'Working with your agent',
        items: [
            {
                title: 'What the agent does on its own',
                detail: 'The agent handles agreed tasks using only the access we agree on. For example, it can read the background material, draft a solution, or open a pull request for review.',
            },
            {
                title: 'What a person approves',
                detail: 'We agree upfront on which actions need approval and who gives it. That typically includes deploying to production or making irreversible changes to data.',
            },
            {
                title: 'What if a deliverable misses the brief',
                detail: 'Let me know. We’ll review what doesn’t match the brief and agree on a concrete fix.',
            },
            {
                title: 'Contractual liability and limits',
                detail: `The supplier is AI Web s.r.o. The agreement sets an aggregate damages cap of CZK ${PILOT_LIABILITY_CAP_CZK.toLocaleString('en-GB')} for the entire pilot. The cap applies from day one to the extent permitted by law.`,
            },
        ],
    },
};

export function AvatarFullTimeWorkflow({ language }: { readonly language: SupportedHomepageLanguage }) {
    const { title, items } = workflow[language];
    return (
        <section className="avatar-full-time-workflow" id={FULL_TIME_WORKFLOW_ID} tabIndex={-1} aria-labelledby="full-time-workflow-title">
            <h3 id="full-time-workflow-title">{title}</h3>
            <dl>
                {items.map(item => (
                    <div key={item.title}>
                        <dt>{item.title}</dt>
                        <dd>{item.detail}</dd>
                    </div>
                ))}
            </dl>
        </section>
    );
}
