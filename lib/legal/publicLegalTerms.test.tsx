import { describe, expect, it } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { NewLegalPage } from '@/businesses/new/NewLegalPage';
import { LEGAL_DOCUMENT_KINDS } from './legalPagePaths';
import { getLegalDocument } from './legalDocuments';
import { LegalRoute } from './legalRoute';
import { PROMPTBOOK_ONLINE_TERMS_VERSION, PROMPTBOOK_ONLINE_TERMS_V2_VERSION } from './promptbookOnlineTermsVersion';

describe('published legal versions', () => {
    it.each(['cs', 'en'] as const)('separates current app availability from the published product terms in %s', language => {
        const html = renderToStaticMarkup(<NewLegalPage kind="productTerms" language={language}/>);
        const [intro, terms] = html.split('<article');
        expect(intro).toContain(language === 'cs' ? 'Vzdálená aplikace je dostupná' : 'The remote app is available');
        expect(intro).toContain('Start');
        expect(intro).toContain('open-source');
        expect(intro).toContain(language === 'cs' ? 'další zkoušky Business' : 'additional Business trial');
        expect(terms).toContain('2026-11-13-v6');
        expect(renderToStaticMarkup(<NewLegalPage kind="partnerTerms" language={language}/>))
            .not.toContain(language === 'cs' ? 'Vzdálená aplikace je dostupná' : 'The remote app is available');
    });

    it('shows the availability note outside the online agreement and leaves historical pages alone', () => {
        const page = (version: string) => renderToStaticMarkup(
            <LegalRoute language="cs" parts={['podminky-produktu', version]}/>,
        );
        const [intro, terms] = page(PROMPTBOOK_ONLINE_TERMS_VERSION).split('<article');
        expect(intro).toContain('Vzdálená aplikace je dostupná');
        expect(terms).toContain('Prvním uživatelům nabídneme novou Business zkoušku');
        expect(page(PROMPTBOOK_ONLINE_TERMS_V2_VERSION)).not.toContain('Vzdálená aplikace je dostupná');
        expect(page('2026-11-03-v5')).not.toContain('Vzdálená aplikace je dostupná');
    });

    it.each(['cs', 'en'] as const)('renders current documents without discussion-draft labels in %s', language => {
        for (const kind of LEGAL_DOCUMENT_KINDS) {
            const document = getLegalDocument(kind, language);
            expect(document.publication?.isDraft).not.toBe(true);
            const html = renderToStaticMarkup(<NewLegalPage kind={kind} language={language}/>);
            expect(html).not.toMatch(/discussion draft|non-effective|neúčinný návrh|návrh k projednání|17\s*%/i);
        }
    });
    it('retains annual payment and mandatory-law protections alongside the uniform rate', () => {
        const html = renderToStaticMarkup(<NewLegalPage kind="partnerTerms" language="cs"/>);
        expect(html).toContain('jednotných 20 %');
        expect(html).toContain('po všech uplatněných slevách včetně slevových kódů');
        expect(html).toContain('do 30 kalendářních dnů');
        expect(html).toContain('Roční provize se nevyplácí po dvanáctinách');
        expect(html).toContain('již potvrzených obchodů');
        expect(html).toContain('povinné informační povinnosti');
    });
    it.each(['cs', 'en'] as const)('keeps paid capacity subject to approval and inside the original commission window in %s', language => {
        const product = renderToStaticMarkup(<NewLegalPage kind="productTerms" language={language}/>);
        const partner = renderToStaticMarkup(<NewLegalPage kind="partnerTerms" language={language}/>);
        expect(product).toContain('2026-11-03-v5');
        expect(partner).toContain('2026-11-09-v6');
        expect(product).toContain(language === 'cs' ? 'předem výslovně povolit' : 'explicit prior approval');
        expect(product).toContain(language === 'cs' ? 'poměrně podle doby' : 'proportionally to the time');
        expect(product).toContain(language === 'cs' ? 'bez automatického přečerpání' : 'no automatic overage');
        expect(partner).toContain(language === 'cs' ? 'všech placených softwarových příplatků' : 'all paid Promptbook software add-ons');
        expect(partner).toContain(language === 'cs' ? 'upgrade ani přidání kapacity toto okno neobnovují' : 'upgrades and capacity additions do not restart it');
    });
});
