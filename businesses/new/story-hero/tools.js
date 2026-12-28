// Local origin is the grip. During contact the target sits at (-length, 0).
// The upright frame keeps screens and handles legible as the wrist turns.
export function makeTools({ face, line, circle, ink, steel, ice, gold }) {
    const upright = (body) => '<g transform="rotate(-90)">' + body + '</g>';
    const rect = (x, y, w, h, r, fill, stroke = ink, sw = 1.8) =>
        `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${fill}" stroke="${stroke}" stroke-width="${sw}"/>`;
    const repeat = (n, draw) => Array.from({ length: n }, (_, i) => draw(i)).join('');
    const silver = '#B4D3F6',
        warm = '#FFBC54',
        coral = '#F86740';
    return {
        scanner: {
            length: 53,
            rest: 63,
            shape: '<use href="#barcode-scanner"/>',
        },
        glass: {
            length: 70,
            rest: 62,
            shape:
                face('M8 -6H-42L-47 -3V3L-42 6H8Z', steel) +
                face('M-45 -5H-36V5H-45Z', gold) +
                line('M-30 -2H-16', ice, 2.4) +
                circle(-70, 0, 27, '#D6EDFF', ink, 2.3, 0.22) +
                circle(-70, 0, 24, 'none', steel, 4.6) +
                circle(-70, 0, 21.5, 'none', ink, 1.4) +
                line('M-88 -4A18.5 18.5 0 0 1 -76 -17', '#fff', 3.4),
        },
        marker: {
            length: 72,
            rest: 70,
            shape:
                face('M-72 -4 -57 -7V7L-72 4Z', '#D56A21') +
                face('M-60 -9H6V9H-60Z', '#FFB649') +
                face('M-60 -9H6V-3H-60Z', '#FFE3A0') +
                face('M-61 -8H-54V8H-61Z', ice) +
                line('M-47 3H-35', '#BF661F', 2),
        },
        tape: {
            length: 31,
            rest: 68,
            shape:
                face('M-40 -17Q-50 -17 -50 -6V12H-13V-6Q-13 -17 -24 -17Z', gold) +
                face('M-50 7H-13V14H-50Z', ink) +
                circle(-32, -2, 10, '#FFDB96') +
                line('M-36 0 -32 -5 -28 0', ink, 2.6),
        },
        handset: {
            length: 44,
            rest: 62,
            scale: 0.91,
            shape: upright(
                face('M5 -58 Q-24 -55 -22 -12 Q-20 27 3 39 L21 32 16 11 0 12 Q-10 -9 -3 -32 L13 -35 18 -52Z', ink) +
                    face('M0 -55 Q-26 -45 -18 -1 Q-16 29 6 36L12 17 Q-9 12 -7 -22 Q-7 -36 5 -34Z', warm) +
                    line('M-6 -47Q-16 -39 -16 -22', '#FFF1B6', 3) +
                    face('M-6 -53Q-5 -59 5 -60L19 -58 18 -32 0 -33Q-7 -34 -7 -40Z', 'url(#apricot)') +
                    face('M-4 19Q-4 15 1 13L16 8 25 31 10 39Q2 41 -1 34Z', 'url(#apricot)') +
                    rect(13, -58, 9, 26, 4, ink) +
                    '<g transform="translate(15 9) rotate(-23)">' +
                    rect(-3, -1, 9, 26, 4, ink) +
                    '</g>' +
                    line('M0 -54L9 -54 M2 21L8 18', '#FFF2CA', 3),
            ),
        },
        pointer: {
            length: 67,
            rest: 62,
            scale: 0.9,
            shape:
                rect(-64, -12, 70, 25, 9, ink) +
                rect(-64, -12, 66, 21, 8, '#739CCD') +
                rect(-67, -7, 7, 14, 2, coral) +
                line('M-66 -3v6', '#FFF2A5', 2.4) +
                rect(-58, -9, 16, 15, 4, ink) +
                circle(-50, -2, 4.4, '#FF6146', 'none') +
                line('M-34 -4h11 M-34 1h6', ice, 2.4) +
                circle(-16, -2, 2, '#83F8CE', 'none'),
        },
        opener: {
            length: 90,
            rest: 66,
            scale: 0.88,
            shape:
                face('M-90 0Q-69 -12 -30 -9L-26 7Q-65 6 -90 0Z', ice) +
                face('M-90 0 -32 -1 -26 7 Q-64 6 -90 0Z', silver, ink, 1.2) +
                rect(-33, -9, 41, 17, 6, '#AB6438') +
                rect(-39, -12, 9, 24, 3, warm) +
                line('M-24 -4h17', '#FFDC99', 3) +
                circle(-20, 2, 2, ice, ink, 1),
        },
        calculator: {
            length: 58,
            rest: 73,
            scale: 0.92,
            shape: upright(
                rect(-31, -74, 55, 77, 8, '#658CC4') +
                    rect(-29, -77, 56, 76, 7, ink) +
                    rect(-24, -71, 46, 21, 3, '#B2ECDD') +
                    `<text x="-1" y="-55" text-anchor="middle" fill="${ink}" stroke="none" font-family="Barlow, sans-serif" font-size="16" font-weight="600">8173</text>` +
                    repeat(9, (i) => rect(-22 + (i % 3) * 11, -45 + Math.floor(i / 3) * 12, 8, 9, 2, ice, 'none')) +
                    rect(11, -45, 10, 9, 2, warm, 'none') +
                    rect(11, -33, 10, 21, 2, coral, 'none') +
                    line('M13 -24h6 M16 -27v6', '#FFF', 1.8),
            ),
        },
        wrench: {
            length: 71,
            rest: 69,
            scale: 0.91,
            shape:
                face('M-54 -9H6Q14 0 6 9H-58Z', coral) +
                line('M-41 -4H-7', '#FFC17F', 3) +
                line('M-42 4h26', '#B43529', 3) +
                face('M-87 -22H-53Q-47 -22 -47 -15V-2H-60V-11H-87Z', silver) +
                face('M-87 -22h35l-5 5h-30Z', ice, ink, 1.3) +
                face('M-83 11H-60V-6H-46V12L-57 21H-83Z', '#83A8D8') +
                line('M-84 -12h21M-80 12h16', ink, 3.8) +
                rect(-61, -9, 17, 18, 3, '#EAF4FF') +
                repeat(4, (i) => line('M-59 ' + (-6 + i * 4) + 'l13 1', ink, 1.75)) +
                line('M-82 16h18', ice, 2),
        },
        compass: {
            length: 44,
            rest: 69,
            scale: 0.88,
            shape: upright(
                circle(0, -78, 7, 'none', ink, 3) +
                    rect(-5, -78, 10, 13, 2, gold) +
                    circle(0, -41, 32, '#B96931') +
                    circle(0, -44, 32, warm) +
                    circle(0, -44, 26, '#FFFDF4') +
                    repeat(
                        12,
                        (i) =>
                            `<g transform="rotate(${i * 30} 0 -44)">${line('M0 -68v' + (i % 3 === 0 ? 6 : 3), ink, 2)}</g>`,
                    ) +
                    '<g data-needle>' +
                    face('M0 -66 7 -44 0 -22 -7 -44Z', steel) +
                    face('M0 -66 7 -44 -7 -44Z', coral) +
                    circle(0, -44, 3, ice) +
                    '</g>',
            ),
        },
        screwdriver: {
            length: 85,
            rest: 68,
            scale: 0.89,
            shape:
                face('M-85 -4H-75L-71 -2H-35V3H-71L-75 5H-85Z', silver) +
                rect(-44, -11, 53, 22, 10, 'url(#apricot)') +
                rect(-44, -11, 9, 22, 3, ink) +
                line('M-30 -5h24', '#FFF4BD', 3) +
                line('M-30 4h18', '#C9631A', 3),
        },
        stamp: {
            length: 43,
            rest: 70,
            scale: 0.89,
            shape:
                face(
                    'M-29 -10 Q-11 -10 -10 -15 C3 -31 17 -17 15 0 C17 18 2 28 -10 15 Q-12 9 -29 10Z',
                    'url(#apricot)',
                ) +
                rect(-37, -28, 14, 56, 4, steel) +
                rect(-44, -25, 8, 50, 2, ink) +
                line('M-31 -21V19', ice, 2.6) +
                line('M-16 -5h-5', '#FFF0C3', 2.8),
        },
        binoculars: {
            length: 51,
            rest: 77,
            scale: 0.9,
            shape: upright(
                face('M-19 -57H17L23 -9H-22Z', steel) +
                    repeat(
                        2,
                        (i) =>
                            `<g transform="translate(${i ? 17 : -19} -45)">` +
                            face('M-17 4L-8 -22Q-3 -28 6 -22L16 4Z', '#6294D0') +
                            rect(-10, -25, 19, 10, 4, ink) +
                            circle(0, 4, 17, ink) +
                            circle(0, 4, 13, '#B9E4FF', silver, 2) +
                            circle(0, 4, 9, '#285180') +
                            line('M-6 2Q-4 -3 1 -3', '#FFF', 3) +
                            '</g>',
                    ) +
                    circle(-1, -30, 6, warm),
            ),
        },
        pen: {
            length: 85,
            rest: 66,
            scale: 0.92,
            shape:
                face('M-85 0 -69 -10 -56 -6V6L-69 10Z', warm) +
                line('M-85 0H-69', ink, 1.5) +
                circle(-69, 0, 2, ink) +
                rect(-59, -8, 69, 16, 5, ink) +
                rect(-60, -8, 7, 16, 1, warm) +
                line('M-47 -4h26', '#84B5E6', 2.4) +
                line('M-31 1h21', gold, 3),
        },
        key: {
            length: 74,
            rest: 65,
            scale: 0.94,
            shape:
                face('M-77 -7H-22V6H-45V14H-54V6H-62V17H-73V6L-80 2Z', '#FFC759') +
                line('M-72 -2h44', '#FFF4BE', 2.8) +
                circle(-10, 0, 22, '#EA8C29') +
                circle(-12, -2, 21, '#FFD16C') +
                circle(-12, -2, 10, ice) +
                line('M-26 -9Q-19 -21 -7 -17', '#FFEEAB', 2.6),
        },
        usb: {
            length: 74,
            rest: 68,
            scale: 0.94,
            shape:
                rect(-74, -11, 30, 22, 2, '#AEC9EE') +
                line('M-71 -8H-47', ice, 3) +
                rect(-69, -7, 7, 5, 1, ink, 'none') +
                rect(-69, 2, 7, 5, 1, ink, 'none') +
                rect(-51, -17, 60, 34, 8, ink) +
                rect(-51, -17, 58, 29, 7, 'url(#sky)') +
                rect(-50, -16, 10, 28, 2, warm) +
                line('M-33 -3H-20M-26 -9l-7 6 7 6', ink, 3) +
                circle(-18, 6, 2.8, '#3DE0BD', ink, 1.2),
        },
        microphone: {
            length: 64,
            rest: 70,
            scale: 0.92,
            shape:
                face('M-55 -13H-38L11 -7V7L-38 13H-55Z', ink) +
                line('M-35 -6l25 3', steel, 3) +
                rect(-48, -14, 9, 28, 3, warm) +
                circle(-66, 0, 21, '#84AFDD') +
                face('M-84 -5Q-82 -18 -66 -21Q-53 -22 -47 -5Z', ice, ink, 1.5) +
                line('M-80 7h27 M-78 13h22 M-84 0h36', '#42699C', 1.9) +
                line('M-70 -18Q-78 0 -70 18M-62 -18Q-54 0 -62 18 M-65 -19V19', ink, 1.5),
        },
    };
}
