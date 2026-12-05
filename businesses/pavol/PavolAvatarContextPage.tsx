import type { SupportedHomepageLanguage } from '@/lib/homepage-language';
import { AVATAR_WORKING_CONTEXT_HREF } from '@/lib/pavol-avatar/presentation';
import { PavolAvatarOfferPage } from './PavolAvatarOfferPage';

export const WORKING_CONTEXT_COPY = {
    cs: {
        title: 'Co ví můj avatar o mojí práci',
        description: 'S agentem získáte přístup k mému kompletnímu pracovnímu kontextu pro avatara. V Promptbooku ho postupně stavím a průběžně aktualizuju.',
        sections: [
            {
                title: 'Z čeho vycházím',
                body: 'Přidávám poznatky z projektů, školení, přednášek, článků a podcastů. Zaznamenávám si, co se osvědčilo, proč jsme něco udělali právě takhle a co bych příště udělal jinak.',
            },
            {
                title: 'Jak kontext udržuju',
                body: 'Vracím se k němu, když dokončím projekt, narazím na lepší postup nebo se změní můj názor. Díky tomu může avatar navázat na to, jak o práci přemýšlím dnes, nejen na starší materiály.',
            },
            {
                title: 'Co dostanete v tarifu Agent',
                body: 'S tímhle kontextem můžete pracovat ve webovém chatu nebo přes MCP a SKILL.md ve vlastních nástrojích. Jde o pracovní znalosti, které můžu sdílet, ne o přístup k mým účtům, soukromým údajům nebo neveřejným materiálům klientů.',
            },
        ],
    },
    en: {
        title: 'What my avatar knows about my work',
        description: 'The Agent plan gives you access to the full working context I maintain for my avatar. I build and update it in Promptbook.',
        sections: [
            {
                title: 'What goes into it',
                body: 'I add what I learn from projects, training, talks, articles, and podcasts. I record what worked, why we made particular choices, and what I would do differently next time.',
            },
            {
                title: 'How I keep it current',
                body: 'I revisit it when I finish a project, find a better way of working, or change my mind. That lets the avatar draw on how I think about the work today, not just older material.',
            },
            {
                title: 'What the Agent plan includes',
                body: 'Use this context in web chat or in your own tools through MCP and SKILL.md. It covers the working knowledge I can share. It does not give access to my accounts, private information, or confidential client material.',
            },
        ],
    },
};

export function PavolAvatarContextPage({ language }: { readonly language: SupportedHomepageLanguage }) {
    const { title, description, sections } = WORKING_CONTEXT_COPY[language];
    return (
        <PavolAvatarOfferPage language={language} path={AVATAR_WORKING_CONTEXT_HREF} title={title} description={description}>
            <div className="space-y-7 border-t border-[var(--pavol-border)] pt-7">
                {sections.map(section => (
                    <section key={section.title}>
                        <h2 className="mb-2 text-xl font-semibold">{section.title}</h2>
                        <p className="leading-relaxed text-[var(--pavol-muted)]">{section.body}</p>
                    </section>
                ))}
            </div>
        </PavolAvatarOfferPage>
    );
}
