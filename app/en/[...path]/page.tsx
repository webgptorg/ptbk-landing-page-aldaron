import { CoderPage } from '@/businesses/new/coder/CoderPage';
import { TechnicalPage } from '@/businesses/new/TechnicalPage';
import { APPROACH_COMPARISONS } from '@/businesses/new/approachComparisons';
import { ApproachComparisonPage } from '@/businesses/new/ApproachComparisonPage';
import { GuidesPage, CapabilitiesPage, ReferralPage } from '@/businesses/new/GuidePages';
import { Suspense } from 'react';
import { notFound, redirect } from 'next/navigation';
import { NewLandingPage } from '@/businesses/new/NewLandingPage';
import { AgendasPage, AgendaPage, ComparisonsPage, ComparisonPage, PricingPage, SecurityPage, FaqPage, PageIntro } from '@/businesses/new/InformationPages';
import { EconomicsCalculator } from '@/businesses/new/EconomicsCalculator';
import { CalculatorUrlSync } from '@/businesses/new/CalculatorUrlSync';
import { SHEET_COMPARISONS, RETIRED_COMPARISON_SLUGS, MISSING_DIFFERENCE } from '@/businesses/new/sheetComparisonData';
import { SCENARIOS, type ScenarioId } from '@/businesses/new/economics';
import { newPageMetadata, LICENCE_PAGE_DEFINITIONS, PARTNERSHIP_PAGE_DEFINITIONS, LICENCE_EN_METADATA, PARTNERSHIP_EN_METADATA } from '@/businesses/new/newMetadata';
import { licencePrice, translate } from '@/businesses/new/localization';
import { NewLegalPage } from '@/businesses/new/NewLegalPage';
import { LEGAL_PAGE_METADATA } from '@/lib/legal/legalPageMetadata';
import s from '@/businesses/new/site.module.css';
const pages: Record<string, [string, string]> = {
 navody: ['Quickstart and guides', 'From installation to an ongoing agenda.'],
 'co-umi': ['What Promptbook does', 'An agent team for ongoing responsibilities.'],
 doporucovani: ['Refer Promptbook', 'Referral cooperation and terms.'],
    licence: [LICENCE_PAGE_DEFINITIONS.en.title, LICENCE_PAGE_DEFINITIONS.en.description],
    partnership: [PARTNERSHIP_PAGE_DEFINITIONS.en.title, PARTNERSHIP_PAGE_DEFINITIONS.en.description],
    agendy: ['Choose your workflow', 'Explore email, accounting documents, social content, video and website maintenance workflows.'],
    pricing: ['Pricing and support', `Free for self-installation, Start at ${licencePrice('start', 'en')} and Business at ${licencePrice('business', 'en')} monthly per engine project, custom Enterprise and partner terms.`],
    kalkulacka: ['Cost and benefit calculator', 'Calculate the complete economics of your workflow or partner service. Edit assumptions, share a link and download a PDF.'],
    srovnani: ['Promptbook versus', 'Compare business workflow automation tools by deployment, data, access, integrations and costs.'],
    coder: ['Ongoing code maintenance for developers', 'See how Promptbook finds gaps between specs and code, fixes bugs and adds regression tests in its own repository. Try it in yours.'],
    it: ['For IT teams', 'Architecture, deployment, access and a pilot checklist for Promptbook.'],
    bezpecnost: ['Your data and security', 'Your own working context, end-to-end encrypted controls and clear boundaries for external models and tools.'],
    faq: ['Questions and answers', 'Practical answers about deployment, data, models, licences and support before your first workflow.'],
    soukromi: ['Privacy policy', 'Personal data processing policy of AI Web s.r.o., operator of Promptbook.'],
    podminky: ['Website terms', 'Terms of use for the Promptbook website operated by AI Web s.r.o.'],
    'podminky-produktu': ['Product terms', 'Current subscription and product support terms.'],
    'partnerske-podminky': ['Partner terms', 'Current agency programme terms.'],
};
type Props = { params: Promise<{ path: string[] }>; searchParams: Promise<{ testimonials?: string | string[] }> };
export function generateStaticParams() {
    return [...Object.keys(pages).map(path => ({ path: path.split('/') })), ...Object.keys(SCENARIOS).map(id => ({ path: ['agendy', id] })), ...[...SHEET_COMPARISONS, ...APPROACH_COMPARISONS].map(item => ({ path: ['srovnani', item.slug] }))];
}
export async function generateMetadata({ params }: Props) {
    const route = (await params).path;
    const key = route.join('/');
    if (key === 'licence') return LICENCE_EN_METADATA;
    if (key === 'partnership') return PARTNERSHIP_EN_METADATA;
    if (key === 'podminky-produktu') return LEGAL_PAGE_METADATA.productTerms.en;
    if (key === 'partnerske-podminky') return LEGAL_PAGE_METADATA.partnerTerms.en;
    if (pages[key]) return newPageMetadata(key, ...pages[key], 'en');
    if (route.length === 2 && route[0] === 'agendy' && Object.hasOwn(SCENARIOS, route[1])) {
        const item = SCENARIOS[route[1] as ScenarioId];
        return newPageMetadata(key, translate(item.title, 'en'), translate(item.description, 'en'), 'en');
    }
    const approach = route.length===2&&route[0]==='srovnani'?APPROACH_COMPARISONS.find(item=>item.slug===route[1]):undefined;
    if(approach)return newPageMetadata(key,`Promptbook versus ${approach.name.en}`,approach.difference.en,'en');
    const item = route.length === 2 && route[0] === 'srovnani' ? SHEET_COMPARISONS.find(item => item.slug === route[1]) : undefined;
    return item ? newPageMetadata(key, `Promptbook versus ${item.name}`, (item.difference ?? MISSING_DIFFERENCE).en, 'en') : {};
}
export default async function Page({ params, searchParams }: Props) {
    const route = (await params).path;
    const key = route.join('/');
    if(route.length===2&&route[0]==='srovnani'&&APPROACH_COMPARISONS.some(item=>item.slug===route[1]))return <ApproachComparisonPage slug={route[1]}/>;
    if (key === 'navody') return <GuidesPage/>;
    if (key === 'co-umi') return <CapabilitiesPage/>;
    if (key === 'doporucovani') return <ReferralPage/>;
    const query = await searchParams;
    if (route.length === 2 && route[0] === 'agendy' && Object.hasOwn(SCENARIOS, route[1])) return <AgendaPage scenarioId={route[1] as ScenarioId}/>;
    if (route.length === 2 && route[0] === 'srovnani' && SHEET_COMPARISONS.some(item => item.slug === route[1])) return <ComparisonPage slug={route[1]}/>;
    if (route.length === 2 && route[0] === 'srovnani' && RETIRED_COMPARISON_SLUGS.includes(route[1])) redirect('/en/srovnani');
    switch (key) {
        case 'licence': return <NewLandingPage showTestimonials={query.testimonials === '1'}/>;
        case 'partnership': return <NewLandingPage partnership/>;
        case 'agendy': return <AgendasPage/>;
        case 'pricing': return <PricingPage/>;
        case 'srovnani': return <ComparisonsPage/>;
        case 'coder': return <CoderPage/>;
        case 'it': return <TechnicalPage/>;
        case 'bezpecnost': return <SecurityPage/>;
        case 'faq': return <FaqPage/>;
        case 'soukromi': return <NewLegalPage kind="privacyPolicy" language="en"/>;
        case 'podminky': return <NewLegalPage kind="termsAndConditions" language="en"/>;
        case 'podminky-produktu': return <NewLegalPage kind="productTerms" language="en"/>;
        case 'partnerske-podminky': return <NewLegalPage kind="partnerTerms" language="en"/>;
        case 'kalkulacka': return <><PageIntro title="See the whole picture.">Licence, AI, operations, your time and setup. Every assumption in one place.</PageIntro><Suspense fallback={null}><CalculatorUrlSync/></Suspense><div className={s.calculatorPage}><EconomicsCalculator advanced/></div></>;
        default: notFound();
    }
}
