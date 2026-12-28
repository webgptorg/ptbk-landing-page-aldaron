import { reportTarget } from './heroObjects';
import { makeTools } from './tools';

// Stage space is the same 560 × 390 drawing used by the subject and mascot.
// The origin of each tool is the palm. Its tip points along the negative x axis.
// Coordinates below are contact points on the actual illustrations, in that space.
export const heroActions = {
    //        tool           first contact       end of stroke     gaze
    13: ['scanner', [232, 227, 24], [231, 244, 16], 0],
    '01': ['glass', [184, 166, 35], [157, 137, 40], 0.022],
    '02': ['handset', [288, 148, 91], [291, 150, 86], 0.062],
    '05': ['pointer', [217, 164, 29], [206, 151, 27], 0.034],
    10: ['opener', [161, 256, 1], [207, 205, 12], 0.015],
    '09': ['calculator', [236, 181, 77], [253, 184, 85], 0.023],
    '08': ['wrench', [211, 230, 18], [211, 230, -32], 0.019],
    11: ['compass', [211, 248, 60], [236, 243, 79], 0.065],
    17: ['tape', [263, 162, 68], [263, 162, 68], 0.02],
    15: ['screwdriver', [218, 302, -37], [218, 302, -25], 0.066],
    '03': ['marker', [159, 231, 15], [235, 203, 28], 0.042],
    12: ['stamp', [186, 249, 21], [216, 224, 31], 0.028],
    '04': ['binoculars', [337, 145, 106], [355, 153, 114], 0.022],
    14: ['pen', [116, 310, 6], [202, 282, 14], 0.03],
    16: ['key', [226, 268, 12], [226, 268, -20], 0.046],
    '06': ['usb', [246, 223, 13], [224, 223, 13], 0.04],
    '07': ['microphone', [243, 179, 73], [233, 174, 68], 0.015],
};

