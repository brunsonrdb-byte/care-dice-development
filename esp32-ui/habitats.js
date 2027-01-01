/* Habitat library: data-driven scenes for the care game (plain script, global scope). */
const HABITAT_ARCHETYPES = [
  { id: 'general', label: 'General' },
  { id: 'companion', label: 'Companion animals' },
  { id: 'wild', label: 'Wild & woodland' }
];

const HABITAT_COLLECTIONS = {
  general: { label: 'General', archetype: 'general' },
  cat: { label: 'Cat', archetype: 'companion' },
  dog: { label: 'Dog', archetype: 'companion' },
  rabbit: { label: 'Rabbit', archetype: 'companion' },
  turtle: { label: 'Turtle', archetype: 'companion' },
  bear: { label: 'Bear', archetype: 'wild' },
  fox: { label: 'Fox', archetype: 'wild' },
  raccoon: { label: 'Raccoon', archetype: 'wild' },
  frog: { label: 'Frog', archetype: 'wild' },
  owl: { label: 'Owl', archetype: 'wild' },
  hedgehog: { label: 'Hedgehog', archetype: 'wild' }
};

/* Motif library: every function returns SVG markup for viewBox 0 0 400 600.
   Keep the lower ~45% (y > 330) mostly clear: motifs there hug the edges. */
