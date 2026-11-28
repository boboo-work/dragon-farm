/* ==========================================================================
   art.js — VẼ RỒNG BẰNG SVG (không dùng ảnh ngoài)
   DF.Art.dragon(typeId, stage, mood, opts) → chuỗi SVG
   - stage: egg | baby | adult ; mood: normal | happy | hungry
   - Mỗi loài có "form" (dáng): dragon | serpent | longdragon | bird | qilin
     và "deco" (trang trí): armor, crystal, snow, feather, heart, santa, ghost, fan, plume
   Phong cách: khối đổ bóng (gradient) + viền đậm kiểu sticker + mắt long lanh.
   ========================================================================== */
window.DF = window.DF || {};
(function (DF) {
  'use strict';
  let uid = 0;
  const has = (t, d) => (t.deco || []).includes(d);

  /* ---------- Màu sắc ---------- */
  function rgb(h) {
    h = h.replace('#', '');
    if (h.length === 3) h = h.split('').map(x => x + x).join('');
    const n = parseInt(h, 16);
    return [n >> 16 & 255, n >> 8 & 255, n & 255];
  }
  function mix(a, b, k) {
    const A = rgb(a), B = rgb(b);
    return '#' + A.map((v, i) => Math.round(v + (B[i] - v) * k).toString(16).padStart(2, '0')).join('');
  }
  const light = (h, k) => mix(h, '#ffffff', k);
  const dark = (h, k) => mix(h, '#000000', k);

  // Bộ gradient riêng cho mỗi hình (id không trùng nhau)
  function palette(c) {
    const id = 'g' + (++uid);
    const P = {
      OL: dark(c.spot, 0.42),                 // màu viền
      body: `url(#${id}b)`, belly: `url(#${id}y)`, wing: `url(#${id}w)`, horn: `url(#${id}h)`, iris: `url(#${id}e)`,
      seg: dark(c.belly, 0.22), c
    };
    P.defs = `<defs>
      <linearGradient id="${id}b" x1="0" y1="0" x2=".35" y2="1"><stop offset="0" stop-color="${light(c.body, 0.38)}"/><stop offset=".5" stop-color="${c.body}"/><stop offset="1" stop-color="${dark(c.body, 0.24)}"/></linearGradient>
      <linearGradient id="${id}y" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${light(c.belly, 0.55)}"/><stop offset="1" stop-color="${dark(c.belly, 0.1)}"/></linearGradient>
      <linearGradient id="${id}w" x1="1" y1="1" x2="0" y2="0"><stop offset="0" stop-color="${dark(c.wing, 0.2)}"/><stop offset=".55" stop-color="${c.wing}"/><stop offset="1" stop-color="${light(c.wing, 0.45)}"/></linearGradient>
      <linearGradient id="${id}h" x1="0" y1="1" x2=".2" y2="0"><stop offset="0" stop-color="${dark(c.horn, 0.22)}"/><stop offset="1" stop-color="${light(c.horn, 0.7)}"/></linearGradient>
      <radialGradient id="${id}e" cx=".5" cy=".7" r=".65"><stop offset="0" stop-color="${light(c.spot, 0.55)}"/><stop offset="1" stop-color="${dark(c.spot, 0.15)}"/></radialGradient>
    </defs>`;
    return P;
  }
  const ol = (P, w = 2.2) => `stroke="${P.OL}" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round"`;
  const shine = (x, y, rx, ry, rot = -20, o = 0.5) => `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="#fff" opacity="${o}" transform="rotate(${rot} ${x} ${y})"/>`;
  const mirror = inner => `<g transform="translate(120 0) scale(-1 1)">${inner}</g>`;
  const cheek = (x, y, r = 4.4) => `<ellipse cx="${x}" cy="${y}" rx="${r}" ry="${r * 0.6}" fill="#ff7f9e" opacity=".55"/>`;
  const sweat = (x, y) => `<path d="M${x} ${y} q3.5 6 0 8 q-3.5 -2 0 -8z" fill="#8fd3ff" stroke="#4aa3e0" stroke-width="1"/>`;

  /* ---------- Mắt long lanh ---------- */
  function eye(P, x, y, mood, s = 1) {
    if (mood === 'happy') {
      return `<path d="M${x - 5.5 * s} ${y + 1} Q${x} ${y - 6.5 * s} ${x + 5.5 * s} ${y + 1}" stroke="${P.OL}" stroke-width="${3.2 * s}" fill="none" stroke-linecap="round"/>`;
    }
    const brow = mood === 'hungry'
      ? `<path d="M${x - 5 * s} ${y - 10 * s} L${x + 4 * s} ${y - 8 * s}" stroke="${P.OL}" stroke-width="${2 * s}" stroke-linecap="round" transform="rotate(${x < 60 ? 12 : -12} ${x} ${y})"/>` : '';
    return `<g class="d-eyes">
      <ellipse cx="${x}" cy="${y}" rx="${5.8 * s}" ry="${7.2 * s}" fill="#2a1d22"/>
      <ellipse cx="${x}" cy="${y + 2.2 * s}" rx="${4.4 * s}" ry="${4.8 * s}" fill="${P.iris}"/>
      <ellipse cx="${x}" cy="${y + 2.6 * s}" rx="${2 * s}" ry="${2.8 * s}" fill="#160e11"/>
      <circle cx="${x + 1.9 * s}" cy="${y - 2.8 * s}" r="${2.2 * s}" fill="#fff"/>
      <circle cx="${x - 1.8 * s}" cy="${y + 3.6 * s}" r="${1 * s}" fill="#fff" opacity=".9"/>
    </g>${brow}`;
  }
  function mouth(P, mood, cx, y, s = 1) {
    if (mood === 'happy') return `<path d="M${cx - 6 * s} ${y - 1} Q${cx} ${y + 8 * s} ${cx + 6 * s} ${y - 1} Z" fill="#ff7d99" ${ol(P, 1.8)}/><path d="M${cx - 2.5 * s} ${y + 3.5 * s} Q${cx} ${y + 2 * s} ${cx + 2.5 * s} ${y + 3.5 * s}" stroke="#ffc2cf" stroke-width="1.4" fill="none"/>`;
    if (mood === 'hungry') return `<path d="M${cx - 5 * s} ${y + 4 * s} Q${cx} ${y - 1} ${cx + 5 * s} ${y + 4 * s}" fill="none" ${ol(P, 2.2)}/>`;
    return `<path d="M${cx - 6 * s} ${y} Q${cx - 3 * s} ${y + 3.5 * s} ${cx} ${y + 0.5} Q${cx + 3 * s} ${y + 3.5 * s} ${cx + 6 * s} ${y}" fill="none" ${ol(P, 2)}/>`;
  }

  /* ---------- Hiệu ứng ---------- */
  function aura(c) {
    const id = 'au' + (++uid);
    return `<defs><radialGradient id="${id}"><stop offset="0" stop-color="${light(c.horn, 0.3)}" stop-opacity=".85"/><stop offset=".5" stop-color="${c.wing}" stop-opacity=".35"/><stop offset="1" stop-color="${c.wing}" stop-opacity="0"/></radialGradient></defs>
      <circle class="d-aura" cx="60" cy="60" r="60" fill="url(#${id})"/>
      <g class="d-rays" opacity=".35" stroke="${light(c.horn, 0.5)}" stroke-width="3" stroke-linecap="round">
        ${[0, 45, 90, 135, 180, 225, 270, 315].map(a => `<path d="M60 8 V18" transform="rotate(${a} 60 60)"/>`).join('')}
      </g>`;
  }
  function orb(P, x, y, r) {
    const id = 'ob' + (++uid), c = P.c;
    return `<defs><radialGradient id="${id}" cx=".35" cy=".3"><stop offset="0" stop-color="#fff"/><stop offset=".4" stop-color="${light(c.wing, 0.3)}"/><stop offset="1" stop-color="${dark(c.spot, 0.1)}"/></radialGradient></defs>
      <circle class="d-orb" cx="${x}" cy="${y}" r="${r + 3}" fill="${c.wing}" opacity=".3"/>
      <circle class="d-orb" cx="${x}" cy="${y}" r="${r}" fill="url(#${id})" ${ol(P, 1.6)}/>`;
  }
  const flame = (x, y, s, col, P) => `<path class="d-flame" d="M${x} ${y} c${-7 * s} ${-6 * s} ${-4 * s} ${-15 * s} ${2 * s} ${-20 * s} c${-1 * s} ${7 * s} ${5 * s} ${8 * s} ${4 * s} ${13 * s} c${2 * s} ${-2 * s} ${3 * s} ${-5 * s} ${2 * s} ${-8 * s} c${6 * s} ${5 * s} ${5 * s} ${15 * s} ${-8 * s} ${15 * s} z" fill="${col}" ${ol(P, 1.4)} opacity=".95"/>`;
  const snowflake = (x, y, col) => `<g class="d-spark" stroke="${col}" stroke-width="2.2" stroke-linecap="round">
      <path d="M${x} ${y - 8} V${y + 8} M${x - 7} ${y - 4} L${x + 7} ${y + 4} M${x - 7} ${y + 4} L${x + 7} ${y - 4}"/></g>`;
  const sparkle = (x, y, s, col) => `<path class="d-spark" d="M${x} ${y - 5 * s} Q${x + 1} ${y - 1} ${x + 5 * s} ${y} Q${x + 1} ${y + 1} ${x} ${y + 5 * s} Q${x - 1} ${y + 1} ${x - 5 * s} ${y} Q${x - 1} ${y - 1} ${x} ${y - 5 * s}Z" fill="${col}"/>`;

  /* ======================================================================
     DÁNG 1: RỒNG (chibi, cánh dơi có gân, sừng cong)
     ====================================================================== */
  function formDragon(t, stage, mood, P) {
    const c = t.colors, adult = stage === 'adult';
    const feather = has(t, 'feather'), crystal = has(t, 'crystal');

    // Cánh
    let wing;
    if (feather) {
      wing = `<path d="M46 66 C36 46 22 30 6 24 C10 32 7 37 3 41 C11 44 11 49 7 55 C15 55 17 59 15 65 C23 63 29 66 31 72 C37 67 42 67 47 70 Z" fill="${P.wing}" ${ol(P)}/>
        <path d="M10 33 C18 36 26 40 34 48 M9 47 C18 49 26 52 36 58 M17 60 C25 61 31 63 38 66" stroke="${P.OL}" stroke-opacity=".35" stroke-width="1.4" fill="none"/>`;
    } else {
      wing = `<path d="M46 64 C42 48 32 30 16 20 C18 30 14 36 6 40 C14 44 16 50 12 58 C22 56 28 60 30 68 C36 64 42 64 46 68 Z" fill="${P.wing}" ${ol(P)}/>
        <path d="M45 64 L17 22 M44 65 L8 40 M44 66 L14 57" stroke="${P.OL}" stroke-opacity=".5" stroke-width="1.6" fill="none" stroke-linecap="round"/>
        ${crystal ? `<path d="M30 40 L24 30 L34 36 Z M22 48 L14 44 L24 44 Z" fill="#fff" opacity=".7"/>` : ''}`;
    }
    const wingS = adult ? wing : `<g transform="translate(46 66) scale(.6) translate(-46 -66)">${wing}</g>`;
    const wings = `<g class="d-wing wing-l">${wingS}</g>${mirror(`<g class="d-wing wing-r">${wingS}</g>`)}`;

    // Sừng & vây tai
    const hornL = adult
      ? `<path d="M48 32 C40 26 36 15 40 4 C45 13 51 20 57 27 Z" fill="${P.horn}" ${ol(P, 2)}/><path d="M42 12 C44 18 48 22 52 25" stroke="#fff" stroke-opacity=".6" stroke-width="1.4" fill="none"/>`
      : `<path d="M49 31 C45 27 43 22 45 16 C48 21 52 24 56 27 Z" fill="${P.horn}" ${ol(P, 1.8)}/>`;
    const fin = `<path d="M39 44 C30 41 25 34 25 27 C31 31 37 33 43 37 Z" fill="${P.wing}" ${ol(P, 1.8)}/>`;
    const santa = has(t, 'santa');

    // Trang trí
    const armor = has(t, 'armor') ? `
      <path d="M45 72 L60 67 L75 72 L73 93 L60 100 L47 93 Z" fill="${P.horn}" ${ol(P, 1.8)}/>
      <path d="M60 69 V98 M49 80 H71 M50 89 H70" stroke="${P.OL}" stroke-opacity=".4" stroke-width="1.3"/>
      <circle cx="60" cy="80" r="3.6" fill="${c.wing}" ${ol(P, 1.2)}/>${shine(58.6, 78.8, 1.2, 0.8, 0, 0.9)}` : '';
    const mask = has(t, 'armor') ? `
      <path d="M37 44 Q60 30 83 44 L80 50 Q60 40 40 50 Z" fill="${P.horn}" ${ol(P, 1.6)}/>
      <path d="M54 30 L60 20 L66 30 Z" fill="${P.horn}" ${ol(P, 1.6)}/><circle cx="60" cy="33" r="3.4" fill="${c.wing}" ${ol(P, 1.2)}/>` : '';
    const heart = has(t, 'heart') ? `<path d="M60 98 C48 90 49 80 55.5 80 C58 80 60 82 60 84.5 C60 82 62 80 64.5 80 C71 80 72 90 60 98Z" fill="${c.spot}" stroke="#fff" stroke-width="1.8"/>${shine(56, 84, 2, 1.2, 0, 0.8)}` : '';
    const hat = santa ? `
      <path d="M36 34 Q48 0 88 14 Q74 18 84 32 Z" fill="#e5383b" ${ol(P, 2)}/>
      <rect x="35" y="28" width="50" height="9" rx="4.5" fill="#fff" ${ol(P, 1.6)}/><circle cx="89" cy="14" r="5.5" fill="#fff" ${ol(P, 1.6)}/>` : '';
    const ghost = has(t, 'ghost') ? flame(57, 26, 1.05, '#a6ff7e', P) + flame(15, 52, 0.8, '#a6ff7e', P) : '';
    const snow = has(t, 'snow') ? snowflake(101, 24, '#8fd0ff') + snowflake(16, 18, '#c5e8ff') : '';
    const twinkle = crystal ? sparkle(100, 36, 1, '#fff') + sparkle(20, 30, 0.8, '#fff') : '';

    return `
      <!-- đuôi -->
      <g class="d-tail">
        <path d="M40 95 C22 103 8 95 10 77 C11 71 15 67 20 65 C18 75 22 85 38 85 Z" fill="${P.body}" ${ol(P)}/>
        <path d="M20 66 C13 62 11 54 14 48 C19 52 25 52 29 56 C25 58 22 62 20 66 Z" fill="${P.wing}" ${ol(P, 1.8)}/>
        <path d="M25 88 l-3 -7 l7 3 Z M15 80 l-6 -4 l7 -2 Z" fill="${P.wing}" ${ol(P, 1.3)}/>
      </g>
      ${ghost}
      ${wings}
      <!-- thân -->
      <ellipse cx="60" cy="84" rx="26" ry="23" fill="${P.body}" ${ol(P)}/>
      <ellipse cx="60" cy="89" rx="16" ry="15" fill="${P.belly}"/>
      <path d="M47 82 Q60 86 73 82 M45 90 Q60 94 75 90 M48 98 Q60 101 72 98" stroke="${P.seg}" stroke-width="1.5" fill="none" stroke-linecap="round"/>
      ${shine(46, 74, 5, 3, -30, 0.35)}
      ${armor}${heart}
      <!-- tay -->
      <path d="M37 79 C30 83 30 92 36 95 C39 91 41 87 42 82 Z" fill="${P.body}" ${ol(P, 1.8)}/>
      ${mirror(`<path d="M37 79 C30 83 30 92 36 95 C39 91 41 87 42 82 Z" fill="${P.body}" ${ol(P, 1.8)}/>`)}
      <!-- chân -->
      <ellipse cx="46" cy="104" rx="10" ry="6" fill="${P.body}" ${ol(P, 2)}/>
      <ellipse cx="74" cy="104" rx="10" ry="6" fill="${P.body}" ${ol(P, 2)}/>
      <path d="M41 108 v-3 M46 109 v-3 M51 108 v-3 M69 108 v-3 M74 109 v-3 M79 108 v-3" stroke="${P.OL}" stroke-width="1.4" stroke-linecap="round"/>
      <!-- đầu -->
      ${santa ? '' : hornL + mirror(hornL)}
      ${fin}${mirror(fin)}
      ${santa ? '' : `<path d="M53 28 L56.5 17 L60 26 L63.5 17 L67 28 Z" fill="${P.wing}" ${ol(P, 1.6)}/>`}
      <ellipse cx="60" cy="46" rx="24" ry="21" fill="${P.body}" ${ol(P)}/>
      ${shine(50, 33, 7, 3.5, -22, 0.5)}
      <ellipse cx="60" cy="57" rx="10" ry="5.5" fill="${light(c.body, 0.45)}" opacity=".7"/>
      <path d="M56.5 53.5 q1 -1 2 0 M61.5 53.5 q1 -1 2 0" stroke="${P.OL}" stroke-width="1.3" fill="none" stroke-linecap="round"/>
      ${mask}
      ${eye(P, 49, 45, mood)}${eye(P, 71, 45, mood)}
      ${cheek(39.5, 53)}${cheek(80.5, 53)}
      ${mouth(P, mood, 60, 60)}
      ${mood === 'hungry' ? sweat(82, 30) : ''}
      ${hat}${snow}${twinkle}`;
  }

  /* ======================================================================
     DÁNG 2: XÀ LONG cuộn tròn ôm ngọc
     ====================================================================== */
  function formSerpent(t, stage, mood, P) {
    const fin = `<path d="M44 40 L22 28 L28 39 L18 43 L30 46 L24 52 L40 50 Z" fill="${P.wing}" ${ol(P, 1.8)}/>`;
    return `
      <g class="d-tail">
        <path d="M88 99 C106 98 114 84 104 72" stroke="${P.OL}" stroke-width="12" fill="none" stroke-linecap="round"/>
        <path d="M88 99 C106 98 114 84 104 72" stroke="${P.body}" stroke-width="8" fill="none" stroke-linecap="round"/>
        <path d="M104 73 L112 60 L98 67 Z" fill="${P.wing}" ${ol(P, 1.6)}/>
      </g>
      <ellipse cx="58" cy="98" rx="35" ry="11.5" fill="${P.body}" ${ol(P)}/>
      <path d="M28 99 Q58 112 88 99" stroke="${P.belly}" stroke-width="5" fill="none" stroke-linecap="round"/>
      <path d="M34 101 v4 M44 104 v4 M54 105 v4 M64 105 v4 M74 104 v4" stroke="${P.seg}" stroke-width="1.2"/>
      <ellipse cx="58" cy="86" rx="27" ry="9.5" fill="${P.body}" ${ol(P)}/>
      <path d="M35 87 Q58 98 81 87" stroke="${P.belly}" stroke-width="4.5" fill="none" stroke-linecap="round"/>
      ${shine(44, 82, 6, 2, -6, 0.4)}
      <path d="M70 84 C84 72 80 58 64 54" stroke="${P.OL}" stroke-width="19" fill="none" stroke-linecap="round"/>
      <path d="M70 84 C84 72 80 58 64 54" stroke="${P.body}" stroke-width="15" fill="none" stroke-linecap="round"/>
      <path d="M67 82 C78 72 75 61 63 57" stroke="${P.belly}" stroke-width="6" fill="none" stroke-linecap="round"/>
      <g class="d-wing wing-l">${fin}</g>${mirror(`<g class="d-wing wing-r">${fin}</g>`)}
      <path d="M49 31 C45 26 44 19 47 13 C50 19 54 23 57 27 Z" fill="${P.horn}" ${ol(P, 1.6)}/>
      ${mirror(`<path d="M49 31 C45 26 44 19 47 13 C50 19 54 23 57 27 Z" fill="${P.horn}" ${ol(P, 1.6)}/>`)}
      <ellipse cx="60" cy="45" rx="21" ry="17" fill="${P.body}" ${ol(P)}/>
      ${shine(51, 34, 6, 3, -20, 0.5)}
      <path d="M53 30 L60 24 L67 30" stroke="${P.OL}" stroke-width="2" fill="none" stroke-linecap="round"/>
      <circle cx="60" cy="33" r="2.6" fill="${P.c.wing}" ${ol(P, 1)}/>
      ${eye(P, 51, 45, mood, 0.95)}${eye(P, 69, 45, mood, 0.95)}
      ${cheek(42, 52, 3.8)}${cheek(78, 52, 3.8)}
      ${mouth(P, mood, 60, 55, 0.9)}
      ${mood === 'hungry' ? sweat(80, 30) : ''}
      ${orb(P, 26, 76, 8)}
      ${sparkle(20, 62, 0.8, '#fff')}`;
  }

  /* ======================================================================
     DÁNG 3: RỒNG DÀI PHƯƠNG ĐÔNG (Long Vương)
     ====================================================================== */
  function formLong(t, stage, mood, P) {
    const c = t.colors;
    const D = 'M18 94 C32 70 48 106 64 86 C76 70 90 84 90 62';
    const leg = (x, y, flip) => `<path d="M${x} ${y} l${flip ? 6 : -6} 12 l${flip ? -3 : 3} 1 M${x + (flip ? 6 : -6)} ${y + 12} l${flip ? 4 : -4} 2 M${x + (flip ? 6 : -6)} ${y + 12} l0 4" stroke="${P.OL}" stroke-width="3.2" fill="none" stroke-linecap="round" stroke-linejoin="round"/>
      <path d="M${x} ${y} l${flip ? 6 : -6} 12" stroke="${c.body}" stroke-width="1.6" fill="none" stroke-linecap="round"/>`;
    return `
      <g class="d-tail">
        <path d="M17 96 C5 93 2 80 8 70 C10 79 14 84 20 88 C14 80 16 72 22 68 C22 78 25 86 30 90 Z" fill="${P.wing}" ${ol(P, 1.8)}/>
      </g>
      ${leg(34, 86)}${leg(60, 92)}${leg(80, 76, true)}
      <path d="${D}" stroke="${P.OL}" stroke-width="20" fill="none" stroke-linecap="round"/>
      <path d="${D}" stroke="${P.body}" stroke-width="16" fill="none" stroke-linecap="round"/>
      <path d="${D}" stroke="${dark(c.body, 0.25)}" stroke-opacity=".45" stroke-width="16" stroke-dasharray="1.5 4.5" fill="none"/>
      <path d="${D}" stroke="${P.belly}" stroke-width="5.5" fill="none" stroke-linecap="round" transform="translate(1.5 3.5)"/>
      <path d="${D}" stroke="#fff" stroke-opacity=".35" stroke-width="2.5" fill="none" stroke-linecap="round" transform="translate(-1.5 -4.5)"/>
      ${orb(P, 57, 64, 7)}
      <g class="d-mane"><path d="M82 58 C70 50 74 36 84 39 C80 28 94 24 97 33 C100 23 114 27 107 39 C116 40 114 52 104 51 Z" fill="${P.wing}" ${ol(P, 1.8)}/>
        <path d="M86 46 C88 40 92 38 96 38" stroke="#fff" stroke-opacity=".5" stroke-width="1.4" fill="none"/></g>
      <path d="M88 40 C86 33 84 27 82 20 M85 30 L78 26 M99 38 C100 31 102 25 105 19 M101 29 L108 26" stroke="${P.OL}" stroke-width="4.6" fill="none" stroke-linecap="round"/>
      <path d="M88 40 C86 33 84 27 82 20 M85 30 L78 26 M99 38 C100 31 102 25 105 19 M101 29 L108 26" stroke="${light(c.horn, 0.3)}" stroke-width="2.4" fill="none" stroke-linecap="round"/>
      <ellipse cx="94" cy="50" rx="14" ry="12" fill="${P.body}" ${ol(P)}/>
      <path d="M100 47 C108 46 116 50 116 56 C116 61 108 62 100 60 Z" fill="${P.body}" ${ol(P)}/>
      <path d="M101 57 C107 58 112 58 115 57" stroke="${P.OL}" stroke-width="1.4" fill="none"/>
      ${shine(89, 42, 5, 2.4, -20, 0.5)}
      <circle cx="112" cy="52" r="1.3" fill="${P.OL}"/>
      ${eye(P, 96, 47, mood, 0.78)}
      ${cheek(90, 56, 3.4)}
      ${mood === 'happy' ? `<path d="M103 60 Q109 66 115 60" fill="#ff7d99" ${ol(P, 1.5)}/>` : ''}
      <g class="d-whisker"><path d="M113 54 C121 50 124 41 118 34 M113 59 C123 63 122 74 114 79" stroke="${P.OL}" stroke-width="3.2" fill="none" stroke-linecap="round"/>
        <path d="M113 54 C121 50 124 41 118 34 M113 59 C123 63 122 74 114 79" stroke="${light(c.horn, 0.3)}" stroke-width="1.6" fill="none" stroke-linecap="round"/></g>
      ${mood === 'hungry' ? sweat(84, 30) : ''}
      ${sparkle(30, 60, 0.9, '#fff')}${sparkle(72, 100, 0.7, '#fff')}`;
  }

  /* ======================================================================
     DÁNG 4: CHIM THẦN (phượng hoàng / khổng tước)
     ====================================================================== */
  function formBird(t, stage, mood, P) {
    const c = t.colors;
    let tail = '';
    if (has(t, 'fan')) {
      for (let k = 0; k < 11; k++) {
        const a = -80 + k * 16;
        tail += `<g transform="rotate(${a} 58 84)">
          <path d="M58 84 C52 66 50 46 58 28 C66 46 64 66 58 84 Z" fill="${P.wing}" ${ol(P, 1.2)}/>
          <ellipse cx="58" cy="37" rx="5.2" ry="6.4" fill="${c.horn}" ${ol(P, 1)}/>
          <ellipse cx="58" cy="38" rx="3.4" ry="4.2" fill="${c.spot}"/>
          <circle cx="58" cy="38.6" r="1.7" fill="#14213d"/></g>`;
      }
      tail = `<g class="d-fan">${tail}</g>`;
    } else {
      const plume = (d, col, ex, ey) => `<path d="${d}" stroke="${P.OL}" stroke-width="10" fill="none" stroke-linecap="round"/>
        <path d="${d}" stroke="${col}" stroke-width="6.5" fill="none" stroke-linecap="round"/>
        <ellipse cx="${ex}" cy="${ey}" rx="6" ry="5" fill="${c.horn}" ${ol(P, 1.4)}/><circle cx="${ex}" cy="${ey}" r="2.6" fill="${c.spot}"/>`;
      tail = `<g class="d-tail">
        ${plume('M50 88 C34 94 22 106 8 100', c.wing, 6, 100)}
        ${plume('M50 84 C32 80 18 86 6 78', c.spot, 5, 78)}
        ${plume('M52 80 C38 66 24 64 10 54', light(c.body, 0.1), 9, 54)}
      </g>`;
    }
    const wing = `<path d="M60 70 C44 68 34 84 40 102 C44 98 48 99 50 96 C53 96 56 92 58 88 C62 86 64 82 64 78 Z" fill="${P.wing}" ${ol(P, 2)}/>
      <path d="M46 90 C50 86 54 82 58 78 M44 98 C49 92 54 88 60 84" stroke="${P.OL}" stroke-opacity=".35" stroke-width="1.3" fill="none"/>`;
    return `
      ${tail}
      <path d="M58 96 L56 108 M66 96 L68 108" stroke="${P.OL}" stroke-width="4.4" stroke-linecap="round"/>
      <path d="M58 96 L56 108 M66 96 L68 108" stroke="${c.horn}" stroke-width="2.4" stroke-linecap="round"/>
      <path d="M51 108 h10 M63 108 h10" stroke="${P.OL}" stroke-width="2.4" stroke-linecap="round"/>
      <ellipse cx="62" cy="80" rx="18" ry="20" fill="${P.body}" ${ol(P)}/>
      <ellipse cx="67" cy="85" rx="10.5" ry="13" fill="${P.belly}"/>
      <path d="M62 80 q3 3 6 0 M62 88 q3 3 6 0 M66 84 q3 3 6 0" stroke="${P.seg}" stroke-width="1.2" fill="none"/>
      <g class="d-wing wing-l">${wing}</g>
      <path d="M66 68 C71 60 71 55 69 48" stroke="${P.OL}" stroke-width="15" fill="none" stroke-linecap="round"/>
      <path d="M66 68 C71 60 71 55 69 48" stroke="${c.body}" stroke-width="11" fill="none" stroke-linecap="round"/>
      <g class="d-mane">
        <path d="M63 35 C58 28 54 22 52 14 M67 33 C67 26 67 20 68 11 M72 34 C76 27 80 22 85 16" stroke="${P.OL}" stroke-width="3.4" fill="none" stroke-linecap="round"/>
        <path d="M63 35 C58 28 54 22 52 14 M67 33 C67 26 67 20 68 11 M72 34 C76 27 80 22 85 16" stroke="${c.spot}" stroke-width="1.6" fill="none" stroke-linecap="round"/>
        <ellipse cx="52" cy="13" rx="3.6" ry="4.6" fill="${c.horn}" ${ol(P, 1.3)}/><ellipse cx="68" cy="10" rx="3.6" ry="4.6" fill="${c.wing}" ${ol(P, 1.3)}/><ellipse cx="85" cy="15" rx="3.6" ry="4.6" fill="${c.horn}" ${ol(P, 1.3)}/>
      </g>
      <circle cx="68" cy="44" r="13" fill="${P.body}" ${ol(P)}/>
      ${shine(63, 37, 4.5, 2.4, -25, 0.55)}
      <path d="M79 40 C86 41 92 44 94 47 C90 49 85 51 79 51 Z" fill="${P.horn}" ${ol(P, 1.6)}/>
      <path d="M80 46 L91 47" stroke="${P.OL}" stroke-width="1.1"/>
      ${eye(P, 72, 42, mood, 0.72)}
      ${cheek(73, 51, 3.2)}
      ${mood === 'hungry' ? sweat(56, 30) : ''}
      ${sparkle(96, 70, 0.9, '#fff')}`;
  }

  /* ======================================================================
     DÁNG 5: KỲ LÂN / LÂN
     ====================================================================== */
  function formQilin(t, stage, mood, P) {
    const c = t.colors;
    const leg = x => `<path d="M${x} 82 C${x - 1} 90 ${x} 96 ${x + 1} 101" stroke="${P.OL}" stroke-width="11" fill="none" stroke-linecap="round"/>
      <path d="M${x} 82 C${x - 1} 90 ${x} 96 ${x + 1} 101" stroke="${c.body}" stroke-width="7.5" fill="none" stroke-linecap="round"/>
      <path d="M${x - 4} 99 h10 v5 h-10 z" fill="${c.horn}" ${ol(P, 1.5)}/>
      <path d="M${x - 5} 92 C${x - 10} 90 ${x - 9} 86 ${x - 6} 85" stroke="${P.OL}" stroke-width="1.2" fill="${c.wing}"/>`;
    return `
      <g class="d-tail"><path d="M36 72 C18 72 12 56 22 48 C21 56 25 60 30 60 C24 52 32 42 42 50 C36 54 38 62 44 66 Z" fill="${P.wing}" ${ol(P, 1.8)}/>
        <path d="M24 56 C26 58 30 60 34 60" stroke="#fff" stroke-opacity=".5" stroke-width="1.3" fill="none"/></g>
      <g fill="#fff" ${ol(P, 1.2)} opacity=".95">
        <path d="M34 108 a5 5 0 0 1 8 -4 a5 5 0 0 1 9 1 a4 4 0 0 1 3 3 z"/><path d="M64 108 a5 5 0 0 1 8 -4 a5 5 0 0 1 9 1 a4 4 0 0 1 3 3 z"/>
      </g>
      ${leg(40)}${leg(50)}${leg(70)}${leg(80)}
      <ellipse cx="60" cy="75" rx="29" ry="16" fill="${P.body}" ${ol(P)}/>
      <path d="M40 83 Q60 92 80 83 Q60 86 40 83 Z" fill="${P.belly}"/>
      <path d="M42 70 q4 -5 8 0 M52 68 q4 -5 8 0 M62 68 q4 -5 8 0 M47 76 q4 -5 8 0 M57 75 q4 -5 8 0 M67 75 q4 -5 8 0" stroke="${P.OL}" stroke-opacity=".4" stroke-width="1.5" fill="none"/>
      ${shine(48, 66, 8, 2.6, -8, 0.4)}
      <path d="M78 72 C85 62 87 53 87 45" stroke="${P.OL}" stroke-width="18" fill="none" stroke-linecap="round"/>
      <path d="M78 72 C85 62 87 53 87 45" stroke="${c.body}" stroke-width="14" fill="none" stroke-linecap="round"/>
      <g class="d-mane"><path d="M77 70 C64 62 68 50 73 46 C66 38 76 26 84 30 C83 22 93 18 97 26 C101 21 109 26 104 33 C110 36 106 42 100 40" fill="${P.wing}" ${ol(P, 1.8)}/>
        <path d="M74 56 C76 50 79 46 82 42 M80 40 C82 36 86 32 90 30" stroke="#fff" stroke-opacity=".5" stroke-width="1.3" fill="none"/></g>
      <path d="M89 33 C89 24 91 16 95 8 C97 16 98 24 98 33 Z" fill="${P.horn}" ${ol(P, 1.8)}/>
      <path d="M91 27 h6 M91.5 21 h5" stroke="${P.OL}" stroke-opacity=".4" stroke-width="1.2"/>
      <ellipse cx="92" cy="42" rx="14" ry="12" fill="${P.body}" ${ol(P)}/>
      <path d="M98 40 C106 40 112 44 111 49 C110 54 103 54 97 52 Z" fill="${P.belly}" ${ol(P, 1.8)}/>
      <circle cx="108" cy="45" r="1.2" fill="${P.OL}"/>
      ${shine(87, 35, 5, 2.4, -20, 0.5)}
      ${eye(P, 94, 40, mood, 0.76)}
      ${cheek(89, 49, 3.2)}
      ${mood === 'happy' ? `<path d="M101 51 Q105 56 110 51" fill="#ff7d99" ${ol(P, 1.4)}/>` : `<path d="M101 51 Q105 ${mood === 'hungry' ? 49 : 53} 109 51" fill="none" ${ol(P, 1.6)}/>`}
      <path class="d-whisker" d="M99 54 C96 60 98 66 103 70" stroke="${P.OL}" stroke-width="4.4" fill="none" stroke-linecap="round"/>
      <path class="d-whisker" d="M99 54 C96 60 98 66 103 70" stroke="${c.wing}" stroke-width="2.4" fill="none" stroke-linecap="round"/>
      ${mood === 'hungry' ? sweat(80, 26) : ''}
      ${sparkle(24, 90, 0.8, '#fff')}`;
  }

  const FORMS = { dragon: formDragon, serpent: formSerpent, longdragon: formLong, bird: formBird, qilin: formQilin };

  /* ---------- Trứng (hoa văn theo độ hiếm) ---------- */
  function egg(t, nearHatch) {
    const c = t.colors, r = t.rarity || 'common';
    const P = palette(c);
    const rim = r === 'legendary' ? '#c98a00' : P.OL;
    const band = r === 'rare' || r === 'festival'
      ? `<path d="M27 70 L37 63 L48 70 L60 63 L72 70 L83 63 L93 70" stroke="${c.wing}" stroke-width="5" fill="none" stroke-linejoin="round"/>` : '';
    const crown = r === 'legendary'
      ? `<path d="M47 27 L51 15 L56 23 L60 11 L64 23 L69 15 L73 27 Z" fill="#ffd54a" stroke="#a86f00" stroke-width="1.6" stroke-linejoin="round"/>
         <circle cx="60" cy="21" r="2" fill="#ff5c6c"/>` : '';
    return `
    <svg class="dragon-svg is-egg${nearHatch ? ' near-hatch' : ''}" viewBox="0 0 120 120" aria-hidden="true">
      ${P.defs}
      ${r === 'legendary' ? aura(c) : ''}
      <ellipse cx="60" cy="110" rx="28" ry="6" fill="rgba(60,40,30,.16)"/>
      <g class="egg-wobble">
        <path d="M60 17 C85 17 96 56 96 76 C96 98 79 108 60 108 C41 108 24 98 24 76 C24 56 35 17 60 17 Z"
              fill="${P.belly}" stroke="${rim}" stroke-width="${r === 'legendary' ? 3.4 : 2.6}"/>
        ${band}
        <path d="M40 48 C46 44 52 50 48 56 C44 60 38 56 40 48Z" fill="${P.body}" ${ol(P, 1.4)}/>
        <path d="M66 74 C74 70 82 76 79 85 C76 91 66 89 66 82Z" fill="${P.body}" ${ol(P, 1.4)}/>
        <circle cx="50" cy="92" r="5.5" fill="${P.body}" ${ol(P, 1.4)}/>
        <circle cx="73" cy="45" r="4.5" fill="${P.body}" ${ol(P, 1.4)}/>
        ${shine(43, 40, 5, 11, 22, 0.7)}
        ${crown}
        ${nearHatch ? `<path d="M34 66 L44 58 L51 68 L60 57 L68 68 L77 59 L86 66" stroke="#5a3d2e" stroke-width="2.8"
              fill="none" stroke-linecap="round" stroke-linejoin="round"/>` : ''}
      </g>
    </svg>`;
  }

  DF.Art = {
    dragon(typeId, stage, mood = 'normal', opts = {}) {
      const t = DF.DRAGON_BY_ID[typeId] || DF.DRAGON_TYPES[0];
      if (stage === 'egg') return egg(t, opts.nearHatch);
      const adult = stage === 'adult';
      // Ảnh riêng do người chơi tải lên (Thư viện → chạm rồng → 🖼️ Dùng ảnh riêng)
      const img = DF.state && DF.state.customArt && DF.state.customArt[t.id];
      if (img && /^data:image\//.test(img)) {
        return `<div class="dragon-svg custom-wrap is-${stage}" style="transform:scale(${adult ? 1 : 0.8});transform-origin:50% 100%">
          <img class="custom-art d-bob-img" src="${img}" alt="${DF.esc(t.name)}" draggable="false"></div>`;
      }
      const P = palette(t.colors);
      const inner = (FORMS[t.form] || formDragon)(t, stage, mood, P);
      return `
      <svg class="dragon-svg is-${stage} mood-${mood} form-${t.form || 'dragon'}" viewBox="0 0 120 120" aria-hidden="true">
        ${P.defs}
        ${t.rarity === 'legendary' ? aura(t.colors) : ''}
        <ellipse cx="60" cy="111" rx="${adult ? 32 : 26}" ry="6" fill="rgba(60,40,30,.16)"/>
        <g transform="translate(60 110) scale(${adult ? 1 : 0.82}) translate(-60 -110)">
          <g class="d-bob">${inner}</g>
        </g>
      </svg>`;
    }
  };
})(window.DF);
