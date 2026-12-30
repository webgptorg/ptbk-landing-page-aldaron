'use client';

import Image from 'next/image';
import Link from 'next/link';
import { Menu, X } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { PROMPTBOOK_BRAND } from '@/lib/promptbook-brand';
import type { SiteLocale } from './localization';
import s from './automation.module.css';

/** One set of links: a row on wide screens, a menu under the header on phones. */
export function AutomationHeader({ locale }: { locale: SiteLocale }) {
    const cs = locale === 'cs';
    const alternate = cs ? 'en' : 'cs';
    const [logoWidth, logoHeight] = PROMPTBOOK_BRAND.logo.lockupSize;
    const [open, setOpen] = useState(false);
    const header = useRef<HTMLElement>(null);
    const toggle = useRef<HTMLButtonElement>(null);

    useEffect(() => {
        if (!open) return;
        function onKeyDown(event: KeyboardEvent) {
            if (event.key !== 'Escape') return;
            setOpen(false);
            toggle.current?.focus();
        }
        function onPointerDown(event: PointerEvent) {
            if (!header.current?.contains(event.target as Node)) setOpen(false);
        }
        document.addEventListener('keydown', onKeyDown);
        document.addEventListener('pointerdown', onPointerDown);
        return () => {
            document.removeEventListener('keydown', onKeyDown);
            document.removeEventListener('pointerdown', onPointerDown);
        };
    }, [open]);

    return (
        <header className={s.header} ref={header}>
            <div className={`${s.wrap} ${s.headerRow}`}>
                <a className={s.logo} href="#automation-content">
                    <Image src={PROMPTBOOK_BRAND.assets.lockupLight} width={logoWidth} height={logoHeight} alt="Promptbook" priority />
                </a>
                <button
                    ref={toggle}
                    type="button"
                    className={s.menuButton}
                    aria-expanded={open}
                    aria-controls="site-menu"
                    aria-label={open ? (cs ? 'Zavřít menu' : 'Close menu') : (cs ? 'Otevřít menu' : 'Open menu')}
                    onClick={() => setOpen(value => !value)}
                >
                    {open ? <X size={24} strokeWidth={1.75} aria-hidden="true" /> : <Menu size={24} strokeWidth={1.75} aria-hidden="true" />}
                </button>
                <nav
                    id="site-menu"
                    className={s.navigation}
                    data-open={open || undefined}
                    aria-label={cs ? 'Hlavní navigace' : 'Main navigation'}
                    onClick={event => {
                        if ((event.target as Element).closest('a')) setOpen(false);
                    }}
                >
                    <a href="#examples">{cs ? 'Ukázky' : 'Examples'}</a>
                    <a href={cs ? '#reference' : '#projects'}>{cs ? 'Komu pomáháme' : 'Who we help'}</a>
                    <a href="#discovery">{cs ? 'Kontakt' : 'Contact'}</a>
                    <Link className={s.itLink} href={`/${locale}/open-source`} prefetch={false}>Open source</Link>
                </nav>
                <a className={s.language} href={`/${alternate}`} hrefLang={alternate} lang={alternate}>
                    {alternate === 'en' ? 'English' : 'Česky'}
                </a>
            </div>
        </header>
    );
}
