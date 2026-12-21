import type { ReactNode } from 'react';
import { Cable, Code, FileText, MessagesSquare, Send, UserRoundCheck, Users, type LucideIcon } from 'lucide-react';
import { AVATAR_FULL_TIME_CONTACT_HREF, AVATAR_PUBLIC_PRICE_CZK, AVATAR_WORKING_CONTEXT_HREF, type AvatarAvailability } from '@/lib/pavol-avatar/presentation';
import { AvatarFullTimeWorkflow, FULL_TIME_WORKFLOW_ID } from './AvatarFullTimeWorkflow';

type Props = {
    language: 'cs' | 'en';
    availability: AvatarAvailability;
    currentPlan?: keyof AvatarAvailability['limits'];
    busy: boolean;
    onFree: (trigger: HTMLButtonElement) => void;
    onFull: (trigger: HTMLButtonElement) => void;
};

function Feature({ icon: Icon, label, detail }: { icon: LucideIcon; label: string; detail?: ReactNode }) {
    return <li><Icon size={18} aria-hidden="true" /><span>{label}{detail && <small>{detail}</small>}</span></li>;
}

function monthlyQuestions(limit: number, cs: boolean) {
    const questions = cs ? (limit === 1 ? 'dotaz' : limit >= 2 && limit <= 4 ? 'dotazy' : 'dotazů') : (limit === 1 ? 'question' : 'questions');
    return `${limit} ${questions} ${cs ? 'za kalendářní měsíc' : 'per calendar month'}`;
}

