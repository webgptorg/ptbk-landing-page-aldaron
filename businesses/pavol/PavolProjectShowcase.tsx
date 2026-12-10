import Image from 'next/image';
import { ChevronDown, Maximize2 } from 'lucide-react';
import type { SupportedHomepageLanguage } from '@/lib/homepage-language';
import { cn } from '@/lib/utils';
import { pavolProjects, type PavolProject } from './config-projects';
import { PAVOL_CONTAINER_CLASS_NAME } from './layout';

const COPY = {
    cs: {
        current: 'Teď stavím',
        intro: 'Vyvíjím open-source prostředí, kde mají AI agenti své role a úkoly, sdílejí kontext a navazují na rozdělanou práci.',
        earlier: 'Dřívější projekty',
        earlierIntro: 'Dva produkty, na kterých jsem pracoval před Promptbookem.',
        method: 'Metodika práce s AI',
        details: 'Moje role a výsledek',
        caseStudyLabels: ['Zadání', 'Moje role', 'Výsledek'],
        enlarge: 'Zvětšit',
        enlargePreview: (name: string) => `Zvětšit náhled projektu ${name} (otevře se na nové kartě)`,
    },
    en: {
        current: 'Building now',
        intro: 'I’m building an open-source workspace where AI agents have roles and tasks, share context, and pick up where they left off.',
        earlier: 'Earlier projects',
        earlierIntro: 'Two products I worked on before Promptbook.',
        method: 'A practical approach to working with AI',
        details: 'My role and the outcome',
        caseStudyLabels: ['The problem', 'My role', 'The outcome'],
        enlarge: 'Enlarge',
        enlargePreview: (name: string) => `Enlarge ${name} preview (opens in a new tab)`,
    },
} as const;

const PREVIEWS = {
    Promptbook: {
        src: '/pavol/projects/promptbook-preview.webp',
        height: 432,
        cs: { caption: 'Zadání práce v konzoli Promptbooku', alt: 'V konzoli Promptbooku uživatel zadává pravidelnou kontrolu poznámek a přípravu odpovědí ke schválení.' },
        en: { caption: 'Defining an agenda in the Promptbook Console', alt: 'In the Promptbook Console, a user asks for notes to be reviewed regularly and replies drafted for approval.' },
    },
    Collboard: {
        src: '/pavol/projects/collboard-preview.webp',
        height: 800,
        cs: { caption: 'Sdílená tabule při práci', alt: 'Tabule Collboard s nástroji pro úpravy objektů, čísly a výukovými obrázky' },
        en: { caption: 'A shared whiteboard in use', alt: 'A Collboard whiteboard with editing tools and colourful teaching materials' },
    },
    'H-edu': {
        src: '/pavol/projects/h-edu-preview.webp',
        height: 800,
        cs: { caption: 'Ukázka interaktivní matematiky', alt: 'Interaktivní stránka učebnice H-edu se stavěním z kostek a počítáním předmětů' },
        en: { caption: 'An interactive maths exercise', alt: 'An interactive H-edu textbook page with block-building and counting exercises' },
    },
} as const;

function ProjectLogo({ project }: { readonly project: PavolProject }) {
    const logo = project.logos?.[0];
    return (
        <span aria-hidden="true" className="grid size-10 shrink-0 place-items-center rounded-lg bg-[var(--pavol-ink)]">
            {logo
                ? <Image src={logo.src} alt="" width={24} height={24} className="size-6 object-contain brightness-0 invert" />
                : <span className="text-sm font-bold text-white">{project.logoText}</span>}
        </span>
    );
}

function ProjectLinks({ project, featured = false }: { readonly project: PavolProject; readonly featured?: boolean }) {
    return (
        <div className="flex flex-wrap gap-x-5 gap-y-2">
            {project.links.map(({ href, label, icon: Icon }) => (
                <a key={href} href={href} className={cn(
                    'inline-flex min-h-11 items-center gap-2 text-sm font-medium',
                    featured
                        ? 'rounded-md bg-[var(--pavol-highlight)] px-5 text-[var(--pavol-ink)] hover:bg-[var(--pavol-offset)]'
                        : 'text-[var(--pavol-accent)] underline decoration-[var(--pavol-border)] underline-offset-4 hover:decoration-current',
                )}>
                    {label}
                    {Icon && <Icon aria-hidden="true" className="size-4" />}
                </a>
            ))}
        </div>
    );
}

function ProjectDetails({ project, language }: { readonly project: PavolProject; readonly language: SupportedHomepageLanguage }) {
    if (!project.caseStudy) return null;

    const { details, caseStudyLabels } = COPY[language];
    const { problem, role, result } = project.caseStudy;

    return (
        <details className="pavol-showcase-details border-t border-current/20 text-sm">
            <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between gap-4 py-2 font-medium">
                {details}
                <ChevronDown aria-hidden="true" className="size-4 shrink-0" />
            </summary>
            <dl className="space-y-3 pb-3 leading-relaxed">
                {[problem, role, result].map((text, index) => (
                    <div key={caseStudyLabels[index]}>
                        <dt className="font-semibold">{caseStudyLabels[index]}</dt>
                        <dd className="mt-0.5">{text}</dd>
                    </div>
                ))}
            </dl>
        </details>
    );
}

