import Link from 'next/link';
import type { SupportedHomepageLanguage } from '@/lib/homepage-language';
import { getLegalDocument } from '@/lib/legal/legalDocuments';
import { getLegalDocumentPublicationLabel } from '@/lib/legal/legalDocumentPublication';
import type { LegalDocument } from '@/lib/legal/legalDocument';
import type { LegalDocumentKind } from '@/lib/legal/legalPagePaths';
import s from './site.module.css';
import { LegalNavigation } from './LegalNavigation';

/** Server-rendered legal content keeps complete bilingual contracts out of the marketing JavaScript bundle. */
export function NewLegalPage({ kind, language = 'cs' }: {
    kind: LegalDocumentKind;
    language?: SupportedHomepageLanguage;
}) {
    return <LegalDocumentPage
        document={getLegalDocument(kind, language)}
        language={language}
        showAppAvailability={kind === 'productTerms'}
    />;
}

/** Current product information is separate from the published wording and the customer's acceptance record. */
function AppAvailability({ language }: { language: SupportedHomepageLanguage }) {
    const cs = language === 'cs';
    const heading = cs ? 'Vzdálená aplikace je dostupná' : 'The remote app is available';
    return <aside aria-label={heading} className={s.card} style={{ maxWidth: 820 }}>
        <strong>{heading}</strong>
        <p>{cs
            ? 'Aplikaci mohou používat všichni zákazníci s licencí Promptbooku, včetně Start, Business a zkoušky Business. Samotný open-source engine přístup k aplikaci nezahrnuje. Příslib další zkoušky Business pro první uživatele platí.'
            : 'All Promptbook license holders can use the app, including Start, Business and Business trial users. The open-source engine alone does not include app access. We will honor the additional Business trial promised to early users.'}</p>
        <p style={{ marginTop: 12 }}>{cs
            ? 'Popis dostupnosti v původních podmínkách níže odpovídá době jejich vydání. Přijaté smlouvy se nemění.'
            : 'The original terms below describe availability at the time of publication. Accepted agreements remain unchanged.'}</p>
    </aside>;
}

export function LegalDocumentPage({ document, language, showAppAvailability = false }: {
    document: LegalDocument;
    language: SupportedHomepageLanguage;
    showAppAvailability?: boolean;
}) {
    return <>
        <header className={s.pageIntro}>
            <Link className={s.breadcrumb} href={`/${language}`}>← Promptbook</Link>
            <h1>{document.title}</h1>
        </header>
        {showAppAvailability && <AppAvailability language={language}/>}
        <article className={s.prose}>
            <LegalNavigation language={language}/>
            <p><strong>{getLegalDocumentPublicationLabel(document, language)}</strong></p>
            {document.publication?.notice && <aside className={s.card} style={{ marginBlock: 24 }}>{document.publication.notice}</aside>}
            <p>{document.perex}</p>
            {document.sections.map((section, index) => <section key={section.heading}>
                <h2>{index + 1}. {section.heading}</h2>
                {section.paragraphs?.map((paragraph, paragraphIndex) => <p key={paragraphIndex}>{paragraph}</p>)}
                {section.bullets && <ul>{section.bullets.map((bullet, bulletIndex) => <li key={bulletIndex}>{bullet}</li>)}</ul>}
            </section>)}
            <LegalNavigation language={language}/>
        </article>
    </>;
}
