'use client';

import { PAVOL_CONTAINER_CLASS_NAME } from '@/businesses/pavol/layout';
import { PAVOL_PAGE_CONTENT } from '@/businesses/pavol/pavolContent';
import { Button } from '@/components/ui/button';
import {
    PAVOL_CZECH_INTERNAL_PATH,
    PAVOL_ENGLISH_INTERNAL_PATH,
    createPublicUrl,
} from '@/lib/domains/publicDomainRouting';
import type { SupportedHomepageLanguage } from '@/lib/homepage-language';
import { ArrowRight } from 'lucide-react';
import Image from 'next/image';
import Link from 'next/link';
import { useRef } from 'react';
import { usePavolPageChrome } from './PavolPageChrome';

const LANGUAGE_LINKS = [
    { language: 'cs', label: 'Čeština', shortLabel: 'CS', href: createPublicUrl(PAVOL_CZECH_INTERNAL_PATH) },
    { language: 'en', label: 'English', shortLabel: 'EN', href: createPublicUrl(PAVOL_ENGLISH_INTERNAL_PATH) },
] as const;

export function PavolHeader({ language, pagePath = '/', onPrimaryAction }: { readonly language: SupportedHomepageLanguage; readonly pagePath?: string; readonly onPrimaryAction?: () => void }) {
    const CONTENT = PAVOL_PAGE_CONTENT[language].header;
    const sectionPrefix = pagePath === '/' ? '' : '/';
    const defaultMenuRef = useRef<HTMLDetailsElement>(null);
    const chrome = usePavolPageChrome();
    const MENU_REF = chrome?.menuRef ?? defaultMenuRef;

    function closeMenu() {
        if (MENU_REF.current) MENU_REF.current.open = false;
    }

    return (
        <header data-application={chrome ? true : undefined} className="pavol-header fixed inset-x-0 top-0 z-50 border-b border-[var(--pavol-border)] backdrop-blur-md">
            <a
                href="#main-content"
                className="sr-only focus:not-sr-only focus:fixed focus:left-5 focus:top-3 focus:z-[60] focus:rounded-lg focus:bg-white focus:p-4 focus:text-[var(--pavol-ink)]"
            >
                {CONTENT.skipLinkLabel}
            </a>
            <div className={`${PAVOL_CONTAINER_CLASS_NAME} flex h-20 items-center justify-between gap-3`}>
                <Link
                    href={createPublicUrl(language === 'cs' ? PAVOL_CZECH_INTERNAL_PATH : PAVOL_ENGLISH_INTERNAL_PATH)}
                    className="pavol-wordmark flex min-w-0 shrink-0 items-center gap-2.5 rounded-md font-[family-name:var(--font-outfit)] text-base font-medium tracking-tight sm:text-xl"
                >
                    <Image src="/logo/pavol-hejny-ph.svg" alt="" width={32} height={32} className="h-8 w-8" />
                    <span>{chrome?.title ?? 'Pavol Hejný'}</span>
                </Link>
                {!chrome && <nav aria-label={CONTENT.navigationLabel} className="hidden items-center gap-1 lg:flex">
                    {CONTENT.navItems.map((ITEM) => (
                        <Link
                            key={ITEM.href}
                            href={`${sectionPrefix}${ITEM.href}`}
                            className="rounded-full px-2.5 py-3 text-xs font-medium text-[var(--pavol-muted)] transition-colors hover:bg-[var(--pavol-warm)] hover:text-[var(--pavol-ink)]"
                        >
                            {ITEM.label}
                        </Link>
                    ))}
                </nav>}
                <div className="pavol-header-actions flex shrink-0 items-center gap-2 sm:gap-4">
                    <nav
                        aria-label={CONTENT.languageSwitcherLabel}
                        className="flex items-center gap-0.5 text-xs font-semibold"
                    >
                        {LANGUAGE_LINKS.map((ITEM) => (
                            <a
                                key={ITEM.language}
                                href={new URL(pagePath, ITEM.href).toString()}
                                hrefLang={ITEM.language}
                                lang={ITEM.language}
                                aria-label={ITEM.label}
                                aria-current={ITEM.language === language ? 'page' : undefined}
                                className={`flex h-11 w-9 items-center justify-center rounded-full ${ITEM.language === language ? 'bg-[var(--pavol-warm)] text-[var(--pavol-ink)]' : 'text-[var(--pavol-muted)] hover:text-[var(--pavol-accent)]'}`}
                            >
                                {ITEM.shortLabel}
                            </a>
                        ))}
                    </nav>
                    {chrome && <div ref={chrome.outlets.headerActions} className="pavol-app-header-actions" />}
                    {!chrome && <Button
                        asChild
                        className="pavol-primary-button hidden h-11 rounded-full px-5 sm:inline-flex"
                    >
                        <Link href={onPrimaryAction ? '#contact' : '/?inquiry=intro-call#contact'} onClick={onPrimaryAction}>
                            {CONTENT.primaryAction}
                            <ArrowRight aria-hidden="true" className="ml-2 h-4 w-4" />
                        </Link>
                    </Button>}
                    <details
                        ref={MENU_REF}
                        className={`pavol-mobile-menu${chrome ? ' pavol-app-menu' : ' lg:hidden'}`}
                        onKeyDown={(event) => {
                            if (event.key !== 'Escape') return;
                            closeMenu();
                            MENU_REF.current?.querySelector('summary')?.focus();
                        }}
                        onBlur={(event) => {
                            if (!chrome && !event.currentTarget.contains(event.relatedTarget)) closeMenu();
                        }}
                    >
                        <summary
                            aria-label={CONTENT.menuLabel}
                            className="flex h-11 w-11 cursor-pointer items-center justify-center rounded-xl border border-[var(--pavol-border)]"
                        >
                            <span className="pavol-menu-icon" aria-hidden="true"><span /><span /><span /></span>
                        </summary>
                        <nav
                            aria-label={chrome ? chrome.title : CONTENT.navigationLabel}
                            className="absolute inset-x-0 top-full max-h-[calc(100dvh-5rem)] overflow-y-auto border-b border-[var(--pavol-border)] bg-[var(--pavol-paper)] p-5 shadow-lg"
                        >
                            <div className="mx-auto grid max-w-2xl gap-1">
                                {chrome && <>
                                    <div ref={chrome.outlets.menu} className="pavol-app-menu-content" />
                                    <div ref={chrome.outlets.chatTools} className="pavol-app-menu-tools" />
                                </>}
                                {CONTENT.navItems.map((ITEM) => (
                                    <Link
                                        key={ITEM.href}
                                        href={`${sectionPrefix}${ITEM.href}`}
                                        onClick={closeMenu}
                                        className="flex items-center justify-between rounded-xl px-4 py-3 text-base hover:bg-[var(--pavol-warm)]"
                                    >
                                        {ITEM.label}
                                        <ArrowRight aria-hidden="true" className="h-4 w-4 text-[var(--pavol-accent)]" />
                                    </Link>
                                ))}
                            </div>
                        </nav>
                    </details>
                </div>
            </div>
        </header>
    );
}
