import { PAVOL_CONTAINER_CLASS_NAME } from '@/businesses/pavol/layout';
import { PAVOL_PAGE_CONTENT } from '@/businesses/pavol/pavolContent';
import type { SupportedHomepageLanguage } from '@/lib/homepage-language';
import { ArrowRight } from 'lucide-react';
import Image from 'next/image';
import Link from 'next/link';

const PROJECT_LOGOS = [
    { name: 'Promptbook', src: '/brand/promptbook-symbol-blue.svg' },
    { name: 'Collboard', src: '/pavol/projects/collboard.svg' },
    { name: 'H-edu', src: '/pavol/projects/h-edu.svg' },
] as const;

export function PavolProjectsSection({ language }: { readonly language: SupportedHomepageLanguage }) {
    const { title, more, moreLabel } = PAVOL_PAGE_CONTENT[language].projects;

    return (
        <section id="projects" aria-label={title} tabIndex={-1} className="border-y border-[var(--pavol-border)] outline-none">
            <div className={PAVOL_CONTAINER_CLASS_NAME}>
                <div className="flex items-center justify-between gap-3 py-2 sm:gap-8 sm:py-3">
                    <ul role="list" className="flex min-w-0 flex-wrap items-center gap-x-3 gap-y-2 sm:gap-x-8">
                        {PROJECT_LOGOS.map(({ name, src }) => (
                            <li key={name} className="inline-flex items-center gap-1.5 whitespace-nowrap text-[0.8125rem] font-semibold text-[var(--pavol-muted)] sm:gap-2 sm:text-sm">
                                <Image src={src} alt="" width={20} height={20} className="size-4 shrink-0 object-contain brightness-0 opacity-60 sm:size-5" />
                                {name}
                            </li>
                        ))}
                    </ul>
                    <Link href="/projects" aria-label={moreLabel} className="pavol-source-link shrink-0 whitespace-nowrap rounded-sm underline-offset-4 hover:underline">
                        {more}
                        <ArrowRight aria-hidden="true" className="size-4" />
                    </Link>
                </div>
            </div>
        </section>
    );
}
