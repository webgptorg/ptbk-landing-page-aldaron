'use client';

import { promptbookBody, promptbookHeading } from '@/businesses/new/typography';
import { PromptbookQrCode } from '@/components/promptbook-qr-code';
import { CONTACT_NOTICE_VERSION } from '@/lib/contacts/contactSubmissionPolicy';
import {
    artworkSchema,
    checklistCopy,
    groupChecklist,
    MAX_PROJECT_INPUT,
    projectContextExport,
    projectPath,
    publicResultSchema,
    type ProjectArtwork,
    type ProjectLanguage,
    type ProjectPreview,
    type ProjectResult,
} from '@/lib/from-project/model';
import { getLegalLink } from '@/lib/legal/legalLinks';
import { getPersonalDataConsentNote } from '@/lib/legal/personalDataConsentNotes';
import { PROMPTBOOK_BRAND, PROMPTBOOK_BRAND_STYLE } from '@/lib/promptbook-brand';
import {
    ArrowRight,
    BriefcaseBusiness,
    CircleAlert,
    Clock3,
    Link2,
    ShieldCheck,
    X,
    Check,
    Copy,
    Download,
    FileText,
    Globe,
    LoaderCircle,
    Mail,
    Megaphone,
    MessageCircle,
    Plus,
    Printer,
    Scale,
    ScanLine,
    Server,
    Sparkles,
    Users,
} from 'lucide-react';
import Image from 'next/image';
import { useEffect, useRef, useState, type CSSProperties, type FormEvent } from 'react';
import { ProjectHeading } from './ProjectHeading';
import { ProjectBackdrop } from './ProjectBackdrop';
import { BOX, INK, tickPath } from './checklistMark';
import s from './fromProject.module.css';

