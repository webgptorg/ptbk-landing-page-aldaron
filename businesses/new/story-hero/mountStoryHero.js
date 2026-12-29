import { makeHeroCycle } from './heroCycle';
import s from './storyHero.module.css';

// The hero owns all running animation, observers and input listeners. The only
// links outside this section are the existing home / examples anchors.
export function mountStoryHero(root, stories, locale) {
    const controller = new AbortController();
    const on = (target, type, listener) => target?.addEventListener(type, listener, { signal: controller.signal });
    const $ = (selector) => root.querySelector(selector);
    const find = (name) => $('.' + s[name]);
    const poster = find('poster'),
        player = find('player'),
        video = $('video'),
        media = find('scene');
    const art = find('art');
    const original = art.cloneNode(true);
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)');
    const status = find('error');
    const library = find('library');
    const consultation = find('primary');
    const blocked = () => library.open || consultation.getAttribute('aria-expanded') === 'true';
    function watchDialogs(refresh) {
        const observer = new MutationObserver(() => {
            if (blocked() && !video.paused) video.pause();
            refresh();
        });
        observer.observe(library, { attributes: true, attributeFilter: ['open'] });
        observer.observe(consultation, { attributes: true, attributeFilter: ['aria-expanded'] });
        return observer;
    }
    function showLibrary() {
        if (blocked()) return;
        if (!video.paused) video.pause();
        library.showModal();
        library.scrollTop = 0;
    }
    const page = root.closest('main').parentElement;
    function openExamples(event) {
        if (
            event.defaultPrevented ||
            event.metaKey ||
            event.ctrlKey ||
            event.shiftKey ||
            event.altKey ||
            event.button !== 0
        )
            return;
        event.preventDefault();
        const story = stories.find((item) => item.film === event.currentTarget.dataset.film);
        if (story) startStory(story);
        else showLibrary();
    }
    page.querySelectorAll('a[href="#examples"]').forEach((link) => on(link, 'click', openExamples));
    on(window, 'hashchange', () => {
        if (location.hash === '#examples') showLibrary();
    });
    on($('[aria-controls="story-list"]'), 'click', showLibrary);
    on(library.querySelector('button'), 'click', () => library.close());
    on(library, 'click', (event) => {
        if (event.target === library) library.close();
        const item = event.target.closest('button[data-film]');
        if (item) startStory(stories.find((story) => story.film === item.dataset.film));
    });
    function releaseFilm() {
        if (!video.hasAttribute('src')) return;
        video.pause();
        video.removeAttribute('src');
        video.querySelector('track')?.removeAttribute('src');
        video.load();
    }

    function startStory(story) {
        cancelEnd();
        if (library.open) library.close();
        status.hidden = true;
        cycle.select(story);
        player.hidden = false;
        find('current').textContent = story.title;
        $('#film-summary').textContent = story.synopsis;
        video.setAttribute('aria-label', story.title);
        const path = '/showcase/v1/' + story.film;
        const subtitles = video.querySelector('track');
        if (subtitles) subtitles.src = path + '.en.vtt';
        video.src = path + '.mp4';
        status.querySelector('a').href = video.src;
        // Playback with sound always follows an explicit user gesture.
        video.play().catch((error) => {
            if (error.name === 'NotSupportedError' && !player.hidden) status.hidden = false;
        });
        video.focus({ preventScroll: true });
        const rect = player.getBoundingClientRect();
        if (rect.bottom > window.innerHeight - 14 || rect.top < 50) {
            media.scrollIntoView({ block: 'center', behavior: reduce.matches ? 'instant' : 'smooth' });
        }
    }
    function resetStory(event, advance = false) {
        cancelEnd();
        releaseFilm();
        player.hidden = true;
        cycle.restore(advance, !!event && (event.type === 'keydown' || event.detail === 0));
    }
    on(video, 'error', () => {
        if (!player.hidden && video.hasAttribute('src')) status.hidden = false;
    });
    // Return to the next illustration after a finished film, never autoplay the soundtrack.
    let ending;
    function cancelEnd() {
        clearTimeout(ending);
    }
    on(video, 'play', cancelEnd);
    on(video, 'emptied', cancelEnd);
    on(video, 'ended', () => {
        cancelEnd();
        ending = setTimeout(() => {
            if (
                video.ended &&
                !document.fullscreenElement &&
                !video.webkitDisplayingFullscreen &&
                !document.pictureInPictureElement &&
                !player.hidden &&
                !blocked()
            )
                resetStory(null, true);
        }, 1250);
    });
    on(find('stop'), 'click', resetStory);
    on(page.querySelector('header a[href="#automation-content"]'), 'click', () => {
        if (!player.hidden) resetStory(null);
    });
    on(document, 'keydown', (event) => {
        if (
            event.key === 'Escape' &&
            !event.defaultPrevented &&
            !document.fullscreenElement &&
            !blocked() &&
            !player.hidden
        )
            resetStory(event);
    });

    // Rotate the original cube about its neck in Promptbook's isometric projection.
    // Match the viewing angle to the height of the single featured object.
    const head = $('[data-promptbook-robot-head]');
    const [side, face, screen, topPlane, triangle] = head.children;
    const eyes = $('[data-promptbook-robot-eyes]');
    function pose(yaw, pitch, blink = 1) {
        const cy = Math.cos(yaw),
            sy = Math.sin(yaw);
        const cp = Math.cos(pitch),
            sp = Math.sin(pitch);
        const project = (x, y, z) => {
            const sx = x * (cy + sy) + z * (sy - cy);
            const dz = (x * (cy - sy) + z * (sy + cy)) / Math.SQRT2;
            return [56 + 33.01 * sx, 64.18 + 19.06 * Math.SQRT2 * (dz * cp - y * sp) - 38.12 * (y * cp + dz * sp)];
        };
        const tl = project(-0.5, 1, 0.5),
            tr = project(0.5, 1, 0.5),
            bl = project(-0.5, 0, 0.5),
            br = project(0.5, 0, 0.5);
        const left = project(-0.5, 1, -0.5),
            right = project(0.5, 1, -0.5);
        const poly = (element, ...p) => element.setAttribute('points', p.join(' '));
        poly(side, br, project(0.5, 0, -0.5), right, tr);
        poly(face, bl, br, tr, tl);
        poly(topPlane, tl, tr, right, left);
        poly(triangle, left, tl, project(0, 1, 0));
        const map = [tr[0] - tl[0], tr[1] - tl[1], bl[0] - tl[0], bl[1] - tl[1], ...tl];
        screen.setAttribute('transform', 'matrix(' + map.join(' ') + ')');
        eyes.setAttribute('transform', 'translate(-.034 ' + (0.018 + 0.427 * (1 - blink)) + ') scale(1 ' + blink + ')');
    }
    let sightHeight = 0,
        reaching = 0;
    function setGaze(pitch, reach) {
        sightHeight = pitch;
        reaching = reach;
        renderPose();
    }
    let active = false;
    let frame = 0,
        position = 0,
        blinking = 0;
    function renderPose() {
        pose(
            0.195 - position * 0.094 - reaching * 0.117,
            -0.036 + sightHeight - position * 0.108 * (1 - reaching),
            1 - blinking * 0.94,
        );
    }
    function lean(next) {
        if (reduce.matches || active === next) return;
        active = next;
        cancelAnimationFrame(frame);
        const t0 = performance.now(),
            start = position;
        function step(now) {
            const t = Math.max(0, Math.min((now - t0) / 460, 1));
            position = start + ((next ? 1 : 0) - start) * t * t * (3 - 2 * t);
            renderPose();
            if (t < 1) frame = requestAnimationFrame(step);
        }
        frame = requestAnimationFrame(step);
    }
    renderPose();
    on(poster, 'pointerenter', (e) => {
        if (e.pointerType === 'mouse') lean(true);
    });
    on(poster, 'pointerleave', () => lean(false));
    on(poster, 'focus', () => {
        if (poster.matches(':focus-visible')) lean(true);
    });
    on(poster, 'blur', () => lean(false));
    on(reduce, 'change', () => {
        cancelAnimationFrame(frame);
        active = false;
        position = 0;
        blinking = 0;
        renderPose();
    });
    let blinkFrame = 0;
    const blinkTimer = setInterval(() => {
        if (reduce.matches || document.hidden || !player.hidden || blocked()) return;
        const start = performance.now();
        function blink(now) {
            const t = Math.max(0, Math.min(1, (now - start) / 154));
            blinking = reduce.matches ? 0 : Math.sin(t * Math.PI);
            renderPose();
            if (t < 1 && !reduce.matches) blinkFrame = requestAnimationFrame(blink);
        }
        blinkFrame = requestAnimationFrame(blink);
    }, 5300);

    const cycle = makeHeroCycle({
        find,
        poster,
        stories,
        play: startStory,
        reduce,
        setGaze,
        on,
        blocked,
        watchDialogs,
        locale,
    });

    if (location.hash === '#examples') showLibrary();
    return () => {
        controller.abort();
        cycle.destroy();
        cancelEnd();
        clearInterval(blinkTimer);
        cancelAnimationFrame(frame);
        cancelAnimationFrame(blinkFrame);
        releaseFilm();
        if (library.open) library.close();
        // Strict Mode and navigation may mount the same SVG again.
        art.replaceChildren(...original.childNodes);
        player.hidden = true;
        find('teaser').hidden = false;
    };
}
