import Link from 'next/link';
import type { SupportedHomepageLanguage } from '@/lib/homepage-language';
import { AVATAR_FULL_TIME_CONTACT_HREF } from '@/lib/pavol-avatar/presentation';
import { AvatarFullTimeInquiry } from './AvatarFullTimeInquiry';
import { FULL_TIME_WORKFLOW_ID } from './AvatarFullTimeWorkflow';
import { PavolAvatarOfferPage } from './PavolAvatarOfferPage';

export const FULL_TIME_ENQUIRY_COPY = {
    cs: {
        title: 'Popsat první úkol',
        description: 'Chcete agenta přímo ve svém týmu? Stačí nechat e-mail. Pokud už máte první úkol na mysli, připište ho a probereme, jak začít.',
    },
    en: {
        title: 'Describe your first task',
        description: 'Want an agent in your team? Leave your email. If you have a first task in mind, tell me about it and we’ll work out how to start.',
    },
};

export function PavolAvatarFullTimePage({ language }: { readonly language: SupportedHomepageLanguage }) {
    return (
        <PavolAvatarOfferPage language={language} path={AVATAR_FULL_TIME_CONTACT_HREF} {...FULL_TIME_ENQUIRY_COPY[language]}>
            <AvatarFullTimeInquiry language={language} />
            <p className="mt-5 text-sm">
                <Link className="pavol-source-link" href={`/avatar#${FULL_TIME_WORKFLOW_ID}`}>
                    {language === 'cs' ? 'Smluvní odpovědnost a limity' : 'Contractual liability and limits'}
                </Link>
            </p>
        </PavolAvatarOfferPage>
    );
}