const copy = {
    cs: {
        heading: 'Vy děláte',
        intro: 'my se staráme o zbytek.',
        placeholders: [
            'https://moje-hra.cz',
            'github.com/…',
            'Odkaz na ChatGPT Site',
            'Odkaz na Claude Artifact',
            'moje-hra.lovable.app',
            'Popište svůj projekt…',
        ],
        input: 'Odkaz nebo popis vašeho projektu',
        generate: 'Analyzovat projekt',
        generating: 'Analyzujeme váš projekt…',
        privacy: 'Zadání ukládáme pro analýzu a komunikaci.',
        privacyLink: 'Soukromí',
        scanPending: 'Načítáme náhled projektu',
        scanFallback: 'Některé weby nedovolují vložený náhled.',
        scanDescription: 'Analyzujeme váš popis projektu',
        saved: 'Uloženo',
        saveFailed: 'Zadání se zatím nepodařilo uložit.',
        newProject: 'Nový projekt',
        share: 'Sdílet',
        copied: 'Zkopírováno',
        pdf: 'PDF',
        print: 'Tisk',
        checklist: 'Co automatizovat',
        contextTitle: 'Podrobný kontext pro vaše AI',
        contextIntro: 'Plán, konkrétní prompty a postup pro Claude, Codex nebo vašeho agenta.',
        emailLabel: 'Váš e-mail',
        emailPlaceholder: 'vy@example.com',
        foundEmail: 'Našli jsme možný kontakt. Potvrďte nebo upravte svůj e-mail.',
        send: 'Poslat kontext e-mailem',
        sending: 'Odesíláme…',
        code: 'Ověřovací kód',
        verify: 'Ověřit a odemknout',
        verifyHelp: 'Otevřete odkaz z e-mailu nebo sem zadejte jednorázový kód.',
        resend: 'Poslat nový kód',
        unlocked: 'Celý kontext',
        copyContext: 'Kopírovat kontext',
        createOwn: 'Vytvořit vlastní plán',
        limited: 'Prozatím jste dosáhli limitu. Zkuste to později.',
        failed: 'Analýza se nepodařila. Zkuste to znovu nebo doplňte popis projektu.',
        invalidCode: 'Kód je neplatný nebo vypršel.',
        emailFailed: 'E-mail se nepodařilo odeslat. Zkuste to později.',
        unavailable: 'Tuto akci se teď nepodařilo dokončit. Zkuste to znovu.',
        notFound: 'Tento plán se nepodařilo najít.',
    },
    en: {
        heading: 'You build',
        intro: 'we take care of the rest.',
        placeholders: [
            'https://my-game.com',
            'github.com/…',
            'A ChatGPT Site link',
            'A Claude Artifact link',
            'my-game.lovable.app',
            'Describe your project…',
        ],
        input: 'A link or description of your project',
        generate: 'Analyze project',
        generating: 'Analyzing your project…',
        privacy: 'We save your input for analysis and related communication.',
        privacyLink: 'Privacy',
        scanPending: 'Loading project preview',
        scanFallback: 'Some sites do not allow embedded previews.',
        scanDescription: 'Analyzing your project description',
        saved: 'Saved',
        saveFailed: 'Your input could not be saved yet.',
        newProject: 'New project',
        share: 'Share',
        copied: 'Copied',
        pdf: 'PDF',
        print: 'Print',
        checklist: 'What to automate',
        contextTitle: 'Detailed context for your AI',
        contextIntro: 'Your plan, concrete prompts and next steps for Claude, Codex or your own agent.',
        emailLabel: 'Your email',
        emailPlaceholder: 'you@example.com',
        foundEmail: 'We found a possible contact. Confirm or change it to your email.',
        send: 'Email me the context',
        sending: 'Sending…',
        code: 'Verification code',
        verify: 'Verify and unlock',
        verifyHelp: 'Open the link in your email or enter the one-time code here.',
        resend: 'Send a new code',
        unlocked: 'Full context',
        copyContext: 'Copy context',
        createOwn: 'Create your own plan',
        limited: 'You have reached the current limit. Please try again later.',
        failed: 'Analysis failed. Try again or add a description of the project.',
        invalidCode: 'The code is invalid or has expired.',
        emailFailed: 'The email could not be sent. Please try again later.',
        unavailable: 'This action could not be completed. Please try again.',
        notFound: 'This plan could not be found.',
    },
} as const;
type Identity = { id: string; key: string };
const STORAGE = 'ptbk-from-project';
const createIdentity = (): Identity => ({
    id: crypto.randomUUID(),
    key: Array.from(crypto.getRandomValues(new Uint8Array(32)), (b) => b.toString(16).padStart(2, '0')).join(''),
});
function readIdentity(id?: string) {
    try {
        const value = JSON.parse(sessionStorage.getItem(id ? STORAGE + ':' + id : STORAGE) || 'null') as
            | (Identity & { input?: string })
            | null;
        return value;
    } catch {
        return null;
    }
}
function remember(identity: Identity, input: string) {
    try {
        const value = JSON.stringify({ ...identity, input });
        sessionStorage.setItem(STORAGE, value);
        sessionStorage.setItem(STORAGE + ':' + identity.id, value);
    } catch {}
}
async function post(body: object) {
    const response = await fetch('/api/from-project', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        cache: 'no-store',
        body: JSON.stringify(body),
    });
    const data = await response.json();
    if (!response.ok) throw new Error(data.error || 'unavailable');
    return data;
}
async function getResult(id: string, key?: string) {
    const response = await fetch('/api/from-project?id=' + encodeURIComponent(id), {
        cache: 'no-store',
        headers: key ? { 'x-project-key': key } : {},
    });
    if (!response.ok) throw new Error(response.status === 404 ? 'not_found' : 'unavailable');
    return publicResultSchema.parse(await response.json());
}
function download(blob: Blob, name: string) {
    const url = URL.createObjectURL(blob),
        a = document.createElement('a');
    a.href = url;
    a.download = name;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 2000);
}

