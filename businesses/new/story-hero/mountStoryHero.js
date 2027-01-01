import s from './storyHero.module.css';
import { attachMiniPlayer } from './miniPlayer';

// The hero owns all running animation, observers and input listeners. The only
// links outside this section are the existing home / examples anchors.
export function mountStoryHero(root, stories, locale, onChatMount) {
    const controller = new AbortController();
    const on = (target, type, listener, options = {}) =>
        target?.addEventListener(type, listener, { ...options, signal: controller.signal });
    const $ = (selector) => root.querySelector(selector);
    const find = (name) => $('.' + s[name]);
    const poster = find('poster'),
        player = find('player'),
        video = $('video'),
        media = find('scene');
    let cycle, createCycle, selected;
    const teaser = find('teaser');
    const toggle = find('cycle');
    toggle.hidden = true;
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)');
    const mini = attachMiniPlayer({ media, player, video, on, reduce });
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
        showLibrary();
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
        if (item) startStory(stories.find((story) => story.film === item.dataset.film), true);
    });
    function releaseFilm() {
        if (!video.hasAttribute('src')) return;
        video.pause();
        video.removeAttribute('src');
        video.querySelector('track')?.removeAttribute('src');
        video.load();
    }

    function startStory(story, fromPicker = false) {
        cancelEnd();
        mini.reset();
        if (library.open) library.close();
        status.hidden = true;
        if (cycle) cycle.select(story);
        else {
            selected = story;
            teaser.hidden = true;
        }
        teaser.inert = true;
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
        // A direct play/close gesture must not move the page. Only bring the
        // stage back into view when choosing a film from a completely offscreen picker.
        const rect = media.getBoundingClientRect();
        if (fromPicker && (rect.bottom <= 0 || rect.top >= window.innerHeight)) {
            media.scrollIntoView({ block: 'center', behavior: reduce.matches ? 'instant' : 'smooth' });
        }
    }
    function resetStory(event, advance = false) {
        cancelEnd();
        player.hidden = true;
        mini.reset();
        releaseFilm();
        teaser.inert = false;
        if (cycle) cycle.restore(advance, !!event && (event.type === 'keydown' || event.detail === 0));
        else {
            teaser.hidden = false;
            activate();
        }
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

    // Keep the native film player and picker usable while the 3D chunk
    // downloads. A film started early must finish before measuring the art.
    on(poster, 'click', () => {
        if (!cycle) startStory(stories[0]);
    });
    function activate() {
        if (!createCycle || cycle || controller.signal.aborted || !player.hidden) return;
        cycle = createCycle({
            root, find, poster, stories, play: startStory, reduce, on, blocked, watchDialogs, locale, selected, onChatMount,
        });
        toggle.hidden = false;
    }
    import('./heroCycle').then(({ makeHeroCycle }) => {
        createCycle = makeHeroCycle;
        activate();
    }).catch((error) => {
        // The film controls still work independently of the 3D module.
        if (controller.signal.aborted) return;
        console.error('Unable to load the 3D story hero', error);
        teaser.inert = teaser.hidden;
        delete teaser.dataset.ready;
    });

    if (location.hash === '#examples') showLibrary();
    return () => {
        controller.abort();
        mini.destroy();
        cycle?.destroy();
        cancelEnd();
        releaseFilm();
        if (library.open) library.close();
        player.hidden = true;
        teaser.hidden = false;
        teaser.inert = false;
        toggle.hidden = false;
    };
}
