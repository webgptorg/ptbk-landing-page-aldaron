import { createStoryOrder, openingHeadline } from './storyOrder';
import { makeHeroGestures } from './heroGestures';
import { makeHeroObjects } from './heroObjects';

// One position drives the illustration, accessible name, caption and media file.
// Only previews rotate. A film can start exclusively from an explicit click.
export function makeHeroCycle({ find, poster, stories, play, reduce, setGaze, on, blocked, watchDialogs, locale }) {
    const teaser = find('teaser');
    const subject = teaser.querySelector('#subject');
    const drawings = makeHeroObjects(subject, locale);
    const draw = makeHeroGestures(subject, setGaze);
    const tool = teaser.querySelector('#implement');
    const preposition = find('preposition');
    const topic = find('topic');
    const title = find('clipName');
    const label = find('videoCopy');
    const duration = find('clipTime');
    const toggle = find('cycle');
    const dial = find('cycleTime');
    const readTime = 5600;
    const order = createStoryOrder(stories.length);
    let current = drawings.get(stories[order.index].film);
    const exiting = [];
    // Timers drive the selection, even on a low-frame-rate screen. The ring
    // is a visual indicator only and pauses on the same deadline.
    let deadline = null,
        remaining = readTime,
        fadeTimer,
        advanceTimer;
    const clock = dial.animate?.([{ strokeDashoffset: '100' }, { strokeDashoffset: '0' }], {
        duration: readTime,
        fill: 'both',
    }) ?? { pause() {}, play() {}, cancel() {} };
    clock.pause();
    let visible = false,
        paused = reduce.matches,
        pointerOver = false;
    let keyboard = false,
        dragStart = null,
        suppressTap = false;
    const reduced = () => reduce.matches || !dial.animate;
    let frame = 0,
        motion = null;
    const settled = 2400;
    function runGesture(now) {
        frame = 0;
        if (!motion || !visible || teaser.hidden || document.hidden || blocked()) return;
        motion.start ??= now;
        const elapsed = now - motion.start;
        draw(motion.id, motion.drawing, elapsed);
        if (elapsed < settled) frame = requestAnimationFrame(runGesture);
        else motion = null;
    }
    function gesture(story, drawing, animate) {
        cancelAnimationFrame(frame);
        frame = 0;
        motion = animate ? { id: story.film, drawing, start: null } : null;
        draw(story.film, drawing, animate ? 0 : settled);
    }

    function updateHeadline(story, animate) {
        const { preposition: prep, topic: secondLine } = story;
        const samePrep = preposition.textContent === prep;
        const sameTopic = topic.textContent === secondLine;
        preposition.textContent = prep;
        topic.textContent = secondLine;
        if (!animate || sameTopic) return;
        // Keep the first line still except when Czech calls for a new preposition.
        for (const word of samePrep ? [topic] : [preposition, topic]) {
            word.animate(
                [
                    { opacity: 0, transform: 'translateY(.10em)' },
                    { opacity: 1, transform: 'none' },
                ],
                { duration: 310, easing: 'cubic-bezier(.15,.55,.3,1)' },
            );
        }
    }

    function updateToggle() {
        toggle.dataset.paused = String(paused);
        toggle.title = paused ? toggle.dataset.resume : toggle.dataset.pause;
        toggle.setAttribute('aria-label', toggle.title);
    }
    function cancelExit() {
        for (const effect of exiting) effect.cancel();
        exiting.length = 0;
    }
    function renderStory(transition = true, interact = transition) {
        for (const element of [subject, label, topic, preposition, tool]) {
            for (const animation of element.getAnimations?.() ?? []) animation.cancel();
        }
        current.setAttribute('display', 'none');
        const story = stories[order.index];
        current = drawings.get(story.film);
        current.removeAttribute('display');
        title.textContent = story.title;
        duration.textContent = story.duration;
        poster.dataset.film = story.film;
        poster.setAttribute('aria-label', story.label);
        stopTimer();
        remaining = readTime;
        clock.currentTime = 0;
        const animate = transition && !reduced();
        updateHeadline(order.opening ? openingHeadline(locale) : story, animate);
        gesture(story, current, interact && !reduced() && !teaser.hidden);
        if (!animate) return;
        // Keep the play target fixed while the next illustration settles onto the floor.
        tool.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 185, easing: 'ease-out' });
        subject.animate(
            [
                { opacity: 0, transform: 'translateY(12px) scale(.96)' },
                { opacity: 1, transform: 'translateY(-2px) scale(1.007)', offset: 0.74 },
                { opacity: 1, transform: 'translateY(0) scale(1)' },
            ],
            { duration: 420, easing: 'cubic-bezier(.15,.55,.3,1)' },
        );
        label.animate(
            [
                { opacity: 0, transform: 'translateY(4px)' },
                { opacity: 1, transform: 'none' },
            ],
            { duration: 245, easing: 'ease-out' },
        );
    }

    function allowProgress() {
        return (
            visible &&
            !teaser.hidden &&
            !paused &&
            !pointerOver &&
            !dragStart &&
            !keyboard &&
            !document.hidden &&
            !blocked()
        );
    }
    function stopTimer() {
        if (deadline === null) return;
        clearTimeout(advanceTimer);
        clearTimeout(fadeTimer);
        cancelExit();
        remaining = Math.max(0, deadline - performance.now());
        deadline = null;
        clock.pause();
        clock.currentTime = readTime - remaining;
    }
    function refresh() {
        if (motion && !frame && visible && !document.hidden && !blocked()) {
            frame = requestAnimationFrame(runGesture);
        }
        if (!allowProgress()) {
            stopTimer();
            return;
        }
        if (deadline !== null) return;
        // Leave time to act after the pointer moves away, including near a boundary.
        remaining = Math.max(1600, remaining);
        deadline = performance.now() + remaining;
        clock.currentTime = readTime - remaining;
        clock.play();
        if (!reduced())
            fadeTimer = setTimeout(() => {
                if (!allowProgress()) return;
                const timing = { duration: 138, fill: 'forwards', easing: 'ease-in' };
                exiting.push(
                    label.animate([{ opacity: 1 }, { opacity: 0 }], timing),
                    tool.animate([{ opacity: 1 }, { opacity: 0 }], timing),
                    topic.animate(
                        [
                            { opacity: 1, transform: 'none' },
                            { opacity: 0, transform: 'translateY(-.06em)' },
                        ],
                        timing,
                    ),
                    subject.animate(
                        [
                            { opacity: 1, transform: 'none' },
                            { opacity: 0, transform: 'translateY(-8px)' },
                        ],
                        timing,
                    ),
                );
            }, remaining - 138);
        advanceTimer = setTimeout(() => {
            if (allowProgress()) step(1);
            else stopTimer();
        }, remaining);
    }
    function step(direction) {
        order.step(direction);
        renderStory();
        refresh();
    }

    on(poster, 'pointerenter', (event) => {
        if (event.pointerType === 'mouse' || event.pointerType === 'pen') {
            pointerOver = true;
            refresh();
        }
    });
    on(poster, 'pointerleave', () => {
        pointerOver = false;
        refresh();
    });
    on(poster, 'focus', () => {
        keyboard = poster.matches(':focus-visible');
        refresh();
    });
    on(poster, 'blur', () => {
        keyboard = false;
        refresh();
    });
    on(poster, 'keydown', (event) => {
        if (event.altKey || event.metaKey || event.ctrlKey) return;
        if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
            event.preventDefault();
            keyboard = true;
            step(event.key === 'ArrowLeft' ? -1 : 1);
        }
    });
    on(poster, 'pointerdown', (event) => {
        suppressTap = false;
        if (!event.isPrimary || event.button !== 0) return;
        dragStart = { x: event.clientX, y: event.clientY };
        poster.setPointerCapture?.(event.pointerId);
        refresh();
    });
    on(poster, 'pointerup', (event) => {
        if (!dragStart || !event.isPrimary) return;
        const x = event.clientX - dragStart.x,
            y = event.clientY - dragStart.y;
        dragStart = null;
        if (Math.abs(x) > 42 && Math.abs(x) > Math.abs(y) * 1.5) {
            suppressTap = true;
            step(x < 0 ? 1 : -1);
        } else refresh();
    });
    on(poster, 'pointercancel', () => {
        dragStart = null;
        refresh();
    });
    on(poster, 'click', (event) => {
        if (suppressTap && event.detail !== 0) {
            suppressTap = false;
            return;
        }
        play(stories[order.index]);
    });
    on(toggle, 'click', () => {
        paused = !paused;
        updateToggle();
        refresh();
    });

    const viewport =
        typeof IntersectionObserver !== 'undefined'
            ? new IntersectionObserver(
                  ([entry]) => {
                      visible = entry.isIntersecting && entry.intersectionRatio >= 0.4;
                      refresh();
                  },
                  { threshold: [0, 0.4] },
              )
            : null;
    if (viewport) viewport.observe(teaser);
    else visible = true;
    const dialogs = watchDialogs(refresh);
    on(document, 'visibilitychange', refresh);
    on(window, 'pageshow', refresh);
    on(reduce, 'change', () => {
        stopTimer();
        paused = reduce.matches;
        renderStory(false);
        updateToggle();
        refresh();
    });
    updateToggle();
    renderStory(false, true);
    refresh();

    return {
        destroy() {
            visible = false;
            viewport?.disconnect();
            dialogs.disconnect();
            stopTimer();
            cancelExit();
            clock.cancel();
            cancelAnimationFrame(frame);
            motion = null;
        },
        select(story) {
            // This also synchronizes playback chosen in the full list of examples.
            teaser.hidden = true;
            keyboard = pointerOver = false;
            dragStart = null;
            order.select(stories.indexOf(story));
            renderStory(false);
            refresh();
        },
        restore(advance, focus) {
            teaser.hidden = false;
            const next = advance && !paused;
            if (next) order.step(1);
            renderStory(next);
            if (focus) poster.focus({ preventScroll: true });
            refresh();
        },
    };
}