async function loadArtwork(id: string): Promise<ProjectArtwork> {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 25000);
    try {
        for (let i = 0; i < 15; i++) {
            const response = await fetch('/api/from-project/artwork?id=' + encodeURIComponent(id), {
                signal: controller.signal,
            });
            if (response.status !== 202) return response.ok ? artworkSchema.parse(await response.json()) : {};
            await new Promise((resolve) => setTimeout(resolve, 1300));
        }
    } catch {
        /* The report also works offline or without a public homepage. */
    } finally {
        clearTimeout(timeout);
    }
    return {};
}

function ChecklistMark({ done, index, language }: { done: boolean; index: number; language: ProjectLanguage }) {
    const t = checklistCopy[language];
    return (
        <svg viewBox="0 0 28 27" className={s.checkbox} role="img" aria-label={done ? t.done : t.open}>
            <rect
                x={BOX.x}
                y={BOX.y}
                width={BOX.size}
                height={BOX.size}
                rx={BOX.radius}
                fill="none"
                stroke={BOX.stroke}
                strokeWidth="1.5"
            />
            {done && <path d={tickPath(index)} fill={INK} />}
        </svg>
    );
}

export function FromProject({ language }: { language: ProjectLanguage }) {
    const t = copy[language],
        labels = checklistCopy[language],
        cs = language === 'cs';
    const [input, setInput] = useState('');
    const [identity, setIdentity] = useState<Identity | null>(null);
    const [result, setResult] = useState<ProjectResult | null>(null);
    const [initializing, setInitializing] = useState(true);
    const [busy, setBusy] = useState(false);
    const [saved, setSaved] = useState(false);
    const [saveError, setSaveError] = useState(false);
    const [editing, setEditing] = useState(false);
    const [placeholder, setPlaceholder] = useState(0);
    const [error, setError] = useState('');
    const [email, setEmail] = useState('');
    const [code, setCode] = useState('');
    const [sent, setSent] = useState(false);
    const [mailBusy, setMailBusy] = useState(false);
    const [pdfBusy, setPdfBusy] = useState(false);
    const [preview, setPreview] = useState<ProjectPreview | null>(null);
    const [art, setArt] = useState<ProjectArtwork>({});
    const artworkRequest = useRef<Promise<ProjectArtwork> | null>(null);
    const planId = result?.plan ? result.id : null;
    useEffect(() => {
        if (!planId) return;
        let active = true;
        const request = (artworkRequest.current ??= loadArtwork(planId));
        void request.then((value) => {
            if (active) setArt(value);
        });
        return () => {
            active = false;
        };
    }, [planId]);
    const qrContainer = useRef<HTMLDivElement>(null);
    const [copied, setCopied] = useState(false);
    const textarea = useRef<HTMLTextAreaElement>(null);
    const queue = useRef<Promise<unknown>>(Promise.resolve());
    const draftTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
    const alive = useRef(true);
    const applyResult = (value: ProjectResult) => {
        setResult(value);
        if (value.preview) setPreview(value.preview);
        if (value.plan) {
            setEmail(value.pendingEmail ?? value.suggestedEmail ?? '');
        }
    };
    useEffect(() => {
        alive.current = true;
        const id = new URLSearchParams(location.search).get('id');
        const local = readIdentity(id ?? undefined);
        if (local) {
            setIdentity({ id: local.id, key: local.key });
            setInput(local.input ?? '');
        }
        if (id) {
            getResult(id, local?.key)
                .then((value) => {
                    if (alive.current) applyResult(value);
                })
                .catch((e) => {
                    if (alive.current) setError(e.message);
                })
                .finally(() => {
                    if (alive.current) setInitializing(false);
                });
        } else setInitializing(false);
        return () => {
            alive.current = false;
        };
    }, []);
    useEffect(() => {
        if (editing || input || typeof window === 'undefined' || window.matchMedia('(prefers-reduced-motion: reduce)').matches)
            return;
        const timer = setInterval(() => setPlaceholder((i) => (i + 1) % t.placeholders.length), 3000);
        return () => clearInterval(timer);
    }, [editing, input, t.placeholders.length]);
    useEffect(() => {
        const field = textarea.current;
        if (!field) return;
        field.style.height = 'auto';
        field.style.height =
            Math.max(52, Math.min(field.scrollHeight, Math.min(280, window.innerHeight * 0.28))) + 'px';
    }, [input, initializing, busy, result?.stage]);
    useEffect(() => {
        if (initializing || !identity || !input.trim() || busy || result?.plan || result?.stage === 'generating')
            return;
        setSaved(false);
        setSaveError(false);
        draftTimer.current = setTimeout(() => {
            queue.current = queue.current
                .catch(() => {})
                .then(() =>
                    post({ action: 'draft', ...identity, input, language, noticeVersion: CONTACT_NOTICE_VERSION }),
                )
                .then(() => {
                    setSaved(true);
                    setSaveError(false);
                })
                .catch(() => setSaveError(true));
        }, 1300);
        return () => {
            if (draftTimer.current) clearTimeout(draftTimer.current);
        };
    }, [identity, input, busy, initializing, language, result?.plan, result?.stage]);
    useEffect(() => {
        if (!identity || !input.trim() || busy || result?.plan || result?.stage === 'generating' || saved) return;
        // Best effort when the visitor leaves before the debounce completes; the server writes the same draft ID.
        const flush = () => {
            void fetch('/api/from-project', {
                method: 'POST',
                keepalive: true,
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    action: 'draft',
                    ...identity,
                    input,
                    language,
                    noticeVersion: CONTACT_NOTICE_VERSION,
                }),
            }).catch(() => {});
        };
        window.addEventListener('pagehide', flush);
        return () => window.removeEventListener('pagehide', flush);
    }, [identity, input, busy, result?.plan, result?.stage, saved, language]);
    useEffect(() => {
        // A refresh or duplicate generation request resumes the existing lease instead of buying another model run.
        if (result?.stage !== 'generating' || busy || !identity) return;
        const started = Date.now();
        const timer = setInterval(() => {
            getResult(identity.id, identity.key)
                .then((value) => {
                    if (value.stage !== 'generating') {
                        applyResult(value);
                        if (value.stage === 'failed') setError('generation_failed');
                    } else if (Date.now() - started > 105000) {
                        setResult(null);
                        setError('generation_failed');
                    }
                })
                .catch(() => {});
        }, 2400);
        return () => clearInterval(timer);
    }, [result?.stage, busy, identity]);
    // Read only the owner's bounded scan metadata while the generation POST is in flight.
    useEffect(() => {
        if (!identity || (!busy && result?.stage !== 'generating')) return;
        let cancelled = false;
        const read = () =>
            getResult(identity.id, identity.key)
                .then((value) => {
                    if (!cancelled && value.preview) setPreview(value.preview);
                })
                .catch(() => {});
        const timer = setInterval(read, 1800);
        void read();
        return () => {
            cancelled = true;
            clearInterval(timer);
        };
    }, [identity, busy, result?.stage]);
    const edit = (value: string) => {
        const local = identity ?? createIdentity();
        if (!identity) setIdentity(local);
        setInput(value);
        setSaveError(false);
        remember(local, value);
        setError('');
    };
    const generate = async (event: FormEvent) => {
        event.preventDefault();
        if (!input.trim() || busy) return;
        const local = identity ?? createIdentity();
        setIdentity(local);
        remember(local, input);
        if (draftTimer.current) clearTimeout(draftTimer.current);
        setBusy(true);
        setSaveError(false);
        setPreview(null);
        setError('');
        history.replaceState(null, '', projectPath(language, local.id));
        try {
            await queue.current.catch(() => {});
            const data = await post({
                action: 'generate',
                ...local,
                input,
                language,
                noticeVersion: CONTACT_NOTICE_VERSION,
            });
            applyResult(publicResultSchema.parse(data));
        } catch (e) {
            setError(e instanceof Error ? e.message : 'unavailable');
        } finally {
            setBusy(false);
        }
    };
    const send = async (event: FormEvent) => {
        event.preventDefault();
        if (!identity || mailBusy || !email.trim()) return;
        setMailBusy(true);
        setError('');
        try {
            await post({ action: 'send', ...identity, email });
            setSent(true);
        } catch (e) {
            setError(e instanceof Error ? e.message : 'email_failed');
        } finally {
            setMailBusy(false);
        }
    };
    const verify = async (event: FormEvent) => {
        event.preventDefault();
        if (!identity || mailBusy) return;
        setMailBusy(true);
        setError('');
        try {
            await post({ action: 'verify', ...identity, code });
            applyResult(await getResult(identity.id, identity.key));
        } catch (e) {
            setError(e instanceof Error ? e.message : 'invalid_code');
        } finally {
            setMailBusy(false);
        }
    };
    const reset = () => {
        try {
            sessionStorage.removeItem(STORAGE);
        } catch {}
        window.location.assign('/' + language + '/from-project');
    };
    const exportPdf = async () => {
        if (!result?.plan || !result.shareUrl) return;
        setPdfBusy(true);
        setError('');
        try {
            const [{ renderProjectPdf }, artwork] = await Promise.all([
                import('./projectPdf'),
                artworkRequest.current ?? art,
            ]);
            const blob = await renderProjectPdf(result.plan, language, result.shareUrl, artwork, qrContainer.current);
            const name =
                result.plan.title
                    .normalize('NFD')
                    .replace(/[\u0300-\u036f]/g, '')
                    .replace(/[^a-zA-Z0-9]+/g, '-')
                    .slice(0, 70)
                    .replace(/^-|-$/g, '') || 'promptbook';
            download(blob, name + '-checklist.pdf');
        } catch {
            setError('unavailable');
        } finally {
            setPdfBusy(false);
        }
    };
    const exportContext = (format: 'book' | 'md') => {
        if (!result?.unlocked || !result.context || !result.plan || !result.shareUrl) return;
        const content = projectContextExport(result.plan, result.context, result.shareUrl, format, language);
        download(
            new Blob([content], { type: format === 'md' ? 'text/markdown;charset=utf-8' : 'text/plain;charset=utf-8' }),
            'promptbook-project.' + format,
        );
    };
    const copyText = async (text: string) => {
        try {
            await navigator.clipboard.writeText(text);
            setCopied(true);
            setTimeout(() => setCopied(false), 1800);
        } catch {
            setError('unavailable');
        }
    };
    const errorText =
        error === 'rate_limit'
            ? t.limited
            : error === 'generation_failed'
              ? t.failed
              : error === 'invalid_code'
                ? t.invalidCode
                : error === 'email_failed'
                  ? t.emailFailed
                  : error === 'not_found'
                    ? t.notFound
                    : t.unavailable;
    const noticeText = error ? errorText : saveError ? t.saveFailed : '';
    const NoticeIcon = error === 'rate_limit' ? Clock3 : CircleAlert;
    const notice = noticeText && (
        <div className={s.notice} role="alert">
            <NoticeIcon size={19} aria-hidden="true"/>
            <span>{noticeText}</span>
            <button type="button" aria-label={cs ? 'Zavřít upozornění' : 'Dismiss notice'}
                onClick={() => { setError(''); setSaveError(false); }}>
                <X size={16} aria-hidden="true"/>
            </button>
        </div>
    );
    const plan = result?.plan;
    const pending = busy || result?.stage === 'generating';
    const note = getPersonalDataConsentNote(language, 'informal');
    const alternate = cs ? 'en' : 'cs';
    const [logoWidth, logoHeight] = PROMPTBOOK_BRAND.logo.lockupSize;
    const logo = art.logo ?? plan?.logo;
    const groups = plan ? groupChecklist(plan, language) : [];
    const categoryIcons = {
        marketing: Megaphone,
        sales: Users,
        support: MessageCircle,
        business: BriefcaseBusiness,
        legal: Scale,
        operations: Server,
        product: Sparkles,
    };
    const scanSource = preview ? new URL(preview.url).hostname : null;
    const inputDomain = input.match(/^(?:https?:\/\/)?([a-z0-9.-]+\.[a-z]{2,})(?:[/:?#]|$)/i)?.[1];
    const brandStyle = {
        ...PROMPTBOOK_BRAND_STYLE,
        ...(plan?.accent ? { '--project-accent': plan.accent } : {}),
    } as CSSProperties;
    return (
        <div
            className={`${s.page} ${!plan ? s.entryPage : s.resultPage} ${promptbookHeading.variable} ${promptbookBody.variable}`}
            style={brandStyle}
            lang={language}
        >
            {!plan && <ProjectBackdrop />}
            <header className={s.header}>
                {!plan ? (
                    <a href={'/' + language}>
                        <Image
                            src={PROMPTBOOK_BRAND.assets.lockupDark}
                            width={logoWidth}
                            height={logoHeight}
                            alt="Promptbook"
                            priority
                        />
                    </a>
                ) : (
                    <span />
                )}
                <nav>
                    {plan && (
                        <button type="button" className={s.link} onClick={reset}>
                            <Plus size={16} />
                            {t.newProject}
                        </button>
                    )}
                    <a
                        href={'/' + alternate + '/from-project' + (result ? '?id=' + result.id : '')}
                        hrefLang={alternate}
                    >
                        {!plan && <Globe size={16} aria-hidden="true"/>}{cs ? 'EN' : 'CZ'}
                    </a>
                </nav>
            </header>
            <main className={`${s.main} ${!plan ? s.entryMain : ''}`}>
                {initializing ? (
                    <div className={s.loading}>
                        <LoaderCircle className={s.spin} size={28} />
                    </div>
                ) : !plan ? (
                    pending ? (
                        <section className={s.scan} aria-live="polite">
                            <div className={s.scanStatus}>
                                <ScanLine size={22} />
                                <h1>{t.generating}</h1>
                            </div>
                            <div className={s.scanWindow}>
                                <div className={s.browserBar}>
                                    <span className={s.browserDots}>
                                        <i />
                                        <i />
                                        <i />
                                    </span>
                                    <span>{scanSource ?? inputDomain ?? t.scanDescription}</span>
                                </div>
                                <div className={s.scanViewport}>
                                    <div className={s.scanStub}>
                                        {preview?.logo ? (
                                            <img src={preview.logo} alt="" width={56} height={56} />
                                        ) : preview ? (
                                            <Globe size={42} />
                                        ) : (
                                            <FileText size={42} />
                                        )}
                                        <strong>
                                            {preview?.title ?? (inputDomain ? t.scanPending : t.scanDescription)}
                                        </strong>
                                        {preview?.description && <p>{preview.description}</p>}
                                        {preview && !preview.frameAllowed && <small>{t.scanFallback}</small>}
                                    </div>
                                    {preview?.frameAllowed && preview.url.startsWith('https://') && (
                                        <iframe
                                            src={preview.url}
                                            title={preview.title}
                                            sandbox="allow-scripts"
                                            referrerPolicy="no-referrer"
                                            tabIndex={-1}
                                            aria-hidden="true"
                                            className={s.scanFrame}
                                        />
                                    )}
                                    <div className={s.scanBeam} aria-hidden="true" />
                                </div>
                            </div>
                            {preview && (
                                <p className={s.scanCaption}>
                                    {preview.title} · {scanSource}
                                    {preview.frameAllowed && <small>{t.scanFallback}</small>}
                                </p>
                            )}
                        </section>
                    ) : (
                        <section className={s.hero}>
                            <ProjectHeading language={language} paused={editing || !!input} prefix={t.heading} intro={t.intro} />
                            <form onSubmit={generate} className={s.form}>
                                <div className={s.composer}>
                                    <Link2 aria-hidden="true" size={24} strokeWidth={1.7}/>
                                    <textarea
                                        ref={textarea}
                                        onFocus={() => setEditing(true)}
                                        onBlur={() => setEditing(false)}
                                        aria-label={t.input}
                                        aria-describedby="project-notice"
                                        placeholder={t.placeholders[placeholder % t.placeholders.length]}
                                        value={input}
                                        onChange={(e) => edit(e.target.value)}
                                        maxLength={MAX_PROJECT_INPUT}
                                        className={
                                            input.length > 90 || input.includes('\n')
                                                ? s.longInput
                                                : input.length > 45
                                                  ? s.mediumInput
                                                  : s.largeInput
                                        }
                                        rows={1}
                                        required
                                    />
                                </div>
                                <div className={s.formActions}>
                                    <div className={s.inputLabel}>
                                        <ShieldCheck aria-hidden="true" size={15}/>
                                        <span id="project-notice">{t.privacy} <a href={getLegalLink('privacyPolicy', language).href}>{t.privacyLink}</a></span>
                                    </div>
                                    <button className={s.primary} type="submit" disabled={!input.trim()}>
                                        {t.generate}
                                        <ArrowRight size={17} aria-hidden="true" />
                                    </button>
                                </div>
                            </form>
                            {notice}
                        </section>
                    )
                ) : (
                    <>
                        <section className={s.plan} aria-labelledby="plan-title">
                            <div className={s.planHeader}>
                                <div className={s.headingText}>
                                    <div className={s.titleRow}>
                                        {logo && (
                                            <img className={s.productLogo} src={logo} alt="" width={56} height={56} />
                                        )}
                                        <h1 id="plan-title">{plan.title}</h1>
                                    </div>
                                    <p className={s.subtitle}>{labels.subtitle}</p>
                                    <p className={s.summary}>{plan.summary}</p>
                                </div>
                                {art.image && (
                                    <img
                                        className={s.projectImage}
                                        src={art.image}
                                        alt={labels.preview + ' · ' + plan.title}
                                        width={800}
                                        height={500}
                                    />
                                )}
                            </div>
                            <div className={s.groups}>
                                {groups.map((group, groupIndex) => {
                                    const Icon = categoryIcons[group.category];
                                    return (
                                        <section className={s.category} key={group.category}>
                                            <h2>
                                                <Icon size={20} strokeWidth={1.8} />
                                                {group.label}
                                            </h2>
                                            <ul className={s.checklist}>
                                                {group.items.map((item, i) => (
                                                    <li key={i}>
                                                        <ChecklistMark
                                                            done={!!item.done}
                                                            index={groupIndex + i}
                                                            language={language}
                                                        />
                                                        <div>
                                                            <strong>{item.title}</strong>
                                                            {item.detail && <p>{item.detail}</p>}
                                                        </div>
                                                    </li>
                                                ))}
                                            </ul>
                                        </section>
                                    );
                                })}
                            </div>
                            <footer className={s.planFooter}>
                                <div className={s.offer}>
                                    <a href={'/' + language}>
                                        <Image
                                            src={PROMPTBOOK_BRAND.assets.lockupLight}
                                            width={logoWidth}
                                            height={logoHeight}
                                            alt="Promptbook"
                                        />
                                    </a>
                                    <p>{labels.offer}</p>
                                    <a href={'mailto:' + PROMPTBOOK_BRAND.contact}>
                                        Pavol Hejný · {PROMPTBOOK_BRAND.contact}
                                    </a>
                                </div>
                                {result?.shareUrl && (
                                    <div className={s.share}>
                                        <div ref={qrContainer} className={s.qr}>
                                            <PromptbookQrCode value={result.shareUrl} size={336} />
                                        </div>
                                        <div className={s.shareLink}>
                                            <a href={result.shareUrl}>{result.shareUrl.replace('https://', '')}</a>
                                            <button
                                                type="button"
                                                className={s.link}
                                                onClick={() => copyText(result.shareUrl!)}
                                            >
                                                <Copy size={15} />
                                                {copied ? t.copied : t.share}
                                            </button>
                                            <div className={s.tools}>
                                                <button
                                                    type="button"
                                                    onClick={() => void exportPdf()}
                                                    disabled={pdfBusy}
                                                >
                                                    {pdfBusy ? (
                                                        <LoaderCircle className={s.spin} size={16} />
                                                    ) : (
                                                        <Download size={16} />
                                                    )}{' '}
                                                    {t.pdf}
                                                </button>
                                                <button type="button" onClick={() => window.print()}>
                                                    <Printer size={16} />
                                                    {t.print}
                                                </button>
                                            </div>
                                        </div>
                                    </div>
                                )}
                            </footer>
                        </section>
                        <section className={s.unlock}>
                            <h2>{result?.unlocked ? t.unlocked : t.contextTitle}</h2>
                            <p>{t.contextIntro}</p>
                            {result?.unlocked ? (
                                <div className={s.downloads}>
                                    <button className={s.primary} onClick={() => exportContext('book')}>
                                        <Download size={18} />
                                        .book
                                    </button>
                                    <button className={s.secondary} onClick={() => exportContext('md')}>
                                        <Download size={18} />
                                        .md
                                    </button>
                                    <button
                                        className={s.secondary}
                                        onClick={() =>
                                            result?.context &&
                                            result.shareUrl &&
                                            void copyText(
                                                projectContextExport(
                                                    plan,
                                                    result.context,
                                                    result.shareUrl,
                                                    'md',
                                                    language,
                                                ),
                                            )
                                        }
                                    >
                                        <Copy size={18} />
                                        {copied ? t.copied : t.copyContext}
                                    </button>
                                </div>
                            ) : result?.owner && identity ? (
                                <>
                                    <form className={s.emailForm} onSubmit={send}>
                                        <label className={s.fieldLabel}>
                                            {t.emailLabel}
                                            <input
                                                type="email"
                                                placeholder={t.emailPlaceholder}
                                                value={email}
                                                required
                                                maxLength={254}
                                                onChange={(e) => setEmail(e.target.value)}
                                                autoComplete="email"
                                            />
                                        </label>
                                        {result.suggestedEmail && !sent && <p className={s.hint}>{t.foundEmail}</p>}
                                        <button type="submit" className={s.primary} disabled={mailBusy}>
                                            {mailBusy ? (
                                                <LoaderCircle className={s.spin} size={18} />
                                            ) : (
                                                <Mail size={18} />
                                            )}{' '}
                                            {sent ? t.resend : t.send}
                                        </button>
                                    </form>
                                    {(sent || result.pendingEmail) && (
                                        <form onSubmit={verify} className={s.codeForm}>
                                            <p>{t.verifyHelp}</p>
                                            <label className={s.fieldLabel}>
                                                {t.code}
                                                <input
                                                    inputMode="numeric"
                                                    autoComplete="one-time-code"
                                                    value={code}
                                                    onChange={(e) =>
                                                        setCode(e.target.value.replace(/\D/g, '').slice(0, 10))
                                                    }
                                                    required
                                                    minLength={6}
                                                    maxLength={10}
                                                />
                                            </label>
                                            <button className={s.secondary} disabled={mailBusy || code.length < 6}>
                                                <Check size={17} />
                                                {t.verify}
                                            </button>
                                        </form>
                                    )}
                                    <p className={s.privacy}>
                                        {note.prefix}
                                        <a href={getLegalLink('privacyPolicy', language).href}>
                                            {note.privacyPolicyLinkText}
                                        </a>
                                        .
                                    </p>
                                </>
                            ) : (
                                <button className={s.primary} onClick={reset}>
                                    {t.createOwn}
                                    <ArrowRight size={18} />
                                </button>
                            )}
                        </section>
                    </>
                )}
                {plan && error && notice}
            </main>
        </div>
    );
}
