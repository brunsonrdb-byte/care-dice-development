// Land animals and ghosts in the flat chibi style of art-kit.js.
const chibiArt = (() => {
  const { line, eye, blush, smile, leaf, blossom } = draftArt.kit;
  const path = (d, fill, c) => `<path d="${d}" fill="${fill}" ${line(c)}/>`;
  const flat = (d, fill) => `<path d="${d}" fill="${fill}"/>`;
  const stroke = (d, c, w = 2.2) => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
  const oval = (x, y, rx, ry, fill, c, a = 0) => `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" transform="rotate(${a} ${x} ${y})" fill="${fill}" ${c ? line(c) : ''}/>`;
  const dot = (x, y, r, fill) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}"/>`;
  const both = svg => `${svg}<g transform="translate(100 0) scale(-1 1)">${svg}</g>`;
  // Classes animated by creature-motion.css.
  const part = (cls, x, y, svg) => `<g class="${cls}" style="transform-origin:${x}px ${y}px">${svg}</g>`;

  // Smaller head with softly pointed cheeks.
  const headShape = 'M50 17 C64 17 73 25 73 37 C74 43 76 47 81 51 Q76 52 73 53 Q74 55 75 57 Q69 56 67 55 C62 61 56 63 50 63 C44 63 38 61 33 55 Q31 56 25 57 Q26 55 27 53 Q24 52 19 51 C24 47 26 43 27 37 C27 25 36 17 50 17Z';
  const head = (fill, c) => path(headShape, fill, c);
  const bodyShape = 'M36 56 C29 64 24 76 27 87 C30 96 70 96 73 87 C76 76 71 64 64 56Z';
  const paws = (fill, c, claw = c) => both(`${path('M37 72 C36 82 34 88 34 92 C34 97 48 97 48 92 L47 74', fill, c)}${stroke('M39 93 v3 M43.5 93 v3', claw, 1.2)}`);
  const haunch = c => both(stroke('M29 76 C35 77 37 84 34 91', c, 1.8));
  const face = (iris, c, y = 39, gap = 11) => `${eye(50 - gap, y, iris, .95)}${eye(50 + gap, y, iris, .95)}${blush(50 - gap - 6, 50 + gap + 6, y + 9)}`;
  const snout = (y, nose, c) => `${path(`M46.5 ${y} Q50 ${y - 2.4} 53.5 ${y} Q52 ${y + 3.6} 50 ${y + 3.8} Q48 ${y + 3.6} 46.5 ${y}Z`, nose, nose)}${stroke(`M50 ${y + 4} v2`, c, 1.4)}${smile(50, y + 6, c)}`;
  const whiskers = c => both(stroke('M31 47 L17 45 M31 51 L18 54', c, 1.1));
  const sparkle = (x, y) => flat(`M${x} ${y - 4.5} Q${x + 1} ${y - 1} ${x + 4.5} ${y} Q${x + 1} ${y + 1} ${x} ${y + 4.5} Q${x - 1} ${y + 1} ${x - 4.5} ${y} Q${x - 1} ${y - 1} ${x} ${y - 4.5}Z`, '#ffd86b');

  const cat = ({ f, d, l, c, iris, mark, fluffy }) => {
    const stripes = mark === 'tabby';
    const calico = mark === 'calico';
    const black = mark === 'dark';
    const tux = mark === 'tux';
    const socks = calico || fluffy || tux;
    const detail = black ? '#756d94' : tux ? '#7d769e' : c;
    const tailPath = fluffy ? 'M68 80 C90 79 90 91 68 90 C58 89.5 52 91 43 88' : 'M68 83 C90 82 90 95 68 94 C58 93.5 52 95 43 92';
    const tail = `${stroke(tailPath, c, fluffy ? 16 : 11)}${stroke(tailPath, calico ? d : f, fluffy ? 12 : 7)}
      ${black ? stroke('M76 88 C72 91 62 91 50 91', detail, 1.4) : ''}
      ${stripes ? stroke('M76 81 l-2 7 M68 91 l0 6 M57 91 l1 6', d, 2.6) : ''}
      ${tux ? stroke('M51 93.8 C48 93.8 46 93 43 92', l, 7) : ''}`;
    return `${black ? '<circle cx="50" cy="52" r="47" fill="#b9aef0" opacity=".2"/>' : ''}
      ${path('M40 56 C34 62 35 68 31 72 C20 78 20 89 31 91 H69 C80 89 80 78 69 72 C65 68 66 62 60 56Z', f, c)}
      ${calico ? flat('M66 73 C76 76 79 84 74 89 C66 87 62 80 66 73Z', d) : ''}
      ${both(`${stroke('M34 73 C44 74 47 83 40 90', detail, 1.8)}${oval(31, 90, 7.5, 4, socks ? l : f, c)}${stripes ? stroke('M25 78 q5 0 8 3 M24 84 q4 0 7 2', d, 2.4) : ''}`)}
      ${fluffy ? path('M38 60 L35 69 L41 68 L42 75 L47 72 L50 79 L53 72 L58 75 L59 68 L65 69 L62 60Z', l, c) : black ? '' : tux ? flat('M38 59 C38 70 44 80 50 84 C56 80 62 70 62 59Z', l) : oval(50, 67, 8, 9, l)}
      ${both(`${path('M41 70 C40 78 40 84 40 88 C40 93 50 93 50 88 V73', socks ? l : f, detail)}${stroke('M43.5 89 v2.6 M47 89 v2.6', detail, 1.1)}`)}
      ${part('tail slow', 68, 88, tail)}
      ${both(part('ear', 36, 28, `${path('M29 34 L26 6 Q27 4 30 6 L47 20Z', f, c)}${flat('M31 28 L30 11 L42 21Z', black ? '#8d6f9e' : '#f6a9ae')}${stroke('M32 27 l3 -6 M34 28 l5 -5', black ? '#d9d0f0' : '#fff', 1)}`))}
      ${head(f, c)}
      ${tux ? `${flat('M50 27 C48.5 36 46 42 40 45 C32 49 34 58 42 60.5 Q50 63.5 58 60.5 C66 58 68 49 60 45 C54 42 51.5 36 50 27Z', l)}${stroke('M33 26 Q39 20 47 20', '#8a82ad', 2)}` : ''}
      ${calico ? `${flat('M27 36 C27 26 34 19 44 18 C48 26 44 34 36 35 C32 36 29 36 27 36Z', d)}${flat('M73 36 C73 27 67 20 58 18 C54 27 58 34 66 35Z', '#4a403c')}` : ''}
      ${stripes ? stroke('M50 20 v9 M43 21 l2 7 M57 21 l-2 7 M27 42 l7 1 M73 42 l-7 1', d, 2.6) : ''}
      ${black ? `${stroke('M34 24 Q41 19 49 19', detail, 2)}${eye(39, 39, iris, 1.05)}${eye(61, 39, iris, 1.05)}` : tux ? face(iris, c) : `${oval(50, 52, 11, 7.5, l)}${face(iris, c)}`}
      ${whiskers(black ? '#a89fc4' : fluffy ? '#c9c4bd' : tux ? '#b9b3d0' : l)}${snout(47, '#e77f8e', black ? '#c3a8c0' : tux ? '#5a506e' : c)}
      ${tux ? `${stroke('M38 60 Q50 68 62 60', '#e4574f', 3.4)}<circle cx="50" cy="67" r="4.6" fill="#ffd86b" ${line('#a8701c')}/>${flat('M51.5 64.5 A2.8 2.8 0 1 0 51.5 69.5 A3.4 3.4 0 0 1 51.5 64.5Z', '#a8701c')}` : ''}
      ${fluffy ? blossom(68, 22, '#bfe0ff', '#6f93bd') : ''}`;
  };

  const dog = ({ f, d, l, c, kind, spot }) => {
    const floppy = kind === 'golden' || kind === 'shaggy';
    const shaggy = kind === 'shaggy';
    const ears = floppy
      ? both(path(shaggy
        ? 'M34 22 C20 20 14 32 16 44 L12 46 L18 50 L16 56 L23 54 L26 60 C34 52 36 36 34 22Z'
        : 'M34 22 C20 20 14 34 15 48 C16 60 28 62 31 52 C34 42 36 32 34 22Z', d, c))
      : kind === 'spots' ? both(path('M43 20 C34 10 24 10 19 16 C16 24 18 36 23 40 C28 34 30 28 34 27Z', spot, c))
      : both(`${path('M30 34 C26 22 24 12 27 8 C36 10 43 16 46 22Z', f, c)}${flat('M31 27 C29 20 29 15 30 13 C35 15 38 18 41 22Z', '#f2b3a6')}`);
    const tail = shaggy ? path('M68 86 C84 88 90 76 88 66 L94 68 L90 60 L94 56 C84 54 78 62 78 70 C78 76 74 78 68 78Z', f, c)
      : kind === 'spitz' ? `${stroke('M70 78 C90 76 90 54 76 58', c, 13)}${stroke('M70 78 C90 76 90 54 76 58', l, 9)}`
      : `${stroke('M68 86 C82 86 90 76 91 64', c, 10)}${stroke('M68 86 C82 86 90 76 91 64', f, 6)}`;
    return `${part('tail wag', 69, 84, tail)}${path(bodyShape, f, c)}
      ${kind === 'spots' ? `${oval(32, 72, 5, 7, spot, null, 20)}${dot(68, 84, 4, spot)}${dot(63, 66, 2.6, spot)}` : ''}
      ${flat('M40 60 C42 76 46 82 50 82 C54 82 58 76 60 60Z', l)}
      ${paws(kind === 'golden' || shaggy ? f : l, c)}${haunch(c)}
      ${floppy || kind === 'spots' ? '' : ears}
      ${head(f, c)}
      ${kind === 'spitz' ? flat('M50 24 C46 34 40 44 30 53 C36 60 43 62 50 62 C57 62 64 60 70 53 C60 44 54 34 50 24Z', l) : ''}
      ${kind === 'spots' ? `${flat('M27 38 C27 26 36 18 46 18 C46 30 42 48 30 48 C28 46 27 42 27 38Z', spot)}${dot(66, 26, 3, spot)}` : ''}
      ${floppy || kind === 'spots' ? ears : ''}
      ${both(dot(39, 31, 2.2, l))}
      ${oval(50, 52, 13, 9, l)}
      ${face('#6b3f22', c)}
      ${snout(46, '#3a2a24', c)}
      ${path('M47.5 57 Q50 64 52.5 57Z', '#ff8f9c', '#b04a5c')}
      ${shaggy ? path('M30 30 L34 36 L37 29 L41 35 L45 27 L50 34 L55 27 L59 35 L63 29 L66 36 L70 30 C66 18 34 18 30 30Z', d, c) : ''}
      ${stroke('M36 60 Q50 69 64 60', '#d9483f', 3.6)}${path('M50 65 a3.6 3.6 0 1 0 .1 0Z', '#ffd86b', '#a06a1e')}`;
  };

  const fox = ({ f, d, l, c, iris, kind }) => {
    const ears = kind === 'fennec' ? ['M31 36 C20 24 12 10 13 2 C28 4 42 14 47 22Z', 'M30 29 C24 21 19 12 18 8 C29 10 37 16 41 22Z']
      : kind === 'arctic' ? ['M29 32 C25 22 26 14 30 11 C39 12 44 18 46 22Z', 'M32 27 C30 21 31 18 32 16 C37 17 40 19 42 22Z']
      : ['M29 34 C24 22 23 10 25 3 C36 8 44 15 47 21Z', 'M30 27 C28 20 28 14 29 10 C35 13 39 17 42 21Z'];
    const moon = kind === 'moon';
    const tail = `${path('M62 92 C82 99 98 88 98 70 C98 56 92 44 80 36 C82 44 78 46 76 48 L71 46 C72 52 70 55 70 58 L65 58 C70 64 68 72 72 76 C72 84 68 84 62 82Z', f, c)}
      ${path('M80 36 C92 44 98 56 97 65 L91 60 L89 66 L84 59 L80 63 C78 56 76 52 76 48 C80 46 82 42 80 36Z', l, c)}
      ${stroke('M72 90 q10 0 16 -8 M76 80 q7 -2 10 -9', moon ? '#6a6480' : d, 1.6)}`;
    return `${part('tail slow', 66, 86, tail)}
      ${path(bodyShape, f, c)}
      ${path('M37 58 L36 68 L41 66 L42 75 L47 71 L50 80 L53 71 L58 75 L59 66 L64 68 L63 58Z', l, c)}
      ${paws(kind === 'red' ? d : moon ? '#26232d' : l, c, kind === 'red' || moon ? '#b9a9a0' : c)}${haunch(c)}
      ${both(part('ear', 36, 28, `${path(ears[0], kind === 'red' ? d : f, c)}${flat(ears[1], moon ? '#a897c4' : l)}`))}
      ${head(f, c)}
      ${both(flat('M19 51 C28 48 38 50 45 47 C46 54 48 60 50 63 C43 63 38 61 33 55 L25 57 L27 53Z', l))}
      ${flat('M45 48 Q50 44 55 48 L52 62 L48 62Z', l)}
      ${moon ? `${path('M54 19 C46 19 43 28 49 32 C53 35 58 33 59 30 C52 33 46 25 54 19Z', '#ffe27a', '#c99a2e')}${sparkle(62, 22)}` : stroke('M50 22 v6 M45 24 l2 4 M55 24 l-2 4', d, 1.4)}
      ${face(iris, c)}${snout(47, '#2a2024', moon ? '#c9c2da' : c)}
      ${stroke('M29 47 l-6 -1 M71 47 l6 -1', moon ? '#b8a8e0' : '#d8483a', 1.6)}
      ${moon ? sparkle(12, 24) : ''}`;
  };

  // Bears get their own round skull, broad snout and heavy body instead of the shared pointed head.
  const bear = ({ f, d, l, c, muzzle, kind }) => {
    const panda = kind === 'panda';
    const polar = kind === 'polar';
    const limb = panda ? d : f;
    const pad = panda ? '#6a625e' : muzzle;
    const claw = panda || kind === 'black' || kind === 'sun' ? '#e8dcc4' : c;
    const earR = polar || kind === 'sun' ? 7.5 : 9.5;
    const skull = polar
      ? 'M50 18 C63 18 72 24 75 38 C78 55 66 66 50 66 C34 66 22 55 25 38 C28 24 37 18 50 18Z'
      : 'M50 17 C68 17 79 27 79 42 C80 56 68 65 50 65 C32 65 20 56 21 42 C21 27 32 17 50 17Z';
    return `${path('M30 52 C14 60 10 84 24 93 C34 98 66 98 76 93 C90 84 86 60 70 52Z', f, c)}
      ${panda ? flat('M24 60 C36 56 64 56 76 60 C80 65 82 70 82 74 C64 66 36 66 18 74 C18 69 20 65 24 60Z', d) : flat('M36 68 C32 80 38 92 50 92 C62 92 68 80 64 68 C56 63 44 63 36 68Z', l)}
      ${kind === 'brown' ? path('M22 58 C18 34 34 26 50 26 C66 26 82 34 78 58Z', d, c) : ''}
      ${both(`${path('M30 61 C19 66 19 80 25 87 C28 93 41 93 43 87 C45 80 42 72 42 65', limb, c)}${stroke('M29 88 l-1 3.4 M34 89.5 v3.6 M39 88.5 l1 3.4', claw, 1.5)}`)}
      ${both(`${oval(18, 87, 11, 10.5, limb, c)}${oval(18, 90, 5.4, 4.6, pad)}${[[11.5, 84], [17, 81], [23, 83]].map(([x, y]) => dot(x, y, 2.2, pad)).join('')}`)}
      ${both(`${oval(27, 22, earR, earR, limb, c)}${dot(27.5, 22.5, earR * .5, panda ? '#55504c' : muzzle)}`)}
      ${kind === 'sun' ? path('M33 62 Q35 84 50 84 Q65 84 67 62 Q59 76 50 76 Q41 76 33 62Z', '#f0b43c', '#a8701c') : ''}
      ${path(skull, f, c)}
      ${panda ? both(oval(36, 39, 9.5, 11.5, d, null, 35)) : ''}
      ${eye(37, 38, '#6b3f22', .74)}${eye(63, 38, '#6b3f22', .74)}${blush(29, 71, 49)}
      ${oval(50, polar ? 54 : 53, polar ? 14 : 16.5, polar ? 11.5 : 11, muzzle, c)}
      ${path('M43 46.5 Q50 43 57 46.5 Q56 52 50 53 Q44 52 43 46.5Z', '#221a18', '#221a18')}${oval(47.5, 46.8, 2, 1.1, '#8d7f7a')}
      ${stroke('M50 53 v3.5', '#5a463c', 1.6)}${smile(50, 56.5, '#5a463c')}
      ${kind === 'sun' ? path('M47 59 Q50 69 53 59Z', '#ff8f9c', '#b04a5c') : ''}
      ${kind === 'spectacled' ? `${both(`<circle cx="36.5" cy="38" r="9.5" fill="#bfe6ff" fill-opacity=".18" stroke="#f3c24a" stroke-width="2.6"/>${stroke('M27 36 L21 33', '#f3c24a', 2.4)}${stroke('M31 34 l4 -3', '#fff', 1.4)}`)}${stroke('M46 37 Q50 33 54 37', '#f3c24a', 2.6)}` : ''}
      ${polar ? `${stroke('M4 78 l4 0 M92 68 l5 -2', '#a9dcf0', 1.6)}${sparkle(86, 22)}` : ''}
      ${panda ? `${stroke('M70 94 L88 52', '#4f7a34', 5)}${leaf(87, 55, 55, '#8fd06a', '#3f6b2f', .55)}${leaf(82, 68, -45, '#a9df7c', '#3f6b2f', .5)}` : ''}`;
  };

  const owl = ({ f, d, l, c, iris, kind }) => {
    const barn = kind === 'barn';
    const disc = barn
      ? 'M50 29 C44 18 24 22 27 39 C29 51 42 57 50 61 C58 57 71 51 73 39 C76 22 56 18 50 29Z'
      : 'M50 30 C44 20 26 22 27 38 C28 52 42 55 50 51 C58 55 72 52 73 38 C74 22 56 20 50 30Z';
    return `${path('M40 80 L36 97 L44 93 L50 98 L56 93 L64 97 L60 80Z', d, c)}
      ${kind === 'snow' || barn ? '' : both(path('M30 26 L23 6 C34 8 42 13 45 19Z', d, c))}
      ${path('M50 14 C70 14 79 27 78 45 C82 62 76 86 50 87 C24 86 18 62 22 45 C21 27 30 14 50 14Z', f, c)}
      ${oval(50, 69, 17, 17, l)}
      ${stroke('M41 62 l3 3 l3 -3 M53 62 l3 3 l3 -3 M47 69 l3 3 l3 -3 M39 72 l3 3 l3 -3 M55 72 l3 3 l3 -3', d, 1.5)}
      ${both(`${path('M23 46 C14 60 16 78 27 88 L29 82 L34 84 C40 70 36 54 23 46Z', d, c)}${stroke('M22 61 q5 4 11 2 M22 70 q5 4 10 2 M25 78 q3 3 7 2', l, 1.4)}`)}
      ${path(disc, l, barn ? '#b98a4a' : d)}
      ${kind === 'copper' ? both(path('M26 30 C34 22 42 26 48 33 C40 31 34 29 26 30Z', '#f6dfc0', c)) : ''}
      ${eye(38.5, 38, iris, 1.15)}${eye(61.5, 38, iris, 1.15)}${blush(31, 69, 49)}
      ${path('M46 45 Q50 43 54 45 Q53 51 50 54 Q47 51 46 45Z', '#f2b13c', '#9a6218')}
      ${kind === 'snow' ? [[38, 20], [50, 18], [61, 21], [30, 60], [70, 59], [45, 76], [57, 78], [50, 65]].map(([x, y]) => stroke(`M${x - 2} ${y} l2 1.6 l2 -1.6`, '#4a4a58', 1.8)).join('') : ''}
      ${barn ? [[38, 21], [50, 19], [62, 21], [27, 56], [73, 56]].map(([x, y]) => dot(x, y, 1.3, '#fff3dc')).join('') : ''}
      ${stroke('M8 90 Q30 86 50 89 T93 87', '#4a2f1e', 7)}${stroke('M8 90 Q30 86 50 89 T93 87', '#8a5f3c', 3.6)}
      ${leaf(86, 86, 40, '#8fd06a', '#3f6b2f', .5)}
      ${both(stroke('M38 85 v7 M42 85 v8 M46 85 v7', '#f2b13c', 2.8))}
      ${kind === 'acorn' ? `${oval(13, 83, 4.4, 5.4, '#d99a4e', '#7a4a20')}${path('M8 80 Q13 73 18 80Z', '#8a5a34', '#4a2f1e')}` : ''}`;
  };

  const frog = ({ f, d, l, c, iris, kind }) => `
    ${stroke('M9 94 Q50 101 91 94', '#3f7a46', 3)}
    ${both(`${path(kind === 'reed'
      ? 'M34 66 C18 52 6 60 6 70 C6 80 14 82 20 80 L10 92 L18 91 L22 96 L26 91 L33 93 L28 86 C40 80 42 74 34 66Z'
      : 'M34 66 C20 60 10 70 12 80 C13 86 20 88 23 87 L16 94 L23 93 L27 97 L30 92 L37 93 L31 86 C40 80 40 72 34 66Z', f, c)}${stroke('M15 71 C22 66 30 70 31 79', d, 2.4)}`)}
    ${path('M30 58 C22 74 28 93 50 93 C72 93 78 74 70 58Z', f, c)}
    ${oval(50, 76, 15, 15, l)}
    ${both(`${path('M37 72 C36 80 36 86 38 90 L33 95 L39 94 L42 97 L45 94 L50 95 L46 89 C45 82 45 78 44 73', f, c)}${dot(33.5, 95, 2.4, l)}${dot(42, 96.5, 2.4, l)}${dot(49.5, 95, 2.4, l)}`)}
    ${path('M50 31 C59 31 64 35 66 37 C74 38 80 46 81 52 Q77 53 76 54 Q78 56 78 58 C70 66 60 68 50 68 C40 68 30 66 22 58 Q22 56 24 54 Q23 53 19 52 C20 46 26 38 34 37 C36 35 41 31 50 31Z', f, c)}
    ${both(`${oval(34, 32, 11.5, 11.5, f, c)}`)}
    ${eye(34, 32, iris, 1.2)}${eye(66, 32, iris, 1.2)}
    ${flat('M27 54 C36 66 64 66 73 54 C64 60 36 60 27 54Z', l)}
    ${stroke('M33 52 Q50 62 67 52', c, 2)}${dot(46, 44, 1.2, c)}${dot(54, 44, 1.2, c)}${blush(29, 71, 49)}
    ${kind === 'plain' ? `${dot(45, 36, 1.8, l)}${dot(55, 37, 1.4, l)}${leaf(50, 30, 35, '#a9df7c', '#3f6b2f', .55)}` : ''}
    ${kind === 'berry' ? `${[[47, 37], [55, 39], [50, 44], [33, 74], [67, 74], [25, 49], [75, 49], [19, 74], [81, 74]].map(([x, y]) => dot(x, y, 1.8, '#fff0ec')).join('')}${leaf(50, 32, -40, '#8fd06a', '#3f6b2f', .45)}${leaf(50, 32, 40, '#8fd06a', '#3f6b2f', .45)}` : ''}
    ${kind === 'bluebell' ? `${dot(47, 37, 2.6, d)}${dot(55, 40, 1.8, d)}${dot(19, 74, 2.8, d)}${dot(81, 74, 2.8, d)}${blossom(76, 22, '#a8b8ff', '#5362b0')}` : ''}
    ${kind === 'reed' ? `${stroke('M50 32 V46 M22 50 q8 -1 10 -8 M78 50 q-8 -1 -10 -8', '#d9e6a0', 2.6)}${stroke('M92 94 V30', '#6a9a45', 2.4)}${oval(92, 38, 3, 9, '#8a5a34', '#4a2f1e')}` : ''}`;

  const turtle = ({ f, d, l, c, skin, kind }) => {
    const river = kind === 'river';
    const tall = kind === 'sunny';
    const top = tall ? 20 : 30;
    const leg = (x, flip) => river
      ? path(`M${x} 70 C${x + 14 * flip} 72 ${x + 24 * flip} 86 ${x + 20 * flip} 93 C${x + 8 * flip} 94 ${x} 86 ${x - 4 * flip} 78Z`, skin, c)
      : `${path(`M${x - 7} 70 C${x - 10} 84 ${x - 9} 94 ${x - 2} 94 H${x + 6} C${x + 10} 92 ${x + 8} 80 ${x + 7} 70Z`, skin, c)}${stroke(`M${x - 5} 91 v3 M${x} 91 v3 M${x + 5} 91 v3`, '#fff3dc', 1.6)}`;
    return `${stroke('M5 96 Q50 100 96 95', river ? '#5fb0d0' : '#6a8a4a', 2.4)}
      ${path('M14 74 L3 82 L18 82Z', skin, c)}
      ${leg(21, -1)}${leg(57, 1)}
      ${path('M58 70 C66 62 66 54 68 46 L82 52 C82 66 74 76 62 78Z', skin, c)}
      ${path(`M8 72 C8 ${top + 8} 22 ${top} 40 ${top} C58 ${top} 70 ${top + 8} 70 72 C56 80 22 80 8 72Z`, f, c)}
      ${path(`M31 ${top + 10} L49 ${top + 10} L55 52 L47 65 L32 65 L24 52Z`, l, d)}
      ${stroke(`M31 ${top + 10} L24 ${top + 4} M49 ${top + 10} L56 ${top + 4} M24 52 L10 55 M55 52 L69 55 M32 65 L28 74 M47 65 L51 75`, d, 2)}
      ${stroke(`M34 ${top + 15} H46 L50 52 L44 60 H35 L29 52Z`, d, 1)}
      ${path('M6 70 Q40 82 72 70 Q73 76 68 78 Q40 90 10 78 Q5 76 6 70Z', d, c)}
      ${stroke('M18 75 v7 M30 78 v7 M42 79 v7 M54 77 v7 M64 74 v6', l, 1.4)}
      ${oval(79, 43, 18, 16.5, skin, c)}
      ${eye(72, 41, '#6b7a2a', .85)}${eye(87, 41, '#6b7a2a', .7)}${blush(68, 91, 49)}${smile(81, 50, c)}
      ${kind === 'moss' ? `${path('M18 40 Q22 31 28 36 Q34 28 40 33 Q38 40 28 41 Q22 44 18 40Z', '#8fc45a', '#3f6b2f')}${leaf(34, 33, -30, '#a9df7c', '#3f6b2f', .55)}${leaf(34, 33, 40, '#8fd06a', '#3f6b2f', .45)}` : ''}
      ${kind === 'paint' ? `${stroke('M64 36 q4 -5 10 -6 M66 51 q4 3 8 3', '#f2d04a', 2)}${stroke('M63 44 h5', '#e4574f', 3.6)}${[14, 26, 38, 50, 62].map(x => dot(x, 80, 2, '#f08a3c')).join('')}` : ''}
      ${tall ? `${stroke('M37 38 h8 l3 12 -4 5 h-7 l-4 -5Z', d, 1)}${blossom(84, 27, '#fff0a8', '#b08a2a')}` : ''}
      ${river ? `${dot(16, 60, 2, l)}${dot(62, 62, 2, l)}${dot(76, 30, 1.6, l)}<g fill="none" stroke="#a9dcf0" stroke-width="1.3"><circle cx="10" cy="30" r="3.6"/><circle cx="92" cy="16" r="2.6"/></g>` : ''}`;
  };

  const sheet = 'M50 14 C68 14 78 30 78 50 C78 64 82 72 90 76 C86 80 80 80 76 77 C76 85 72 90 66 86 C62 82 58 84 56 89 C52 95 46 94 43 88 C40 83 36 83 33 87 C27 92 20 86 22 76 C16 80 10 78 9 74 C18 70 22 62 22 50 C22 30 32 14 50 14Z';
  const ghostBase = (fill, c) => `${path(sheet, fill, c)}${oval(39, 27, 9, 5, '#fff', null, -25)}`;
  const ghostFace = (iris, c, y = 46) => `${eye(39, y, iris, 1.05)}${eye(61, y, iris, 1.05)}${blush(31, 69, y + 10)}${smile(50, y + 10, c)}`;

  const ghosts = {
    wisp: () => `${ghostBase('#f4f8ff', '#7d8fb8')}${path('M84 34 C78 28 82 20 88 14 C88 22 96 24 94 32 C93 38 87 39 84 34Z', '#a9e4ff', '#4f93c0')}${ghostFace('#5a7fd0', '#5d6c94')}${sparkle(13, 28)}`,
    lantern: () => `${ghostBase('#fff4e6', '#b08a6a')}${ghostFace('#c97a2a', '#8a6248', 42)}${stroke('M74 60 L88 56 V62', '#6a4a30')}${oval(88, 74, 9, 12, '#ff8a5c', '#a8402a')}${stroke('M83 65 h10 M80 74 h16 M83 83 h10', '#a8402a', 1.2)}${oval(73, 61, 5, 4, '#fff4e6', '#b08a6a')}`,
    teacup: () => `${path(sheet, '#eef6e4', '#7f9a6a')}${ghostFace('#6a8a3a', '#5f7a4c', 40)}${leaf(50, 15, 35, '#a9df7c', '#3f6b2f', .55)}${stroke('M77 70 C92 68 92 86 74 86', '#5a7fb8', 5)}${path('M20 63 H80 C78 86 68 94 50 94 C32 94 22 86 20 63Z', '#bcd8f5', '#5a7fb8')}${blossom(50, 78, '#ffd5e3', '#b0597c')}${both(oval(27, 63, 6, 4.5, '#eef6e4', '#7f9a6a'))}`,
    blossom: () => `${ghostBase('#ffeaf2', '#c07a9a')}${ghostFace('#b0457a', '#96546e')}${blossom(35, 18, '#ff9fc0', '#a8466a')}${blossom(50, 14, '#ffd5e3', '#a8466a')}${blossom(65, 18, '#ff9fc0', '#a8466a')}${sparkle(88, 30)}`,
    kitsune: () => `${ghostBase('#eceaff', '#7a72b0')}<g transform="rotate(18 68 26)">${path('M57 22 L56 8 L65 16 H71 L80 8 L79 22 C79 32 72 38 68 40 C64 38 57 32 57 22Z', '#fffdf8', '#a8402a')}${stroke('M61 24 l5 3 M75 24 l-5 3 M68 18 v5', '#d8483a', 1.8)}${dot(68, 35, 1.8, '#2a2024')}</g>${ghostFace('#6a4fb0', '#5f588e', 48)}`,
    sleepy: () => `${ghostBase('#e6f3ff', '#6a93b8')}${path('M28 27 C32 8 58 4 70 18 C78 16 86 24 86 34 L78 30 C72 26 70 26 72 27 C58 21 40 21 28 27Z', '#8a7fd0', '#4f478a')}${dot(86, 36, 4.5, '#fff')}${stroke('M33 46 q6 5 12 0 M55 46 q6 5 12 0', '#3f5f80')}${blush(31, 69, 56)}${oval(50, 58, 3, 3.6, '#ff8f9c', '#8a4a5c')}${stroke('M12 40 h7 l-7 8 h7 M7 22 h5 l-5 6 h5', '#a9dcf0', 1.8)}`
  };

  return { cat, dog, fox, bear, owl, frog, turtle, ghosts };
})();

