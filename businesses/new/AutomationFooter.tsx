'use client';

import Image from 'next/image';
import Link from 'next/link';
import { COMMUNITIES } from '@/businesses/community/config';
import { COOKIE_SETTINGS_HASH } from '@/lib/legal/cookieSettingsHash';
import { getLegalDocumentLinks } from '@/lib/legal/legalLinks';
import { getOperatorIdentification, LEGAL_CONTACT_EMAIL, PRIVACY_CONTACT_EMAIL } from '@/lib/legal/legalOperator';
import { getLegalHubPath } from '@/lib/legal/legalPagePaths';
import { ORGANIZATION_DATA_BOX_ID } from '@/lib/metadata/site-config';
import { PROMPTBOOK_BRAND } from '@/lib/promptbook-brand';
import { useSiteLocale } from './LocaleProvider';
import { TechnologyIncubation } from './TechnologyIncubation';
import { ENGINE_REPOSITORY } from './commercialTerms';
import s from './automation-footer.module.css';

export function AutomationFooter({ className }: { className: string }) {
    const { locale, path } = useSiteLocale();
    const cs = locale === 'cs';
    const [width, height] = PROMPTBOOK_BRAND.logo.lockupSize;
    const legal = cs ? 'Právní dokumenty' : 'Legal documents';

    return (
        <footer className={`${s.footer} ${className}`}>
            <div className={s.columns}>
                <nav aria-label={cs ? 'Kontakt a komunita' : 'Contact and community'}>
                    <a className={s.brand} href="#automation-content">
                        <Image src={PROMPTBOOK_BRAND.assets.lockupLight} width={width} height={height} alt="Promptbook" />
                    </a>
                    <a href="#discovery">{cs ? 'Napište nám' : 'Write to us'}</a>
                    <a href={cs ? '#tym' : '#team'}>{cs ? 'Náš tým' : 'Our team'}</a>
                    <Link href={COMMUNITIES.promptbook.path} hrefLang="cs" prefetch={false}>{cs ? 'Komunita' : 'Community (CZ)'}</Link>
                    <a href="https://linkedin.com/company/promptbook">LinkedIn</a>
                    <a href="https://discord.gg/x3QWNaa89N">Discord</a>
                </nav>
                <nav aria-label={cs ? 'Pro firmy' : 'For businesses'}>
                    <strong>{cs ? 'Pro firmy' : 'For businesses'}</strong>
                    <a href="#examples">{cs ? 'Příklady využití' : 'Use cases'}</a>
                    <a href={cs ? '#reference' : '#projects'}>{cs ? 'Reference' : 'Projects'}</a>
                    <Link href={path('licence')} prefetch={false}>{cs ? 'Samostatná licence' : 'Standalone licence'}</Link>
                    <Link href={path('faq')} prefetch={false}>{cs ? 'Časté dotazy' : 'FAQ'}</Link>
                    <Link href={path('partnership')} prefetch={false}>{cs ? 'Partnerství' : 'Partnership'}</Link>
                </nav>
                <nav aria-label="Open source">
                    <div>
                        <Link className={s.columnHeading} href={path('open-source')} prefetch={false}>Open source</Link>
                        <ul className={s.openSourceResources} aria-label="Open source">
                            <li><Link href={path('whitepaper')} prefetch={false}>APT whitepaper</Link></li>
                            <li><a href={ENGINE_REPOSITORY}>GitHub</a></li>
                        </ul>
                    </div>
                    <Link href={path('it')} prefetch={false}>{cs ? 'Technický přehled a nasazení' : 'Technical overview and deployment'}</Link>
                    <Link href={path('bezpecnost')} prefetch={false}>{cs ? 'Data a bezpečnost' : 'Data and security'}</Link>
                    <Link href={path('branding')} prefetch={false}>{cs ? 'Logo a značka' : 'Brand kit'}</Link>
                </nav>
                <nav aria-label="Promptbook versus">
                    <strong>Promptbook versus</strong>
                    <Link href={path('srovnani/openclaw')} prefetch={false}>OpenClaw</Link>
                    <Link href={path('srovnani/n8n')} prefetch={false}>n8n</Link>
                    <Link href={path('srovnani/make')} prefetch={false}>Make</Link>
                    <Link href={path('srovnani/microsoft-copilot-studio')} prefetch={false}>Microsoft Copilot Studio</Link>
                    <Link href={path('srovnani/chatgpt')} prefetch={false}>ChatGPT</Link>
                    <Link href={path('srovnani')} prefetch={false}>{cs ? 'Více srovnání' : 'More comparisons'}</Link>
                </nav>
                <nav aria-label={legal}>
                    <strong><Link href={getLegalHubPath(locale)} prefetch={false}>{legal}</Link></strong>
                    {getLegalDocumentLinks(locale).map(({ href, text }) => <Link key={href} href={href} prefetch={false}>{text}</Link>)}
                    <a href={COOKIE_SETTINGS_HASH} onClick={() => {
                        if (window.location.hash === COOKIE_SETTINGS_HASH) window.dispatchEvent(new Event('hashchange'));
                    }}>{cs ? 'Nastavení cookies' : 'Cookie preferences'}</a>
                </nav>
            </div>
            <div className={s.operator}>
                <p>{getOperatorIdentification(locale)}.</p>
                <div>
                    <span>{cs ? 'DIČ' : 'VAT ID'} CZ21012288</span>
                    <span>{cs ? 'Datová schránka' : 'Data box'} {ORGANIZATION_DATA_BOX_ID}</span>
                    <a href="https://or.justice.cz/ias/ui/rejstrik-firma.vysledky?subjektId=1223693&amp;typ=UPLNY">{cs ? 'Obchodní rejstřík' : 'Commercial register'}</a>
                    <a href={`mailto:${LEGAL_CONTACT_EMAIL}`}>{LEGAL_CONTACT_EMAIL}</a>
                    <a href={`mailto:${PRIVACY_CONTACT_EMAIL}`}>{PRIVACY_CONTACT_EMAIL}</a>
                </div>
            </div>
            <TechnologyIncubation />
        </footer>
    );
}