const HB = (() => {
  const pa = (d, f, o) => `<path fill="${f}"${o != null ? ` opacity="${o}"` : ''} d="${d}"/>`;
  const ci = (x, y, r, f, o) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${f}"${o != null ? ` opacity="${o}"` : ''}/>`;
  const el = (x, y, rx, ry, f, o, rot) => `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="${f}"${o != null ? ` opacity="${o}"` : ''}${rot ? ` transform="rotate(${rot} ${x} ${y})"` : ''}/>`;
  const rc = (x, y, w, h, f, o) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${f}"${o != null ? ` opacity="${o}"` : ''}/>`;
  const ln = (d, c, w, o) => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"${o != null ? ` opacity="${o}"` : ''}/>`;
  const STAR_PTS = [[30, 40], [85, 110], [140, 30], [200, 85], [250, 25], [300, 120], [350, 55], [375, 160], [60, 190], [170, 170], [235, 200], [320, 215], [115, 235], [15, 120]];
  const BOOKS = ['#c9695d', '#e0b35c', '#5f8fb3', '#6fa078', '#a77ab5', '#d98f5c'];
  const HILLS = [
    ['M0 335 Q85 255 180 345 Q290 250 400 320', 'M0 400 Q110 350 220 408 Q320 350 400 390', 'M0 455 Q180 390 400 448'],
    ['M0 320 L60 270 L130 330 L210 285 L290 335 L350 290 L400 325', 'M0 390 Q100 340 200 395 Q300 345 400 385', 'M0 460 Q200 400 400 455'],
    ['M0 350 Q120 290 250 360 Q330 320 400 345', 'M0 410 Q150 350 300 415 Q360 395 400 405', 'M0 470 Q200 410 400 465'],
    ['M0 345 Q200 320 400 350', 'M0 405 Q200 385 400 410', 'M0 460 Q200 440 400 462'],
    ['M0 300 Q150 250 260 340 Q340 300 400 330', 'M0 390 Q100 330 250 400 Q350 360 400 380', 'M0 450 Q150 410 400 445']
  ];
  const tier = (x, b, h, w, c, snow) => {
    let s = '';
    for (let i = 0; i < 3; i++) {
      const ay = b - h + i * h * 0.28, by = b - h * (0.66 - 0.33 * i), hw = w * (0.6 + 0.2 * i);
      s += pa(`M${x} ${ay}L${x + hw} ${by}H${x - hw}Z`, c);
      if (snow) s += pa(`M${x} ${ay}L${x + hw * 0.45} ${ay + (by - ay) * 0.45}Q${x} ${ay + (by - ay) * 0.52} ${x - hw * 0.45} ${ay + (by - ay) * 0.45}Z`, snow);
    }
    return s + rc(x - 4, b, 8, 14, '#6b4a3a');
  };
  const each = (list, fn) => list.map(fn).join('');
  return {
    sun: (x, y, r, c) => ci(x, y, r * 1.6, c, 0.25) + ci(x, y, r, c, 0.9),
    moon: (x, y, r, c) => ci(x, y, r * 1.8, c, 0.16) + ci(x, y, r, c, 0.95) + ci(x - r * 0.3, y + r * 0.2, r * 0.2, '#8a96aa', 0.18) + ci(x + r * 0.3, y - r * 0.3, r * 0.14, '#8a96aa', 0.18),
    stars: (c) => each(STAR_PTS, (p, i) => ci(p[0], p[1], i % 3 ? 1.8 : 2.8, c, 0.85)),
    clouds: (c, y = 100) => `<g fill="${c}" opacity=".75"><ellipse cx="80" cy="${y}" rx="45" ry="15"/><ellipse cx="102" cy="${y - 10}" rx="26" ry="17"/><ellipse cx="270" cy="${y + 50}" rx="50" ry="13"/></g>`,
    mist: (c, y = 280) => el(120, y, 230, 24, c, 0.4) + el(300, y + 50, 200, 22, c, 0.4) + el(150, y + 95, 220, 20, c, 0.35),
    aurora: (c1, c2) => pa('M0 90Q100 30 200 95T400 60V140Q300 185 200 135T0 160Z', c1, 0.45) + pa('M0 150Q110 100 210 160T400 130V190Q300 230 200 185T0 215Z', c2, 0.35),
    peaks: (c1, c2, snow) => pa('M0 330L70 215L140 300L230 185L320 290L360 245L400 295V345H0Z', c1) + pa('M0 345L50 285L120 335L200 270L280 340L350 295L400 335V360H0Z', c2) +
      (snow ? pa('M70 215L50 250L68 243L86 254ZM230 185L205 228L228 218L248 232Z', snow) : ''),
    rain: (c) => each([...Array(22).keys()], (i) => ln(`M${(i * 53) % 400} ${(i * 97) % 420}l-9 26`, c, 1.6, 0.5)),
    snowfall: (c) => each([...Array(26).keys()], (i) => ci((i * 61) % 400, (i * 83) % 560 + 10, 1.5 + (i % 3), c, 0.8)),
    hills: (c1, c2, c3, s = 0) => HILLS[s].map((d, i) => pa(`${d}V600H0Z`, [c1, c2, c3][i])).join(''),
    room: (wall, floor, trim) => rc(0, 0, 400, 380, wall) + pa('M0 380H400V600H0Z', floor) + rc(0, 366, 400, 16, trim) +
      each([0, 1, 2, 3], (i) => ln(`M0 ${420 + i * 50}H400`, '#000', 1.5, 0.05)),
    window: (frame, glass, x, y, w, h, deco) => {
      let d = '';
      if (deco === 'rain') d = each([...Array(8).keys()], (i) => ln(`M${x + 12 + (i * 29) % (w - 10)} ${y + 10 + (i * 37) % (h - 40)}l-5 20`, '#fff', 2, 0.6));
      else if (deco === 'snow') d = each([...Array(14).keys()], (i) => ci(x + 8 + (i * 31) % (w - 12), y + 8 + (i * 47) % (h - 12), 2.4, '#fff', 0.9));
      else if (deco === 'stars') d = each([...Array(9).keys()], (i) => ci(x + 8 + (i * 37) % (w - 12), y + 8 + (i * 41) % (h - 30), 1.8, '#fff6cf', 0.9)) + ci(x + w - 34, y + 34, 16, '#f5f1d6', 0.95);
      else if (deco === 'sea') d = rc(x, y + h * 0.55, w, h * 0.45, '#6fb0c6') + ln(`M${x + 8} ${y + h * 0.7}q14 -8 28 0t28 0t28 0`, '#e8f6f8', 3, 0.8);
      else if (deco === 'city') d = each([0, 1, 2, 3, 4], (i) => rc(x + 6 + i * (w / 5), y + h * 0.5 - (i % 3) * 22, w / 6, h * 0.5 + (i % 3) * 22, '#7f7a98')) + each([0, 1, 2], (i) => rc(x + 14 + i * 42, y + h * 0.7, 6, 8, '#ffd878'));
      else if (deco === 'trees') d = ci(x + w * 0.25, y + h * 0.75, 34, '#6c9a6a') + ci(x + w * 0.7, y + h * 0.7, 40, '#7cae72');
      else if (deco === 'sun') d = ci(x + w * 0.7, y + h * 0.3, 20, '#fff2b0', 0.95) + el(x + w * 0.3, y + h * 0.28, 28, 10, '#fff', 0.75);
      else if (deco === 'moon') d = ci(x + w * 0.7, y + h * 0.3, 20, '#f4f1dc', 0.95) + each([0, 1, 2, 3], (i) => ci(x + 20 + i * 47, y + 20 + (i * 53) % 60, 2, '#fff', 0.9));
      return rc(x - 9, y - 9, w + 18, h + 18, frame) + rc(x, y, w, h, glass) + d + rc(x + w / 2 - 3, y, 6, h, frame) + rc(x, y + h / 2 - 3, w, 6, frame) + rc(x - 18, y + h + 9, w + 36, 12, frame);
    },
    roundwindow: (frame, glass, x, y, r) => ci(x, y, r + 8, frame) + ci(x, y, r, glass) + ln(`M${x - r} ${y}H${x + r}M${x} ${y - r}V${y + r}`, frame, 5),
    curtain: (c, c2) => pa('M0 0H70Q60 120 80 250Q40 270 0 250Z', c) + pa('M400 0H330Q340 120 320 250Q360 270 400 250Z', c) + ln('M30 0Q35 120 28 250M365 0Q362 120 372 250', c2, 3, 0.5),
    shelves: (c, x, w, h) => {
      let s = rc(x, 30, w, h, c);
      for (let r = 0; r < 4; r++) {
        const y = 38 + r * (h / 4);
        s += rc(x + 5, y + 4, w - 10, h / 4 - 10, '#000', 0.14);
        for (let k = 0; k < Math.floor((w - 14) / 11); k++) s += rc(x + 8 + k * 11, y + 14 - (k % 3) * 4, 8, h / 4 - 24 + (k % 3) * 4, BOOKS[(k + r * 2) % 6]);
        s += rc(x, y + h / 4 - 8, w, 5, c);
      }
      return s;
    },
    rug: (c1, c2) => el(200, 520, 150, 34, c1, 0.8) + el(200, 520, 112, 22, c2, 0.7),
    fort: (c1, c2) => pa('M0 40Q200 -10 400 40V300Q300 340 200 300Q100 340 0 300Z', c1) + pa('M0 40Q200 -10 400 40V90Q200 40 0 90Z', c2) + pa('M120 300Q200 120 280 300Z', '#2d2438', 0.35) + el(70, 440, 40, 26, c2) + el(335, 455, 44, 28, c1),
    trees: (trunk, c1, c2, s = 0, c3) => {
      if (!s) return `<g fill="${trunk}"><path d="M22 30H54L60 410H16Z"/><path d="M343 20H378L386 410H337Z"/></g><g fill="${c1}"><ellipse cx="30" cy="100" rx="90" ry="115"/><ellipse cx="370" cy="100" rx="95" ry="115"/></g><g fill="${c2}"><ellipse cx="100" cy="80" rx="70" ry="80"/><ellipse cx="305" cy="85" rx="75" ry="90"/></g>`;
      return each([[55, 250], [160, 280], [250, 255], [350, 285]], (p, i) => rc(p[0] - 6, p[1], 12, 150, trunk) + ci(p[0], p[1] - 10, 44 + (i % 2) * 8, c1) + ci(p[0] + 14, p[1] - 28, 28, c2) +
        (c3 ? ci(p[0] - 16, p[1] - 6, 5, c3) + ci(p[0] + 18, p[1] + 8, 5, c3) + ci(p[0] + 2, p[1] - 38, 5, c3) : ''));
    },
    pines: (c, snow, s = 0) => each(s ? [20, 65, 110, 155, 245, 290, 335, 380].map((x, i) => [x, 350, 100 + (i % 3) * 20, 22]) : [[28, 410, 230, 34], [82, 390, 160, 26], [345, 405, 210, 32], [388, 385, 150, 24]], (p) => tier(p[0], p[1], p[2], p[3], c, snow)),
    cedars: (c1, c2) => each([[22, 420, 340, 26, c1], [372, 420, 330, 28, c1], [76, 400, 240, 21, c2], [326, 395, 230, 21, c2]], (p) => tier(p[0], p[1], p[2], p[3], p[4])),
    birches: (leaf, trunk) => each([[28, 20, 410], [78, 50, 400], [328, 30, 405], [374, 10, 412]], (p) => rc(p[0] - 9, p[1], 18, p[2] - p[1], trunk) + each([0, 1, 2, 3, 4], (k) => rc(p[0] - 9, p[1] + 60 + k * 62, 9 + (k % 2) * 5, 5, '#5b5b60', 0.7))) +
      each([[40, 70, 80], [330, 60, 85]], (p) => el(p[0], p[1], p[2], 55, leaf, 0.8)),
    bamboo: (c1, c2) => each([20, 55, 95, 305, 345, 382], (x, i) => ln(`M${x} -10V440`, i % 2 ? c2 : c1, 12 + (i % 3) * 2) + each([0, 1, 2, 3, 4, 5], (k) => ln(`M${x - 8} ${60 + k * 70 + (i % 3) * 10}h16`, '#000', 2, 0.18))) +
      each([[40, 120, -35], [330, 190, 30], [75, 250, 25], [365, 90, -30]], (p) => el(p[0], p[1], 26, 6, c1, 0.9, p[2])),
    trunks: (c1, c2) => pa('M-5 0H70L58 430H-5Z', c1) + pa('M335 0H405V430H345Z', c1) + pa('M130 0H160L156 340H134Z', c2, 0.6) + pa('M240 0H262L258 340H244Z', c2, 0.5),
    beam: (c, x = 200) => pa(`M${x - 40} 0H${x + 10}L${x + 130} 440H${x - 90}Z`, c, 0.2),
    foliage: (c1, c2) => each([[20, 20, 60, 22, 40], [95, 10, 55, 20, 20], [200, 5, 60, 20, 0], [305, 8, 55, 20, -20], [385, 25, 60, 22, -40], [10, 130, 50, 18, 70], [392, 140, 50, 18, -70]], (p, i) => el(p[0], p[1], p[2], p[3], i % 2 ? c1 : c2, 0.95, p[4])) + each([[55, 70], [330, 75], [150, 55], [255, 52]], (p) => el(p[0], p[1], 42, 14, c2, 0.95, p[0] < 200 ? 50 : -50)),
    palms: (trunk, leaf) => each([[40, 400, 70], [350, 410, 60]], (p) => ln(`M${p[0]} ${p[1]}Q${p[0] + 10} 280 ${p[0] + (p[0] < 200 ? 20 : -20)} ${p[1] - p[2] - 130}`, trunk, 12) + each([-60, -20, 25, 65, 110], (a) => el(p[0] + (p[0] < 200 ? 20 : -20), p[1] - p[2] - 130, 46, 8, leaf, 1, a))),
    ferns: (c) => each([[30, 470], [370, 480], [75, 455]], (p) => each([-50, -25, 0, 25, 50], (a) => ln(`M${p[0]} ${p[1]}Q${p[0] + a} ${p[1] - 45} ${p[0] + a * 1.5} ${p[1] - 65}`, c, 5))),
    rocks: (c1, c2) => each([[40, 470, 42, 22], [370, 478, 38, 20], [330, 440, 26, 14]], (p, i) => el(p[0], p[1], p[2], p[3], i % 2 ? c1 : c2) + el(p[0] - 8, p[1] - 6, p[2] * 0.5, p[3] * 0.4, '#fff', 0.18)),
    crags: (c1, c2) => pa('M0 330L30 250L70 290L110 220L150 330Z', c1) + pa('M290 340L330 230L370 280L400 245V345Z', c1) + pa('M30 250L55 262L40 330L0 330Z', c2, 0.6),
    flowers: (c1, c2, c3) => each([[32, 515, c1], [100, 568, c2], [305, 512, c2], [372, 560, c1], [350, 585, c3], [20, 580, c3]], (p) => `<g>${ln(`M${p[0]} ${p[1] + 14}V${p[1] + 36}`, '#518d62', 3)}${ci(p[0], p[1], 7, p[2])}${ci(p[0], p[1], 2.6, '#ffd675')}</g>`),
    lavender: (c1, c2) => each([0, 1, 2, 3, 4, 5, 6], (i) => each([0, 1, 2, 3, 4], (k) => ln(`M${i * 60 - 10 + k * 12} ${420 + i * 4}l${(k - 2) * 2} -34`, k % 2 ? c1 : c2, 5))),
    grass: (c) => each([[30, 520], [80, 560], [330, 530], [372, 575], [300, 590]], (p) => ln(`M${p[0] - 6} ${p[1]}q4 -22 2 -34M${p[0]} ${p[1]}q0 -26 4 -40M${p[0] + 6} ${p[1]}q-2 -20 3 -30`, c, 3)),
    grain: (c1, c2) => each([...Array(14).keys()], (i) => ln(`M${i * 30 - 4} 460q${(i % 3) - 1} -70 ${(i % 2) * 6 - 2} -110`, c1, 4) + ci(i * 30 - 2 + (i % 2) * 5, 350, 6, c2)),
    water: (c1, c2, y = 360, h = 80) => `<path fill="${c1}" d="M0 ${y}Q100 ${y - 14} 200 ${y}T400 ${y}V${y + h}Q300 ${y + h + 14} 200 ${y + h}T0 ${y + h}Z"/>` + ln(`M30 ${y + 24}q18 -7 36 0t36 0M240 ${y + 48}q18 -7 36 0t36 0M120 ${y + 62}q14 -6 28 0t28 0`, c2, 3, 0.7),
    pond: (c1, c2, y = 380) => el(200, y + 35, 175, 40, c1) + el(200, y + 33, 140, 28, c2, 0.5),
    lilies: (pad, flower) => each([[90, 400], [170, 418], [260, 395], [320, 425]], (p, i) => el(p[0], p[1], 24, 8, pad) + (i % 2 ? el(p[0] + 4, p[1] - 6, 7, 6, flower) + ci(p[0] + 4, p[1] - 8, 2.5, '#ffe58a') : '')),
    lotus: (c1, c2) => each([[110, 392], [225, 410], [310, 388]], (p) => each([-40, -15, 15, 40], (a) => el(p[0], p[1] - 12, 6, 15, c1, 0.95, a)) + el(p[0], p[1] - 10, 6, 16, c2) + el(p[0] - 18, p[1] + 8, 20, 6, '#5d9a66')),
    waves: (c1, c2) => rc(0, 270, 400, 130, c1) + ln('M0 300q25 -10 50 0t50 0t50 0t50 0t50 0t50 0t50 0t50 0M0 345q25 -10 50 0t50 0t50 0t50 0t50 0t50 0t50 0t50 0', c2, 3, 0.8),
    floes: (c) => el(70, 330, 70, 12, c) + el(300, 352, 90, 14, c) + el(190, 305, 40, 7, c, 0.8) + pa('M0 350H400V385H0Z', '#9fc9dc', 0.6),
    shore: (c1, c2) => pa('M0 440Q100 380 200 430T400 410V600H0Z', c1) + pa('M0 480Q120 430 240 480T400 470V600H0Z', c2),
    waterfall: (c, x = 200) => pa(`M${x - 150} 0H${x + 150}L${x + 120} 260H${x - 120}Z`, '#6f7f78', 0.85) + rc(x - 30, 0, 60, 275, c, 0.85) + ln(`M${x - 14} 10V260M${x + 12} 0V270`, '#fff', 3, 0.7) + el(x, 285, 70, 14, '#fff', 0.55),
    fireflies: (c) => each([[60, 300], [130, 360], [190, 250], [280, 320], [340, 270], [90, 430], [310, 420], [230, 380]], (p) => ci(p[0], p[1], 9, c, 0.16) + ci(p[0], p[1], 3, c, 0.95)),
    lanterns: (c, glow) => ln('M0 70Q200 130 400 60', '#4d4030', 3) + each([[60, 98], [140, 116], [230, 118], [320, 98]], (p) => ci(p[0], p[1] + 8, 24, glow, 0.25) + el(p[0], p[1] + 8, 11, 15, c) + rc(p[0] - 5, p[1] - 8, 10, 4, '#4d4030')),
    mushrooms: (cap, spot) => each([[40, 480, 1], [355, 490, 1.2], [90, 520, 0.7]], (p) => rc(p[0] - 5 * p[2], p[1], 10 * p[2], 24 * p[2], '#f1e6cf') + pa(`M${p[0] - 24 * p[2]} ${p[1]}Q${p[0]} ${p[1] - 40 * p[2]} ${p[0] + 24 * p[2]} ${p[1]}Z`, cap) + ci(p[0] - 8 * p[2], p[1] - 12 * p[2], 3 * p[2], spot) + ci(p[0] + 9 * p[2], p[1] - 9 * p[2], 2.4 * p[2], spot)),
    log: (c1 = '#8a6446', c2 = '#a67c58') => rc(235, 395, 120, 40, c1) + el(235, 415, 14, 20, c2) + ln('M255 403H345M255 420H340', '#000', 2, 0.15) + pa('M300 395Q310 380 322 395Z', '#7fae6a'),
    burrow: (c, dark) => pa('M130 430Q135 330 200 325Q265 330 270 430Z', c) + pa('M150 430Q155 355 200 350Q245 355 250 430Z', dark),
    fence: (c) => rc(0, 352, 400, 9, c) + rc(0, 378, 400, 9, c) + each([...Array(9).keys()], (i) => rc(i * 50 + 12, 335, 13, 70, c)),
    barn: (c1, c2) => rc(285, 255, 95, 90, c1) + pa('M275 258L332 205L390 258Z', c2) + rc(317, 295, 30, 50, c2) + ln('M317 295L347 345M347 295L317 345', c1, 3),
    house: (c1, c2) => rc(40, 270, 90, 70, c1) + pa('M30 272L85 225L140 272Z', c2) + rc(58, 292, 16, 18, '#ffd878') + rc(96, 292, 16, 18, '#ffd878'),
    bridge: (c) => pa('M60 345H340V372H320Q300 330 260 372H140Q100 330 80 372H60Z', c) + rc(60, 335, 280, 12, c),
    planks: (c, c2) => pa('M0 420H400V470H0Z', c) + each([...Array(10).keys()], (i) => ln(`M${i * 42} 420V470`, c2, 2)) + ln('M0 420H400', c2, 4),
    pumpkins: (c1, c2) => each([[50, 500, 1], [350, 520, 1.2], [320, 560, 0.8]], (p) => el(p[0], p[1], 24 * p[2], 19 * p[2], c1) + el(p[0] - 10 * p[2], p[1], 11 * p[2], 18 * p[2], c2, 0.6) + rc(p[0] - 2, p[1] - 24 * p[2], 5, 8, '#5f7a43')),
    leafpile: (c1, c2) => el(65, 520, 52, 18, c1) + el(50, 508, 28, 12, c2) + el(340, 540, 46, 16, c2) + el(352, 530, 24, 10, c1),
    leaves: (c1, c2) => each([[45, 520, -25], [340, 535, 25], [110, 565, 0], [380, 580, 10], [20, 560, 30], [300, 590, -15]], (p, i) => el(p[0], p[1], 9, 4.5, i % 2 ? c1 : c2, 1, p[2])),
    branch: (c, leaf) => pa('M-10 330Q120 300 220 322T410 310V340Q300 360 200 342T-10 352Z', c) + each([[40, 318], [130, 312], [290, 326], [370, 316]], (p) => el(p[0], p[1] - 8, 22, 8, leaf, 0.95, p[0] < 200 ? -20 : 20)),
    vines: (c) => each([30, 90, 160, 240, 310, 370], (x, i) => ln(`M${x} 0Q${x + 14} ${80 + (i % 3) * 30} ${x - 6} ${150 + (i % 2) * 70}`, c, 4)) + each([[24, 160], [304, 210], [236, 180]], (p) => el(p[0], p[1], 8, 4, c, 1, 30)),
    vinebridge: (c) => ln('M-10 350Q200 420 410 350', c, 6) + ln('M-10 380Q200 450 410 380', c, 5) + each([...Array(11).keys()], (i) => ln(`M${i * 38} ${350 + 70 * Math.sin(Math.PI * (i * 38) / 400) * 0.9}v30`, c, 3)),
    glasshouse: (frame, glass) => rc(0, 0, 400, 340, glass, 0.35) + ln('M0 0Q200 -70 400 0M-10 340Q200 150 410 340M100 340Q100 60 140 0M300 340Q300 60 260 0M200 330V-10', frame, 5) + ln('M0 170H400', frame, 3),
    plants: (c1, c2) => each([[40, 440, 1], [355, 450, 1.2]], (p) => rc(p[0] - 20, p[1], 40, 36, '#b9704d') + each([-40, -15, 10, 35], (a) => ln(`M${p[0]} ${p[1]}Q${p[0] + a} ${p[1] - 40} ${p[0] + a * 1.2} ${p[1] - 70}`, a % 2 ? c1 : c2, 9))),
    skyline: (c, lit) => each([[0, 320, 60, 120], [60, 280, 50, 160], [115, 330, 60, 110], [260, 300, 55, 140], [320, 260, 80, 180]], (p, i) => rc(p[0], p[1], p[2], p[3], c) + rc(p[0] + 12, p[1] + 20, 8, 10, lit) + rc(p[0] + 32, p[1] + 50, 8, 10, lit)),
    distantlights: (c) => each([[40, 335], [70, 345], [330, 330], [365, 342]], (p) => rc(p[0], p[1], 14, 12, c) + ci(p[0] + 7, p[1] + 6, 14, c, 0.2)),
    driftwood: (c) => ln('M290 445Q300 340 350 335Q395 340 388 450', c, 14) + ln('M60 480Q150 470 240 485', c, 8, 0.8),
    planters: (c1, c2) => rc(10, 390, 90, 36, c1) + rc(300, 395, 90, 36, c1) + each([15, 40, 65, 90, 310, 340, 370], (x, i) => el(x, 384, 14, 14, c2)),
    spinner: (c1, c2) => ln('M310 90V190', '#6b6b70', 3) + each([0, 60, 120, 180, 240, 300], (a) => el(310, 90, 5, 28, a % 120 ? c1 : c2, 0.9, a)),
    bell: (c) => ln('M200 0V70', '#6b5a4a', 3) + pa('M180 105Q182 70 200 66Q218 70 220 105Z', c) + ci(200, 108, 5, '#6b5a4a'),
    windchime: (c) => rc(140, 70, 120, 8, '#8b6b4a') + each([155, 180, 205, 230, 245], (x, i) => ln(`M${x} 78V${120 + (i % 3) * 18}`, c, 5)),
    porch: (c1, c2) => rc(0, 0, 400, 12, c1) + rc(15, 0, 18, 360, c1) + rc(367, 0, 18, 360, c1) + rc(0, 345, 400, 22, c2) + each([40, 100, 160, 240, 300, 340], (x) => rc(x, 300, 9, 50, c2)),
    hay: (c1, c2) => el(60, 410, 42, 28, c1) + ln('M25 405H95M30 420H92', c2, 2) + el(330, 420, 38, 26, c1) + ln('M298 415H362M302 428H358', c2, 2),
    sandpath: (c) => pa('M130 600Q190 520 160 470Q150 440 200 410Q230 440 215 480Q260 540 300 600Z', c, 0.55),
    path: (c) => pa('M150 600Q175 520 190 470Q200 440 205 415Q215 440 225 470Q250 520 300 600Z', c, 0.6),
    stones: (c) => each([[70, 500, 28, 9], [300, 530, 30, 9], [150, 570, 26, 8], [350, 590, 22, 7]], (p) => el(p[0], p[1], p[2], p[3], c)),
    ladybug: (c) => ci(342, 500, 7, c) + ci(342, 495, 2, '#222'),
    blossoms: (c) => each([[40, 240], [75, 215], [150, 255], [255, 230], [340, 265], [365, 220]], (p, i) => ci(p[0], p[1], 4 + (i % 2) * 2, c, 0.9)),
    dew: (c) => each([[40, 500], [110, 555], [320, 510], [375, 565], [250, 590]], (p) => ci(p[0], p[1], 3, c, 0.85)),
    snowcover: (c) => pa('M0 460Q120 430 240 462T400 455V600H0Z', c, 0.85) + el(30, 440, 60, 14, c) + el(375, 448, 55, 12, c),
    sandpatch: (c) => el(60, 540, 60, 12, c, 0.5) + el(340, 555, 70, 12, c, 0.5)
  };
})();

