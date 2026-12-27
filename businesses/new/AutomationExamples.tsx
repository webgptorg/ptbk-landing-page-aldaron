import {
    ArrowRight, BookOpen, CalendarClock, CalendarDays, CircleAlert, ClipboardList, Factory, FileCheck2, FileSearch,
    FileText, Globe2, LampDesk, ListChecks, Mail, MailCheck, MessageSquareText, Mic, Monitor, PackageCheck, Paperclip,
    ShieldAlert, Truck, UserPlus, UserRound, UserRoundCheck, Users, Video, Warehouse,
} from 'lucide-react';
import { scenes } from './automationHeadlines';
import { ExampleCarousel } from './ExampleCarousel';
import { automationCopy } from './automationCopy';
import type { SiteLocale } from './localization';
import s from './automation.module.css';

type Example = (typeof automationCopy)[SiteLocale]['examples'][number];

const icons = {
    accounting: [MailCheck, BookOpen, Mail],
    order: [FileCheck2, Paperclip, Mail],
    internal: [Monitor, Mail, Monitor],
    risk: [ShieldAlert, FileText, CircleAlert],
    triage: [ListChecks, MessageSquareText, ClipboardList],
    website: [Globe2, Mail, Globe2],
    supplier: [BookOpen, FileText, BookOpen],
    meeting: [Mic, Mic, ClipboardList],
    proposal: [Users, MessageSquareText, Mail],
    shipment: [Truck, PackageCheck, Warehouse],
    onboarding: [UserPlus, Users, ClipboardList],
    production: [Factory, FileText, CalendarDays],
    grant: [FileSearch, FileText, Paperclip],
    prospect: [Warehouse, Globe2, Users],
    report: [CalendarClock, Monitor, Mail],
    maintenance: [Globe2, FileText, FileCheck2],
    podcast: [Video, Mic, Video],
} as const;

function AudioExcerpt() {
    const peaks = [3, 5, 2, 6, 9, 4, 8, 3, 5, 10, 7, 4, 6, 2, 3, 7, 10, 5, 3, 6, 8, 2, 5, 3];
    return (
        <svg className={s.waveform} viewBox="0 0 96 24" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
            {peaks.map((height, i) => <path key={i} d={`M${2 + 4 * i} ${12 - height}v${2 * height}`} />)}
        </svg>
    );
}

function Result({ example }: { example: Example }) {
    switch (example.kind) {
        case 'accounting':
            return <div className={s.product}>
                <FileText size={30} strokeWidth={1.5} aria-hidden="true" />
                <div>{example.output}<span className={s.stock}>{example.status}</span></div>
            </div>;
        case 'internal':
            return <div className={s.product}>
                <Monitor size={36} strokeWidth={1.5} aria-hidden="true" />
                <div>{example.output}<span className={s.stock}>{example.status}</span></div>
            </div>;
        case 'risk':
            return <div className={s.riskResult}>
                <strong><CircleAlert size={18} aria-hidden="true" />{example.output}</strong>
                <span>{example.status}</span>
            </div>;
        case 'triage':
            return <ul className={s.triageOutcomes}>{example.outcomes.map(outcome => (
                <li key={outcome.state} data-state={outcome.state}><strong>{outcome.label}</strong><span>{outcome.detail}</span></li>
            ))}</ul>;
        case 'website':
            return <div className={s.product}>
                <LampDesk size={42} strokeWidth={1.3} aria-hidden="true" />
                <div>{example.output}<span className={s.stock}>{example.availability}</span></div>
            </div>;
        case 'supplier':
            return <>{example.output}
                <span className={s.change}>
                    <del>{example.before}</del><ArrowRight size={16} aria-hidden="true" /><ins>{example.after}</ins>
                </span>
            </>;
        case 'meeting':
            return <>{example.output}
                <span className={s.task}>
                    <UserRound size={15} aria-hidden="true" />{example.owner}
                    <CalendarDays size={15} aria-hidden="true" />{example.due}
                </span>
            </>;
        default:
            return example.output;
    }
}

/** Real text stays readable when the miniature documents stack on narrow screens. */
export function AutomationExamples({ locale }: { locale: SiteLocale }) {
    const copy = automationCopy[locale];
    const slides = scenes.map(({ kind }) => {
        const example = copy.examples.find(item => item.kind === kind)!;
        const [Icon, Source, Output] = icons[example.kind];
        const flagged = ['internal', 'risk', 'grant', 'report', 'production', 'shipment', 'order', 'website'].includes(kind);
        const card = (
            <div className={s.receipt} data-flagged={flagged || undefined}>
                <Icon size={28} strokeWidth={1.5} aria-hidden="true" />
                <div><strong>{example.outcome}</strong><span>{example.progress}</span></div>
            </div>
        );
        const detail = (
            <>
                <p className={s.trigger}>{example.trigger}</p>
                <dl className={example.kind === 'accounting' ? `${s.exampleSteps} ${s.threeSteps}` : s.exampleSteps}>
                    <div className={s.paper}>
                        <dt>
                            <Source size={16} aria-hidden="true" />{example.inputTitle}
                        </dt>
                        <dd>
                            {example.kind === 'podcast' && <AudioExcerpt />}
                            {example.input}
                            {example.kind === 'order' && <span className={s.missing}>
                                <CircleAlert size={15} aria-hidden="true" />{example.missing}
                            </span>}
                        </dd>
                    </div>
                    <div className={`${s.paper} ${s.result}`}>
                        <dt>
                            <Output size={16} aria-hidden="true" />
                            <span>Promptbook · {example.outputTitle}</span>
                        </dt>
                        <dd><Result example={example} /></dd>
                    </div>
                    {example.kind === 'accounting' && <div className={`${s.paper} ${s.result}`}>
                        <dt><Paperclip size={16} aria-hidden="true" /><span>{example.destinationTitle}</span></dt>
                        <dd><div className={s.product}>
                            <FileCheck2 size={30} strokeWidth={1.5} aria-hidden="true" />
                            <div>{example.destination}<span className={s.stock}>{example.destinationStatus}</span></div>
                        </div></dd>
                    </div>}
                    <div className={s.review}>
                        <dt><UserRoundCheck size={18} aria-hidden="true" />{example.kind === 'accounting' ? example.reviewLabel : copy.reviewLabel}</dt>
                        <dd>{example.review}</dd>
                    </div>
                </dl>
            </>
        );
        return { kind: example.kind, title: example.title, preview: example.preview, card, detail };
    });

    return <ExampleCarousel locale={locale} slides={slides} detailLabel={copy.exampleDetail} />;
}
