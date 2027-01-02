// The polyhedron die and its skins. A skin is only a look; the die's size comes from the care's level (D10 up to D20).
const diceSkins = (() => {
  const blossom = (x, y, r, color) => [0, 72, 144, 216, 288].map(a => `<circle cx="${x}" cy="${(y - r).toFixed(1)}" r="${(r * .8).toFixed(1)}" fill="${color}" transform="rotate(${a} ${x} ${y})"/>`).join('') + `<circle cx="${x}" cy="${y}" r="${(r * .55).toFixed(1)}" fill="#ffd54a"/>`;
  const star = (x, y, r, color) => `<path d="M${x} ${y - r}Q${x} ${y} ${x + r} ${y}Q${x} ${y} ${x} ${y + r}Q${x} ${y} ${x - r} ${y}Q${x} ${y} ${x} ${y - r}Z" fill="${color}"/>`;
  const leaf = (x, y, a, color) => `<path d="M${x} ${y}q9 -11 18 0q-9 11 -18 0Z" fill="${color}" transform="rotate(${a} ${x} ${y})"/>`;
  const dot = (x, y, r, color) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${color}"/>`;
  const ring = (x, y, r) => `<circle cx="${x}" cy="${y}" r="${r}" fill="#fff" fill-opacity=".25" stroke="#fff" stroke-width="2"/>`;
  const heart = (x, y, s, color) => `<path d="M${x} ${y + s}C${x - s * 2} ${y - s * .4} ${x - s * .6} ${y - s * 1.6} ${x} ${y - s * .4}C${x + s * .6} ${y - s * 1.6} ${x + s * 2} ${y - s * .4} ${x} ${y + s}Z" fill="${color}"/>`;

  const SKINS = [
    { id: 'rose', name: 'Rose', colors: ['#ffe3ea', '#ffbfd0'], edge: '#d14a67', art: heart(27, 38, 5, '#ff8fab') + heart(75, 74, 4, '#ff8fab') },
    { id: 'mint', name: 'Mint', colors: ['#e2fbee', '#b6e8cd'], edge: '#2f8a5b', art: leaf(20, 40, -30, '#6cc596') + leaf(66, 80, 20, '#6cc596') },
    { id: 'lavender', name: 'Lavender', colors: ['#f0eaff', '#d3c2fa'], edge: '#7657b8', art: star(27, 36, 8, '#fff') + star(76, 70, 6, '#fff') },
    { id: 'peach', name: 'Peach', colors: ['#fff0dc', '#ffcf9f'], edge: '#c9712f', art: leaf(62, 22, -20, '#8fc66a') + dot(28, 72, 5, '#ff9f7a') },
    { id: 'sakura', name: 'Sakura', colors: ['#fff7fa', '#ffd3e2'], edge: '#b8577c', art: blossom(28, 36, 6, '#ff9fc0') + blossom(74, 72, 5, '#ff9fc0') + blossom(32, 80, 3.5, '#ffb7d0') },
    { id: 'jade', name: 'Jade', colors: ['#cdeedd', '#5fb996'], edge: '#1f6b50', art: '<g fill="none" stroke="#eafff4" stroke-width="3" opacity=".8"><path d="M14 44q14-14 22 0t-10 6"/><path d="M62 78q14-14 22 0t-10 6"/></g>' },
    { id: 'ocean', name: 'Ocean', colors: ['#d8f3ff', '#79c2ec'], edge: '#1f6090', art: ring(27, 38, 7) + ring(75, 68, 9) + ring(68, 30, 4) + '<path d="M16 72q9-8 18 0t18 0t18 0t18 0" fill="none" stroke="#fff" stroke-width="3" opacity=".7"/>' },
    { id: 'honey', name: 'Honey', colors: ['#fff3b8', '#ffc94d'], edge: '#a86a12', art: '<g fill="#fff4c2" stroke="#c98a1e" stroke-width="2"><path d="M22 30l8-5 8 5v9l-8 5-8-5Z"/><path d="M30 44l8-5 8 5v9l-8 5-8-5Z"/><path d="M64 68l8-5 8 5v9l-8 5-8-5Z"/></g>' },
    { id: 'strawberry', name: 'Strawberry', colors: ['#ffb3bd', '#f2667a'], edge: '#a82a45', art: [[25, 36], [38, 26], [74, 36], [22, 62], [78, 64], [36, 80], [64, 80], [50, 90]].map(([x, y]) => `<ellipse cx="${x}" cy="${y}" rx="2" ry="3.2" fill="#fff3b0"/>`).join('') + leaf(40, 14, 15, '#5aa85a') },
    { id: 'moonlight', name: 'Moonlight', colors: ['#6f6aa8', '#2f2c5c'], edge: '#d9ccff', ink: '#fff', art: '<path d="M30 24a14 14 0 1 0 8 25a17 17 0 0 1-8-25Z" fill="#ffe9a8"/>' + star(74, 40, 6, '#fff') + star(68, 78, 8, '#ffe9a8') + dot(30, 74, 2, '#fff') + dot(80, 62, 1.6, '#fff') },
    { id: 'panda', name: 'Bamboo Panda', colors: ['#ffffff', '#e4efe0'], edge: '#30342f', art: dot(24, 30, 7, '#30342f') + dot(76, 30, 7, '#30342f') + leaf(62, 82, -35, '#6aa84f') + leaf(68, 86, 10, '#86bd5f') + dot(34, 78, 5, '#30342f') + [[26, 70], [34, 67], [42, 70]].map(([x, y]) => dot(x, y, 2.6, '#30342f')).join('') },
    { id: 'rainbow', name: 'Rainbow', colors: ['#ffd6de', '#fff2b8', '#cdf2d4', '#cfe4ff', '#e6d6ff'], edge: '#7a5a9e', art: star(27, 36, 7, '#fff') + star(73, 76, 7, '#fff') }
  ];

  const byId = id => SKINS.find(skin => skin.id === id) || SKINS[0];
  const SHAPE = '50,4 93,28 93,76 50,100 7,76 7,28';
  let count = 0;

  function svg(label, id) {
    const skin = byId(id);
    const ink = skin.ink || '#22382f';
    const fill = `die-skin-${++count}`;
    const stops = skin.colors.map((color, i) => `<stop offset="${i / (skin.colors.length - 1)}" stop-color="${color}"/>`).join('');
    return `<svg class="die-svg" viewBox="0 0 100 104" aria-hidden="true">
      <defs><linearGradient id="${fill}" x1="0" y1="0" x2="1" y2="1">${stops}</linearGradient></defs>
      <polygon points="${SHAPE}" fill="url(#${fill})" stroke="${skin.edge}" stroke-width="4" stroke-linejoin="round"/>
      ${skin.art}
      <path d="M50 8 89 30 50 23 11 30Z" fill="#fff" opacity="${skin.ink ? .18 : .6}"/>
      <path d="M50 4 20 70 80 70ZM7 28 20 70 7 76M93 28 80 70 93 76M20 70 50 100 80 70" fill="none" stroke="${skin.edge}" stroke-width="1.5" opacity=".4"/>
      <text x="50" y="60" font-size="28" font-weight="900" text-anchor="middle" style="fill:${ink};paint-order:stroke;stroke:${skin.ink ? '#2f2c5c' : '#ffffffd0'};stroke-width:4px">${label}</text></svg>`;
  }

  return { list: SKINS.map(({ id, name }) => ({ id, name })), has: id => SKINS.some(skin => skin.id === id), svg };
})();
