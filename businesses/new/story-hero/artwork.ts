// Fixed, inline SVG for first paint. The animation uses the named layers and the static arm as a fallback.
export const artwork = `
<defs>
    <radialGradient id="shade">
      <stop stop-color="#4468A4" stop-opacity=".22"/>
      <stop offset="1" stop-color="#527FC0" stop-opacity="0"/>
    </radialGradient>
    <linearGradient id="cardboard" x2=".28" y2="1">
      <stop stop-color="#FFE2AA"/><stop offset="1" stop-color="#F6BE70"/>
    </linearGradient>
    <linearGradient id="sun" x1="0" x2=".95" y1=".6" y2="0">
      <stop stop-color="#FBC678"/><stop offset="1" stop-color="#FFDB98"/>
    </linearGradient>
    <linearGradient id="edge" x2=".5" y2="1">
      <stop stop-color="#EB9C44"/><stop offset="1" stop-color="#E9A353"/>
    </linearGradient>
    <linearGradient id="tape" x2="1" y2=".45">
      <stop stop-color="#FFAF4F"/><stop offset="1" stop-color="#FF8929"/>
    </linearGradient>
    <filter id="feather" x="-.35" y="-.45" width="1.7" height="1.9"><feGaussianBlur stdDeviation="9"/></filter>
  </defs>
  <ellipse cx="288" cy="324" rx="268" ry="63" fill="url(#shade)"/>
  <g transform="translate(212 -4) scale(3.35)" id="mascot">
    <defs><radialGradient id="ground"><stop stop-color="#17386C" stop-opacity=".16"></stop><stop offset=".65" stop-color="#17386C" stop-opacity=".06"></stop><stop offset="1" stop-color="#17386C" stop-opacity="0"></stop></radialGradient></defs><g data-promptbook-robot-ground="true"><ellipse cx="56" cy="103" rx="34" ry="7" fill="url(#ground)"></ellipse><ellipse cx="44.6" cy="102" rx="9" ry="2.4" fill="#17386C" opacity=".14"></ellipse><ellipse cx="67.4" cy="102" rx="9" ry="2.4" fill="#17386C" opacity=".14"></ellipse></g><g stroke="#17386C" stroke-width=".55" stroke-linejoin="round"><polygon points="35.6,98.11 44.57,103.29 44.57,92.93 35.6,87.74" fill="#DBE6F7"></polygon><polygon points="35.6,87.74 44.57,92.93 53.55,87.74 44.57,82.56" fill="#EFF4FD"></polygon><polygon points="58.45,98.11 67.43,103.29 67.43,92.93 58.45,87.74" fill="#DBE6F7"></polygon><polygon points="58.45,87.74 67.43,92.93 76.4,87.74 67.43,82.56" fill="#EFF4FD"></polygon><polygon points="44.57,103.29 53.55,98.11 53.55,87.74 44.57,92.93" fill="#17386C"></polygon><polygon points="67.43,103.29 76.4,98.11 76.4,87.74 67.43,92.93" fill="#17386C"></polygon>
    <g data-still-arm=""><polygon points="45.25,59.61 20.59,73.85 25.64,76.77 50.3,62.53" fill="#DFEBFF"></polygon><polygon points="50.3,62.53 25.64,76.77 25.64,87.53 30.69,84.62 30.69,79.68 50.3,68.36" fill="#426BA4"></polygon><polygon points="24.51,85.2 26.48,85.9 28.52,84.58 26.55,83.88" fill="#83A8DA"></polygon><polygon points="25,87.48 26.97,88.18 26.48,85.9 24.51,85.2" fill="#426BA4"></polygon><polygon points="26.97,88.18 29,86.86 28.52,84.58 26.48,85.9" fill="#17386C"></polygon><polygon points="20.59,73.85 20.59,84.62 25.64,87.53 25.64,76.77" fill="#AFC8EE"></polygon></g><polygon points="56,99.52 76.4,87.74 76.4,64.18 56,75.96" fill="#9EB5D9"></polygon><polygon points="35.6,64.18 56,75.96 76.4,64.18 56,52.4" fill="#EDF3FF"></polygon><polygon points="35.6,87.74 56,99.52 56,75.96 35.6,64.18" fill="#E3EDFC"></polygon>
    <g data-still-arm=""><polygon points="22.18,74.23 24.15,74.93 22.84,68.78 20.87,68.08" fill="#426BA4"></polygon><polygon points="24.15,74.93 26.19,73.61 24.88,67.46 22.84,68.78" fill="#17386C"></polygon><polygon points="20.87,68.08 22.84,68.78 24.88,67.46 22.9,66.76" fill="#83A8DA"></polygon><polygon points="20.59,66.78 22.57,67.48 24.6,66.17 22.63,65.47" fill="#DFEBFF"></polygon><polygon points="20.87,68.08 22.84,68.78 22.57,67.48 20.59,66.78" fill="#AFC8EE"></polygon><polygon points="22.84,68.78 24.88,67.46 24.6,66.17 22.57,67.48" fill="#83A8DA"></polygon><polygon points="20.59,66.78 22.57,67.48 21.92,63.3" fill="#C4D3EE"></polygon><polygon points="22.57,67.48 24.6,66.17 21.92,63.3" fill="#83A8DA"></polygon></g><polygon points="39.32,80.1 59.74,79.29 60.23,83.41 39.8,84.22" fill="#DFEBFF"></polygon><polygon points="32.19,86.21 32.19,77.02 32.68,81.13 32.68,90.33" fill="#AFC8EE"></polygon><polygon points="60.23,89.24 32.68,90.33 32.68,81.13 39.8,80.85 39.8,84.22 60.23,83.41" fill="#426BA4"></polygon><polygon points="32.19,77.02 39.32,76.74 39.8,80.85 32.68,81.13" fill="#DFEBFF"></polygon>
    <g data-promptbook-robot-head="true"><polygon points="56,83.24000000000001 89.00999999999999,64.18 89.00999999999999,26.06000000000001 56,45.12000000000001" fill="#17386C"></polygon><polygon points="22.990000000000002,64.18 56,83.24000000000001 56,45.12000000000001 22.990000000000002,26.06000000000001" fill="#FFFFFF"></polygon><g transform="matrix(33.01 19.060000000000002 0 38.12 22.990000000000002 26.06000000000001)" fill="#FFFFFF" stroke="none"><rect x=".16" y=".23" width=".68" height=".54" rx=".095" fill="#111318"></rect><g data-promptbook-robot-eyes="true" transform="translate(0 0)"><rect x=".353" y=".385" width=".0422" height=".0842"></rect><rect x=".605" y=".385" width=".0422" height=".0842"></rect></g><rect x=".353" y=".553" width=".0422" height=".0422"></rect><rect x=".395" y=".595" width=".0422" height=".0422"></rect><rect x=".437" y=".637" width=".1262" height=".0422"></rect><rect x=".563" y=".595" width=".0422" height=".0422"></rect><rect x=".605" y=".553" width=".0422" height=".0422"></rect></g><polygon points="22.990000000000002,26.06000000000001 56,45.12000000000001 89.00999999999999,26.06000000000001 56,7.000000000000007" fill="#EEF3FF"></polygon><polygon points="56,7.000000000000007 22.990000000000002,26.06000000000001 56,26.06000000000001" fill="#17386C" stroke="none"></polygon></g></g>
  </g>
  <g id="subject"><g data-object="13">
  <g id="parcel" transform="translate(4 2)">
    <path d="M41 298 151 245 294 303 151 368Z" fill="#365380" opacity=".17" filter="url(#feather)"/>
    <path d="M42 298 150 245 266 302 149 361Z" fill="#1B345D" opacity=".09"/>
    <g stroke="#243E62" stroke-width="1.95" stroke-linejoin="round" stroke-linecap="round">
      <path d="M42 193 149 253 149 358 42 298Z" fill="url(#sun)"/>
      <path d="M149 253 256 193 256 298 149 358Z" fill="url(#edge)"/>
      <path d="M42 193 149 133 256 193 149 253Z" fill="url(#cardboard)"/>
    </g>
    <path d="M82 170 110 155 216 215 189 231Z" fill="url(#tape)"/>
    <path d="M189 231 216 215 216 254 211 253 209 259 204 258 201 264 196 263 194 268 189 267Z" fill="#DA651D"/>
    <path d="m95.5 163 107 60" fill="none" stroke="#984A1C" opacity=".57" stroke-width="1.5"/>
    <path d="m202.5 223 0 38" stroke="#9D4B20" opacity=".45" stroke-width="1.4"/>
    <path d="m42 193 107 60 107-60" stroke="#243E62" stroke-width="1.9" fill="none" stroke-linejoin="round"/>
    <path d="m45 192 104 58 103-58" stroke="#fff" stroke-width="1.75" opacity=".48"/>
    <path d="m146 255v99" stroke="#FFEDCF" stroke-width="2.1" opacity=".6"/>
    <g transform="matrix(1 .56 0 1 57 217)">
      <rect width="68" height="52" rx="2.5" y="1" fill="#AC7033" opacity=".26"/>
      <rect width="68" height="52" rx="2.5" fill="#FFFEF9"/>
      <path d="M6 8h22M6 14h33M6 19h27" stroke="#456081" stroke-width="2.2"/>
      <path d="M47 6h14v14H47z" fill="#E0EAF5"/>
      <path d="M49 8h4v4h-4zM55 8h4v5h-4zM49 14h5v4h-5zM56 15h3v3h-3z" fill="#334C6A"/>
      <path d="M7 27v18m6-18v18m5-18v18m7-18v18m11-18v18m4-18v18m8-18v18m8-18v18m5-18v18" stroke="#223853" stroke-width="1.2"/>
      <path d="M10 27v18m11-18v18m8-18v18m4-18v18m11-18v18m8-18v18m7-18v18" stroke="#223853" stroke-width="2.5"/>
    </g>
    <g transform="matrix(1 -.56 0 1 213 286)" fill="#624529" opacity=".86">
      <path d="M0 7 5 0l5 7H6.4v11H3.6V7ZM13 7l5-7 5 7h-3.6v11h-2.8V7ZM0 21h23v2.5H0Z"/>
    </g>
    <path d="m52 287 9 5m5 3 12 7m4 2 3 2" stroke="#A86832" stroke-width="2" opacity=".68"/>
  </g>
  <g class="rays" id="notice" transform="translate(-4 0)" stroke="#F39131" stroke-linecap="round" stroke-width="5.8">
    <path d="M85 130 63 119"/><path d="M109 109 96 84"/><path d="M141 99 145 79"/>
  </g>
  </g></g>
`;