function buildHabitatArt(motifs) {
  return motifs.map((m) => HB[m[0]](...m.slice(1))).join('');
}

// Spec: [collection, label, skyTop, skyBottom, motifs, tapEffect, tapText]
const HABITAT_SPECS = [
  // Bear
  ['bear', 'Spring Forest Clearing', '#bfe3ee', '#e6f2c9', [['sun', 320, 85, 36, '#fff6c0'], ['trees', '#7a5a43', '#a9d27c', '#8fc267', 1, '#f7c6d6'], ['hills', '#a6cf7e', '#86bb68', '#b9db8c', 0], ['log'], ['flowers', '#fff', '#f9d86c', '#f5a6c6']], 'leaves', 'A beetle peeks out from the log!'],
  ['bear', 'Highland Wildflower Meadow', '#a9d3ea', '#e3efd0', [['clouds', '#fff', 90], ['peaks', '#98acc4', '#7f9fa0', '#fff'], ['hills', '#a3c786', '#86b676', '#b7d98c', 2], ['flowers', '#f48fb1', '#b39ddb', '#ffd54f'], ['grass', '#6a9b57']], 'petals', 'Petals drift across the meadow!'],
  ['bear', 'Salmon River Bend', '#b6dcec', '#dcebc9', [['clouds', '#fff', 110], ['pines', '#4d7a5a', null, 1], ['hills', '#8bb383', '#6fa07a', '#9cc28c', 3], ['water', '#5aa0bd', '#d5eef5', 350, 110], ['rocks', '#9aa3a6', '#7e8a90']], 'ripple', 'A salmon leaps in the river!'],
  ['bear', 'Berry Hollow', '#cfe3d0', '#c6dba2', [['trees', '#6a4b3a', '#4f8a56', '#3d7048', 0], ['hills', '#7ea468', '#5f8a58', '#8fb372', 0], ['log'], ['flowers', '#9c3f7a', '#c25a8e', '#7a2f68']], 'leaves', 'The berry bush rustles!'],
  ['bear', 'Rainy Cedar Grove', '#9bb1b5', '#bfd0c4', [['cedars', '#2f5a4a', '#3f6e58'], ['mist', '#e4eeee', 300], ['hills', '#6f9680', '#5a8270', '#7da38b', 3], ['rain', '#fff'], ['rocks', '#7d8f93', '#617579']], 'ripple', 'Raindrops make rings in the puddle!'],
  ['bear', 'Golden Autumn Woods', '#f3d9a6', '#e9b878', [['sun', 80, 100, 34, '#fff0b8'], ['trees', '#7a5343', '#c4663a', '#e0963f', 0], ['hills', '#dcaa6c', '#c99a62', '#d9b070', 0], ['leafpile', '#d97b3c', '#f1b24c'], ['leaves', '#c45f3a', '#efb04a']], 'leaves', 'A golden leaf drifts by!'],
  ['bear', 'Alpine Ridge', '#a8c8e6', '#dfe7ea', [['clouds', '#fff', 80], ['peaks', '#8d9bb5', '#a6b3c4', '#fff'], ['hills', '#a9b79a', '#8fa384', '#b1c3a1', 1], ['crags', '#8a8f9a', '#6f7683'], ['rocks', '#8e949f', '#737a86']], 'butterfly', 'A small butterfly lands on a rock!'],
  ['bear', 'Ancient Redwood Grove', '#c8d8b8', '#a7c08c', [['beam', '#fff6c8', 150], ['beam', '#fff6c8', 260], ['trunks', '#8a4f3a', '#a2644a'], ['hills', '#4f7a4c', '#406b44', '#5f8a56', 3], ['ferns', '#2f6a3c']], 'sway', 'The ferns sway gently!'],
  ['bear', 'Bamboo Hideaway', '#d3ecd0', '#b5dcb0', [['bamboo', '#7fb26a', '#5f9a5a'], ['hills', '#8fc07a', '#6faa6a', '#a2cf86', 3], ['water', '#8fd0c8', '#eafaf6', 420, 40], ['grass', '#5f9a5a']], 'leaves', 'Bamboo leaves rustle softly!'],
  ['bear', 'Misty Cloud Forest', '#c9d6d6', '#a9bdb8', [['mist', '#fff', 220], ['trees', '#5f7a62', '#7fa08a', '#99b8a2', 1], ['mist', '#fff', 330], ['hills', '#7b9d87', '#668a78', '#8aab93', 0], ['rocks', '#6f8f7a', '#58786a']], 'glow', 'A bird shape glides through the mist!'],
  ['bear', 'Tropical Rainforest', '#cdeed6', '#9fd7a6', [['foliage', '#2f8f4c', '#46a85a'], ['hills', '#4f9f5a', '#3f8a52', '#63b068', 3], ['pond', '#5fc0c4', '#bdeef0', 400], ['ferns', '#2d7a45']], 'droplet', 'A droplet slides off a leaf!'],
  ['bear', 'Waterfall Pool', '#c2e0e8', '#a6d0c0', [['waterfall', '#e8f8fa', 200], ['hills', '#6fa07a', '#5a8c6c', '#7fb084', 3], ['pond', '#6cc0d2', '#d8f4f8', 390], ['ferns', '#2f7a4a'], ['rocks', '#8a9a9a', '#6f8082']], 'ripple', 'Water splashes in the pool!'],
  ['bear', 'Snowy Pine Trail', '#d7e3ee', '#f0f4f7', [['snowfall', '#fff'], ['pines', '#3e6a58', '#fff', 0], ['hills', '#eaf0f5', '#dde7ef', '#f6f9fb', 0], ['path', '#c9d6e2']], 'snow', 'Snow dusts down from the branch!'],
  ['bear', 'Arctic Ice Floe', '#d9e8f2', '#bcd8e8', [['clouds', '#fff', 90], ['floes', '#f4fafd'], ['hills', '#e8f3f9', '#d8e9f2', '#f2f8fb', 3]], 'ripple', 'A fish swims beneath the ice!'],
  ['bear', 'Aurora Coast', '#1c2a4f', '#3d5a82', [['stars', '#fff'], ['aurora', '#59e0b4', '#8f7bf0'], ['peaks', '#2f4468', '#3d5a82', '#cfe4f2'], ['shore', '#aac4d8', '#c8dbe8']], 'glow', 'The northern lights shimmer!'],
  ['bear', 'Starlit Lakeside', '#16213f', '#2d4a62', [['stars', '#fff'], ['moon', 320, 95, 30, '#f4f1d8'], ['pines', '#16322f', null, 1], ['hills', '#2a4f44', '#223f3b', '#335a4c', 3], ['pond', '#1d3f5a', '#9fb8d8', 385], ['fireflies', '#f6f08a']], 'glow', 'A firefly glows by the shore!'],

  // Cat
  ['cat', 'Sunny Window Nook', '#fbe8c2', '#f6d9a8', [['room', '#f7e4c6', '#d9a56e', '#fff3d8'], ['window', '#fff3d8', '#bfe4f2', 95, 55, 210, 190, 'sun'], ['beam', '#fff6c4', 120], ['rug', '#e8b588', '#f2cf9e']], 'dust', 'A bird flits by the window!'],
  ['cat', 'Rainy Reading Room', '#b4bfc8', '#8f9fb0', [['room', '#9a8f86', '#6f5444', '#5a4638'], ['shelves', '#5a4030', 10, 85, 280], ['window', '#5a4030', '#8fa2b3', 150, 60, 200, 190, 'rain'], ['rug', '#a85a50', '#c98a70']], 'ripple', 'A raindrop slides down the glass!'],
  ['cat', 'Flower Garden', '#bfe5ee', '#e6f2c8', [['clouds', '#fff', 90], ['hills', '#9bd08a', '#7fbf79', '#b4de93', 3], ['fence', '#fff6e4'], ['flowers', '#ffffff', '#f4a6c0', '#ffd75e']], 'butterfly', 'A butterfly flutters over the daisies!'],
  ['cat', 'Autumn Courtyard', '#f1d4a2', '#e8b980', [['house', '#c28a62', '#8a4f3a'], ['fence', '#a8694c'], ['hills', '#d4a46a', '#c28f5c', '#d9b072', 3], ['stones', '#a89580'], ['leaves', '#c45f3a', '#efb04a'], ['leafpile', '#d97b3c', '#f1b24c']], 'leaves', 'A leaf drifts across the stones!'],
  ['cat', 'Cozy Blanket Fort', '#f0d9e4', '#e8c4d4', [['room', '#d9a9bb', '#b57f8f', '#c68fa1'], ['fort', '#e58fa8', '#f4b3c4'], ['lanterns', '#fff0c0', '#ffe48a'], ['rug', '#f2c8d4', '#e8a8bc']], 'sway', 'The blanket ripples softly!'],
  ['cat', 'Greenhouse Corner', '#d7efe0', '#b9e0c4', [['room', '#d4ebd8', '#b88f6a', '#9a7a5a'], ['glasshouse', '#f5f9f5', '#cdeedd'], ['plants', '#3f9a5a', '#5fb274'], ['beam', '#fff6c4', 260]], 'droplet', 'A droplet falls from a leaf!'],
  ['cat', 'Moonlit Library', '#1f2a4a', '#33406a', [['room', '#3a3f68', '#2a2f52', '#4a4f7a'], ['shelves', '#5a4a6a', 8, 85, 290], ['shelves', '#5a4a6a', 307, 85, 290], ['window', '#6a5a7a', '#1d2f5a', 130, 70, 140, 190, 'moon'], ['rug', '#5a4a80', '#7a6aa0']], 'glow', 'A shadow moves in the moonlight!'],
  ['cat', 'Seaside Cottage', '#c9e8f0', '#eaf4ee', [['room', '#f2ead8', '#cba77c', '#ffffff'], ['window', '#ffffff', '#cdeaf4', 100, 60, 200, 190, 'sea'], ['curtain', '#8fc3d4', '#6fa3b8'], ['rug', '#bfe0e8', '#e8f4f6']], 'sway', 'The curtain sways in the sea breeze!'],
  ['cat', 'Snowy Window Seat', '#cfd8e6', '#b4c0d6', [['room', '#d9cdbf', '#a98a6c', '#8a6a52'], ['window', '#8a6a52', '#bcc9de', 90, 60, 220, 190, 'snow'], ['curtain', '#b84f4f', '#8a3a3a'], ['rug', '#c97a6a', '#e0a58a']], 'snow', 'A snowflake drifts past the pane!'],
  ['cat', 'Rooftop Garden', '#f0d8c4', '#f6e8d2', [['skyline', '#9c93b0', '#ffd878'], ['hills', '#bfe0a6', '#a2cf8e', '#b8dc9c', 3], ['planters', '#c88660', '#6fb36a'], ['fence', '#d9cfc0'], ['flowers', '#f4a6c0', '#ffd75e', '#ffffff']], 'petals', 'Petals drift over the rooftop!'],
  ['cat', 'Quiet Workshop', '#f2dfba', '#e6c995', [['room', '#d9bb8c', '#a8794a', '#8a5f3a'], ['shelves', '#8a5f3a', 12, 100, 270], ['window', '#8a5f3a', '#f8ecc8', 190, 75, 160, 170, 'sun'], ['lanterns', '#c8a070', '#ffe8a8'], ['beam', '#fff0b8', 230]], 'sway', 'A ribbon flutters on its hook!'],
  ['cat', 'Firefly Courtyard', '#1d2f4a', '#35506a', [['stars', '#fff'], ['house', '#5a4a6a', '#3a3050'], ['fence', '#3a4a5a'], ['hills', '#2f5a48', '#274a3e', '#386a52', 3], ['stones', '#6f7f8a'], ['fireflies', '#f6f08a']], 'glow', 'A firefly lights up the path!'],

  // Dog
  ['dog', 'Sunny Front Porch', '#bfe5f2', '#e4f2cc', [['clouds', '#fff', 100], ['hills', '#9fd08a', '#82bd78', '#b4dc92', 3], ['porch', '#f6ecd6', '#d8b98a'], ['windchime', '#f4c76a']], 'sway', 'The wind chime sways!'],
  ['dog', 'Wildflower Trail', '#aadbe8', '#e3efc8', [['clouds', '#fff', 80], ['hills', '#9ccb83', '#7fb872', '#b2db8c', 0], ['path', '#e8d8b0'], ['flowers', '#f48fb1', '#ffd54f', '#b39ddb'], ['grass', '#5f9a50']], 'petals', 'Petals drift down the trail!'],
  ['dog', 'Pebble Creek', '#b8e0ee', '#d8eec8', [['trees', '#6f5440', '#7fb872', '#5fa062', 1], ['hills', '#88b87a', '#6fa670', '#9cc686', 3], ['water', '#6ab4cf', '#d8f0f6', 380, 70], ['stones', '#a8b4b8']], 'ripple', 'A leaf floats down the creek!'],
  ['dog', 'Forest Adventure Path', '#cfe6c4', '#a9d08e', [['beam', '#fff6c8', 120], ['trees', '#6a4b3a', '#3f7a4a', '#5a9a5a', 0], ['hills', '#6f9f5c', '#5a8a52', '#80ae68', 3], ['path', '#d9c59a'], ['ferns', '#2f6a3c']], 'sway', 'The ferns rustle!'],
  ['dog', 'Sandy Cove', '#bfe6f2', '#f6edcf', [['clouds', '#fff', 90], ['waves', '#79c0d6', '#eaf8fb'], ['hills', '#f0dfae', '#e6cf96', '#f3e4b8', 2], ['driftwood', '#a88a6c'], ['sandpatch', '#d9c48a']], 'dust', 'A seashell appears in the sand!'],
  ['dog', 'Autumn Orchard', '#f3dcae', '#ebc690', [['trees', '#7a5343', '#d9873c', '#bf5f3a', 1, '#d9362f'], ['hills', '#d9b070', '#c99f60', '#d9b57a', 3], ['leafpile', '#d97b3c', '#f1b24c'], ['leaves', '#c45f3a', '#efb04a']], 'leaves', 'A leaf spins down from the tree!'],
  ['dog', 'Snowy Woodland Walk', '#d4e0ec', '#eef3f8', [['snowfall', '#fff'], ['pines', '#3e6a58', '#fff', 1], ['pines', '#2f5a4a', '#fff', 0], ['hills', '#ebf1f6', '#dce6ee', '#f6f9fb', 0], ['path', '#c9d6e2']], 'snow', 'Snow shakes loose from a pine!'],
  ['dog', 'Cozy Cabin Hearth', '#e8c08a', '#d9a36a', [['room', '#a8693f', '#7a4a2e', '#5a3a26'], ['window', '#5a3a26', '#9fb4cc', 130, 70, 140, 170, 'snow'], ['rug', '#b84f3a', '#e08a5a'], ['lanterns', '#d8a560', '#ffcf7a']], 'snow', 'Snow drifts past the cabin window!'],
  ['dog', 'Lavender Hills', '#cdbfe6', '#efdcf0', [['clouds', '#fff', 90], ['hills', '#b8a2d4', '#a58cc4', '#c9b4dc', 0], ['lavender', '#8a63b8', '#a47fd0'], ['grass', '#7a9a5a']], 'sway', 'A butterfly visits the lavender!'],
  ['dog', 'Farmhouse Meadow', '#b8dff0', '#e0efc8', [['clouds', '#fff', 90], ['barn', '#b84f46', '#8a3a36'], ['hills', '#a6d08a', '#8abb72', '#b8dc90', 3], ['fence', '#f1e6cf'], ['hay', '#e8c76a', '#c9a24a']], 'sway', 'A bird lands on the gate!'],
  ['dog', 'Moonlit Firefly Field', '#1c2650', '#3a4f78', [['stars', '#fff'], ['moon', 80, 90, 30, '#f4f1d8'], ['hills', '#2f5a52', '#264a47', '#386a5a', 0], ['fireflies', '#f6f08a'], ['grass', '#4f8a6a']], 'glow', 'A firefly glows in the grass!'],
  ['dog', 'Misty Mountain Overlook', '#b8c9de', '#d7e1ea', [['peaks', '#8a9ab8', '#a2b0c6', '#fff'], ['mist', '#fff', 300], ['hills', '#9db8a0', '#86a48c', '#aac6a8', 1], ['mist', '#fff', 380], ['path', '#d9d0b8']], 'glow', 'A distant bird glides past!'],

  // Rabbit
  ['rabbit', 'Clover Burrow', '#c6e8ee', '#dff0c4', [['hills', '#9fd08a', '#82bd78', '#a9d890', 4], ['burrow', '#7a5a43', '#3d2c26'], ['flowers', '#ffffff', '#f4a6c0', '#ffffff'], ['ladybug', '#d9362f'], ['grass', '#5fa050']], 'sway', 'A ladybug crawls past the burrow!'],
  ['rabbit', 'Wildflower Meadow', '#b0dcec', '#e4f2cc', [['sun', 90, 90, 34, '#fff4b9'], ['hills', '#a2d28c', '#86c27c', '#b7de94', 0], ['flowers', '#f48fb1', '#ffd54f', '#b39ddb'], ['grass', '#6aa557']], 'petals', 'A petal drifts by!'],
  ['rabbit', 'Dewdrop Garden', '#d4eef0', '#e2f4d0', [['hills', '#a2d4a6', '#86c48e', '#b4e0b0', 0], ['flowers', '#ffffff', '#c9e8f4', '#f4c6d8'], ['dew', '#e6f8ff'], ['grass', '#5fa07a']], 'droplet', 'A dewdrop rolls down a leaf!'],
  ['rabbit', 'Willow Creek Bank', '#c9e6e0', '#d9eec8', [['vines', '#8fc07a'], ['hills', '#98c986', '#7db574', '#aad592', 3], ['water', '#74b8cc', '#dcf2f4', 375, 75], ['grass', '#5f9a50']], 'ripple', 'A leaf floats along the creek!'],
  ['rabbit', 'Fernwood Hideaway', '#cde4cc', '#a8cf9a', [['trees', '#6a5040', '#4f8a56', '#6fa468', 0], ['hills', '#6f9f68', '#5a8a5c', '#80ae72', 3], ['ferns', '#2f6a3c'], ['rocks', '#7f9a88', '#5f7a68']], 'sway', 'A beetle trundles past the ferns!'],
  ['rabbit', 'Orchard Spring', '#cfe8f4', '#f0f4d8', [['trees', '#7a5a4a', '#f7d3de', '#fff0f4', 1, '#f4a6c0'], ['hills', '#a8d890', '#8cc880', '#b9e29c', 3], ['blossoms', '#fff'], ['grass', '#5fa050']], 'petals', 'Blossom petals float down!'],
  ['rabbit', 'Lavender Slope', '#d4c6ec', '#f0e0f2', [['sun', 320, 85, 32, '#fff4c8'], ['hills', '#bba6d8', '#a68ec8', '#c8b4de', 4], ['lavender', '#8a63b8', '#a47fd0'], ['flowers', '#fff', '#f9d86c', '#ffffff']], 'sway', 'A butterfly visits the lavender!'],
  ['rabbit', 'Rainy Burrow', '#aebfc8', '#8ea3a8', [['rain', '#fff'], ['hills', '#6f9078', '#5f8268', '#7a9c82', 4], ['burrow', '#6a4f3d', '#2f241f'], ['dew', '#dff4ff'], ['grass', '#4f7a5a']], 'ripple', 'Raindrops splash by the burrow!'],
  ['rabbit', 'Autumn Pumpkin Patch', '#f3d9a4', '#e8bb82', [['hills', '#d9ae6a', '#c9995a', '#dbb376', 0], ['pumpkins', '#e8832f', '#f6a458'], ['leafpile', '#d97b3c', '#f1b24c'], ['leaves', '#b4532e', '#efb04a']], 'leaves', 'A leaf tumbles across the patch!'],
  ['rabbit', 'Snowy Warren', '#d4dfec', '#eef3f8', [['snowfall', '#fff'], ['hills', '#eaf0f6', '#dce6ee', '#f6f9fb', 4], ['burrow', '#9bacbf', '#4a5468'], ['snowcover', '#fff']], 'snow', 'Snow loosens by the entrance!'],
  ['rabbit', 'Moonlit Clover Field', '#1d2a50', '#37507a', [['stars', '#fff'], ['moon', 310, 90, 30, '#f2f0dc'], ['hills', '#4a7a6a', '#3d6a5e', '#5a8a72', 0], ['fireflies', '#f6f08a'], ['flowers', '#d9e8f8', '#c4d8f0', '#e6f0fb']], 'glow', 'A soft glow appears in the clover!'],
  ['rabbit', 'Hillside Sunrise', '#f8c9a2', '#fce8bf', [['sun', 200, 250, 50, '#ffe29a'], ['peaks', '#c49aa8', '#d9b0a8', null], ['hills', '#a4cf84', '#8ebb74', '#b6da8e', 0], ['clouds', '#fff2e0', 100], ['grass', '#5f9a50']], 'ripple', 'A bird flies over the sunrise!'],


  // Turtle
  ['turtle', 'Sunlit Lily Pond', '#b8e4ee', '#e0f0c8', [['sun', 320, 85, 34, '#fff4b9'], ['hills', '#98cc86', '#7ab878', '#a8d690', 3], ['pond', '#5fb8c4', '#c8f0f2', 380], ['lilies', '#5fa86a', '#f4a6c6'], ['grass', '#5f9a60']], 'ripple', 'A dragonfly skims the pond!'],
  ['turtle', 'Stepping-Stone Creek', '#c0e2ee', '#dcefc8', [['trees', '#6f5440', '#7fb872', '#5fa062', 1], ['hills', '#88b87a', '#6fa670', '#9cc686', 3], ['water', '#6ab4cf', '#d8f0f6', 375, 80], ['stones', '#a8b4b8']], 'ripple', 'A leaf floats down the creek!'],
  ['turtle', 'Mossy Log Lagoon', '#c8e6d4', '#a8d4b4', [['trees', '#5f4a3a', '#4f8a56', '#6fa468', 0], ['hills', '#6fa078', '#5a8c6c', '#80b080', 3], ['pond', '#4f9a9c', '#b8e4e4', 390], ['log'], ['ferns', '#2f7a4a']], 'sway', 'A beetle crawls along the log!'],
  ['turtle', 'Lotus Garden Pond', '#f4dce6', '#e4f0d8', [['clouds', '#fff', 90], ['hills', '#a6d29a', '#8cc08a', '#b4dca6', 3], ['pond', '#6cbcc8', '#d8f2f4', 380], ['lotus', '#f4a6c0', '#ffd0e0'], ['grass', '#5f9a60']], 'petals', 'A lotus petal floats by!'],
  ['turtle', 'River Delta Reeds', '#d4e8d0', '#e6e8b8', [['sun', 90, 100, 34, '#fff0b0'], ['hills', '#b8c880', '#9fb870', '#c8d890', 3], ['water', '#74b4b8', '#d8f0ee', 370, 90], ['grass', '#8a9a48']], 'sway', 'A little fish ripples the water!'],
  ['turtle', 'Canyon Oasis', '#f6dcae', '#f0c694', [['sun', 310, 90, 34, '#fff0b8'], ['hills', '#c98a62', '#b8765a', '#e2aa78', 1], ['palms', '#7a5a3a', '#3f8a4f'], ['pond', '#5fb8c4', '#c8f0f2', 400], ['rocks', '#b8764f', '#9a5f46']], 'butterfly', 'A butterfly flits by the spring!'],
  ['turtle', 'Rainforest Waterfall', '#cdeed6', '#9fd7a6', [['foliage', '#2f8f4c', '#46a85a'], ['waterfall', '#e8f8fa', 200], ['hills', '#4f9f5a', '#3f8a52', '#63b068', 3], ['pond', '#5fc0c4', '#bdeef0', 395], ['ferns', '#2d7a45']], 'droplet', 'A droplet falls from a broad leaf!'],
  ['turtle', 'Clover Meadow Pond', '#bfe6f0', '#e0f2c8', [['clouds', '#fff', 90], ['hills', '#9fd08a', '#82bd78', '#a9d890', 0], ['pond', '#6cbcc8', '#d8f2f4', 395], ['flowers', '#fff', '#f9d86c', '#c4a6e6'], ['ladybug', '#d9362f']], 'sway', 'A ladybug climbs the clover!'],
  ['turtle', 'Sunset Tidal Inlet', '#f4a98a', '#f8d6a2', [['sun', 200, 270, 46, '#ffe29a'], ['waves', '#e8987a', '#ffe0b8'], ['hills', '#c98a6f', '#b3745f', '#d9a07a', 2], ['rocks', '#8a6a62', '#6f5450'], ['sandpatch', '#f0d09a']], 'ripple', 'A seabird glides over the inlet!'],
  ['turtle', 'Moonlit Lagoon', '#18264a', '#2f4f72', [['stars', '#fff'], ['moon', 300, 95, 32, '#f4f1d8'], ['palms', '#2a3a4a', '#2f6a5a'], ['hills', '#2a5a5a', '#224a50', '#2f6a62', 3], ['pond', '#1f4f6f', '#a8c8e8', 385], ['fireflies', '#9ff0d0']], 'glow', 'A soft glow drifts along the shore!'],
  ['turtle', 'Autumn Maple Lake', '#f3d6a2', '#e8b880', [['trees', '#6f4a3a', '#c4503a', '#e0873c', 0], ['hills', '#d4a46a', '#c28f5c', '#d9b072', 3], ['pond', '#6aa0b4', '#d8ecf0', 390], ['planks', '#a87a50', '#8a5f3a'], ['leaves', '#c45f3a', '#efb04a']], 'leaves', 'A leaf settles on the water!'],
  ['turtle', 'Snowfall Conservatory', '#cfdbe8', '#b4c6d8', [['glasshouse', '#f5f9fc', '#dbe8f4'], ['snowfall', '#fff'], ['hills', '#a8c8a8', '#8fb898', '#b4d4b0', 3], ['pond', '#6cb8c4', '#d8f2f4', 395], ['plants', '#3f9a5a', '#5fb274']], 'snow', 'Snowflakes drift past the glass!'],

  // Fox
  ['fox', 'Fern Den', '#cde4c6', '#a8cf94', [['trees', '#6a4b3a', '#3f7a4a', '#5a9a5a', 0], ['hills', '#6f9f5c', '#5a8a52', '#80ae68', 4], ['burrow', '#6a4b3a', '#2f241f'], ['ferns', '#2f6a3c']], 'sway', 'A beetle passes the fern den!'],
  ['fox', 'Sandstone Dusk', '#9a83a8', '#f0b08a', [['sun', 300, 120, 40, '#ffe1aa'], ['hills', '#ad6b65', '#ca866b', '#e4aa80', 1], ['crags', '#9a5a5a', '#7a4650'], ['sandpatch', '#c88668']], 'dust', 'A lizard shape scurries by!'],
  ['fox', 'Northern Snowfield', '#d0dcea', '#eef3f8', [['snowfall', '#fff'], ['pines', '#3e6a58', '#fff', 1], ['hills', '#ebf1f6', '#dce6ee', '#f6f9fb', 2], ['snowcover', '#fff']], 'snow', 'A snowflake tumbles from the pine!'],
  ['fox', 'Maple Leaf Hollow', '#f2d4a0', '#e6b378', [['trees', '#6f4a3a', '#c4402f', '#e87a3a', 0], ['hills', '#d4a06a', '#c28a58', '#d8ae70', 0], ['burrow', '#6a4030', '#2f2018'], ['leafpile', '#d9622f', '#f1b24c'], ['leaves', '#c45f3a', '#efb04a']], 'leaves', 'A leaf swirls around the hollow!'],
  ['fox', 'Moonlit Birch Grove', '#1d2850', '#36507a', [['stars', '#fff'], ['moon', 200, 90, 32, '#f4f1d8'], ['birches', '#5a8a9a', '#e6ecef'], ['hills', '#3f6a6a', '#335a5e', '#4a7a72', 3], ['path', '#9ab0c0']], 'glow', 'An owl shape glides by!'],
  ['fox', 'Spring Blossom Meadow', '#c0e4f2', '#e8f4d0', [['sun', 90, 90, 34, '#fff4b9'], ['trees', '#7a5a4a', '#f9d6e0', '#fff0f4', 1, '#f4a6c0'], ['hills', '#a8d890', '#8cc880', '#b9e29c', 0], ['flowers', '#f48fb1', '#ffffff', '#ffd54f']], 'petals', 'A petal follows the breeze!'],
  ['fox', 'Woodland Stream', '#c4e4d4', '#b0d8a8', [['trees', '#6a4b3a', '#4f8a56', '#6fa468', 0], ['hills', '#7eae70', '#689a68', '#90bc7c', 3], ['water', '#6ab4cf', '#d8f0f6', 385, 70], ['stones', '#9aa4a8'], ['ferns', '#2f6a3c']], 'ripple', 'A leaf drifts down the stream!'],
  ['fox', 'Windy Heather Hills', '#c6c4e4', '#e6d6ea', [['clouds', '#fff', 90], ['hills', '#a89cc4', '#9488b4', '#b6a8cc', 4], ['lavender', '#8a5aa0', '#b07ac0'], ['grass', '#7a8a5a']], 'sway', 'The heather bends in the wind!'],
  ['fox', 'Rainy Cedar Den', '#9bb0b4', '#bccfc2', [['cedars', '#2f5a4a', '#3f6e58'], ['hills', '#6f9680', '#5a8270', '#7da38b', 3], ['burrow', '#5a4030', '#241a16'], ['rain', '#fff'], ['dew', '#dff4ff']], 'ripple', 'Rain rings the puddle!'],
  ['fox', 'Coastal Dunes', '#bfe4f0', '#f4ead0', [['clouds', '#fff', 80], ['waves', '#79c0d6', '#eaf8fb'], ['hills', '#f0dca8', '#e6c88e', '#f3e2b4', 2], ['grass', '#7a9a58'], ['sandpatch', '#d9c48a']], 'sway', 'A seabird flies over the dunes!'],
  ['fox', 'Starlit Clearing', '#141d42', '#2d4568', [['stars', '#fff'], ['pines', '#16322f', null, 1], ['hills', '#2a4f44', '#223f3b', '#335a4c', 0], ['fireflies', '#f6f08a'], ['grass', '#4f8a6a']], 'glow', 'A firefly glows nearby!'],
  ['fox', 'Twilight Village Edge', '#7a6aa8', '#f0b49a', [['stars', '#fff'], ['house', '#5a4a6a', '#3a3050'], ['distantlights', '#ffd878'], ['hills', '#5f7a5a', '#4f6a50', '#70905f', 3], ['path', '#c8b8a0'], ['bell', '#d8a85a']], 'sway', 'A hanging bell sways!'],

  // Raccoon
  ['raccoon', 'Moonlit Creek', '#1c2650', '#3a5078', [['stars', '#fff'], ['moon', 90, 90, 30, '#f4f1d8'], ['bridge', '#6f7a88'], ['hills', '#3f6a60', '#335a54', '#4a7a68', 3], ['water', '#2a5a7a', '#a8c8e8', 385, 70]], 'ripple', 'A leaf floats under the bridge!'],
  ['raccoon', 'Hollow-Tree Home', '#cde4c6', '#a4cc92', [['trees', '#6a4b3a', '#3f7a4a', '#5a9a5a', 0], ['hills', '#6f9f5c', '#5a8a52', '#80ae68', 4], ['burrow', '#7a5a43', '#2f241f'], ['ferns', '#2f6a3c']], 'leaves', 'A beetle appears at the hollow!'],
  ['raccoon', 'Rainy City Courtyard', '#8f9db0', '#a9b3c0', [['skyline', '#6a7088', '#ffd878'], ['rain', '#fff'], ['hills', '#7a8494', '#6a7484', '#8a94a2', 3], ['stones', '#9aa4b0'], ['dew', '#e6f4ff']], 'ripple', 'A ripple spreads in the puddle!'],
  ['raccoon', 'Rooftop Garden', '#f2c9a8', '#f8e3c4', [['skyline', '#8f86a8', '#ffd878'], ['spinner', '#f4a64a', '#4fa0c4'], ['hills', '#bfe0a6', '#a2cf8e', '#b8dc9c', 3], ['planters', '#c88660', '#6fb36a'], ['fence', '#d9cfc0']], 'sway', 'The wind spinner turns!'],
  ['raccoon', 'Autumn Park', '#f3d6a2', '#e8b880', [['trees', '#6f4a3a', '#c4503a', '#e0873c', 0], ['hills', '#d4a46a', '#c28f5c', '#d9b072', 3], ['path', '#e8d0a0'], ['leaves', '#c45f3a', '#efb04a']], 'leaves', 'Leaves tumble down the path!'],
  ['raccoon', 'Old Barn Loft', '#d9b074', '#c28c52', [['room', '#a87a48', '#7a5230', '#5a3a22'], ['roundwindow', '#5a3a22', '#f8e8b0', 200, 130, 62], ['beam', '#fff0b8', 140], ['hay', '#e8c76a', '#c9a24a']], 'dust', 'A shaft of light drifts across!'],
  ['raccoon', 'Firefly Hollow', '#101a3c', '#27436a', [['stars', '#fff'], ['trees', '#2a3f38', '#1f4a3f', '#2a5a48', 0], ['hills', '#2a4f44', '#223f3b', '#335a4c', 3], ['fireflies', '#f6f08a'], ['mushrooms', '#6a63b8', '#d8dcff']], 'glow', 'A firefly drifts through the hollow!'],
  ['raccoon', 'Lakeside Boardwalk', '#c4e4f0', '#e0eed0', [['clouds', '#fff', 90], ['hills', '#98c486', '#7db078', '#a8d090', 3], ['water', '#6ab4cf', '#d8f0f6', 340, 80], ['planks', '#a8825a', '#7a5a3a'], ['grass', '#5f9a50']], 'ripple', 'A fish ripples the still water!'],
  ['raccoon', 'Snowy Tree Hollow', '#d0dae8', '#eef2f8', [['snowfall', '#fff'], ['trees', '#6a5a52', '#6a8a7a', '#8aa89a', 0], ['hills', '#ebf1f6', '#dce6ee', '#f6f9fb', 4], ['burrow', '#8a6f5a', '#3a2c26'], ['snowcover', '#fff']], 'snow', 'A snowflake floats to the entrance!'],
  ['raccoon', 'Orchard at Dusk', '#9a7aa8', '#f0b090', [['sun', 80, 280, 40, '#ffd9a0'], ['trees', '#5a4048', '#6a5a6a', '#8a6a78', 1, '#e0623a'], ['hills', '#6f7a58', '#5f6a50', '#7f8a60', 3], ['leaves', '#a85a3a', '#e0a050']], 'sway', 'A branch sways gently!'],
  ['raccoon', 'Lantern Festival Garden', '#1f2850', '#3a4a78', [['stars', '#fff'], ['lanterns', '#e84f4a', '#ffc87a'], ['hills', '#2f5a52', '#264a48', '#386a5a', 3], ['pond', '#2a4a6f', '#ffc87a', 405], ['path', '#8a95b0']], 'glow', 'Lantern light wobbles in the pond!'],
  ['raccoon', 'Rocky Riverbank', '#bcdcea', '#d4e8c8', [['crags', '#8a9296', '#6f787e'], ['hills', '#8ab482', '#76a47a', '#98c088', 3], ['water', '#62aecb', '#d8f0f6', 360, 100], ['rocks', '#9aa4a8', '#7e8a90']], 'ripple', 'A leaf catches in the current!'],


  // Frog
  ['frog', 'Lily Pad Pond', '#bfe6ee', '#e0f2c8', [['sun', 320, 85, 34, '#fff4b9'], ['hills', '#98cc86', '#7ab878', '#a8d690', 3], ['pond', '#5fb8c4', '#c8f0f2', 385], ['lilies', '#4fa05f', '#f6a6c6']], 'ripple', 'A dragonfly hovers by the pond!'],
  ['frog', 'Rainy Mushroom Glade', '#a8bcc0', '#90a8a0', [['trees', '#5f4a3a', '#3f7a52', '#5a9a68', 0], ['hills', '#5f8a6a', '#4f7a60', '#6f9a74', 3], ['rain', '#fff'], ['mushrooms', '#d9625a', '#fff'], ['dew', '#e6f8ff']], 'droplet', 'A raindrop bounces off a cap!'],
  ['frog', 'Mossy Creek', '#c6e4d0', '#acd4a8', [['trees', '#5f4a3a', '#4f8a56', '#6fa468', 0], ['hills', '#6f9f68', '#5a8a60', '#80ae72', 3], ['water', '#5aa8bd', '#d8f0f4', 385, 70], ['rocks', '#6f9a70', '#58805e']], 'ripple', 'A leaf drifts along the creek!'],
  ['frog', 'Firefly Marsh', '#2a2f58', '#4a5f78', [['stars', '#fff'], ['moon', 90, 95, 28, '#f4f1d8'], ['hills', '#3f6a58', '#335a4e', '#4a7a60', 3], ['pond', '#2a5a6a', '#a8d0d8', 395], ['grass', '#6a8a48'], ['fireflies', '#f6f08a']], 'glow', 'A firefly blinks over the marsh!'],
  ['frog', 'Lotus Pond', '#f4dce6', '#e4f0d8', [['clouds', '#fff', 90], ['hills', '#a6d29a', '#8cc08a', '#b4dca6', 3], ['pond', '#6cbcc8', '#d8f2f4', 380], ['lotus', '#f4a6c0', '#ffd0e0']], 'petals', 'A petal settles beside a lily pad!'],
  ['frog', 'Rainforest Leaf Pool', '#cdeed6', '#9fd7a6', [['foliage', '#2f8f4c', '#46a85a'], ['hills', '#4f9f5a', '#3f8a52', '#63b068', 3], ['pond', '#5fc0c4', '#bdeef0', 405], ['ferns', '#2d7a45']], 'droplet', 'A drop rolls toward the pool!'],
  ['frog', 'Willow Wetland', '#cde6d4', '#d8eec0', [['vines', '#8fc07a'], ['vines', '#a8d08a'], ['hills', '#98c986', '#7db574', '#aad592', 3], ['pond', '#74b8c0', '#dcf2f2', 395], ['grass', '#5f9a50']], 'sway', 'A breeze stirs the willow leaves!'],
  ['frog', 'Moonlit Reed Pond', '#18264a', '#334f70', [['stars', '#fff'], ['moon', 300, 90, 32, '#f4f1d8'], ['hills', '#4a6a6a', '#3d5a5e', '#587a74', 3], ['pond', '#1f4a68', '#bcd4ec', 395], ['grass', '#7a9a88']], 'ripple', 'A moth shadow crosses the water!'],
  ['frog', 'Wildflower Spring', '#bfe4f0', '#e4f2c8', [['clouds', '#fff', 90], ['hills', '#9ccb83', '#7fb872', '#b2db8c', 0], ['pond', '#74c4d0', '#e0f8fa', 405], ['flowers', '#f48fb1', '#ffd54f', '#b39ddb'], ['rocks', '#9aa8a8', '#7a8a8a']], 'ripple', 'A bubble rises in the spring!'],
  ['frog', 'Autumn Forest Pool', '#f2d6a2', '#e6b97c', [['trees', '#6f4a3a', '#c4503a', '#e0873c', 0], ['hills', '#d4a46a', '#c28f5c', '#d9b072', 3], ['pond', '#6a98a8', '#d8e8ee', 395], ['leaves', '#c45f3a', '#efb04a']], 'leaves', 'An amber leaf drifts across the pool!'],
  ['frog', 'Tropical Glasshouse', '#d4ecdc', '#b4dcc0', [['glasshouse', '#f5f9f5', '#cdeedd'], ['rain', '#fff'], ['plants', '#3f9a5a', '#5fb274'], ['pond', '#5fc0c4', '#bdeef0', 400]], 'droplet', 'Raindrops slide down the glass!'],
  ['frog', 'Waterfall Grotto', '#c2dce2', '#9cc4b8', [['waterfall', '#e8f8fa', 200], ['mist', '#fff', 300], ['hills', '#5f8c74', '#4f7c68', '#6f9c80', 3], ['pond', '#5aa8c0', '#d8f0f4', 395], ['rocks', '#6f8888', '#586f70']], 'ripple', 'Water splashes below the falls!'],

  // Owl
  ['owl', 'Moonlit Hollow', '#141d42', '#2d4568', [['stars', '#fff'], ['moon', 290, 100, 40, '#f4f1d8'], ['trees', '#3a2e2a', '#1f3a38', '#2a4a44', 0], ['hills', '#26453f', '#1f3a38', '#2f5148', 3], ['branch', '#4a382e', '#2f5a4a']], 'glow', 'A moth flutters between branches!'],
  ['owl', 'Pine Ridge Perch', '#b8d0e8', '#dce6ec', [['clouds', '#fff', 90], ['peaks', '#8aa0b8', '#a0b4c4', null], ['pines', '#3a6a55', null, 0], ['hills', '#6f9a78', '#5a8668', '#80ac84', 1], ['branch', '#5a4638', '#3a6a55']], 'sway', 'A breeze stirs the pine needles!'],
  ['owl', 'Autumn Oak', '#f3d6a0', '#e8b878', [['trees', '#6f4a3a', '#d9873c', '#bf5f3a', 0], ['hills', '#d4a46a', '#c28f5c', '#d9b072', 3], ['branch', '#6f4a3a', '#d9873c'], ['leaves', '#c45f3a', '#efb04a']], 'leaves', 'A leaf spirals past the perch!'],
  ['owl', 'Snowy Fir Grove', '#cdd9e8', '#eaf0f6', [['snowfall', '#fff'], ['pines', '#33604f', '#fff', 1], ['pines', '#2a5645', '#fff', 0], ['hills', '#ebf1f6', '#dce6ee', '#f6f9fb', 3], ['branch', '#5a4638', '#33604f']], 'snow', 'A snowflake lands on a twig!'],
  ['owl', 'Misty Forest Lookout', '#cdd8d8', '#aebfbc', [['trees', '#5a4a40', '#5f8068', '#7a9a82', 1], ['mist', '#fff', 300], ['mist', '#fff', 390], ['hills', '#7b9d87', '#668a78', '#8aab93', 3], ['branch', '#5a5040', '#7aa08a']], 'glow', 'A shape moves through the fog!'],
  ['owl', 'Firefly Glade', '#101a3c', '#27436a', [['stars', '#fff'], ['trees', '#2a3f38', '#1f4a3f', '#2a5a48', 0], ['hills', '#2a4f44', '#223f3b', '#335a4c', 3], ['fireflies', '#f6f08a'], ['branch', '#3f3a32', '#2a5a48']], 'glow', 'A firefly drifts over the glade!'],
  ['owl', 'Rainy Cedar Shelter', '#9bb0b4', '#bccfc2', [['cedars', '#2f5a4a', '#3f6e58'], ['rain', '#fff'], ['hills', '#6f9680', '#5a8270', '#7da38b', 3], ['branch', '#5a4638', '#3f6e58']], 'droplet', 'A raindrop falls from a needle!'],
  ['owl', 'Old Barn Rafters', '#2a2448', '#4a3f68', [['room', '#4a3a34', '#33261f', '#2a1f1a'], ['roundwindow', '#2a1f1a', '#2a3f78', 200, 150, 64], ['stars', '#fff'], ['beam', '#a8b8e8', 150], ['hay', '#b8964a', '#8a6f3a']], 'glow', 'A shadow crosses the window!'],
  ['owl', 'Wildflower Hillside', '#b0dcec', '#e4f2cc', [['clouds', '#fff', 90], ['trees', '#6a4b3a', '#5fa060', '#7fba72', 0], ['hills', '#a2d28c', '#86c27c', '#b7de94', 0], ['flowers', '#f48fb1', '#ffd54f', '#b39ddb'], ['branch', '#6a4b3a', '#5fa060']], 'butterfly', 'A butterfly rises past the branches!'],
  ['owl', 'Bamboo Moon Grove', '#16244a', '#2f4f6a', [['stars', '#fff'], ['moon', 200, 100, 40, '#f4f1d8'], ['bamboo', '#4f8a6a', '#3f7a5a'], ['hills', '#2f5a52', '#264a48', '#386a5a', 3]], 'sway', 'The bamboo leaves rustle!'],
  ['owl', 'Waterfall Lookout', '#c4e2ee', '#a8d4c4', [['waterfall', '#e8f8fa', 290], ['mist', '#fff', 300], ['trees', '#5a4a3a', '#3f8a58', '#5aa86c', 0], ['hills', '#5f9c78', '#4f8c6a', '#6fac84', 3], ['branch', '#5a4a3a', '#3f8a58']], 'sparkle', 'A little rainbow shimmers in the mist!'],
  ['owl', 'Starlit Mountain Roost', '#0f1838', '#26406a', [['stars', '#fff'], ['peaks', '#2a3f66', '#374d78', '#dbe6f4'], ['pines', '#1a3a3a', null, 0], ['hills', '#2a4a50', '#223e46', '#30565a', 1], ['branch', '#3f352e', '#1a3a3a']], 'sparkle', 'A shooting star streaks overhead!'],

  // Hedgehog
  ['hedgehog', 'Bramble Hedge', '#cfe4c8', '#a8cf94', [['foliage', '#3f7a48', '#5a9a58'], ['hills', '#6f9f5c', '#5a8a52', '#80ae68', 4], ['flowers', '#9c3f7a', '#c25a8e', '#7a2f68'], ['path', '#d9c59a'], ['leaves', '#5a8a4a', '#7aaa5a']], 'leaves', 'Leaves rustle above the nest!'],
  ['hedgehog', 'Mushroom Log', '#cde4c6', '#b0d49c', [['trees', '#6a4b3a', '#4f8a56', '#6fa468', 0], ['hills', '#7ea468', '#668f5a', '#8fb572', 3], ['log'], ['mushrooms', '#d9625a', '#fff']], 'leaves', 'A tiny beetle walks past the log!'],
  ['hedgehog', 'Dewdrop Meadow', '#d4eef0', '#e2f4d0', [['sun', 320, 90, 32, '#fff4c8'], ['hills', '#a2d4a6', '#86c48e', '#b4e0b0', 0], ['dew', '#e6f8ff'], ['grass', '#5fa07a'], ['flowers', '#fff', '#f9d86c', '#c4a6e6']], 'droplet', 'A dewdrop rolls off a grass blade!'],
  ['hedgehog', 'Stone Garden Maze', '#cfe4ec', '#dcecd0', [['hills', '#a6cf9a', '#8ebb8a', '#b4d9a2', 3], ['rocks', '#9aa4a8', '#7e8a90'], ['stones', '#b4bcc0'], ['flowers', '#f4a6c0', '#ffd75e', '#ffffff']], 'butterfly', 'A butterfly shadow crosses a stone!'],
  ['hedgehog', 'Orchard Roots', '#d0e8f4', '#e8f0d0', [['trees', '#7a5a4a', '#8ac47a', '#a8d88c', 1, '#e0623a'], ['hills', '#a8d890', '#8cc880', '#b9e29c', 4], ['burrow', '#7a5a43', '#3d2c26'], ['blossoms', '#fff']], 'petals', 'A blossom drifts to the ground!'],
  ['hedgehog', 'Rainy Leaf Nest', '#a8bcc0', '#90a8a0', [['foliage', '#3f7a52', '#5a9a68'], ['hills', '#5f8a6a', '#4f7a60', '#6f9a74', 4], ['rain', '#fff'], ['dew', '#e6f8ff']], 'ripple', 'Raindrops patter into a puddle!'],
  ['hedgehog', 'Autumn Leaf Trail', '#f2d4a0', '#e6b77a', [['trees', '#6f4a3a', '#c4503a', '#e0873c', 0], ['hills', '#d4a46a', '#c28f5c', '#d9b072', 0], ['path', '#e8d0a0'], ['leaves', '#c45f3a', '#efb04a'], ['leafpile', '#d9622f', '#f1b24c']], 'leaves', 'A leaf rolls along in the breeze!'],
  ['hedgehog', 'Creekside Hideaway', '#c4e4d4', '#b0d8a8', [['trees', '#6a4b3a', '#4f8a56', '#6fa468', 0], ['hills', '#7eae70', '#689a68', '#90bc7c', 3], ['water', '#6ab4cf', '#d8f0f6', 390, 60], ['grass', '#5f9a50'], ['stones', '#9aa4a8']], 'ripple', 'A leaf drifts past on the creek!'],
  ['hedgehog', 'Wildflower Fence', '#bde2f0', '#e4f2c8', [['clouds', '#fff', 90], ['hills', '#9ccb83', '#7fb872', '#b2db8c', 0], ['fence', '#c9a878'], ['flowers', '#f48fb1', '#ffd54f', '#ffffff'], ['ladybug', '#d9362f']], 'sway', 'A ladybug climbs a flower stem!'],
  ['hedgehog', 'Moonlit Mushroom Glen', '#16204a', '#2f4a72', [['stars', '#fff'], ['moon', 300, 95, 30, '#f4f1d8'], ['hills', '#2f5a52', '#264a48', '#386a5a', 0], ['mushrooms', '#7a63d8', '#e6dcff'], ['path', '#8a95b0'], ['fireflies', '#f6f08a']], 'glow', 'A firefly drifts through the glen!'],
  ['hedgehog', 'Snowy Window Conservatory', '#cfdbe8', '#b4c6d8', [['glasshouse', '#f5f9fc', '#dbe8f4'], ['snowfall', '#fff'], ['plants', '#3f9a5a', '#5fb274'], ['beam', '#fff', 220]], 'snow', 'Flakes drift past the glass!'],
  ['hedgehog', 'Starlit Courtyard', '#16204a', '#2f4a72', [['stars', '#fff'], ['lanterns', '#f6c05a', '#ffe08a'], ['hills', '#2f5a52', '#264a48', '#386a5a', 3], ['stones', '#7a869a'], ['dew', '#bcd4f4']], 'glow', 'Lantern light glints in a puddle!']
];

