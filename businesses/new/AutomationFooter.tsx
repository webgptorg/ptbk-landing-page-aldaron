'use client';

import Image from 'next/image';
import Link from 'next/link';
import { COMMUNITIES } from '@/businesses/community/config';
import { COOKIE_SETTINGS_HASH } from '@/lib/legal/cookieSettingsHash';
import { getLegalDocumentLinks } from '@/lib/legal/legalLinks';
import { getOperatorIdentification, LEGAL_CONTACT_EMAIL, PRIVACY_CONTACT_EMAIL } from '@/lib/legal/legalOperator';
import { getLegalHubPath, getReleasesPath } from '@/lib/legal/legalPagePaths';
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
                    <Link href={path('o-nas')} prefetch={false}>{cs ? 'Náš příběh' : 'Our story'}</Link>
                    <Link href={COMMUNITIES.promptbook.path} hrefLang="cs" prefetch={false}>{cs ? 'Komunita' : 'Community (CZ)'}</Link>
                    <a href="https://linkedin.com/company/promptbook">LinkedIn</a>
                    <a href="https://discord.gg/x3QWNaa89N">Discord</a>
                </nav>
                <nav aria-label={cs ? 'Pro firmy' : 'For businesses'}>
                    <strong>{cs ? 'Pro firmy' : 'For businesses'}</strong>
                    <a href="#examples">{cs ? 'Příklady agend' : 'Example workflows'}</a>
                    <a href={cs ? '#reference' : '#projects'}>{cs ? 'Reference' : 'Projects'}</a>
                    <Link href={path('agendy')} prefetch={false}>{cs ? 'Další využití' : 'More use cases'}</Link>
                    <Link href={path('srovnani')} prefetch={false}>Promptbook versus</Link>
                    <Link href={path('faq')} prefetch={false}>{cs ? 'Časté dotazy' : 'FAQ'}</Link>
                    <Link href={path('partnership')} prefetch={false}>{cs ? 'Partnerství' : 'Partnership'}</Link>
                    <Link href={path('doporucovani')} prefetch={false}>{cs ? 'Doporučování' : 'Referrals'}</Link>
                </nav>
                <nav aria-label={cs ? 'Pro IT' : 'For IT'}>
                    <strong>{cs ? 'Pro IT' : 'For IT'}</strong>
                    <Link href={path('bezpecnost')} prefetch={false}>{cs ? 'Data a bezpečnost' : 'Data and security'}</Link>
                    <Link href={path('navody')} prefetch={false}>{cs ? 'Návody' : 'Guides'}</Link>
                    <Link href={path('open-source')} prefetch={false}>{cs ? 'Vlastní instalace' : 'Self-hosting'}</Link>
                    <Link href={getReleasesPath(locale)} prefetch={false}>{cs ? 'Vydání a podpora' : 'Releases and support'}</Link>
                    <Link href={path('whitepaper')} prefetch={false}>APT whitepaper</Link>
                    <Link href={path('branding')} prefetch={false}>{cs ? 'Logo a značka' : 'Brand kit'}</Link>
                    <a href={ENGINE_REPOSITORY}>GitHub</a>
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
