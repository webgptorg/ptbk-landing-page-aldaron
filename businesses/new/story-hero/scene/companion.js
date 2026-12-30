import s from './companion.module.css';
import { T, v, sat, arc } from './kit.js';
import { right, up, faceRotation } from './space.js';
import { raster } from './raster.js';
import { flightPath, leaveHero } from './flightPath.js';
import { chatPanel } from './chatPanel.js';

// Keep the portal outside the clipped hero. The foreground canvas projects
// the actual armature, not a saved picture of the last frame. Using the
// existing triangle pass also avoids holding a second WebGL context open.
export function companion({
    hero,
    trigger,
    on,
    stage,
    reduce,
    story,
    play,
    prepare,
    refresh,
    stories,
    locale,
    blocked,
    onChatMount,
}) {
    const showLabel = locale === 'en' ? 'Open chat with Promptbook' : 'Otevřít chat s Promptbookem';
    const hideLabel = locale === 'en' ? 'Close chat with Promptbook' : 'Zavřít chat s Promptbookem';
    const host = document.createElement('div'),
        button = document.createElement('button');
    host.className = s.companion;
    host.dataset.heroCompanion = '';
    host.dataset.state = 'home';
    host.hidden = true;
    button.className = s.toggle;
    button.type = 'button';
    button.disabled = true;
    button.setAttribute('aria-label', showLabel);
    const canvas = document.createElement('canvas');
    canvas.className = s.avatar;
    canvas.setAttribute('aria-hidden', 'true');
    const floor = document.createElement('canvas');
    floor.className = s.floor;
    floor.setAttribute('aria-hidden', 'true');
    host.append(button, floor, canvas);
    hero.closest('main').parentElement.append(host);
    const clearDock = watchClearance(host, on);
    const pass = raster(canvas),
        ground = raster(floor);
    const camera = new T.OrthographicCamera(-240, 240, 240, -240, 1, 4000);
    const centre = v(0, 164, 0),
        portrait = up.clone().multiplyScalar(189).addScaledVector(right, -9);
    const forward = v();
    let open = false,
        playing = false,
        scrolled = false,
        active = false,
        destination = false;
    let progress = 0,
        source,
        frame = 0,
        last = 0,
        blinkTimer = 0,
        blinkStart = -Infinity;
    let x = 0,
        y = 0,
        lookX = 0,
        lookY = 0,
        pointer;
    const chat = chatPanel({ host, button, on, story, close, locale, blocked, onChatMount });
    // Opening the conversation and changing where its avatar lives are
    // independent. Neither crossing the hero boundary nor an interrupted
    // flight should replace the question, scroll offset or focused reply.
    function close(focus = false) {
        if (!open) return;
        open = false;
        chat.hide();
        host.hidden = !active;
        trigger.setAttribute('aria-expanded', 'false');
        button.setAttribute('aria-label', showLabel);
        if (focus) (button.disabled ? trigger : button).focus({ preventScroll: true });
        refresh();
    }
    function openChat() {
        if (open || blocked()) return;
        open = true;
        host.hidden = false;
        clearDock.measure();
        trigger.setAttribute('aria-expanded', 'true');
        button.setAttribute('aria-label', hideLabel);
        chat.show();
        refresh();
    }
    on(trigger, 'click', openChat);
    on(button, 'click', () => (open ? close(true) : openChat()));
    function wake() {
        if (active && !frame && !document.hidden) frame = requestAnimationFrame(tick);
    }
    function blink() {
        blinkTimer = 0;
        blinkStart = performance.now();
        wake();
    }
    function draw(now) {
        const box = host.getBoundingClientRect();
        const target = { x: box.left + box.width / 2, y: box.top + box.height / 2, diameter: box.width };
        const path = flightPath(progress, source, target, { width: innerWidth, height: innerHeight });
        const docked = progress === 1;
        const wide = progress < 0.15;
        // Allow for a fully outstretched hand on takeoff. Once docked only
        // the head and shoulders need to be sampled, and only on demand.
        const span = wide ? 920 : docked ? 320 : 480;
        const resolution = wide ? 1060 : docked ? 242 : 710;
        const height = wide ? 510 : span;
        pass.size(resolution, Math.round((resolution * height) / span));
        camera.left = -span / 2;
        camera.right = span / 2;
        camera.top = height / 2;
        camera.bottom = -height / 2;
        camera.quaternion.copy(source.rotation).slerp(faceRotation, path.turn);
        forward.set(0, 0, 1).applyQuaternion(camera.quaternion);
        camera.position.copy(centre).lerp(portrait, path.focus).addScaledVector(forward, 1400);
        camera.updateProjectionMatrix();
        const blinkAmount = reduce.matches ? 0 : arc(now - blinkStart, 0, 162);
        // The feet use a genuine reflected view on the ground through both
        // steps. Only the free-flight phase receives an ambient shadow.
        if (path.contact) ground.size(span, height);
        stage.portrait(pass, camera, progress, 1 - 0.94 * blinkAmount, x, y, path.contact ? ground : null);

        const scale = path.scale;
        const w = span * scale,
            h = height * scale;
        canvas.style.width = w + 'px';
        canvas.style.height = h + 'px';
        const tx = path.x - target.x - w / 2,
            ty = path.y - target.y - h / 2;
        canvas.style.transform = 'translate3d(' + tx + 'px,' + ty + 'px,0)';
        floor.style.opacity = path.contact;
        if (path.contact) {
            floor.style.width = canvas.style.width;
            floor.style.height = canvas.style.height;
            floor.style.transform = canvas.style.transform;
        }
        const shadow = path.shadow;
        canvas.style.filter = shadow > 0.02 ? 'drop-shadow(0 10px 12px rgb(18 52 96 / ' + 0.16 * shadow + '))' : 'none';
        const radius = (1 - path.clip) * h * 0.72 + path.clip * box.width * 0.485;
        // Let the top of the cube rise above the speech bubble. Only
        // the shoulders tuck behind its circular lower edge.
        const inset = Math.max(0, h / 2 - radius);
        canvas.style.clipPath = inset
            ? 'inset(0 ' + inset + 'px ' + inset + 'px round 0 0 ' + radius + 'px ' + radius + 'px)'
            : 'none';
        button.style.opacity = path.dock;
        button.style.transform = 'scale(' + (0.34 + 0.66 * path.dock) * path.snap + ')';
        button.disabled = !docked || !destination;
        host.dataset.state = docked ? 'chat' : destination ? 'outbound' : 'returning';
    }
    function tick(now) {
        frame = 0;
        if (!active || document.hidden) return;
        const dt = last ? Math.max(0, Math.min(70, now - last)) : 16;
        last = now;
        const end = destination ? 1 : 0,
            previous = progress;
        progress = reduce.matches ? end : sat(progress + ((destination ? 1 : -1) * dt) / 1390);
        if (!destination) {
            // The landing spot keeps moving on the return scroll. Match
            // the exact projection before handing the rig back to the hero.
            const landing = stage.origin();
            const blend = Math.max(1 - Math.exp(-dt / 65), 1 - (progress / (previous || 1)) ** 2);
            if (landing.scale > 0) {
                for (const key of ['x', 'y', 'scale']) source[key] += (landing[key] - source[key]) * blend;
                source.rotation.slerp(landing.rotation, blend);
            }
        }
        if (!progress && !destination) {
            active = false;
            host.hidden = !open;
            host.dataset.state = 'home';
            last = 0;
            trigger.disabled = false;
            stage.detach(false);
            refresh();
            return;
        }
        const follow = reduce.matches ? 1 : 1 - Math.exp(-dt / 67);
        x += (lookX - x) * follow;
        y += (lookY - y) * follow;
        draw(now);
        if (
            progress !== end ||
            (!reduce.matches && (now - blinkStart < 175 || Math.abs(x - lookX) + Math.abs(y - lookY) > 0.012))
        )
            wake();
        else {
            last = 0;
            if (!blinkTimer && !reduce.matches) blinkTimer = setTimeout(blink, 4200);
        }
    }
    function change(next) {
        if (next === destination) return;
        destination = next;
        clearTimeout(blinkTimer);
        blinkTimer = 0;
        if (next && !active) {
            prepare();
            source = stage.origin();
            // A single fast wheel event can cross the whole hero between
            // paints. Enter at the visible edge in that case.
            source.y = Math.max(source.y, 201 * source.scale + 6, Math.min(240 * source.scale, innerHeight * 0.37));
            host.hidden = false;
            active = true;
            trigger.disabled = true;
            clearDock.measure();
            aim();
            stage.detach(true);
            refresh();
        }
        if (!next) button.disabled = true;
        last = performance.now();
        if (reduce.matches) {
            cancelAnimationFrame(frame);
            tick(last);
        } else {
            if (!document.hidden) draw(last);
            wake();
        }
    }
    function check() {
        if (playing) return;
        const origin = stage.origin();
        if (!origin.scale) return;
        const region = hero.getBoundingClientRect();
        scrolled = leaveHero(
            scrolled,
            region.bottom,
            origin.y,
            Math.min(innerHeight, region.height + 90),
            origin.scale,
            scrollY,
        );
        change(scrolled);
    }
    function resize() {
        check();
        aim();
        wake();
    }
    on(window, 'scroll', check, { passive: true });
    on(window, 'resize', resize);
    on(window, 'pageshow', resize);
    on(window.visualViewport, 'resize', resize);
    on(document, 'visibilitychange', () => {
        if (document.hidden) {
            cancelAnimationFrame(frame);
            frame = 0;
            last = 0;
        } else resize();
    });
    on(reduce, 'change', () => {
        pointer = null;
        x = y = lookX = lookY = 0;
        clearTimeout(blinkTimer);
        blinkTimer = 0;
        resize();
    });
    function aim() {
        if (!active) return;
        const box = host.getBoundingClientRect();
        const dx = pointer ? pointer.x - box.left - box.width / 2 : 0;
        const dy = pointer ? pointer.y - box.top - box.height / 2 : 0;
        // The corner has little room to the right and below. A softened
        // direction vector keeps those short motions expressive, and
        // preserves angle changes across the rest of a large display.
        const length = Math.hypot(dx, dy, box.width * 0.34);
        lookX = dx / length;
        lookY = dy / length;
    }
    on(
        document,
        'pointermove',
        (event) => {
            if (event.pointerType === 'touch' || reduce.matches) return;
            pointer = { x: event.clientX, y: event.clientY };
            if (active) {
                aim();
                wake();
            }
        },
        { passive: true },
    );
    on(document.documentElement, 'pointerleave', () => {
        pointer = null;
        lookX = lookY = 0;
        wake();
    });
    return {
        busy: () => active,
        isOpen: () => open,
        openChat,
        check,
        video(value) {
            playing = value;
            if (value) {
                close();
                change(true);
            } else check();
        },
        destroy() {
            clearTimeout(blinkTimer);
            cancelAnimationFrame(frame);
            clearDock.destroy();
            trigger.disabled = false;
            trigger.setAttribute('aria-expanded', 'false');
            chat.destroy();
            host.remove();
            pass.dispose();
            ground.dispose();
        },
    };
}

