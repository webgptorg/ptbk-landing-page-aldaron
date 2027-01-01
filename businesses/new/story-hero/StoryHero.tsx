import Image from 'next/image';
import Link from 'next/link';
import { ChevronDown, Maximize2, Pause, Play, X } from 'lucide-react';
import { DiscoveryButton } from '../DiscoveryCall';
import { automationCopy } from '../automationCopy';
import type { SiteLocale } from '../localization';
import { HeroStage } from './HeroStage';
import { heroStories } from './stories';
import { shuffleStories } from './storyOrder';
import s from './storyHero.module.css';

export function StoryHero({ locale, initialFilm }: { locale: SiteLocale; initialFilm?: string }) {
    const copy = automationCopy[locale];
    const [opening, ai, inside, owner, systems] = copy.storyHeadline;
    const [routine, infrastructure] = copy.storyIntro.split('\n');
    const cs = locale === 'cs';
    // Shuffle on the server so the first paint, early play and 3D stage all use the same film.
    const catalogue = heroStories(locale);
    const stories = shuffleStories(catalogue, initialFilm);
    const first = stories[0];
    const pause = cs ? 'Pozastavit střídání ukázek' : 'Pause example rotation';
    return (
        <HeroStage stories={stories} locale={locale}>
            <div className={s.message}>
                <h1 id="automation-title">
                    {cs ? (
                        <>
                            <span className={s.czechOpening}>{copy.storyHeadline.slice(0, 3).join(' ')}</span>{' '}
                            <span className={s.czechSystems}>{copy.storyHeadline.slice(3).join(' ')}</span>
                        </>
                    ) : (
                        <>
                            <span className={s.opening}>
                                {opening} <em>{ai}</em> <span>{inside}</span>
                            </span>{' '}
                            {owner} <span className={s.systems}>{systems}</span>
                        </>
                    )}
                </h1>
                <p className={s.intro}>
                    {cs ? (
                        <>
                            <span>{routine}</span>{'\n'}
                            <span>{infrastructure}</span>
                        </>
                    ) : copy.storyIntro}
                </p>
                <div className={s.actions}>
                    <DiscoveryButton
                        className={s.primary}
                        label={copy.heroAction}
                        describedBy="consultation-note"
                    />
                    <span className={s.srOnly} id="consultation-note">
                        {copy.heroActionNote}
                    </span>
                    <Link className={s.secondary} href={`/${locale}/licence`} prefetch={false}>
                        {copy.licenceAction}
                    </Link>
                </div>
            </div>
            <div className={s.toExamples}>
                <a href="#story-preview" aria-label={cs ? 'Přejít na ukázku' : 'Go to the example'}>
                    <ChevronDown size={24} strokeWidth={1.75} aria-hidden="true" />
                </a>
            </div>
            <div className={s.scene} id="examples">
                <div
                    id="story-preview"
                    className={s.teaser}
                    role="group"
                    aria-label={cs ? 'Videoukázky' : 'Video examples'}
                    aria-roledescription={cs ? 'karusel' : 'carousel'}
                >
                    <button
                        type="button"
                        className={s.poster}
                        aria-label={first.label}
                        aria-describedby="story-example"
                        aria-keyshortcuts="ArrowLeft ArrowRight"
                        data-film={first.film}
                    >
                        <span className={s.artFrame} aria-hidden="true">
                            <span className={s.art}>
                                <span className={s.world} />
                                <Image
                                    className={s.restPose}
                                    src="/showcase/v1/robot-rest-03dd2d2b.webp"
                                    alt=""
                                    width={560}
                                    height={780}
                                    loading="eager"
                                    unoptimized
                                />
                            </span>
                        </span>
                        <span className={s.benefits} id="story-example">
                            {stories.map(story => (
                                <span key={story.film} aria-hidden={story !== first}>{story.benefit}</span>
                            ))}
                        </span>
                        <span className={s.playline}>
                            <span className={s.playSymbol} aria-hidden="true">
                                <svg viewBox="0 0 76 52" width="76" height="52" focusable="false">
                                    <rect width="76" height="52" rx="13" fill="currentColor" />
                                    <path
                                        fill="#fff"
                                        d="M30 15.2Q30 12 32.8 13.6L51.2 24.4Q54 26 51.2 27.6L32.8 38.4Q30 40 30 36.8Z"
                                    />
                                </svg>
                            </span>
                            <span className={s.videoCopy}>
                                <span className={s.clipNames} aria-hidden="true">
                                    {stories.map(story => (
                                        <span key={story.film}>{story.title}</span>
                                    ))}
                                </span>
                                <span className={s.clipDetails}>
                                    <span className={s.clipName}>{first.title}</span>
                                    <span className={s.playHint}>
                                        {cs ? 'Přehrát video' : 'Play video'}{' '}
                                        <span className={s.clipTime}>{first.duration}</span>
                                    </span>
                                </span>
                            </span>
                        </span>
                    </button>
                    <button
                        type="button"
                        className={s.chatTrigger}
                        aria-expanded="false"
                        aria-haspopup="dialog"
                        aria-controls="promptbook-chat"
                        hidden
                    >
                        {cs ? 'Otevřít chat s Promptbookem' : 'Open chat with Promptbook'}
                    </button>
                    <button
                        type="button"
                        className={s.cycle}
                        aria-label={pause}
                        title={pause}
                        data-pause={pause}
                        data-resume={cs ? 'Spustit střídání ukázek' : 'Resume example rotation'}
                    >
                        <svg viewBox="0 0 36 36" width="32" height="32" fill="none" aria-hidden="true">
                            <circle cx="18" cy="18" r="15" stroke="#D4DFEF" strokeWidth="2" />
                            <circle
                                className={s.cycleTime}
                                cx="18"
                                cy="18"
                                r="15"
                                stroke="currentColor"
                                strokeWidth="2"
                                strokeLinecap="round"
                                strokeDasharray="100"
                                strokeDashoffset="100"
                                pathLength="100"
                                transform="rotate(-90 18 18)"
                            />
                            <path
                                className={s.hold}
                                d="M15.5 13.8v8.4m5-8.4v8.4"
                                stroke="currentColor"
                                strokeWidth="2.6"
                                strokeLinecap="round"
                            />
                            <path
                                className={s.resume}
                                d="M24.2 17.5a6.1 6.1 0 1 0-1.4 4.5M24.2 13.1v4.4h-4.4"
                                stroke="currentColor"
                                strokeWidth="2.1"
                                strokeLinecap="round"
                                strokeLinejoin="round"
                            />
                        </svg>
                    </button>
                </div>
                <div className={s.player} hidden>
                    <button
                        type="button"
                        className={`${s.close} ${s.stop}`}
                        aria-label={cs ? 'Zavřít video' : 'Close video'}
                    >
                        <X size={22} strokeWidth={1.8} aria-hidden="true" />
                    </button>
                    <video
                        playsInline
                        controls
                        preload="none"
                        aria-describedby="film-summary"
                        width="1280"
                        height="720"
                    >
                        {!cs && <track kind="subtitles" srcLang="en" label="English" default />}
                    </video>
                    <p className={s.srOnly} id="film-summary" />
                    <div className={s.playbackActions}>
                        <span className={s.current} aria-live="polite" />
                        <button type="button" aria-controls="story-list" aria-haspopup="dialog">
                            {cs ? 'Další ukázky' : 'More examples'}
                        </button>
                    </div>
                    <div className={s.miniControls} data-fixed-bottom-control data-mini-controls>
                        <button type="button" data-expand aria-label={cs ? 'Zvětšit video' : 'Expand video'}>
                            <Maximize2 size={20} aria-hidden="true" />
                        </button>
                        <button
                            type="button"
                            data-toggle-video
                            aria-label={cs ? 'Pozastavit video' : 'Pause video'}
                            data-pause={cs ? 'Pozastavit video' : 'Pause video'}
                            data-play={cs ? 'Přehrát video' : 'Play video'}
                        >
                            <Pause size={18} fill="currentColor" aria-hidden="true" />
                            <Play size={18} fill="currentColor" aria-hidden="true" />
                        </button>
                        <div className={s.miniTrack}>
                            <span data-mini-title />
                            <input type="range" min="0" max="1" step="0.1" defaultValue="0"
                                aria-label={cs ? 'Pozice ve videu' : 'Video position'} />
                            <span data-time />
                        </div>
                    </div>
                    <p className={s.error} role="status" hidden>
                        {cs ? 'Video se nepodařilo načíst.' : 'Could not load the video.'}{' '}
                        <a download>{cs ? 'Stáhnout MP4' : 'Download MP4'}</a>
                    </p>
                </div>
            </div>
            <div className={s.continuation}>
                <a href="#it" aria-label={copy.it.title}>
                    <ChevronDown size={24} strokeWidth={1.75} aria-hidden="true" />
                </a>
            </div>
            <dialog className={s.library} id="story-list" aria-labelledby="story-list-title">
                <div className={s.dialogBody}>
                    <header>
                        <h2 id="story-list-title">{cs ? 'Ukázky automatizace' : 'Automation examples'}</h2>
                        <button type="button" className={s.close} aria-label={cs ? 'Zavřít ukázky' : 'Close examples'}>
                            <X size={22} strokeWidth={1.8} aria-hidden="true" />
                        </button>
                    </header>
                    <div className={s.list}>
                        {catalogue.map((story) => (
                            <button
                                type="button"
                                key={story.film}
                                className={s.story}
                                data-film={story.film}
                                aria-label={story.label}
                            >
                                <svg viewBox="0 0 24 24" aria-hidden="true" width="18" height="18">
                                    <path
                                        d="M6.5 4.93c0-1.42 1.18-2.06 2.4-1.36l12 7.05c1.05.61 1.05 2.15 0 2.76l-12 7.05c-1.22.7-2.4.06-2.4-1.36Z"
                                        fill="currentColor"
                                    />
                                </svg>
                                <span>{story.title}</span>
                                <span className={s.duration}>{story.duration}</span>
                            </button>
                        ))}
                    </div>
                </div>
            </dialog>
        </HeroStage>
    );
}