// [family, options] for every redrawn roster ID.
const chibiRoster = {
  cat_marmalade: ['cat', { f: '#f39c45', d: '#c4641f', l: '#ffe6c2', c: '#8a4a1e', iris: '#6aa83a', mark: 'tabby' }],
  cat_midnight: ['cat', { f: '#3a3552', d: '#28233c', l: '#fffdf8', c: '#211d30', iris: '#f7c93a', mark: 'tux' }],
  cat_patchwork: ['cat', { f: '#fbf3e6', d: '#e8933c', l: '#fffdf8', c: '#8a6a50', iris: '#c9892a', mark: 'calico' }],
  cat_cloud: ['cat', { f: '#f9f8f6', d: '#dcd8d4', l: '#ffffff', c: '#8a8690', iris: '#4f9fd8', fluffy: true }],
  dog_noodle: ['dog', { f: '#e5a95c', d: '#b87634', l: '#fbe4bb', c: '#855020', kind: 'golden' }],
  dog_pip: ['dog', { f: '#e8a45a', d: '#c07a34', l: '#fff8ec', c: '#86512a', kind: 'spitz' }],
  dog_mop: ['dog', { f: '#c4a584', d: '#9c7c5c', l: '#ecdcc4', c: '#6a4c34', kind: 'shaggy' }],
  dog_scout: ['dog', { f: '#fbf6ec', d: '#b9763e', l: '#ffffff', c: '#85684e', kind: 'spots', spot: '#a8683a' }],
  fox_dune: ['fox', { f: '#edc483', d: '#c99a55', l: '#fff4da', c: '#8a6232', iris: '#8a5522', kind: 'fennec' }],
  fox_ember: ['fox', { f: '#e56f2e', d: '#4a3028', l: '#fff3e3', c: '#86381a', iris: '#e9a23c', kind: 'red' }],
  fox_frost: ['fox', { f: '#eef3fa', d: '#b6c4d8', l: '#ffffff', c: '#71829c', iris: '#4fa4e4', kind: 'arctic' }],
  fox_moon: ['fox', { f: '#3b3747', d: '#25222e', l: '#d9d4e8', c: '#968db2', iris: '#f2c84a', kind: 'moon' }],
  bear_brown: ['bear', { f: '#a3663c', d: '#70432c', l: '#c48a5c', c: '#5c3418', muzzle: '#eac39a', kind: 'brown' }],
  bear_black: ['bear', { f: '#39343c', d: '#221f26', l: '#4d4652', c: '#8d8298', muzzle: '#d0a878', kind: 'black' }],
  bear_polar: ['bear', { f: '#f7f3ea', d: '#e3dccd', l: '#fffdf8', c: '#8d95a8', muzzle: '#ebe3d2', kind: 'polar' }],
  bear_panda: ['bear', { f: '#fbf9f4', d: '#36312f', l: '#ffffff', c: '#807670', muzzle: '#f1ede4', kind: 'panda' }],
  bear_sun: ['bear', { f: '#453630', d: '#2d221e', l: '#5a4840', c: '#a08470', muzzle: '#ecd2a0', kind: 'sun' }],
  bear_spectacled: ['bear', { f: '#5a3c2c', d: '#3a261c', l: '#74533e', c: '#a8846a', muzzle: '#e4c8a4', kind: 'spectacled' }],
  owl_acorn: ['owl', { f: '#a8743f', d: '#74491f', l: '#f6e4c4', c: '#4f2f14', iris: '#f0962c', kind: 'acorn' }],
  owl_snow: ['owl', { f: '#f8f9fc', d: '#d5d9e6', l: '#ffffff', c: '#757c96', iris: '#f2c230', kind: 'snow' }],
  owl_copper: ['owl', { f: '#c06a3c', d: '#8f4524', l: '#f8dcb8', c: '#642c14', iris: '#e9a23c', kind: 'copper' }],
  owl_barn: ['owl', { f: '#dcab62', d: '#b07f3c', l: '#fff8ea', c: '#7c5424', iris: '#5a3a2a', kind: 'barn' }],
  frog_puddle: ['frog', { f: '#7ccf58', d: '#4f9f34', l: '#e0f8ac', c: '#316a26', iris: '#c99a2a', kind: 'plain' }],
  frog_berry: ['frog', { f: '#ec6a72', d: '#b8404c', l: '#ffd9d2', c: '#842a38', iris: '#7a3a2a', kind: 'berry' }],
  frog_bluebell: ['frog', { f: '#5cc2b0', d: '#34809a', l: '#cdf4e6', c: '#215a6c', iris: '#f0bc30', kind: 'bluebell' }],
  frog_reed: ['frog', { f: '#5a9c48', d: '#2f622c', l: '#cbe68e', c: '#1f4a1e', iris: '#d8a030', kind: 'reed' }],
  turtle_moss: ['turtle', { f: '#6c9c55', d: '#45733a', l: '#a4c878', c: '#2c4a24', skin: '#b9dc8c', kind: 'moss' }],
  turtle_paint: ['turtle', { f: '#4d7a52', d: '#c9502f', l: '#7cab66', c: '#27442c', skin: '#a9cf7a', kind: 'paint' }],
  turtle_sunny: ['turtle', { f: '#d3a54c', d: '#926b24', l: '#f0d488', c: '#634716', skin: '#e4d096', kind: 'sunny' }],
  turtle_river: ['turtle', { f: '#52998e', d: '#2f6c68', l: '#9accba', c: '#1f4a48', skin: '#a6d8c4', kind: 'river' }]
};

// Creature ID -> drawing. Ghosts and sea creatures hover.
const CHIBI_ART = (() => {
  const float = draw => () => `<g class="float">${draw()}</g>`;
  const art = {};
  for (const [id, [family, options]] of Object.entries(chibiRoster)) art[id] = () => chibiArt[family](options);
  for (const [id, draw] of Object.entries(chibiArt.ghosts)) art[`ghost_${id}`] = float(draw);
  for (const id of ['beluga', 'lionfish', 'pudgy_octopus', 'derp_axolotl', 'noodle_jelly', 'tiny_puffer', 'hermit_mug']) art[`sea_${id}`] = float(draftArt[id]);
  for (const id of ['sprout_buddy', 'shy_shroom', 'prickle_puff', 'bonsai_spirit', 'flytrap_bitey']) art[`plant_${id}`] = draftArt[id];
  return art;
})();