// A playing article can follow a visitor onto the homepage. Keep the same
// clearance as the cookie launcher without moving the player or the cookies.
function watchClearance(host, on) {
    const selector = '[data-article-player], [data-fixed-bottom-control]';
    let controls = [];
    function measure() {
        if (host.hidden) return;
        const bounds = host.getBoundingClientRect();
        let bottom = 0;
        for (const control of controls) {
            const rect = control.getBoundingClientRect();
            if (
                rect.width > 0 &&
                rect.height > 0 &&
                rect.left < bounds.right &&
                rect.right > bounds.left &&
                getComputedStyle(control).visibility !== 'hidden'
            ) {
                bottom = Math.max(bottom, window.innerHeight - rect.top);
            }
        }
        host.style.setProperty('--clearance', Math.ceil(bottom) + 'px');
    }
    const sizes = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(measure);
    function scan() {
        sizes?.disconnect();
        controls = document.querySelectorAll(selector);
        for (const control of controls) sizes?.observe(control);
        measure();
    }
    const includesControl = (node) =>
        node instanceof Element && (node.matches(selector) || node.querySelector(selector));
    const changes = new MutationObserver((records) => {
        if (records.some((r) => [...r.addedNodes, ...r.removedNodes].some(includesControl))) scan();
    });
    scan();
    on(window, 'resize', measure);
    changes.observe(document.body, { childList: true, subtree: true });
    return {
        measure,
        destroy() {
            changes.disconnect();
            sizes?.disconnect();
        },
    };
}
