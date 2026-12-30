import { companion } from './scene/companion.js';
import { orbitControl } from './scene/orbit.js';
import { attention } from './scene/attention.js';
import { createStoryCursor } from './storyOrder';
import { studio } from './scene/studio.js';

// One position drives the illustration, accessible name, caption and media file.
// Only previews rotate. A film can start exclusively from an explicit click.
export function makeHeroCycle({ root, find, poster, stories, play, reduce, on, blocked, watchDialogs, locale, selected, onChatMount }) {
    const teaser = find('teaser');
    const subject=find('world');
    const scene=find('scene');
    const playline=find('playline');
    const trigger=find('chatTrigger');
    const stage=studio(subject,scene,locale);
    const benefits=find('benefits').children;
    let benefit=find('benefits').querySelector('[aria-hidden="false"]') ?? benefits[0];
    // Keep the robot in place between shots. Only fade the changing object
    // and the tool side of the stage, including the reflected image.
    const isolateLeft=(a)=>({'--hero-scene-ink': String(a)});
    const params=new URLSearchParams(location.search);
    const initialIndex=selected?stories.indexOf(selected):stories.findIndex(story=>story.film===params.get('scene'));
    const durationFor=id=>id==='09'?3320:2400;
    const fixedFrame=params.has('frame')?Math.max(0,Math.min(durationFor(params.get('scene')),Number(params.get('frame'))||0)):null;
    const title = find('clipName');
    const label = find('videoCopy');
    const duration = find('clipTime');
    const toggle = find('cycle');
    const dial = find('cycleTime');
    const readTime = 5600;
    const fadeOut = 290, fadeIn = 360;
    let reveal;
    let cursor;
    function finishEntrance(){
        cursor ??= createStoryCursor(stories.length);
        trigger.hidden=false;
        teaser.inert=teaser.hidden;
        if(teaser.hasAttribute('data-arriving')&&!reduced()&&initialIndex<0){
            for(const element of [find('playline'),toggle]){
                element.animate([{opacity:0},{opacity:1}],{duration:fadeIn,easing:'ease-out'});
            }
        }
        delete teaser.dataset.arriving;
    }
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
        paused = reduce.matches || initialIndex>=0,
        pointerOver = false;
    let keyboard = false,
        dragStart = null,
        suppressTap = false;
    const reduced = () => reduce.matches || !dial.animate;
    let lastFrame=2400;
    let frame = 0,
        motion = null;
    let settled = 2400;
    // One animation frame for the hand, eyes, neck, camera and floor.
    let inView=false, lastDraw=0;
    const canDraw=()=>!guest.busy()&&inView&&!teaser.hidden&&!document.hidden&&!blocked()&&(!reduced()||orbit.active());
    function wake(){
        if(!frame && canDraw())frame=requestAnimationFrame(runGesture);
    }
    const look=attention({stage,poster,on,wake,reduce});
    const orbit=orbitControl({on,poster,art:subject,playline,stage,reduce,wake,blocked:()=>guest.busy()||teaser.hidden||blocked(),refresh(){
        if(motion)motion.start=null;
        look.pause();
        refresh();
    }});
    const guest=companion({
        hero:root,trigger,on,stage,reduce,play,refresh,stories,locale,blocked,onChatMount,
        story:()=>cursor?stories[cursor.index]:null,
        prepare(){
            orbit.release();
            if(!cursor){
                // Fast scrolling or opening the library can interrupt the
                // original entrance before its first story has been drawn.
                finishEntrance();
                renderStory(false,true);
            }
        }
    });
    function runGesture(now) {
        frame=0;
        if(!canDraw())return;
        if(orbit.active()){
            if(orbit.busy())orbit.draw(now);
            if(orbit.busy())wake();
            return;
        }
        const leaving=deadline!==null&&!reduced()&&deadline-now<fadeOut;
        const active=motion||look.busy()||leaving;
        const interval=active?0:(stage.software?70:32);
        if(now-lastDraw>=interval){
            lastDraw=now;
            if(motion){
                motion.start ??= now-lastFrame;
                lastFrame=Math.min(settled,now-motion.start);
                // Start after the first complete frame of the new model.
                // Compiling its shaders must not consume the crossfade.
                if(reveal){
                    reveal.currentTime=Math.min(fadeIn,lastFrame);
                    if(lastFrame>=fadeIn)reveal=null;
                }
                if(!cursor && lastFrame>=0){
                    finishEntrance();
                    renderStory();
                    look.resample();
                    refresh();
                    return;
                }
                if(lastFrame>=settled)motion=null;
            }
            // Collect the pointer while jumping, but let the gaze ease
            // towards it only once the character has actually landed.
            const pose=cursor?look.update(now,!paused):{blink:1,yaw:0,pitch:0,drift:0,rays:999};
            // Return to the same neutral stance on every automatic change.
            const weight=leaving?Math.min(1,Math.max(0,(deadline-now)/fadeOut)):1;
            pose.engagement=weight*weight*(3-2*weight);
            stage.expression(pose,lastFrame);
        }
        if(!paused||motion||look.busy())wake();
    }
    function gesture(animate) {
        cancelAnimationFrame(frame);
        frame = 0;
        motion = animate ? { start: null } : null;
        lastFrame=animate ? 0 : settled;
        stage.seek(lastFrame);
    }

    // The heading, introduction and links belong to the server-rendered
    // left column. Only the matching example under the drawing changes.
    function updatePreview(story) {
        title.textContent = story.title;
        duration.textContent = story.duration;
        poster.dataset.film = story.film;
        poster.setAttribute('aria-label', story.label);
        benefit.setAttribute('aria-hidden', 'true');
        benefit = benefits[cursor.index];
        benefit.setAttribute('aria-hidden', 'false');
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
        for (const element of [subject, label, benefit]) {
            for (const animation of element.getAnimations?.() ?? []) animation.cancel();
        }
        reveal=null;
        const story = stories[cursor.index];
        settled=durationFor(story.film);
        stage.select(story.film);
        stopTimer();
        remaining = readTime;
        clock.currentTime = 0;
        const animate = transition && !reduced();
        updatePreview(story);
        gesture(interact && !reduced() && !teaser.hidden);
        if (!animate) return;
        // Keep the play target fixed while the next illustration settles onto the floor.
        if(motion){
            reveal=subject.animate([isolateLeft(0),isolateLeft(1)],{
                duration:fadeIn,easing:'cubic-bezier(.22,.61,.36,1)'
            });
            reveal.pause();
            reveal.currentTime=0;
        }
        benefit.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 280, easing: 'ease-out' });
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
            !!cursor && visible && !guest.busy() && !guest.isOpen() &&
            !teaser.hidden &&
            !paused &&
            !pointerOver &&
            !dragStart &&
            !orbit.active() &&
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
        if (canDraw())wake();
        else {
            cancelAnimationFrame(frame);frame=0;
            if(motion)motion.start=null;
            look.pause();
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
                const timing = { duration: fadeOut, fill: 'forwards', easing: 'ease-in' };
                exiting.push(
                    label.animate([{ opacity: 1 }, { opacity: 0 }], timing),
                    benefit.animate([{ opacity: 1 }, { opacity: 0 }], timing),
                    subject.animate([isolateLeft(1),isolateLeft(0)],timing),
                );
            }, remaining - fadeOut);
        advanceTimer = setTimeout(() => {
            if (allowProgress()) step(1);
            else stopTimer();
        }, remaining);
    }
    function step(direction) {
        orbit.release();
        cursor.step(direction);
        renderStory();
        refresh();
    }

    on(find('playline'), 'pointerenter', (event) => {
        if (event.pointerType === 'mouse' || event.pointerType === 'pen') {
            pointerOver = true;
            refresh();
        }
    });
    on(find('playline'), 'pointerleave', () => {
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
    let picked=false;
    const overRobot=e=>!playline.contains(e.target)&&stage.hitRobot(e.clientX,e.clientY);
    on(poster,'pointermove',event=>{
        if(event.pointerType==='touch'||orbit.active())return;
        poster.toggleAttribute('data-on-robot',overRobot(event));
    });
    on(poster,'pointerleave',()=>poster.removeAttribute('data-on-robot'));
    on(poster, 'pointerdown', (event) => {
        suppressTap = false;
        // Pick at press time so a gaze change before release can't make
        // a tap on the edge of the head start a movie instead.
        picked=event.isPrimary && event.button===0 && overRobot(event);
        // Touch swipes still navigate stories. Mouse and pen orbit instead.
        if (event.pointerType!=='touch'||!event.isPrimary||event.button!==0) return;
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
        if(event.detail && picked){
            picked=false;
            guest.openChat();
            return;
        }
        play(stories[cursor.index]);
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
                      inView = entry.isIntersecting;
                      visible = entry.isIntersecting && entry.intersectionRatio >= 0.4;
                      refresh();
                  },
                  { threshold: [0, 0.4] },
              )
            : null;
    if (viewport) viewport.observe(teaser);
    else visible = inView = true;
    const dialogs = watchDialogs(refresh);
    on(document, 'visibilitychange', refresh);
    on(window, 'pageshow', refresh);
    on(reduce, 'change', () => {
        stopTimer();
        paused = reduce.matches;
        finishEntrance();
        stage.expression(look.reset(),settled);
        renderStory(false);
        updateToggle();
        refresh();
    });
    function layout() {
        if(teaser.hidden) return;
        stage.resize();
        guest.check();
        look.resample();
    }
    const resize=typeof ResizeObserver==='undefined'?null:new ResizeObserver(layout);
    resize?.observe(subject); resize?.observe(scene);
    on(window,'resize',layout);
    updateToggle();
    teaser.dataset.ready='';
    // Keep phones (including landscape) on the first story from frame zero.
    // Only the opening jump depends on the layout, never the trip to chat.
    const desktop = window.matchMedia('(min-width: 801px) and (hover: hover)').matches;
    if(desktop && initialIndex<0 && !reduced()){
        teaser.inert=true;
        teaser.dataset.arriving='';
        // Reveal the server-selected story once the robot lands.
        lastFrame=-1030;
        motion={start:null};
        stage.seek(lastFrame);
    }else{
        finishEntrance();
        if(initialIndex>=0)cursor.select(initialIndex);
        renderStory(false,initialIndex<0 || fixedFrame===null);
        if(initialIndex>=0&&fixedFrame!==null){lastFrame=fixedFrame;stage.seek(lastFrame);}
    }
    guest.check();
    refresh();

    return {
        destroy() {
            guest.destroy();
            trigger.hidden=true;
            teaser.inert=false;
            delete teaser.dataset.ready;
            delete teaser.dataset.arriving;
            delete poster.dataset.onRobot;
            stage.destroy();
            visible = false;
            viewport?.disconnect();
            resize?.disconnect();
            dialogs.disconnect();
            stopTimer();
            cancelExit();
            clock.cancel();
            cancelAnimationFrame(frame);
            motion = null;
        },
        select(story) {
            // This also synchronizes playback chosen in the full list of examples.
            orbit.release();
            guest.video(true);
            teaser.hidden = true;
            keyboard = pointerOver = false;
            dragStart = null;
            finishEntrance();
            cursor.select(stories.indexOf(story));
            // Keep the original geometry alive until the robot has let go.
            // The new prop is built when the player closes.
            updatePreview(story);
            refresh();
        },
        restore(advance, focus) {
            teaser.hidden = false;
            const next = advance && !paused;
            if (next) cursor.step(1);
            renderStory(next,true);
            // The hidden teaser retained its responsive size, but the renderer
            // was paused. Refresh its geometry before returning the robot.
            layout();
            guest.video(false);
            if (focus) poster.focus({ preventScroll: true });
            refresh();
        },
    };
}