export function AvatarPlans({ language, availability, currentPlan, busy, onFree, onFull }: Props) {
    const cs = language === 'cs';
    const { limits } = availability;
    return <>
        <div className="avatar-offer-intro">
            <p className="avatar-offer-eyebrow">{cs ? 'AI avatar Pavla Hejného' : 'Pavol Hejný’s AI avatar'}</p>
            <h2>{cs ? 'Zapojte AI do produktu i vývoje' : 'Put AI to work in your product and development'}</h2>
            <p>{cs
                ? 'Můj AI avatar pomáhá vybrat, kde AI dává smysl, navrhnout řešení a dostat ho do praxe.'
                : 'My AI avatar helps you find where AI makes sense, design a solution and put it to work.'}</p>
        </div>
        <div className="avatar-plan-grid">
            <article className="avatar-plan avatar-plan--primary" data-plan="agent" aria-labelledby="avatar-plan-agent">
                <h3 id="avatar-plan-agent">Agent</h3>
                <p className="avatar-plan-price"><strong>{AVATAR_PUBLIC_PRICE_CZK.toLocaleString(cs ? 'cs-CZ' : 'en-GB')} Kč</strong> <span>/ {cs ? 'měsíc' : 'month'}</span></p>
                <p className="avatar-plan-description">{cs
                    ? 'Můj kompletní, průběžně aktualizovaný pracovní kontext ve vašich nástrojích. Avatara si zapojíte sami, bez mé osobní účasti.'
                    : 'My full, continually updated working context in your tools. You integrate the avatar yourself, without my personal involvement.'}{' '}
                    <a className="avatar-text-link" href={AVATAR_WORKING_CONTEXT_HREF}>{cs ? 'Co pracovní kontext obsahuje' : 'What the working context includes'}</a>
                </p>
                <button className="avatar-plan-action" type="button" disabled={busy || !availability.billingEnabled || currentPlan === 'full'}
                    aria-haspopup={currentPlan ? undefined : 'dialog'} onClick={event => onFull(event.currentTarget)}>
                    {currentPlan === 'full' ? (cs ? 'Váš tarif' : 'Your plan') : (cs ? 'Koupit agenta' : 'Get Agent')}
                </button>
                <ul className="avatar-plan-features">
                    <Feature icon={MessagesSquare} label={cs ? 'Webový chat s přílohami' : 'Web chat with attachments'} detail={monthlyQuestions(limits.full, cs)} />
                    <Feature icon={Cable} label={cs ? 'MCP server' : 'MCP server'} detail={<><a href="/avatar/chatgpt" className="avatar-text-link">{cs ? 'Plugin pro ChatGPT' : 'ChatGPT plugin'}</a>, Claude Code, Codex, OpenCode</>} />
                    <Feature icon={FileText} label="SKILL.md" detail={cs ? 'Návod, kdy a jak se má váš asistent avatara ptát' : 'Guides your assistant on when and how to consult the avatar'} />
                    {availability.telegramEnabled && <Feature icon={Send} label={cs ? 'Chat přes Telegram' : 'Chat on Telegram'} />}
                </ul>
            </article>
            <article className="avatar-plan avatar-plan--primary" data-plan="full-time" aria-labelledby="avatar-plan-full-time">
                <h3 id="avatar-plan-full-time">{cs ? 'Agentní full-time' : 'Full-time AI agent'}</h3>
                <p className="avatar-plan-price avatar-plan-inquiry"><strong>{cs ? 'Na poptávku' : 'By enquiry'}</strong></p>
                <p className="avatar-plan-description">{cs
                    ? 'Agent pracuje přímo ve vašem týmu. Bere si zadání z Jiry, spolupracuje ve Slacku, na GitHubu připravuje změny kódu i review a pracuje s vašimi dokumenty. Takhle už s agenty pracuju v Promptbooku i na projektech u klientů.'
                    : 'The agent works as part of your team. It picks up tasks in Jira, collaborates in Slack, prepares code changes and reviews on GitHub, and works with your documents. I already work this way with agents in Promptbook and on client projects.'}</p>
                <a className="avatar-plan-action" href={AVATAR_FULL_TIME_CONTACT_HREF}>{cs ? 'Domluvit' : 'Get in touch'}</a>
                <ul className="avatar-plan-features">
                    <Feature icon={Users} label={cs ? 'Vlastní projekt v Promptbooku' : 'Your own Promptbook project'} detail={cs ? 'Váš pracovní kontext oddělený od ostatních klientů' : 'Your working context stays separate from other clients'} />
                    <Feature icon={Cable} label={cs ? 'Práce ve vašich nástrojích' : 'Works in your tools'} detail={cs ? 'Slack, Jira, GitHub a vaše dokumenty' : 'Slack, Jira, GitHub and your documents'} />
                    <Feature icon={Code} label={cs ? 'Integrace AI, úpravy kódu a review' : 'AI integration, code changes and reviews'} detail={cs ? 'První úkol a rozsah práce si domluvíme společně' : 'We agree on the first task and scope together'} />
                    <Feature icon={UserRoundCheck} label={cs ? 'Moje průběžné vedení' : 'My ongoing oversight'} detail={<>
                        {cs
                            ? 'Agenta nastavím pro váš projekt, průběžně ho vedu a s vámi řeším kvalitu domluvených výstupů i případnou nápravu.'
                            : 'I set up the agent for your project, guide its work, and work with you on the quality of agreed deliverables and any fixes.'}{' '}
                        <a className="avatar-text-link" href={'#' + FULL_TIME_WORKFLOW_ID}>{cs ? 'Jak spolupracujeme' : 'How we work together'}</a>
                    </>} />
                </ul>
            </article>
            <article className="avatar-plan avatar-plan--secondary" data-plan="chatbot" aria-labelledby="avatar-plan-chatbot">
                <h3 id="avatar-plan-chatbot">Chatbot</h3>
                <p className="avatar-plan-price"><strong>{cs ? 'Zdarma' : 'Free'}</strong></p>
                <p className="avatar-plan-description">{cs
                    ? 'Omezený webový chat. Přineste jednu otázku z vaší práce a vyzkoušejte si, jak avatar poradí.'
                    : 'A limited web chat. Bring a real question from your work and see how the avatar helps.'}</p>
                <button className="avatar-plan-action" type="button" disabled={busy || (!currentPlan && !availability.authEnabled)}
                    aria-haspopup={currentPlan ? undefined : 'dialog'} onClick={event => onFree(event.currentTarget)}>
                    {currentPlan ? (cs ? 'Otevřít chat' : 'Open chat') : (cs ? 'Vyzkoušet zdarma' : 'Try for free')}
                </button>
                <ul className="avatar-plan-features">
                    <Feature icon={MessagesSquare} label={monthlyQuestions(currentPlan === 'light' ? limits.light : limits.free, cs)} detail={cs ? 'Bez platební karty a bez připojení do vlastních nástrojů' : 'No payment card or connections to your own tools'} />
                </ul>
            </article>
        </div>
        <AvatarFullTimeWorkflow language={language} />
    </>;
}