function ProjectPreview({ name, language }: {
    readonly name: keyof typeof PREVIEWS;
    readonly language: SupportedHomepageLanguage;
}) {
    const { src, height, [language]: { alt, caption } } = PREVIEWS[name];
    const { enlarge, enlargePreview } = COPY[language];
    const featured = name === 'Promptbook';

    return (
        <figure className="min-w-0">
            <a href={src} target="_blank" rel="noopener noreferrer" aria-label={enlargePreview(name)} className="group block rounded-xl">
                <Image
                    src={src}
                    alt={alt}
                    width={1280}
                    height={height}
                    priority={featured}
                    sizes={featured
                        ? '(min-width: 1280px) 656px, (min-width: 1024px) 52vw, 88vw'
                        : '(min-width: 1280px) 570px, (min-width: 768px) 46vw, 91vw'}
                    className={cn('block h-auto w-full rounded-xl border', featured ? 'border-white/20' : 'border-black/10')}
                />
                <span aria-hidden="true" className="mt-2 flex min-h-8 flex-wrap items-center justify-between gap-x-4 text-xs leading-relaxed">
                    <span>{caption}</span>
                    <span className="inline-flex items-center gap-1.5 font-medium underline-offset-4 group-hover:underline">
                        {enlarge}<Maximize2 className="size-3" />
                    </span>
                </span>
            </a>
            <figcaption className="sr-only">{caption}</figcaption>
        </figure>
    );
}

export function PavolProjectShowcase({ language }: { readonly language: SupportedHomepageLanguage }) {
    const content = COPY[language];
    const byName = new Map(pavolProjects[language].map(project => [project.title, project]));
    const promptbook = byName.get('Promptbook');
    const aiSupervize = byName.get('AI Supervize');

    return (
        <div className={PAVOL_CONTAINER_CLASS_NAME}>
            {promptbook && (
                <section id="projects" aria-labelledby="pavol-current-project" className="pavol-showcase-spotlight grid items-start gap-7 rounded-3xl p-5 text-[var(--pavol-paper)] sm:p-8 lg:grid-cols-[minmax(0,0.82fr)_minmax(0,1.18fr)] lg:gap-10 lg:p-10">
                    <div className="min-w-0 self-center">
                        <p className="mb-5 text-xs font-semibold uppercase tracking-[0.16em] text-[var(--pavol-highlight)]">{content.current}</p>
                        <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
                            <ProjectLogo project={promptbook} />
                            <h2 id="pavol-current-project" className="text-4xl font-medium tracking-tight sm:text-5xl">{promptbook.title}</h2>
                        </div>
                        <p className="my-5 max-w-md text-base leading-relaxed text-[var(--pavol-on-dark-muted)]">{content.intro}</p>
                        <ProjectLinks project={promptbook} featured />
                        <div className="mt-5"><ProjectDetails project={promptbook} language={language} /></div>
                    </div>
                    <ProjectPreview name="Promptbook" language={language} />
                </section>
            )}
            <section aria-labelledby="pavol-earlier-projects" className="pavol-section">
                <h2 id="pavol-earlier-projects" className="text-3xl font-medium tracking-tight sm:text-4xl">{content.earlier}</h2>
                <p className="mt-2 text-[var(--pavol-muted)]">{content.earlierIntro}</p>
                <div className="mt-6 grid items-start gap-5 md:grid-cols-2 lg:gap-8">
                    {(['Collboard', 'H-edu'] as const).map(name => {
                        const project = byName.get(name);
                        if (!project) return null;
                        return (
                            <article key={name} className="min-w-0 rounded-2xl border border-[var(--pavol-border)] bg-white/70 p-4 sm:p-6">
                                <ProjectPreview name={name} language={language} />
                                <div className="mt-4 flex items-center gap-3">
                                    <ProjectLogo project={project} />
                                    <h3 className="text-2xl font-medium tracking-tight">{name}</h3>
                                </div>
                                <p className="mb-1 mt-3 leading-relaxed text-[var(--pavol-muted)]">{project.description}</p>
                                <ProjectLinks project={project} />
                                <div className="mt-3"><ProjectDetails project={project} language={language} /></div>
                            </article>
                        );
                    })}
                </div>
                {aiSupervize && (
                    <aside className="mt-7 flex flex-wrap items-center justify-between gap-x-6 gap-y-2 rounded-xl bg-[var(--pavol-warm)] px-5 py-4 sm:px-6">
                        <div className="min-w-0 flex-1 basis-64">
                            <p className="text-xs font-medium text-[var(--pavol-muted)]">{content.method}</p>
                            <h3 className="mt-1 text-lg font-medium">{aiSupervize.title}</h3>
                            <p className="mt-1 text-sm leading-relaxed text-[var(--pavol-muted)]">{aiSupervize.description}</p>
                        </div>
                        <ProjectLinks project={aiSupervize} />
                    </aside>
                )}
            </section>
        </div>
    );
}
