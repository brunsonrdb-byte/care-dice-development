// Building blocks for the family scenes. Scenes are authored on a 360x430 canvas;
// scenes.js extends them to 360x760, which is cropped from the top on short screens.
const sceneKit = (() => {
  const edge = c => `stroke="${c}" stroke-width="2.4" stroke-linejoin="round" stroke-linecap="round"`;
  const shape = (d, fill, c) => `<path d="${d}" fill="${fill}" ${c ? edge(c) : ''}/>`;
  const stroke = (d, c, w = 2.4) => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
  const oval = (x, y, rx, ry, fill, c, extra = '') => `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="${fill}" ${c ? edge(c) : ''} ${extra}/>`;
  const box = (x, y, w, h, fill, c, r = 3) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${fill}" ${c ? edge(c) : ''}/>`;
  const dots = (list, r, fill) => list.map(([x, y]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}"/>`).join('');
  const glow = (x, y, r, color, opacity = .35) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${color}" opacity="${opacity * .45}"/><circle cx="${x}" cy="${y}" r="${r * .62}" fill="${color}" opacity="${opacity}"/>`;
  // Tufts, flowers and pebbles that add ground detail.
  const tufts = (list, c) => list.map(([x, y]) => stroke(`M${x - 6} ${y} q2 -7 3 0 q3 -12 4 0 q2 -8 4 0`, c, 1.8)).join('');
  const flowers = (list, fill, heart = '#ffd86b') => list.map(([x, y]) => `${dots([[x - 3, y], [x + 3, y], [x, y - 3], [x, y + 3]], 2.8, fill)}${dots([[x, y]], 1.8, heart)}`).join('');
  // Looping background motion: falling, floating or twinkling.
  const drift = (kind, list, svg, seconds) => list.map(([x, y], i) =>
    `<g transform="translate(${x} ${y})"><g class="amb amb-${kind}" style="animation-duration:${seconds + (i % 3)}s;animation-delay:-${(i * 1.7).toFixed(1)}s">${svg}</g></g>`).join('');
  // A tappable object. `hit` is [x, y, radius] of its touch area.
  const prop = (anim, text, [x, y, r], svg) =>
    `<g class="prop ${anim}" data-tip="${text}" role="button" aria-label="${text}"><circle cx="${x}" cy="${y}" r="${r}" fill="transparent"/><g class="prop-body">${svg}</g></g>`;

  const scene = (family, id, label, [top, bottom], tapText, art) =>
    ({ id: `${family}_scene_${id}`, label, bg: `linear-gradient(${top},${bottom})`, tap: { text: tapText }, art });

  return { shape, stroke, oval, box, dots, glow, tufts, flowers, drift, prop, scene };
})();
