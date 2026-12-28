import Link from 'next/link';
import { AutomationExamples } from '../AutomationExamples';
import { ExampleSequence } from '../ExampleSequence';
import { AutomationIllustration } from '../AutomationIllustration';
import { DiscoveryButton, DiscoveryCall } from '../DiscoveryCall';
import { RotatingHeadline } from '../RotatingHeadline';
import { automationCopy } from '../automationCopy';
import type { SiteLocale } from '../localization';
import s from '../automation.module.css';

// The explicit ?illustration=original preview remains available without loading it on regular visits.
export default function OriginalHero({ locale }: { locale: SiteLocale }) {
    const copy = automationCopy[locale];
    return (
        <ExampleSequence>
            <section className={`${s.wrap} ${s.hero}`} aria-labelledby="automation-title">
                <AutomationIllustration />
                <div>
                    <RotatingHeadline locale={locale} />
                    <p className={s.definition}>{copy.heroBody}</p>
                    <div className={s.heroActions}>
                        <div className={s.heroConsultation}>
                            <DiscoveryCall copy={copy.form}>
                                <DiscoveryButton
                                    className={s.primary + ' ' + s.heroPrimary}
                                    label={copy.heroAction}
                                    subtitle={copy.heroActionNote}
                                />
                            </DiscoveryCall>
                        </div>
                        <Link className={s.heroSecondary} href={`/${locale}/licence`} prefetch={false}>
                            {copy.licenceAction}
                        </Link>
                    </div>
                </div>
            </section>

            <AutomationExamples locale={locale} />
        </ExampleSequence>
    );
}