export function makeHeroGestures(subject, setGaze) {
    const svg = subject.ownerSVGElement;
    const robot = svg.querySelector('#mascot');
    // Keep the original static pose in the HTML for the first paint. The hand
    // needs to pass in front of the subject, but behind the head and torso.
    robot.before(subject);
    robot.querySelectorAll('[data-still-arm]').forEach((part) => part.setAttribute('display', 'none'));

    const ink = '#17386C',
        steel = '#5583BC',
        ice = '#E5F0FF',
        gold = '#FF9A32';
    const face = (d, fill, stroke = ink, width = 1.8) =>
        `<path d="${d}" fill="${fill}" stroke="${stroke}" stroke-width="${width}"/>`;
    const line = (d, stroke = ink, width = 2) => face(d, 'none', stroke, width);
    const circle = (x, y, r, fill, stroke = ink, sw = 1.8, alpha = 1) =>
        `<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}" fill-opacity="${alpha}" stroke="${stroke}" stroke-width="${sw}"/>`;

    const tools = makeTools({ face, line, circle, ink, steel, ice, gold });

    const link = (name) => `<g data-link="${name}">
      <polygon fill="#B5D1F2"/><polygon fill="#537DB5"/>
    </g>`;
    const tapeMarks = Array.from({ length: 18 }, (_, i) => `M${-4 - i * 8} -5v${i % 4 === 0 ? 7 : 4}`).join(' ');
    robot.insertAdjacentHTML(
        'beforebegin',
        `
    <defs>
      <clipPath id="loupe" clipPathUnits="userSpaceOnUse"><circle r="22.5"/></clipPath>
      <clipPath id="ruler-window"><rect y="-8" height="16"/></clipPath>
    </defs>
    <g id="working-arm" stroke-linecap="round" stroke-linejoin="round" stroke="${ink}" stroke-width="1.8">
      <g id="zoom-lens" clip-path="url(#loupe)" stroke="none"><use href="#subject"/></g>
      <g id="beam" stroke="none">
        <path fill="#FF6A20" fill-opacity=".28"/>
        <path fill="none" stroke="#FFF4CC" stroke-width="1.7"/>
        <path stroke="#F7551D" stroke-width="4.3"/>
        <path stroke="#FFF6C2" stroke-width="1.4"/>
      </g>
      <g id="measure" transform="translate(263 162) rotate(-27.2)">
        <g clip-path="url(#ruler-window)">
          <rect x="-154" y="-6" width="157" height="12" fill="#FFD167"/>
          ${line(tapeMarks, ink, 1.3)}
        </g>
        <path d="M0 -7V9H5V-7Z" fill="${steel}"/>
      </g>
      <g id="laser" stroke="#E95728">
        <path stroke-width="2.4"/>${circle(0, 0, 6, '#FFE5A9', '#F45631', 2.4)}
      </g>
      <g id="signal" fill="none" stroke="#F68B24" stroke-width="4">
        <path d="M0 -9Q8 0 0 9"/><path d="M9 -16Q23 0 9 16"/>
      </g>
      <g id="touch" fill="none" stroke="#F59232" stroke-width="3.4"><circle/></g>
      ${link('upper')}
      <g id="forearm" stroke="${ink}" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.8">
      <g id="elbow">${circle(0, 0, 14, '#B3CFF0')}${circle(0, 0, 8, steel)}${circle(0, 0, 3, ice)}</g>
      ${link('lower')}
      <g id="grip">
        ${face('M-12 -13 2 -20 17 -13 17 10 2 19 -12 12Z', '#86A9D6')}
        <g id="implement">${Object.entries(tools)
            .map(([name, tool]) => `<g data-tool="${name}" display="none">${tool.shape}</g>`)
            .join('')}</g>
        ${face('M-13 -7 -5 -12 9 -5 1 0Z', ice)}
        ${face('M-13 -7 1 0V19L-13 12Z', '#C9DEFA')}
        ${face('M1 0 9 -5V14L1 19Z', steel)}
        ${line('M-12 3 1 10 8 6', ink, 1.5)}
      </g>
      </g>
    </g>`,
    );
    const el = (selector) => svg.querySelector(selector);
    const rig = el('#working-arm'),
        forearm = el('#forearm');
    const laser = el('#laser'),
        signal = el('#signal'),
        needle = el('[data-needle]');
    const upper = el('[data-link="upper"]'),
        lower = el('[data-link="lower"]');
    const elbow = el('#elbow'),
        grip = el('#grip'),
        implement = el('#implement');
    const beam = el('#beam'),
        touch = el('#touch circle'),
        lens = el('#zoom-lens'),
        aperture = el('#loupe circle');
    const tape = el('#measure'),
        windowRect = el('#ruler-window rect');
    const move = (item, value) => item.setAttribute('transform', value);
    const translate = (item, x, y) => move(item, `translate(${x} ${y})`);
    const scaleAt = (item, x, y, k) => move(item, `translate(${x} ${y}) scale(${k}) translate(${-x} ${-y})`);
    const show = (item, visible) => item.setAttribute('display', visible ? 'inline' : 'none');
    const opacity = (item, value) => item.setAttribute('opacity', value);
    const mix = (a, b, t) => a + (b - a) * t;
    const progress = (ms, from, to) => Math.min(1, Math.max(0, (ms - from) / (to - from)));
    const ease = (ms, from, to) => {
        const t = progress(ms, from, to);
        return t * t * (3 - 2 * t);
    };
    const arc = (ms, from, to) => Math.sin(Math.PI * progress(ms, from, to)) ** 2;

    // Project two rigid, bevelled sections, joined at a pinned elbow. The wrist
    // rotates independently, keeping the tool registered to its target.
    function linkTo(g, x, y, xx, yy, r) {
        const l = Math.hypot(xx - x, yy - y) || 1;
        const dx = ((y - yy) * r) / l,
            dy = ((xx - x) * r) / l;
        const a = [x - dx, y - dy],
            b = [xx - dx, yy - dy];
        g.children[0].setAttribute('points', [[a[0] - 7, a[1] - 5], [b[0] - 7, b[1] - 5], b, a].join(' '));
        g.children[1].setAttribute('points', [a, b, [xx + dx, yy + dy], [x + dx, y + dy]].join(' '));
    }
    function arm(x, y, lift) {
        const shoulderX = 365,
            shoulderY = 218;
        // Swing the elbow out when lifting a tool in front of the face.
        const midX = mix(mix(x, shoulderX, 0.54), 291, lift);
        const midY = mix((y + shoulderY) / 2 + Math.min(28, Math.max(8, 41 - (shoulderX - x) * 0.19)), 252, lift);
        linkTo(upper, midX, midY, shoulderX, shoulderY, 12);
        translate(elbow, midX, midY);
        linkTo(lower, x + 3, y, midX, midY, 10.5);
        translate(grip, x, y);
    }

    function magnify(x, y, k) {
        // Re-project the real illustration through a clipped copy. This keeps the
        // moving receipt registered with the lens.
        aperture.setAttribute('cx', x);
        aperture.setAttribute('cy', y);
        move(lens.firstElementChild, `translate(${x} ${y}) scale(${k}) translate(${-x} ${-y})`);
    }
    function scan(x, y, stroke, brightness) {
        const [x0, y0, x1, y1] = [68, 249 + stroke * 13, 119, 278 + stroke * 13];
        const path = `M${x0} ${y0} L${x1} ${y1}`;
        beam.children[0].setAttribute('d', `${path} L${x} ${y}Z`);
        beam.children[1].setAttribute('d', `M${x} ${y} L${(x0 + x1) / 2} ${(y0 + y1) / 2}`);
        beam.children[2].setAttribute('d', path);
        beam.children[3].setAttribute('d', path);
        opacity(beam, brightness);
    }
    function measure(length) {
        windowRect.setAttribute('x', -length);
        windowRect.setAttribute('width', length);
        translate(tape.lastElementChild, -length, 0);
    }
    function tap(x, y, ms) {
        const t = progress(ms, 894, 1330);
        touch.setAttribute('cx', x);
        touch.setAttribute('cy', y);
        touch.setAttribute('r', 5 + t * 23);
        opacity(touch, t === 0 ? 0 : 1 - t);
    }

    let selected,
        parts,
        oldTool,
        gazeStart = 0,
        pitch = 0;
    function prepare(id, drawing) {
        const tool = heroActions[id][0];
        // When the hand rises above the shoulder it passes in front of the face.
        if (['handset', 'binoculars', 'pointer'].includes(tool)) robot.after(forearm);
        else rig.append(forearm);
        gazeStart = pitch;
        if (oldTool) show(oldTool, false);
        oldTool = el(`[data-tool="${tool}"]`);
        show(oldTool, true);
        parts = {};
        for (const part of drawing.querySelectorAll('[data-part]')) parts[part.dataset.part] = part;
        parts.items = drawing.querySelectorAll('[data-part="item"] path');
        selected = id;
    }

    function respond(id, ms, stroke) {
        switch (id) {
            case '01':
                translate(parts.receipt, 0, -22 * (ease(ms, 630, 1260) - ease(ms, 1690, 2230)));
                break;
            case '02':
                Array.from(parts.wave.children).forEach((bar, i) => {
                    const t = ms - i * 32;
                    const k = 1 + 1.12 * arc(t, 670, 1080) + 0.65 * arc(t, 1010, 1480);
                    move(bar, `translate(0 122) scale(1 ${k}) translate(0 -122)`);
                });
                break;
            case '05':
                Array.from(parts.bars.children).forEach((bar, i) => {
                    const k =
                        0.48 +
                        0.52 * ease(ms, 480 + 110 * i, 960 + 110 * i) +
                        0.1 * arc(ms, 880 + 110 * i, 1260 + 110 * i);
                    move(bar, `translate(0 120) scale(1 ${k}) translate(0 -120)`);
                });
                break;
            case '10':
                translate(parts.letter, 0, -27 * (ease(ms, 1110, 1580) - ease(ms, 1840, 2340)));
                scaleAt(parts.mail, 164, 4, 1 + 0.17 * arc(ms, 1270, 1840));
                break;
            case '09':
                scaleAt(parts.warning, 130, 155, 1 + 0.32 * arc(ms, 920, 1400) + 0.16 * arc(ms, 1390, 1870));
                break;
            case '08':
                move(parts.bolt, `rotate(${-50 * stroke} 211 230)`);
                translate(parts.forks, 0, -43 * (ease(ms, 1400, 1880) - ease(ms, 2000, 2390)));
                break;
            case '11':
                move(needle, `rotate(${-62 + 124 * ease(ms, 550, 1210) - 86 * ease(ms, 1130, 1620)} 0 -44)`);
                translate(parts.pin, 0, -24 * arc(ms, 1340, 1980) - 5 * arc(ms, 1980, 2220));
                break;
            case '15': {
                const on = ease(ms, 903, 1210);
                opacity(parts.light, on);
                opacity(parts.bulb, 0.12 + 0.88 * on);
                move(parts.switch, `rotate(${90 * stroke} 218 302)`);
                break;
            }
            case '03':
                move(parts.highlight, `translate(-2 0) scale(${stroke} 1) translate(2 0)`);
                break;
            case '12': {
                const tick = parts.day.firstElementChild;
                scaleAt(parts.day, 120, 126, 1 + 0.18 * arc(ms, 1190, 1550));
                tick.setAttribute('stroke-dasharray', '26');
                tick.setAttribute('stroke-dashoffset', 26 * (1 - ease(ms, 900, 1170)));
                break;
            }
            case '14':
                move(parts.underline, `translate(39 0) scale(${stroke} 1) translate(-39 0)`);
                parts.items.forEach((tick, i) => {
                    tick.setAttribute('stroke-dasharray', '26');
                    tick.setAttribute('stroke-dashoffset', 26 * (1 - ease(ms, 690 + i * 255, 990 + i * 255)));
                });
                break;
            case '16':
                scaleAt(parts.pass, 163, 121, 0.58 + 0.42 * ease(ms, 1380, 1750) + 0.18 * arc(ms, 1590, 1990));
                opacity(parts.pass, ease(ms, 1380, 1620));
                break;
            case '06':
                translate(parts.download, 0, -13 * arc(ms, 940, 1450) + 3 * arc(ms, 1420, 1720));
                break;
            case '07':
                move(parts.clapper, `rotate(${-16 + 16 * (ease(ms, 865, 1050) - ease(ms, 1290, 1720))} 9 -10)`);
                scaleAt(parts.captions, 101, 83, 1 + 0.08 * arc(ms, 1020, 1520));
                break;
        }
    }

    // A single, seekable timeline: anticipation, reach, contact, return to rest.
    // Neither switching rapidly nor selecting a film from the list leaves an old
    // animation running. With reduced motion we render the settled frame directly.
    function draw(id, drawing, ms) {
        if (selected !== id) prepare(id, drawing);
        const [name, from, to, gaze] = heroActions[id],
            tool = tools[name];
        const reach = ease(ms, 220, 900) - ease(ms, name === 'tape' ? 1870 : 1670, 2380);
        const stroke = id === '12' ? ease(ms, 1020, 1300) : ease(ms, 900, 1610);
        const tilt = mix(from[2], to[2], stroke);
        const angle = mix(tool.rest, tilt, reach) + 7 * arc(ms, 55, 520);
        let x = mix(from[0], to[0], stroke),
            y = mix(from[1], to[1], stroke);
        if (id === '11') y += 6 * arc(stroke, 0, 0.92);
        const rad = (tilt * Math.PI) / 180;
        const px = mix(tool.restX ?? 292, x + tool.length * Math.cos(rad), reach);
        const py = mix(260, y + tool.length * Math.sin(rad), reach) - 13 * Math.sin(reach * Math.PI);
        const size = mix(tool.scale ?? (name === 'glass' ? 0.67 : 0.79), 1, reach);
        arm(px, py, forearm.parentNode === rig ? 0 : reach);
        move(implement, `rotate(${angle}) scale(${size})`);
        const focus = Math.max(-0.075, Math.min(0.075, (215 - y) * 0.00085));
        pitch =
            mix(gazeStart, gaze, ease(ms, 0, 520)) +
            focus * reach -
            0.055 * arc(ms, 0, 490) -
            0.014 * arc(ms, 1630, 2210);
        setGaze(pitch, reach);

        show(lens, name === 'glass' && reach > 0.25);
        show(beam, name === 'scanner' && ms > 850 && ms < 1700);
        show(tape, name === 'tape' && ms > 900 && ms < 1870);
        show(touch, ['12', '15', '06'].includes(id));
        show(laser, id === '05' && ms > 790 && ms < 1700);
        if (id === '05') {
            // Point at the final dot on the chart in the laptop's screen plane.
            const { x: tx, y: ty } = reportTarget;
            const a = (angle * Math.PI) / 180;
            laser.firstElementChild.setAttribute(
                'd',
                `M${px - tool.length * size * Math.cos(a)} ${py - tool.length * size * Math.sin(a)}L${tx} ${ty}`,
            );
            translate(laser.lastElementChild, tx, ty);
            opacity(laser, ease(ms, 790, 940) - ease(ms, 1510, 1700));
        }
        show(signal, id === '02' || id === '07');
        if (id === '02' || id === '07') {
            translate(signal, id === '02' ? 232 : 194, id === '02' ? 158 : 180);
            opacity(signal, arc(ms, 620, 1130) + arc(ms, 1110, 1650));
        }
        if (name === 'glass' && reach > 0.25) {
            const a = (angle * Math.PI) / 180;
            magnify(px - tool.length * size * Math.cos(a), py - tool.length * size * Math.sin(a), 1 + 0.32 * reach);
        } else if (name === 'scanner' && ms > 850 && ms < 1700) {
            scan(x, y, stroke, ease(ms, 850, 985) - ease(ms, 1550, 1700));
        } else if (name === 'tape' && ms > 900 && ms < 1870) {
            measure(153 * (ease(ms, 900, 1460) - ease(ms, 1630, 1870)));
        }
        tap(id === '06' ? 165 : x, id === '06' ? 243 : y, ms);
        respond(id, ms, stroke);
    }
    return draw;
}