const CARE_HABITATS = [
  { id: 'garden', label: 'Garden', archetype: 'general', collection: 'general', bg: 'linear-gradient(#a4d8dc,#e0eecb)', tap: { effect: 'petals', text: 'Petals drift over the garden!' }, art: `
    <path fill="#9cc789" d="M0 335 Q85 255 180 345 Q290 250 400 320 V600 H0Z"/>
    <path fill="#78ae73" d="M0 400 Q110 350 220 408 Q320 350 400 390 V600 H0Z"/>
    <path fill="#add18a" d="M0 455 Q180 390 400 448 V600 H0Z"/>
    <g fill="#f3e5c4" stroke="#d7c7a6" stroke-width="4">
      <path d="M0 365 H115 V377 H0Z M285 365 H400 V377 H285Z"/>
      <path d="M18 340 H30 V411 H18Z M70 340 H82 V398 H70Z M320 340 H332 V401 H320Z M370 340 H382 V411 H370Z"/>
    </g>
    <g stroke="#518d62" stroke-width="4" fill="none"><path d="M30 570 V523 M75 555 V500 M340 560 V512 M380 580 V530"/></g>
    <g fill="#fff3e7"><circle cx="30" cy="521" r="8"/><circle cx="340" cy="510" r="8"/></g>
    <g fill="#f5a6a7"><circle cx="75" cy="498" r="9"/><circle cx="380" cy="528" r="9"/></g>
    <g fill="#ffd675"><circle cx="30" cy="521" r="3"/><circle cx="75" cy="498" r="3"/><circle cx="340" cy="510" r="3"/><circle cx="380" cy="528" r="3"/></g>` },
  { id: 'sunny_meadow', label: 'Sunny Meadow', archetype: 'general', collection: 'general', bg: 'linear-gradient(#8dcddd,#e2f1d8)', tap: { effect: 'butterfly', text: 'A butterfly flutters past!' }, art: `
    <circle cx="320" cy="95" r="42" fill="#fff4b9" opacity=".9"/>
    <g fill="#fff" opacity=".75"><ellipse cx="70" cy="95" rx="40" ry="15"/><ellipse cx="91" cy="85" rx="25" ry="17"/><ellipse cx="210" cy="150" rx="45" ry="13"/></g>
    <path fill="#9dc888" d="M0 330 Q100 235 215 335 Q315 270 400 310 V600 H0Z"/>
    <path fill="#82b774" d="M0 390 Q100 325 205 390 Q320 315 400 375 V600 H0Z"/>
    <path fill="#b5d791" d="M0 465 Q180 365 400 435 V600 H0Z"/>
    <g fill="#fff9e8"><circle cx="32" cy="520" r="5"/><circle cx="100" cy="570" r="5"/><circle cx="305" cy="515" r="5"/><circle cx="370" cy="560" r="5"/></g>
    <g fill="#f5d875"><circle cx="32" cy="520" r="2"/><circle cx="100" cy="570" r="2"/><circle cx="305" cy="515" r="2"/><circle cx="370" cy="560" r="2"/></g>` },
  { id: 'autumn_forest_floor', label: 'Autumn Forest', archetype: 'general', collection: 'general', bg: 'linear-gradient(#efd2a0,#e6b778)', tap: { effect: 'leaves', text: 'Leaves swirl through the woods!' }, art: `
    <path fill="#dca56d" d="M0 340 Q100 285 200 345 Q300 280 400 335 V600 H0Z"/>
    <path fill="#c49863" d="M0 420 Q160 350 400 410 V600 H0Z"/>
    <g fill="#795343"><path d="M22 30 H54 L60 410 H16Z"/><path d="M343 20 H378 L386 410 H337Z"/></g>
    <g fill="#bd663d"><ellipse cx="30" cy="100" rx="90" ry="115"/><ellipse cx="370" cy="100" rx="95" ry="115"/></g>
    <g fill="#df9550"><ellipse cx="100" cy="80" rx="70" ry="80"/><ellipse cx="305" cy="85" rx="75" ry="90"/></g>
    <path fill="#c49a61" d="M0 465 Q170 390 400 450 V600 H0Z"/>
    <g fill="#e1a34e"><ellipse cx="45" cy="520" rx="8" ry="4" transform="rotate(-25 45 520)"/><ellipse cx="340" cy="535" rx="9" ry="4" transform="rotate(25 340 535)"/></g>
    <g fill="#af6748"><ellipse cx="110" cy="565" rx="8" ry="4"/><ellipse cx="380" cy="580" rx="8" ry="4"/></g>` },
  { id: 'desert_canyon_dusk', label: 'Desert Canyon', archetype: 'general', collection: 'general', bg: 'linear-gradient(#8c83a8,#edaf8c)', tap: { effect: 'dust', text: 'Dust swirls in the canyon!' }, art: `
    <circle cx="305" cy="110" r="42" fill="#ffe1aa" opacity=".9"/>
    <path fill="#ad6b65" d="M0 335 L45 275 H115 L150 330 L205 290 L255 335 L310 265 H365 L400 310 V600 H0Z"/>
    <path fill="#ca866b" d="M0 390 Q105 320 205 390 Q300 330 400 385 V600 H0Z"/>
    <path fill="#e4aa80" d="M0 465 Q180 385 400 445 V600 H0Z"/>
    <g fill="none" stroke="#577f68" stroke-width="13" stroke-linecap="round" stroke-linejoin="round"><path d="M46 465 V350 M46 400 H27 V375 M46 390 H62 V368"/><path d="M358 480 V385 M358 425 H342 V405 M358 418 H373 V397"/></g>
    <g fill="#c88668"><ellipse cx="90" cy="548" rx="17" ry="5"/><ellipse cx="315" cy="570" rx="22" ry="6"/></g>` }
];

HABITAT_SPECS.forEach((s) => {
  CARE_HABITATS.push({
    id: `${s[0]}_${s[1].toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, '')}`,
    label: s[1],
    archetype: HABITAT_COLLECTIONS[s[0]].archetype,
    collection: s[0],
    bg: `linear-gradient(${s[2]},${s[3]})`,
    art: buildHabitatArt(s[4]),
    tap: { effect: s[5], text: s[6] }
  });
});

function habitatById(id) {
  return CARE_HABITATS.find((h) => h.id === id) || CARE_HABITATS[0];
}

function habitatsForCollection(collection) {
  return CARE_HABITATS.filter((h) => h.collection === collection);
}

function groupedHabitats(preferredArchetype) {
  const ordered = HABITAT_ARCHETYPES.filter((a) => a.id === preferredArchetype)
    .concat(HABITAT_ARCHETYPES.filter((a) => a.id !== preferredArchetype));
  return ordered
    .map((archetype) => ({ archetype, habitats: CARE_HABITATS.filter((h) => h.archetype === archetype.id) }))
    .filter((g) => g.habitats.length);
}
