// Coordinates share the hero's 560 x 390 isometric stage. The existing parcel
// lives in the HTML, so the first frame paints before any JavaScript runs.
const slope = 1 / Math.sqrt(3);
const hinge = [39, 267];
const screenHeight = 142,
    lean = 17 / screenHeight;
const chartEnd = [115, 56];
// The laser points at the last value even when the laptop geometry changes.
export const reportTarget = {
    x: hinge[0] + chartEnd[0] + (chartEnd[1] - screenHeight) * lean,
    y: hinge[1] - chartEnd[0] * slope + chartEnd[1] - screenHeight,
};

/** SVG markup only, without the DOM. The hero mounts it and the work desk renders it on the server. */
export function heroObjectMarkup(locale) {
    const en = locale === 'en';
    const ink = '#243E62',
        blue = '#254E83',
        pale = '#EAF3FF',
        bright = '#FF9837';
    const line = (d, stroke = ink, width = 2) =>
        `<path d="${d}" stroke="${stroke}" stroke-width="${width}" fill="none"/>`;
    const shape = (d, fill, stroke = ink, width = 2) =>
        `<path d="${d}" fill="${fill}" stroke="${stroke}" stroke-width="${width}"/>`;
    const rect = (x, y, w, h, fill, r = 0, stroke = 'none', sw = 2) =>
        `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${fill}" stroke="${stroke}" stroke-width="${sw}"/>`;
    const dot = (x, y, r, fill, stroke = 'none', sw = 2) =>
        `<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}" stroke="${stroke}" stroke-width="${sw}"/>`;
    const text = (x, y, size, word, color = ink, anchor = 'start') =>
        `<text x="${x}" y="${y}" fill="${color}" text-anchor="${anchor}" font-family="Barlow, sans-serif" font-weight="600" font-size="${size}">${word}</text>`;
    const shadow = (cx = 152, cy = 316, rx = 124, ry = 39) =>
        `<ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" fill="url(#shade)"/>
     <ellipse cx="${cx}" cy="${cy}" rx="${rx * 0.76}" ry="${ry * 0.52}" fill="#284E85" opacity=".12" filter="url(#feather)"/>`;
    const mark = (x, y, scale = 0.7) =>
        `<g class="rays" transform="translate(${x} ${y}) scale(${scale})" stroke="#F39131" stroke-width="6">
       <path d="M-25 4 -47 -7"/><path d="M-1 -17 -14 -42"/><path d="M31 -27 35 -47"/></g>`;
    const many = (n, fun) => Array.from({ length: n }, (_, i) => fun(i)).join('');
    const ruled = (x, y, widths, space = 11, color = '#A6BFDF', thick = 4) =>
        widths.map((w, i) => rect(x, y + space * i, w, thick, color, thick / 2)).join('');
    const tilted = (x, y, slope, inside) => `<g transform="matrix(1 ${slope} 0 1 ${x} ${y})">${inside}</g>`;
    const plate = (w, h, face, edge = '#93B6E5', r = 8, d = 9) =>
        shape(
            [
                'M',
                -d,
                r - d,
                'Q',
                -d,
                -d,
                r - d,
                -d,
                'H',
                w - r - d,
                'Q',
                w - d - 0.54 * r,
                -d,
                w - d - 0.28 * r,
                0.28 * r - d,
                'L',
                w - 0.28 * r,
                0.28 * r,
                w / 2,
                h / 2,
                0.28 * r,
                h - 0.28 * r,
                0.28 * r - d,
                h - d - 0.28 * r,
                'Q',
                -d,
                h - d - 0.54 * r,
                -d,
                h - d - r,
                'Z',
            ].join(' '),
            edge,
        ) + rect(0, 0, w, h, face, r, ink);
    const defs = `<defs>
    <linearGradient id="paper" x2=".28" y2="1"><stop stop-color="#fff"/><stop offset="1" stop-color="#F2F7FF"/></linearGradient>
    <linearGradient id="sky" x2=".24" y2="1"><stop stop-color="#DFEDFF"/><stop offset="1" stop-color="#A2C5F4"/></linearGradient>
    <linearGradient id="navy" x2=".74" y2=".84"><stop stop-color="#4979BB"/><stop offset="1" stop-color="#17386C"/></linearGradient>
    <linearGradient id="apricot" x2=".23" y2="1"><stop stop-color="#FFD187"/><stop offset="1" stop-color="#FFA341"/></linearGradient>
    <linearGradient id="sea" x2=".74" y2=".93"><stop stop-color="#99E2D6"/><stop offset="1" stop-color="#3CBAAC"/></linearGradient>
    <linearGradient id="ruby" x2=".4" y2="1"><stop stop-color="#FF9363"/><stop offset="1" stop-color="#EE5341"/></linearGradient>
    <linearGradient id="glow" x2=".13" y2="1"><stop stop-color="#FFCB55" stop-opacity=".49"/><stop offset="1" stop-color="#FFCB55" stop-opacity="0"/></linearGradient>
  </defs>`;
    /** @type {Record<string, string>} */
    const objects = {};

    // Receipt folder. The three sheets share the same vanishing plane.
    objects['01'] =
        shadow(150, 314, 125, 39) +
        mark(73, 116, 0.68) +
        tilted(
            60,
            200,
            -0.34,
            shape('M-16 132V-30Q-16 -38 -8 -38H48L63 -20H162Q171 -20 171 -10V126L10 148Z', '#D8792F') +
                rect(-4, -24, 160, 147, '#AAC8EB', 5, ink) +
                `<g transform="rotate(-8 64 48)">${rect(18, -41, 105, 155, pale, 4, ink)}${ruled(30, -29, [59, 49])}</g>` +
                `<g transform="rotate(6 105 3)">${rect(72, -43, 94, 156, '#EFF6FF', 3, ink)}${ruled(85, -30, [61, 42])}</g>` +
                '<g data-part="receipt">' +
                rect(28, -66, 104, 181, 'url(#paper)', 4, ink) +
                text(40, -40, 15, en ? 'RECEIPT' : 'ÚČTENKA', blue) +
                ruled(40, -28, [76, 49, 71, 62, 54], 11, '#829FC3', 4) +
                '</g>' +
                shape('M-16 132 3 143 14 31 0 20 -16 2Z', '#DF812F') +
                shape(
                    'M2 142 -4 23Q-4 14 5 14H61Q65 14 69 18L82 31H183Q194 31 193 42L185 141Q185 148 177 148H11Q2 148 2 142Z',
                    'url(#apricot)',
                ) +
                line('M2 23H59L77 39H186', '#FFE8B4', 3) +
                rect(37, 71, 95, 37, '#FFFBEE', 4, '#C77B2E', 1.4) +
                text(84, 96, 19, en ? 'Receipts' : 'Doklady', ink, 'middle') +
                line('M16 134H170', '#DF862E', 2),
        );

    // A phone with a call waveform.
    const wave = [6, 14, 9, 25, 40, 22, 10, 26, 17, 34, 13, 8, 17, 6];
    objects['02'] =
        shadow(148, 334, 102, 31) +
        mark(74, 94, 0.8) +
        tilted(
            90,
            125,
            -0.35,
            plate(133, 229, 'url(#navy)', '#7BA3D4', 18, 12) +
                rect(7, 7, 119, 215, 'url(#paper)', 13, ink, 1.7) +
                rect(46, 12, 43, 8, ink, 4) +
                dot(100, 16, 2, '#90B0D5') +
                dot(66.5, 64, 28, 'url(#sea)', ink, 1.6) +
                shape(
                    'M50 54Q50 49 56 49L62 58 58 63Q60 70 68 72L73 68 83 74Q83 81 77 81Q57 81 50 54Z',
                    'white',
                    'none',
                ) +
                '<g data-part="wave">' +
                many(wave.length, (i) =>
                    rect(20 + i * 6.9, 122 - wave[i] / 2, 4.4, wave[i], i > 7 ? bright : blue, 2.2),
                ) +
                '</g>' +
                rect(41, 164, 52, 29, 'url(#ruby)', 15) +
                line('M55 180Q66 170 79 180', '#FFF', 5) +
                line('M51 211H82', '#6E8FB6', 3) +
                line('M-6 55V79 M-6 92V107', '#345582', 3),
        );

    // The screen and deck use one hinge, width and isometric basis. Everything
    // drawn on either surface (including the keys and trackpad) inherits its axes.
    const width = 148,
        depth = 94,
        height = screenHeight;
    const left = [depth, depth * slope];
    const right = [width, -width * slope];
    const front = [width + depth, (depth - width) * slope];
    const lower = ([x, y]) => [x, y + 11];
    objects['05'] =
        shadow(157, 302, 143, 48) +
        mark(66, 84, 0.67) +
        `<g transform="translate(${hinge})">
          ${shape(`M0 0 L${left} ${lower(left)} 0 11Z`, '#91B4E2')}
          ${shape(`M${left} L${front} ${lower(front)} ${lower(left)}Z`, '#6591C9')}
          <g transform="matrix(1 ${-slope} 1 ${slope} 0 0)">
            ${rect(0, 0, width, depth, '#D9EAFF', 1, ink)}
            ${rect(7, 8, 134, 51, '#9BBCDE', 3)}
            ${many(4, (j) => many(10, (i) => rect(10 + i * 13, 10 + j * 12, 11, 10, '#355C8F', 1)))}
            ${rect(50, 65, 48, 21, '#BACFE9', 2, '#648CC4', 1.3)}
            ${rect(53, 92, 42, 2, '#91B0D6', 1)}
          </g>
          <g transform="matrix(1 ${-slope} ${lean} 1 0 0) translate(0 ${-height})">
            ${plate(width, height, 'url(#navy)', '#7099CD', 6, 7)}
            ${rect(7, 10, 134, 124, 'url(#paper)', 3)}
            ${dot(74, 5, 1.8, pale)}
            ${text(17, 38, 21, '+17 %', blue)}
            ${ruled(92, 23, [34, 21], 8, '#A9C3E4', 3)}
            <g data-part="bars">${[29, 48, 38, 67, 48].map((h, i) => rect(20 + i * 22, 120 - h, 14, h, i === 4 ? 'url(#apricot)' : 'url(#sky)', 2)).join('')}</g>
            ${line(`M20 79 49 56 71 64 93 39 ${chartEnd}`, blue, 3.8)}
            ${dot(...chartEnd, 5.5, bright, ink, 1.4)}
            ${line('M16 121H126', '#416394', 1.7)}
          </g>
        </g>` +
        line('M146 319.9l20-11.55 M261 253.8l10-5.77', ink, 2.7);

    // Inbox. Three lines go with the three incoming requests.
    objects['10'] =
        shadow() +
        mark(73, 140, 0.67) +
        tilted(
            64,
            213,
            -0.33,
            shape('M-8 120V-6L76 -79Q87 -88 97 -80L184 -5 193 3V134L4 136Z', '#628EC7') +
                shape('M0 0 85 -70Q91 -75 98 -70L194 0V129H0Z', '#8EB5EB') +
                '<g data-part="letter">' +
                rect(16, -59, 159, 165, 'url(#paper)', 5, ink) +
                dot(42, -30, 13, bright) +
                ruled(68, -36, [77, 53], 11, '#42679C', 5) +
                ruled(32, -2, [125, 97, 111], 14, '#B9D2F2', 6) +
                '</g>' +
                shape('M0 0 97 75 194 0V129Q194 137 186 137H8Q0 137 0 129Z', 'url(#sky)') +
                shape('M2 134 87 61Q96 53 106 61L192 134Q190 137 184 137H10Q5 137 2 134Z', '#E7F1FF') +
                line('M22 124 86 69Q96 62 105 69L171 126', 'white', 2.4) +
                '<g data-part="mail">' +
                dot(164, 4, 24, 'url(#ruby)', ink, 2) +
                text(164, 13, 28, '3', '#fff', 'middle') +
                '</g>',
        );

    objects['09'] =
        shadow(152, 322, 118, 36) +
        mark(67, 100, 0.71) +
        tilted(
            73,
            138,
            -0.32,
            shape('M-10 -7H104L155 43V205L2 218 -10 210Z', '#9BB9E1') +
                shape('M0 0H109L164 53V216H0Z', 'url(#paper)') +
                shape('M109 0 164 53H109Z', '#A3C6EC') +
                text(16, 35, 20, en ? 'INVOICE' : 'FAKTURA', blue) +
                ruled(17, 54, [62, 92], 11) +
                rect(17, 87, 129, 2, '#BECFE4') +
                text(16, 115, 23, en ? 'CZK 84,000' : '84 000 Kč') +
                rect(13, 135, 138, 40, '#FFE2B5', 5, '#EC9847', 1.7) +
                text(24, 161, 20, '•••• 8173', '#7F4223') +
                '<g data-part="warning">' +
                dot(130, 155, 13, '#F6892A', ink, 1.4) +
                text(130, 162, 20, '!', '#fff', 'middle') +
                '</g>' +
                ruled(18, 189, [91], 10, '#A4BBDD', 5),
        );

    // Receiving dock. A compact counterbalanced forklift, with two steel tines.
    const wheel = (x, y, r) => `<g transform="translate(${x} ${y}) skewY(16)">
    ${dot(10, -6, r, '#233751', ink)}${dot(0, 0, r, '#364E70', ink)}
    ${dot(0, 0, r * 0.58, '#BAD3F3', ink)}${dot(0, 0, r * 0.23, blue)}
  </g>`;
    objects['08'] =
        shadow(157, 309, 138, 48) +
        mark(59, 84, 0.72) +
        wheel(106, 258, 23) +
        wheel(186, 285, 26) +
        shape('M26 207 94 174 209 222V270L149 303 26 259Z', '#E7832F') +
        shape('M43 213V120L101 87 164 117 173 206 110 236Z', '#CEE6FE') +
        shape('M100 92V179L161 207V120Z', '#95C0ED') +
        shape('M46 122 104 149 159 120 100 93Z', '#6595C8') +
        shape('M60 167 72 163 82 195 104 202 103 215 68 204Z', blue) +
        line('M46 212V120L103 147 111 231M101 93l4 79M162 118l11 90', ink, 8) +
        shape('M36 115 99 82 168 112V124L103 156 36 127Z', '#DC7B29') +
        shape('M36 115 99 82 168 112 103 145Z', '#FFC66B') +
        shape('M36 115 103 145V156L36 127Z', '#F9AF47') +
        shape('M103 224 167 190 190 201V229L124 258Z', '#5378AA') +
        shape('M26 207 48 195 106 222 85 233Z', '#FFD184') +
        shape('M26 207 87 232 101 224 151 245 151 303 26 258Z', 'url(#apricot)') +
        line('M38 228l18 7M38 236l18 7M38 244l18 7', '#925932', 3) +
        shape('M151 244 206 216V275L151 303Z', '#E78632') +
        wheel(56, 269, 22) +
        wheel(131, 298, 27) +
        shape('M154 148 167 141 180 147 180 301 166 311 154 304Z', '#42699A') +
        shape('M154 148 166 155V311L154 304Z', '#7299CA') +
        shape('M196 128 208 121 220 127V275L207 284 196 278Z', '#42699A') +
        shape('M196 128 207 134V284L196 278Z', '#7299CA') +
        '<g data-part="bolt">' +
        shape('M200 230l5.5-9.53h11l5.5 9.53-5.5 9.53h-11Z', '#FFD073') +
        line('M206 230h10', '#B8601E', 3) +
        '</g>' +
        '<g data-part="forks">' +
        line('M166 245 206 225M166 268 206 248', ink, 6) +
        shape('M208 269 220 263 276 291 264 297 208 278Z', '#95B2D6') +
        shape('M166 290 178 284 234 312 222 318 166 299Z', '#ACC6E7') +
        shape('M208 269l56 28v8l-56-27Z M166 290l56 28v8l-56-27Z', '#678BBD') +
        '</g>';

    // A folded street map with the delivery pin sitting on its central fold.
    objects['11'] =
        shadow(150, 312, 130, 43) +
        mark(56, 102, 0.69) +
        shape('M24 224 92 197 164 220 224 197 265 318 203 348 120 318 57 350Z', '#739CD2') +
        shape('M24 218 91 190 119 311 56 342Z', '#DCEBFE') +
        shape('M91 190 165 213 201 341 119 311Z', '#B3CFEF') +
        shape('M165 213 225 190 265 310 201 341Z', '#E8F3FF') +
        shape(
            'M33 223 62 211 72 243 42 254Z M195 208 220 199 233 238 208 248Z M157 281 180 290 190 326 166 316Z',
            '#83CCB0',
            'none',
        ) +
        line('M45 283 102 253 177 277 237 246M67 210 93 316M195 212 228 318M61 324 110 295 165 314', '#fff', 7) +
        line('M66 299 83 291 102 272 143 286 158 258 201 277 226 263', blue, 3.8) +
        dot(66, 299, 5.5, blue) +
        dot(226, 263, 5.5, blue) +
        `<ellipse cx="149" cy="266" rx="26" ry="9" fill="#284D81" opacity=".23"/>` +
        '<g data-part="pin">' +
        shape('M148 265C132 242 86 177 86 141a61 61 0 1 1 122 0C208 180 171 231 148 265Z', '#CB512E') +
        shape('M148 265C140 237 99 180 99 145a57 57 0 1 1 114 0C213 186 166 242 148 265Z', 'url(#ruby)') +
        dot(155, 146, 26, '#FFF9F2', ink, 2.4) +
        line('M115 136Q118 119 134 110', '#FFCCA9', 4) +
        '</g>';

    const leg = (x, y, h) => `<g transform="translate(${x} ${y})">
    ${shape(`M0 0 20 1 20 ${h - 6} 10 ${h} 0 ${h - 5}Z`, blue)}
    ${shape(`M0 0 10 5V${h}L0 ${h - 5}Z`, '#779FCA')}
  </g>`;
    objects['17'] =
        shadow(148, 305, 131, 56) +
        mark(74, 114, 0.79) +
        leg(158, 120, 119) +
        leg(30, 185, 120) +
        leg(242, 165, 121) +
        leg(110, 228, 120) +
        shape('M25 181 122 231 268 156 171 106Z', 'url(#cardboard)') +
        shape('M25 181 122 231V251L25 201Z', '#E69843') +
        shape('M122 231 268 156V176L122 251Z', '#C97532') +
        line(
            'M46 183 91 160Q101 156 111 149L172 118M65 190l114-59M93 204l113-58M134 212l27-14M181 188l45-24',
            '#DD9445',
            1.8,
        ) +
        line('M30 181 122 228 263 156', '#FFF2C6', 2.4) +
        line('M122 247V236', '#FFCC83', 2);

    // The actual product from the "skladem" episode is a lamp.
    objects['15'] =
        shadow(155, 317, 129, 43) +
        mark(61, 89, 0.63) +
        '<g data-part="light">' +
        shape('M89 164 201 193 249 319Q138 376 20 307Z', 'url(#glow)', 'none') +
        `<ellipse cx="127" cy="320" rx="97" ry="22" fill="#FFD282" opacity=".38"/></g>` +
        shape('M112 303V315C112 350 257 350 257 315V303Z', blue) +
        `<ellipse cx="184.5" cy="303" rx="72.5" ry="24" fill="url(#sky)" stroke="${ink}" stroke-width="2"/>` +
        '<g data-part="switch">' +
        dot(218, 302, 6, bright, ink, 1.2) +
        '</g>' +
        line('M173 298 238 171 144 95', ink, 22) +
        line('M173 298 238 171 144 95', '#90AFD7', 17) +
        line('M173 294 234 172 145 99', '#D8E9FC', 3.3) +
        dot(238, 171, 18, blue, ink) +
        dot(238, 171, 10, '#B2D0F1', ink) +
        dot(238, 171, 3, ink) +
        dot(173, 299, 14, blue, ink) +
        dot(173, 299, 6, pale, ink) +
        `<g transform="rotate(22 122 153)">
      ${rect(99, 58, 47, 45, '#E88D32', 10, ink)}
      ${shape('M51 186 82 95Q93 78 122 78T162 95L195 186Z', 'url(#apricot)')}
      <ellipse cx="123" cy="186" rx="72" ry="22" fill="#FFEABB" stroke="${ink}" stroke-width="2"/>
      <ellipse data-part="bulb" cx="123" cy="186" rx="63" ry="15" fill="#FFCF70"/>
      ${shape('M98 183Q123 176 148 183C148 222 98 222 98 183Z', '#FFFBE2', '#D5902F')}
      ${line('M100 99Q90 126 78 167', '#FFE2A7', 6)}
    </g>`;

    objects['03'] =
        shadow(148, 312, 133, 44) +
        mark(63, 86, 0.68) +
        shape('M23 127 136 162 249 119 272 307 153 353 31 311Z', '#315587') +
        shape('M29 115C72 120 106 129 136 158L152 342C114 318 74 308 40 305Z', '#BAD2EF') +
        shape('M136 158Q181 115 243 106L263 301Q213 302 152 342Z', '#A2BFDF') +
        shape('M31 108Q91 112 136 151L152 333Q104 295 42 295Z', 'url(#paper)') +
        shape('M136 151Q172 112 237 99L257 291Q193 300 152 333Z', 'url(#paper)') +
        `<g transform="matrix(1 .32 .07 1 47 141)">
      ${ruled(0, 0, [48], 9, blue, 7)}
      ${ruled(0, 23, [74, 61, 72, 46, 74, 68, 72, 53, 64], 13, '#B7CCE6', 4)}
    </g>` +
        `<g transform="matrix(1 -.37 .1 1 154 159)">
      ${text(0, 18, 29, '18', blue)}
      ${ruled(0, 34, [70, 57, 72], 11, '#AEC6E4', 4)}
      <g data-part="highlight">${rect(-2, 64, 76, 15, '#FFD28B', 2)}</g>
      ${ruled(0, 70, [70], 8, '#C0772F', 4)}
      ${ruled(0, 90, [46, 72, 65, 58], 12, '#AEC6E4', 4)}
    </g>` +
        shape('M195 111 219 103 226 166 212 156 202 175Z', 'url(#apricot)', '#BF752F', 1.5);

    objects['12'] =
        shadow(151, 303, 137, 45) +
        mark(68, 109, 0.72) +
        tilted(
            66,
            162,
            -0.32,
            shape('M2 -5 167 -5 198 180H15Z', '#648CC2') +
                shape('M154 -8 181 188 208 186 172 -4Z', '#345582') +
                plate(181, 189, 'url(#paper)', '#8BACDB', 9, 9) +
                shape('M0 10Q0 0 10 0H171Q181 0 181 10V48H0Z', 'url(#apricot)') +
                many(
                    3,
                    (i) => `<g transform="translate(${33 + i * 58} 0)">
      ${dot(0, 20, 7, '#AC642B')}${rect(-5, -19, 10, 42, blue, 5, ink)}${line('M-2 -13V13', '#9EBEE4', 2)}
    </g>`,
                ) +
                many(4, (j) =>
                    many(5, (i) =>
                        j === 2 && i === 3
                            ? dot(120, 126, 17, 'url(#apricot)', '#C47A2A', 1.5) +
                              '<g data-part="day">' +
                              line('M113 126 119 132 129 120', ink, 3.8) +
                              '</g>'
                            : rect(20 + 30 * i, 62 + 28 * j, 19, 16, i === 4 ? '#FFF0D6' : '#BDD3EE', 3),
                    ),
                ) +
                line('M9 181H172', '#D0DCF0', 2.4),
        );

    // Shelving for the new warehouse.
    const box = (x, y, w, h, tone) => `<g transform="translate(${x} ${y})">
    ${shape(`M0 0 -12 -10H${w - 12}L${w} 0Z`, tone ? '#FFE2A7' : '#E3EFFC', ink, 1.5)}
    ${shape(`M0 0 -12 -10V${h - 10}L0 ${h}Z`, tone ? '#D88137' : '#7D9EC7', ink, 1.5)}
    ${rect(0, 0, w, h, tone ? '#FFC376' : '#B3CFF0', 1, ink, 1.5)}
    ${rect(w * 0.4, 1, w * 0.21, h * 0.45, tone ? '#F0943B' : '#4F7CAF')}
    ${rect(6, h - 15, w * 0.45, 9, '#F9FCFF', 1)}
    ${line(`M9 ${h - 11}h${w * 0.27}`, '#7797BD', 1)}
  </g>`;
    objects['04'] =
        shadow(155, 318, 140, 42) +
        mark(62, 103, 0.65) +
        tilted(
            82,
            163,
            -0.32,
            rect(-39, -45, 10, 204, '#5F81AE', 2, ink) +
                rect(135, -42, 10, 206, blue, 2, ink) +
                many(
                    3,
                    (i) => `<g transform="translate(0 ${177 - i * 78})">
      ${shape('M-39 -36H142L182 0H1Z', '#B3CDEE')}
      ${rect(-1, 0, 180, 10, blue, 1, ink)}
      ${i === 0 ? box(20, -58, 54, 51, true) + box(88, -43, 68, 36, false) : ''}
      ${i === 1 ? box(22, -46, 36, 39, false) + box(72, -52, 41, 45, true) + box(127, -52, 36, 45, true) : ''}
    </g>`,
                ) +
                rect(-4, -6, 12, 206, '#83A6D4', 2, ink) +
                rect(170, -6, 12, 206, '#83A6D4', 2, ink) +
                many(8, (i) => dot(2, 12 + i * 25, 1.9, blue) + dot(176, 12 + i * 25, 1.9, blue)) +
                shape('M-39 -42 147 -42 182 -6 -4 -6Z', '#DCEBFB'),
        );

    objects['14'] =
        shadow(151, 325, 113, 36) +
        mark(75, 106, 0.67) +
        tilted(
            77,
            131,
            -0.33,
            plate(164, 222, 'url(#navy)', '#7EA6D8', 10, 10) +
                rect(11, 14, 142, 194, 'url(#paper)', 4, ink, 1.5) +
                shape('M45 -2H66C68 -24 96 -24 98 -2H117L124 28H40Z', 'url(#sky)') +
                dot(82, -3, 6, pale, ink, 1.4) +
                text(24, 62, 20, en ? 'QUOTE' : 'NABÍDKA', blue) +
                many(
                    3,
                    (i) => `<g transform="translate(26 ${80 + i * 26})">
      ${rect(0, 0, 15, 15, '#E7F5F1', 2, '#83B5B1', 1.2)}
      <g data-part="item">${line('M3 7l5 5L19 0', '#128674', 3)}</g>
      ${rect(31, 5, [77, 53, 64][i], 5, '#A7C1DE', 2.5)}
    </g>`,
                ) +
                rect(21, 164, 119, 30, '#FFE5B5', 4) +
                text(80, 185, 19, en ? 'CZK 36,000' : '36 000 Kč', ink, 'middle') +
                '<g data-part="underline">' +
                line('M39 192H125', '#F09528', 3.3) +
                '</g>',
        );

    objects['16'] =
        shadow(152, 318, 120, 33) +
        mark(58, 145, 0.65) +
        tilted(
            63,
            196,
            -0.3,
            shape('M74 6 22 -115 45 -122 107 4Z', '#DB7929') +
                shape('M21 -115 41 -119 97 1 77 7Z', '#F49A3C') +
                shape('M79 5 139 -129 162 -115 102 11Z', 'url(#apricot)') +
                line('M97 -9 146 -116', '#FFDDA2', 2) +
                plate(186, 142, 'url(#paper)', '#8EB4E6', 12, 8) +
                shape('M0 35H186V12Q186 0 174 0H12Q0 0 0 12Z', 'url(#navy)') +
                rect(63, 10, 58, 12, '#213E69', 5, ink) +
                rect(77, -18, 31, 36, '#9EBCE2', 5, ink) +
                dot(92, -7, 4.5, ink) +
                rect(13, 50, 59, 68, '#D6E8F9', 6) +
                dot(42, 73, 14, blue) +
                shape('M18 117Q19 89 42 89Q65 89 67 117Z', blue, 'none') +
                text(84, 75, 18, 'Linda', blue) +
                text(84, 102, en ? 14 : 17, en ? 'Purchasing' : 'Nákup', '#5A7295') +
                '<g data-part="pass">' +
                dot(163, 121, 22, 'url(#sea)', ink) +
                line('M152 121l8 9 14-17', 'white', 5) +
                '</g>',
        );

    objects['06'] =
        shadow(149, 320, 119, 44) +
        mark(70, 98, 0.64) +
        tilted(
            73,
            134,
            -0.33,
            plate(168, 222, '#BA5933', '#99452A', 7, 13) +
                shape('M-9 -6 148 -6 160 4 160 216 4 216 -9 207Z', '#F0F6FF') +
                line('M7 -2H149M-5 0V201', '#B0BFDB', 1.4) +
                rect(1, 5, 168, 219, 'url(#ruby)', 5, ink) +
                shape('M1 8Q1 4 7 4H26V224H7Q1 224 1 219Z', '#DD5941') +
                text(43, 54, 26, en ? 'Catalog' : 'Katalog', '#FFF') +
                text(43, 80, 19, '2027', '#FFF') +
                rect(41, 104, 101, 83, '#FFF1E3', 6, '#B84736', 1.5) +
                '<g data-part="download">' +
                line('M92 121V154 M73 138 92 157 111 138', '#C84533', 7) +
                '</g>' +
                line('M65 158V170H119V158', '#C84533', 7) +
                line('M42 204H143', '#FFC89A', 3),
        );

    objects['07'] =
        shadow(148, 314, 131, 43) +
        mark(62, 88, 0.67) +
        tilted(
            57,
            198,
            -0.31,
            plate(202, 144, 'url(#navy)', blue, 8, 7) +
                rect(0, -8, 202, 36, pale, 3, ink) +
                many(5, (i) => shape(`M${4 + 39 * i} -7h19l19 34H${23 + 39 * i}Z`, ink, 'none')) +
                `<g data-part="clapper" transform="rotate(-16 9 -10)">
      ${rect(-3, -48, 210, 39, bright, 4, ink)}
      ${rect(1, -44, 202, 34, '#F6FAFF', 2, ink)}
      ${many(5, (i) => shape(`M${4 + i * 39} -11h19l19 -32H${23 + i * 39}Z`, ink, 'none'))}
    </g>` +
                shape('M0 -34Q0 -38 6 -38H15L44 14Q46 20 41 22H0Z', '#7C9FCD') +
                dot(12, -21, 4, pale, ink, 1.4) +
                dot(12, 10, 4, pale, ink, 1.4) +
                dot(30, 10, 4, pale, ink, 1.4) +
                '<g data-part="captions">' +
                rect(36, 47, 130, 73, '#ECF4FF', 9, ink) +
                text(101, 102, 56, 'CC', blue, 'middle') +
                '</g>',
        );

    return { defs, objects };
}

export function makeHeroObjects(stage, locale) {
    const { defs, objects } = heroObjectMarkup(locale);
    stage.insertAdjacentHTML('beforebegin', defs);
    for (const [id, body] of Object.entries(objects)) {
        stage.insertAdjacentHTML(
            'beforeend',
            `<g data-object="${id}" stroke-linejoin="round" stroke-linecap="round" display="none">${body}</g>`,
        );
    }
    return new Map(Array.from(stage.children, (child) => [child.dataset.object, child]));
}
