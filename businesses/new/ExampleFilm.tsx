'use client';

import { Maximize, Minimize, Pause, Play, RotateCcw, Volume2, VolumeX } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import type { SiteLocale } from './localization';
import s from './showcase.module.css';

function clock(seconds: number) {
    return Math.floor(seconds / 60) + ':' + String(Math.floor(seconds % 60)).padStart(2, '0');
}

type FilmProps = {
    film: string;
    seconds: number;
    locale: SiteLocale;
    title: string;
    autoAdvance: boolean;
    stopSequence: () => void;
    advance: () => void;
    muted: boolean;
    setMuted: (muted: boolean) => void;
};

/** Only the selected movie is mounted. A visibility pause is distinct from a viewer's pause. */
export function ExampleFilm({ film, seconds, locale, title, autoAdvance, stopSequence, advance, muted, setMuted }: FilmProps) {
    const cs = locale === 'cs';
    const base = '/showcase/v1/' + film;
    const frame = useRef<HTMLDivElement>(null);
    const media = useRef<HTMLVideoElement>(null);
    const wantsPlay = useRef(false);
    const [playing, setPlaying] = useState(false);
    const [failed, setFailed] = useState(false);
    const [time, setTime] = useState(0);
    const [full, setFull] = useState(false);
    const [caption, setCaption] = useState('');
    const [canExpand, setCanExpand] = useState(false);
    const [ready, setReady] = useState(false);

    useEffect(() => {
        setReady(true);
        const video = media.current!;
        const box = frame.current!;
        const connection = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection;
        const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
        wantsPlay.current = !motion.matches && !connection?.saveData;
        let visible = typeof IntersectionObserver === 'undefined';
        let disposed = false;
        function sync() {
            if (disposed) return;
            const modal = document.querySelector(
                'dialog[open], [role="dialog"][aria-modal="true"], [role="dialog"][data-state="open"]',
            );
            if (document.hidden || !visible || modal) {
                video.pause();
            } else if (wantsPlay.current && video.paused && !video.ended) {
                void video.play().catch(error => {
                    // A phone can block even muted playback. Keep manual play available.
                    if (!disposed && !(error instanceof DOMException && error.name === 'AbortError')) wantsPlay.current = false;
                });
            }
        }
        const observer = visible ? null : new IntersectionObserver(([entry]) => {
            visible = entry.isIntersecting && entry.intersectionRatio >= 0.25;
            sync();
        }, { threshold: [0, 0.25] });
        observer?.observe(box);
        const onMotion = () => {
            if (motion.matches) {
                wantsPlay.current = false;
                video.pause();
            }
        };
        const onFull = () => setFull(document.fullscreenElement === box);
        setCanExpand(!!(document.fullscreenEnabled && box.requestFullscreen) || 'webkitEnterFullscreen' in video);
        document.addEventListener('visibilitychange', sync);
        document.addEventListener('fullscreenchange', onFull);
        document.addEventListener('toggle', sync, true);
        motion.addEventListener?.('change', onMotion);
        // DiscoveryCall uses a modal portal. Stop the film while it covers the page.
        const modals = new MutationObserver(sync);
        modals.observe(document.body, { childList: true });
        sync();
        return () => {
            disposed = true;
            observer?.disconnect();
            modals.disconnect();
            motion.removeEventListener?.('change', onMotion);
            document.removeEventListener('visibilitychange', sync);
            document.removeEventListener('fullscreenchange', onFull);
            document.removeEventListener('toggle', sync, true);
            video.pause();
        };
    }, []);

    // Render translations below the picture so they never cover the workflow counter.
    useEffect(() => {
        const video = media.current!;
        const track = video.querySelector('track')?.track;
        if (!track) return;
        const showCue = () => {
            const cue = track.activeCues?.[0] as VTTCue | undefined;
            setCaption(cue?.text ?? '');
        };
        const native = () => { track.mode = 'showing'; };
        const inline = () => { track.mode = 'hidden'; };
        inline();
        track.addEventListener('cuechange', showCue);
        video.addEventListener('webkitbeginfullscreen', native);
        video.addEventListener('webkitendfullscreen', inline);
        return () => {
            track.removeEventListener('cuechange', showCue);
            video.removeEventListener('webkitbeginfullscreen', native);
            video.removeEventListener('webkitendfullscreen', inline);
        };
    }, []);

    function toggle() {
        const video = media.current!;
        stopSequence();
        if (video.paused || failed) {
            if (failed) {
                setFailed(false);
                video.load();
            }
            if (video.ended) video.currentTime = 0;
            wantsPlay.current = true;
            void video.play().catch(error => {
                if (!(error instanceof DOMException && error.name === 'AbortError')) wantsPlay.current = false;
            });
        } else {
            wantsPlay.current = false;
            video.pause();
        }
    }

    async function expand() {
        stopSequence();
        const video = media.current as HTMLVideoElement & { webkitEnterFullscreen?: () => void };
        if (document.fullscreenElement) await document.exitFullscreen();
        else if (document.fullscreenEnabled && frame.current?.requestFullscreen) await frame.current.requestFullscreen();
        else video.webkitEnterFullscreen?.();
    }

    const playLabel = playing ? (cs ? 'Pozastavit video' : 'Pause video')
        : failed ? (cs ? 'Zkusit znovu' : 'Retry') : (cs ? 'Přehrát video' : 'Play video');
    return (
        <div ref={frame} className={s.film} data-film={film}>
            <div className={s.picture}>
                <video ref={media} width="1280" height="720" playsInline muted={muted} controls={!ready}
                    preload="none" poster={base + '.webp'} src={base + '.mp4'} aria-label={title}
                    onPlaying={() => setPlaying(true)}
                    onPause={() => setPlaying(false)}
                    onError={() => { setFailed(true); setPlaying(false); wantsPlay.current = false; }}
                    onTimeUpdate={e => setTime(Math.min(seconds, e.currentTarget.currentTime))}
                    onEnded={() => {
                        setPlaying(false);
                        wantsPlay.current = false;
                        if (autoAdvance && !document.hidden && !document.fullscreenElement) advance();
                    }}>
                    {!cs && <track kind="subtitles" srcLang="en" label="English" src={base + '.en.vtt'} />}
                </video>
                {ready && <button type="button" className={s.overlay} tabIndex={-1} aria-hidden="true" onClick={toggle}>
                    {!playing && (!time || time >= seconds || failed) && <span>{failed ? <RotateCcw /> : <Play fill="currentColor" />}</span>}
                </button>}
            </div>
            {failed ? <p className={s.caption}>{cs ? 'Video se nepodařilo načíst. ' : 'Could not load the video. '}
                <a href={base + '.mp4'}>{cs ? 'Otevřít MP4' : 'Open MP4'}</a></p>
                : !cs && <p className={s.caption}>{caption || 'Czech video · English subtitles'}</p>}
            <div className={s.bar} style={{ visibility: ready ? undefined : 'hidden' }}>
                <button type="button" data-playback="" aria-label={playLabel} onClick={toggle}>
                    {playing ? <Pause fill="currentColor" /> : <Play fill="currentColor" />}
                </button>
                <span>{clock(time)} / {clock(seconds)}</span>
                <input type="range" min="0" max={seconds} step="0.1" value={time}
                    aria-label={cs ? 'Pozice ve videu' : 'Video position'} aria-valuetext={clock(time)}
                    style={{ backgroundSize: (time / seconds * 100) + '% 4px' }}
                    onChange={event => {
                        stopSequence();
                        media.current!.currentTime = event.currentTarget.valueAsNumber;
                        setTime(event.currentTarget.valueAsNumber);
                    }} />
                <button type="button" aria-label={muted ? (cs ? 'Zapnout zvuk' : 'Unmute') : (cs ? 'Vypnout zvuk' : 'Mute')}
                    onClick={() => {
                        stopSequence();
                        media.current!.muted = !muted;
                        setMuted(!muted);
                    }}>
                    {muted ? <VolumeX /> : <Volume2 />}
                </button>
                {canExpand && <button type="button" aria-label={full ? (cs ? 'Ukončit celou obrazovku' : 'Exit full screen')
                    : (cs ? 'Celá obrazovka' : 'Full screen')} onClick={() => void expand().catch(() => setCanExpand(false))}>
                    {full ? <Minimize /> : <Maximize />}
                </button>}
            </div>
        </div>
    );
}
