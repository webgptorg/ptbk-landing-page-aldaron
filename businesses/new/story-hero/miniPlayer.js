// Only the Promptbook homepage uses this video dock. Keep one video element
// mounted so changing size preserves the playhead, sound and subtitles.
export function attachMiniPlayer({ media, player, video, on, reduce }) {
    const controls = player.querySelector('[data-mini-controls]');
    const expand = controls.querySelector('[data-expand]');
    const toggle = controls.querySelector('[data-toggle-video]');
    const title = controls.querySelector('[data-mini-title]');
    const seek = controls.querySelector('input');
    const time = controls.querySelector('[data-time]');
    let outside = false;
    let docked = false;

    function clock(seconds) {
        return Math.floor(seconds / 60) + ':' + String(Math.floor(seconds % 60)).padStart(2, '0');
    }

    function progress() {
        if (!docked) return;
        const duration = Number.isFinite(video.duration) ? video.duration : 0;
        const position = clock(video.currentTime);
        seek.disabled = !duration;
        seek.max = String(duration || 1);
        seek.value = String(video.currentTime);
        seek.setAttribute('aria-valuetext', position + ' / ' + clock(duration));
        time.textContent = position;
    }

    function updateToggle() {
        toggle.toggleAttribute('data-paused', video.paused);
        toggle.setAttribute('aria-label', video.paused ? toggle.dataset.play : toggle.dataset.pause);
    }

    function dock(next) {
        if (next === docked) return;
        docked = next;
        const restoreFocus = controls.contains(document.activeElement);
        player.toggleAttribute('data-mini', docked);
        video.controls = !docked;
        if (docked) {
            title.textContent = video.getAttribute('aria-label');
            updateToggle();
            progress();
        } else if (restoreFocus && !player.hidden) {
            video.focus({ preventScroll: true });
        }
    }

    function sync() {
        // Leave the bottom edge to any existing ecosystem audio player.
        dock(outside && !player.hidden && !video.error && !video.ended && (!video.paused || docked) &&
            !document.fullscreenElement && !video.webkitDisplayingFullscreen && !document.pictureInPictureElement &&
            !document.querySelector('[data-article-player], [data-ai-ta-krajta-mini-player]'));
    }

    // Observe the stationary stage, never the moving video itself.
    const observer = typeof IntersectionObserver === 'undefined' ? null : new IntersectionObserver(([entry]) => {
        outside = entry.intersectionRatio < .35;
        sync();
    }, { threshold: .35 });
    observer?.observe(media);
    on(video, 'play', () => { sync(); updateToggle(); });
    on(video, 'pause', updateToggle);
    on(video, 'timeupdate', progress);
    on(video, 'durationchange', progress);
    on(video, 'error', sync);
    on(document, 'fullscreenchange', sync);
    on(video, 'enterpictureinpicture', sync);
    on(video, 'leavepictureinpicture', sync);
    on(toggle, 'click', () => {
        if (video.paused) video.play().catch(updateToggle);
        else video.pause();
    });
    on(seek, 'input', () => { video.currentTime = seek.valueAsNumber; });
    on(expand, 'click', () => {
        media.scrollIntoView({ block: 'center', behavior: reduce.matches ? 'instant' : 'smooth' });
    });
    return {
        reset() { dock(false); },
        destroy() { observer?.disconnect(); dock(false); },
    };
}
