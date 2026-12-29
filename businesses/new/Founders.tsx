'use client';

import { Mail, Phone } from 'lucide-react';
import Image from 'next/image';
import { Fragment } from 'react';
import { useSiteLocale } from './LocaleProvider';
import { LeadButton } from './LeadCapture';
import './homepage-tokens.css';
import s from './founders.module.css';
import p from './founder-profiles.module.css';
import { PavolPortrait } from '@/components/people/PavolPortrait';

import jiriPortrait from '@/public/people/jiri-jahn-studio.webp';
import pavolPortrait from '@/public/people/pavol-hejny-studio-neat.webp';
import jiriPhoto from '@/public/people/jiri-jahn-natural.webp';
import pavolPhoto from '@/public/people/pavol-hejny-natural.webp';

/** The unlisted automation page uses the founders' original waist-up photos. */
const founders = [
    {
        name: 'Jiří Jahn',
        role: 'Spoluzakladatel · obchod',
        image: jiriPortrait,
        photo: jiriPhoto,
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
        photo: pavolPhoto,
        email: 'pavol@ptbk.io',
        phone: '+420 777 759 767',
        phoneHref: '+420777759767',
        description: 'Staví technologii Promptbooku a řeší architekturu, vývoj a technické nasazení.',
        action: 'Probrat technologii',
    },
] as const;

/** The automation preview has one shared call form below the profiles. */
export function Founders({ compact = false, showPavolHat = true, directContactOnly = false }: {
    compact?: boolean;
    showPavolHat?: boolean;
    directContactOnly?: boolean;
}) {
    const { t } = useSiteLocale();

    return (
        <div className={directContactOnly ? p.profiles : s.founders} data-theme="promptbook">
            {founders.map((person, index) => (
                <article className={directContactOnly ? p.profile : `${s.founder} ${index === 1 ? s.reverse : ''}`} key={person.name} data-testid="founder-card">
                    <div className={directContactOnly ? p.photo : s.portrait}>
                        {directContactOnly ? (
                            <Image src={person.photo} alt={person.name} sizes="(max-width: 1024px) 45vw, 340px" />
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
                    <div className={directContactOnly ? p.bio : s.content}>
                        <h3>{person.name}</h3>
                        <p className={directContactOnly ? p.role : s.role}>
                            {/* On narrow cards each half takes its own line, without the dot between them. */}
                            {directContactOnly
                                ? t(person.role).split(' · ').map((part, half) => (
                                      <Fragment key={part}>{half > 0 && <span className={p.dot}> · </span>}<span>{part}</span></Fragment>
                                  ))
                                : t(person.role)}
                        </p>
                        {!compact && <p className={s.description}>{t(person.description)}</p>}
                        <div className={directContactOnly ? undefined : s.contactBlock}>
                            <address className={directContactOnly ? p.contacts : s.contacts}>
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
