'use client';

import { Mail, Phone } from 'lucide-react';
import Image from 'next/image';
import { useSiteLocale } from './LocaleProvider';
import { LeadButton } from './LeadCapture';
import s from './founders.module.css';
import { PavolPortrait } from '@/components/people/PavolPortrait';

import jiriPortrait from '@/public/people/jiri-jahn-studio.webp';
import pavolPortrait from '@/public/people/pavol-hejny-studio-neat.webp';
import previewPortraits from '@/public/people/promptbook-founders-preview.webp';

/** Verified public contacts and matched, naturally retouched founder portraits. */
const founders = [
    {
        name: 'Jiří Jahn',
        role: 'Spoluzakladatel · obchod',
        image: jiriPortrait,
        email: 'jiri@ptbk.io',
        phone: '+420 777 090 067',
        phoneHref: '+420777090067',
        description: 'Řeší partnerství, obchodní spolupráci a to, aby nasazení dávalo firmě smysl.',
        action: 'Probrat spolupráci',
    },
    {
        name: 'Pavol Hejný',
        role: 'Spoluzakladatel · technologie',
        image: pavolPortrait,
        email: 'pavol@ptbk.io',
        phone: '+420 777 759 767',
        phoneHref: '+420777759767',
        description: 'Staví technologii Promptbooku a řeší architekturu, vývoj a technické nasazení.',
        action: 'Probrat technologii',
    },
] as const;

/** The automation preview has its own close-up portraits and one shared call form. */
export function Founders({ compact = false, showPavolHat = true, directContactOnly = false }: {
    compact?: boolean;
    showPavolHat?: boolean;
    directContactOnly?: boolean;
}) {
    const { t } = useSiteLocale();

    return (
        <div className={directContactOnly ? s.profiles : s.founders}>
            {founders.map((person, index) => (
                <article className={directContactOnly ? s.profile : `${s.founder} ${index === 1 ? s.reverse : ''}`} key={person.name} data-testid="founder-card">
                    <div className={directContactOnly ? s.headshot : s.portrait}>
                        {directContactOnly ? (
                            <Image src={previewPortraits} alt={person.name} sizes="400px" />
                        ) : index === 1 ? (
                            <PavolPortrait
                                showHat={showPavolHat}
                                sizes="(max-width: 500px) 40vw, (max-width: 900px) 220px, 240px"
                            />
                        ) : (
                            <div className={s.portraitCrop}>
                                <Image
                                    src={person.image}
                                    alt={person.name}
                                    sizes="(max-width: 500px) 40vw, (max-width: 900px) 220px, 240px"
                                />
                            </div>
                        )}
                    </div>
                    <div className={directContactOnly ? s.bio : s.content}>
                        <h3>{person.name}</h3>
                        <p className={s.role}>{t(person.role)}</p>
                        {!compact && <p className={s.description}>{t(person.description)}</p>}
                        <div className={s.contactBlock}>
                            <address className={s.contacts}>
                                <a href={`mailto:${person.email}`}><Mail size={15} aria-hidden="true" />{person.email}</a>
                                <a href={`tel:${person.phoneHref}`}><Phone size={15} aria-hidden="true" />{person.phone}</a>
                            </address>
                            {!directContactOnly && (
                                <LeadButton secondary className={s.action} topic={`${person.name} — ${t(person.action)}`}>
                                    {t(person.action)}
                                </LeadButton>
                            )}
                        </div>
                    </div>
                </article>
            ))}
        </div>
    );
}
