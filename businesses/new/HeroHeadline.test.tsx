// @vitest-environment jsdom
import { act, cleanup, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { AutomationIllustration } from './AutomationIllustration';
import { HeroHeadline } from './HeroHeadline';
import { SiteLocaleProvider } from './LocaleProvider';

let reduced = false;
let visibility = 'visible';
let changeMotion: () => void;
let intersect: (visible: boolean) => void;

beforeEach(() => {
    vi.useFakeTimers();
    reduced = false;
    visibility = 'visible';
    vi.spyOn(document, 'visibilityState', 'get').mockImplementation(() => visibility as DocumentVisibilityState);
    vi.stubGlobal('matchMedia', () => ({
        get matches() { return reduced; },
        addEventListener: (_: string, callback: () => void) => { changeMotion = callback; },
        removeEventListener: vi.fn(),
    }));
    vi.stubGlobal('IntersectionObserver', class {
        constructor(callback: (entries: { isIntersecting: boolean }[]) => void) { intersect = visible => callback([{ isIntersecting: visible }]); }
        observe() {}
        disconnect() {}
    });
});
afterEach(() => { cleanup(); vi.useRealTimers(); vi.restoreAllMocks(); vi.unstubAllGlobals(); });

describe('hero working headline', () => {
    it('keeps the underline still while activity styles change', () => {
        const { container } = render(<HeroHeadline/>);
        const ink = () => container.querySelector('[data-hero-underline]')!.getAttribute('data-ink-seed');
        const first = ink();
        act(() => vi.advanceTimersByTime(6000));
        expect(ink()).toBe(first);
        act(() => vi.advanceTimersByTime(1000));
        expect(ink()).toBe(first);
        const second = ink();
        act(() => { visibility = 'hidden'; document.dispatchEvent(new Event('visibilitychange')); });
        act(() => vi.advanceTimersByTime(20000));
        expect(ink()).toBe(second);
    });

    it('retains a static drawing with reduced motion and unique mask IDs for two headlines', () => {
        reduced = true;
        const { container } = render(<><HeroHeadline/><HeroHeadline/></>);
        const initial = Array.from(container.querySelectorAll('[data-ink-seed]')).map(el => el.getAttribute('data-ink-seed'));
        const ids = Array.from(container.querySelectorAll('mask')).map(el => el.id);
        expect(ids.length).toBeGreaterThanOrEqual(4);
        expect(new Set(ids).size).toBe(ids.length);
        act(() => vi.advanceTimersByTime(30000));
        expect(Array.from(container.querySelectorAll('[data-ink-seed]')).map(el => el.getAttribute('data-ink-seed'))).toEqual(initial);
    });

    it('moves the eyes and head toward the pointer and returns to rest on touch cancellation', () => {
        const { container } = render(<section data-landing-hero><HeroHeadline/></section>);
        const hero = container.querySelector('[data-landing-hero]')!;
        const face = hero.querySelector('[data-promptbook-robot-head] g')!;
        const eyes = face.querySelector('[data-promptbook-robot-eyes]')!;
        const foot = hero.querySelector('[data-promptbook-robot] > g > polygon')!;
        vi.spyOn(hero, 'getBoundingClientRect').mockReturnValue(new DOMRect(0, 70, 1000, 700));
        vi.spyOn(hero.querySelector('svg')!, 'getBoundingClientRect').mockReturnValue(new DOMRect(456, 118, 88, 88));
        const getPose = () => face.getAttribute('transform');
        const rest = getPose();
        const restingEyes = eyes.getAttribute('transform');
        const footPoints = foot.getAttribute('points');

        function pointer(type: string, pointerType: 'mouse' | 'touch', clientX: number) {
            act(() => {
                (type === 'pointerleave' ? document.documentElement : hero).dispatchEvent(Object.assign(new Event(type, { bubbles: true }), {
                    pointerType, pointerId: 1, isPrimary: true, clientX, clientY: 100,
                }));
                vi.advanceTimersByTime(800);
            });
        }

        function touch(type: string, clientX: number) {
            const contact = { identifier: 1, clientX, clientY: 100 };
            act(() => {
                hero.dispatchEvent(new TouchEvent(type, {
                    bubbles: true,
                    touches: type === 'touchcancel' ? [] : [contact as Touch],
                    changedTouches: [contact as Touch],
                }));
                vi.advanceTimersByTime(800);
            });
        }

        pointer('pointermove', 'mouse', 660);
        expect(getPose()).not.toBe(rest);
        expect(eyes.getAttribute('transform')).not.toBe(restingEyes);
        expect(foot.getAttribute('points')).toBe(footPoints);
        pointer('pointerleave', 'mouse', 660);
        expect(getPose()).toBe(rest);

        touch('touchstart', 340);
        const left = getPose();
        expect(left).not.toBe(rest);
        pointer('pointercancel', 'touch', 340);
        expect(getPose()).toBe(left);
        touch('touchmove', 660);
        expect(getPose()).not.toBe(left);
        touch('touchcancel', 660);
        expect(getPose()).toBe(rest);
        expect(eyes.getAttribute('transform')).toBe(restingEyes);
    });

    it('turns the automation robot through a frontal pose and exposes the correct side at each edge', () => {
        const { container } = render(<AutomationIllustration />);
        const svg = container.querySelector('[data-promptbook-robot]')!;
        vi.spyOn(svg, 'getBoundingClientRect').mockReturnValue(new DOMRect(window.innerWidth - 200, 125, 160, 160));
        const head = svg.querySelector('[data-promptbook-robot-head]')!;
        const face = head.querySelector('g')!;
        const idle = face.getAttribute('transform');
        function move(clientX: number) {
            act(() => {
                document.dispatchEvent(Object.assign(new Event('pointermove'), {
                    pointerType: 'mouse', isPrimary: true, pointerId: 1, clientX, clientY: 125 + 160 * 45.12 / 112,
                }));
                vi.advanceTimersByTime(900);
            });
            const [dx, , dy, , origin] = face.getAttribute('transform')!.slice(7, -1).split(' ').map(Number);
            const wall = head.querySelector('polygon')!.getAttribute('points')!.split(' ').map(point => Number(point.split(',')[0]));
            return { center: origin + (dx + dy) / 2, wall: Math.max(...wall) + Math.min(...wall) };
        }
        const left = move(0);
        const right = move(window.innerWidth - 1);
        expect(left.center).toBeLessThan(45);
        expect(left.wall).toBeGreaterThan(112);
        expect(right.center).toBeGreaterThan(67);
        expect(right.wall).toBeLessThan(112);
        act(() => { reduced = true; changeMotion(); });
        move(window.innerWidth - 1);
        expect(face.getAttribute('transform')).toBe(idle);
    });

    it('looks up above the hero and keeps following the pointer anywhere on the page', () => {
        const { container } = render(<><header data-testid="header"/><section data-landing-hero><HeroHeadline/></section><footer/></>);
        const hero = container.querySelector('[data-landing-hero]')!;
        const svg = hero.querySelector('svg')!;
        const face = hero.querySelector('[data-promptbook-robot-head] g')!;
        const eyes = face.querySelector('[data-promptbook-robot-eyes]')!;
        vi.spyOn(hero, 'getBoundingClientRect').mockReturnValue(new DOMRect(0, 70, 1000, 700));
        vi.spyOn(svg, 'getBoundingClientRect').mockReturnValue(new DOMRect(456, 118, 88, 88));
        const rest = face.getAttribute('transform');
        const restSlope = Number(rest!.slice(7, -1).split(' ')[1]);

        function move(target: Element, clientY: number) {
            act(() => {
                target.dispatchEvent(Object.assign(new Event('pointermove', { bubbles: true }), {
                    pointerType: 'mouse', pointerId: 1, isPrimary: true, clientX: 500, clientY,
                }));
                vi.advanceTimersByTime(1200);
            });
        }

        move(container.querySelector('header')!, 30);
        const upwardSlope = Number(face.getAttribute('transform')!.slice(7, -1).split(' ')[1]);
        // At menu height the face must visibly lift out of the default downward-looking view.
        expect(upwardSlope).toBeLessThan(2);
        expect(eyes.getAttribute('transform')).toBe('translate(0 -0.05)');

        const headY = 118 + 88 * 45.12 / 112;
        move(hero, headY - 44);
        const upwardEyes = Number(eyes.getAttribute('transform')!.slice(10, -1).split(' ')[1]);
        move(hero, headY + 44);
        const downwardEyes = Number(eyes.getAttribute('transform')!.slice(10, -1).split(' ')[1]);
        expect(Math.abs(upwardEyes)).toBeGreaterThan(downwardEyes * 1.5);
        expect(downwardEyes).toBeCloseTo(.025);

        move(hero, 350);
        const downwardSlope = Number(face.getAttribute('transform')!.slice(7, -1).split(' ')[1]);
        expect(downwardSlope).toBeGreaterThan(restSlope);
        expect(eyes.getAttribute('transform')).toBe('translate(0 0.05)');

        move(container.querySelector('footer')!, 800);
        expect(face.getAttribute('transform')).not.toBe(rest);
        expect(eyes.getAttribute('transform')).toBe('translate(0 0.05)');

        act(() => { document.documentElement.dispatchEvent(Object.assign(new Event('pointerleave'), { pointerId: 1 })); vi.advanceTimersByTime(1200); });
        expect(face.getAttribute('transform')).toBe(rest);
        reduced = true;
        move(container.querySelector('header')!, 30);
        expect(face.getAttribute('transform')).toBe(rest);
    });


    it.each(['cs', 'en'] as const)('tracks touches on header links and below the hero without cancelling native actions (%s)', locale => {
        const clicked = vi.fn();
        const { container } = render(<SiteLocaleProvider locale={locale}>
            <header><a href="#robot-menu-target" onClick={clicked}
                onTouchStart={event => event.stopPropagation()}
                onTouchMove={event => event.stopPropagation()}
                onTouchEnd={event => event.stopPropagation()}
                onTouchCancel={event => event.stopPropagation()}>Menu</a></header>
            <section data-landing-hero id="robot-menu-target"><HeroHeadline/></section><footer/>
        </SiteLocaleProvider>);
        const link = container.querySelector('a')!;
        const svg = container.querySelector('[data-promptbook-robot]')!;
        const face = svg.querySelector('[data-promptbook-robot-head] g')!;
        const eyes = face.querySelector('[data-promptbook-robot-eyes]')!;
        vi.spyOn(svg, 'getBoundingClientRect').mockReturnValue(new DOMRect(456, 118, 88, 88));
        const rest = face.getAttribute('transform');
        const first = { identifier: 1, clientX: 500, clientY: 30 } as Touch;
        const second = { identifier: 2, clientX: 20, clientY: 30 } as Touch;

        function touch(target: Element, type: string, touches: Touch[], changedTouches: Touch[]) {
            const event = new TouchEvent(type, { bubbles: true, cancelable: true, touches, changedTouches });
            act(() => {
                expect(target.dispatchEvent(event)).toBe(true);
                vi.advanceTimersByTime(1200);
            });
            expect(event.defaultPrevented).toBe(false);
        }

        touch(link, 'touchstart', [first], [first]);
        expect(face.getAttribute('transform')).not.toBe(rest);
        expect(eyes.getAttribute('transform')).toBe('translate(0 -0.05)');
        act(() => {
            link.dispatchEvent(Object.assign(new Event('pointercancel', { bubbles: true }), { pointerId: 1, pointerType: 'touch' }));
            vi.advanceTimersByTime(1200);
        });
        expect(eyes.getAttribute('transform')).toBe('translate(0 -0.05)');

        const moved = { ...first, clientY: 800 } as Touch;
        touch(link, 'touchmove', [moved], [moved]);
        expect(eyes.getAttribute('transform')).toBe('translate(0 0.05)');
        touch(link, 'touchstart', [moved, second], [second]);
        touch(link, 'touchend', [moved], [second]);
        expect(eyes.getAttribute('transform')).toBe('translate(0 0.05)');
        touch(link, 'touchcancel', [], [moved]);
        expect(face.getAttribute('transform')).toBe(rest);

        const click = new MouseEvent('click', { bubbles: true, cancelable: true });
        act(() => { expect(link.dispatchEvent(click)).toBe(true); });
        expect(clicked).toHaveBeenCalledTimes(1);
        expect(click.defaultPrevented).toBe(false);

        touch(container.querySelector('footer')!, 'touchstart', [moved], [moved]);
        expect(eyes.getAttribute('transform')).toBe('translate(0 0.05)');
        touch(container.querySelector('footer')!, 'touchend', [], [moved]);
        expect(face.getAttribute('transform')).toBe(rest);
    });

    it.each(['touch', 'pen'])('supports pointer-only %s input on a menu that stops propagation', pointerType => {
        const { container } = render(<>
            <header><a href="#robot-pointer-target"
                onPointerDown={event => event.stopPropagation()}
                onPointerMove={event => event.stopPropagation()}
                onPointerUp={event => event.stopPropagation()}>Menu</a></header>
            <section data-landing-hero id="robot-pointer-target"><HeroHeadline/></section>
        </>);
        const link = container.querySelector('a')!;
        const svg = container.querySelector('[data-promptbook-robot]')!;
        const face = svg.querySelector('[data-promptbook-robot-head] g')!;
        const eyes = face.querySelector('[data-promptbook-robot-eyes]')!;
        vi.spyOn(svg, 'getBoundingClientRect').mockReturnValue(new DOMRect(456, 118, 88, 88));
        const rest = face.getAttribute('transform');
        function pointer(type: string, clientY: number) {
            const event = Object.assign(new Event(type, { bubbles: true, cancelable: true }), {
                pointerType, pointerId: 1, isPrimary: true, clientX: 500, clientY,
            });
            act(() => { expect(link.dispatchEvent(event)).toBe(true); vi.advanceTimersByTime(1200); });
            expect(event.defaultPrevented).toBe(false);
        }
        pointer('pointerdown', 30);
        expect(eyes.getAttribute('transform')).toBe('translate(0 -0.05)');
        pointer('pointermove', 800);
        expect(eyes.getAttribute('transform')).toBe('translate(0 0.05)');
        pointer('pointerup', 800);
        expect(face.getAttribute('transform')).toBe(rest);
    });

    it.each(['cs', 'en'] as const)('gives each activity its own motion with one accessible promise (%s)', locale => {
        const words = locale === 'cs'
            ? ['pracuje', 'vyvíjí', 'účtuje', 'plánuje', 'píše', 'přepisuje', 'analyzuje', 'testuje']
            : ['works', 'codes', 'plans', 'writes', 'files', 'replies', 'analyzes', 'tests'];
        const modes = locale === 'cs'
            ? ['assemble', 'code', 'ledger', 'plan', 'handwriting', 'transcribe', 'scan', 'verify']
            : ['assemble', 'code', 'plan', 'handwriting', 'ledger', 'transcribe', 'scan', 'verify'];
        const promise = locale === 'cs' ? 'Teď pracuje pro Vás' : 'Now it works for you';
        const { container } = render(<SiteLocaleProvider locale={locale}><h1><HeroHeadline/></h1></SiteLocaleProvider>);
        const heading = screen.getByRole('heading', { name: promise });
        const slot = container.querySelector<HTMLElement>('[data-hero-word-slot]')!;
        const underline = container.querySelector('[data-hero-underline]');
        for (let index = 0; index < words.length; index++) {
            expect(slot.getAttribute('data-hero-motion')).toBe(modes[index]);
            expect(container.querySelector('[data-hero-typed]')?.textContent).toBe(words[index]);
            const drawing = container.querySelector('[data-hero-handwriting]');
            if (modes[index] === 'handwriting') {
                expect(drawing?.getAttribute('data-hero-handwriting')).toBe(words[index]);
                expect(drawing?.getAttribute('data-handwriting-source')).toBe('calligrapher-style-9');
                expect(drawing!.querySelectorAll('path').length).toBeGreaterThan(words[index].length);
            } else expect(drawing).toBeNull();
            expect(screen.getByRole('heading', { name: promise })).toBe(heading);
            expect(container.querySelector('[data-hero-underline]')).toBe(underline);
            act(() => vi.advanceTimersByTime(4850));
            expect(container.querySelector('[data-fading]')?.getAttribute('data-fading')).toBe('true');
            act(() => vi.advanceTimersByTime(150));
        }
        expect(slot.getAttribute('data-hero-motion')).toBe('assemble');
        expect(container.querySelector('[data-hero-activity]')?.getAttribute('data-hero-activity')).toBe(words[0]);
    });

    it('preserves active time while the tab or headline is hidden', () => {
        const { container } = render(<HeroHeadline/>);
        const activity = () => container.querySelector('[data-hero-activity]')?.getAttribute('data-hero-activity');
        act(() => vi.advanceTimersByTime(3000));
        act(() => { visibility = 'hidden'; document.dispatchEvent(new Event('visibilitychange')); });
        act(() => vi.advanceTimersByTime(20000));
        expect(activity()).toBe('pracuje');
        act(() => { visibility = 'visible'; document.dispatchEvent(new Event('visibilitychange')); });
        act(() => vi.advanceTimersByTime(2500));
        expect(activity()).toBe('vyvíjí');
        const pausedText = container.querySelector('[data-hero-typed]')?.textContent;
        act(() => intersect(false));
        act(() => vi.advanceTimersByTime(20000));
        expect(activity()).toBe('vyvíjí');
        expect(container.querySelector('[data-hero-typed]')?.textContent).toBe(pausedText);
        act(() => intersect(true));
        act(() => vi.advanceTimersByTime(4760));
        expect(activity()).toBe('účtuje');
    });

    it('shows a static localized promise for reduced motion, including preference changes', () => {
        reduced = true;
        const { container } = render(<SiteLocaleProvider locale="en"><h1><HeroHeadline/></h1></SiteLocaleProvider>);
        expect(screen.getByRole('heading', { name: 'Now it works for you' })).toBeTruthy();
        expect(container.querySelector('[data-hero-heading]')?.getAttribute('data-animated')).toBe('false');
        act(() => vi.advanceTimersByTime(30000));
        expect(container.querySelector('[data-hero-activity]')?.getAttribute('data-hero-activity')).toBe('works');
        act(() => { reduced = false; changeMotion(); });
        act(() => vi.advanceTimersByTime(6000));
        expect(container.querySelector('[data-hero-activity]')?.getAttribute('data-hero-activity')).toBe('codes');
        act(() => { reduced = true; changeMotion(); });
        expect(container.querySelector('[data-hero-activity]')?.getAttribute('data-hero-activity')).toBe('works');
        expect(container.querySelector('[data-hero-typed]')?.textContent).toBe('works');
        expect(container.querySelector('i')).toBeNull();
    });
});
