// Phone UI theme: per-creature colors, family decorations, care objects and the scene map.
const phoneTheme = (() => {
  // [accent, soft tint] per creature.
  const ACCENTS = {
    cat_marmalade: ['#e8833a', '#ffe9d2'], cat_midnight: ['#6f63b8', '#e9e5ff'], cat_patchwork: ['#d9724a', '#ffeadf'], cat_cloud: ['#5f93c9', '#e4f1fd'],
    dog_noodle: ['#c98a35', '#fdeecd'], dog_pip: ['#a9836a', '#f6ebe1'], dog_mop: ['#8f7455', '#f2e8da'], dog_scout: ['#a8663a', '#f8e6d6'],
    fox_dune: ['#cf9145', '#fcebcb'], fox_ember: ['#dd5a34', '#ffe2d6'], fox_frost: ['#5b8fc7', '#e2effc'], fox_moon: ['#7a5fc0', '#ece4ff'],
    bear_brown: ['#9a6440', '#f4e4d6'], bear_black: ['#55607a', '#e6e9f2'], bear_polar: ['#4c98bd', '#e0f3fa'], bear_panda: ['#4f8a5b', '#e4f3e2'],
    bear_sun: ['#c9801f', '#ffedc9'], bear_spectacled: ['#8a5a6a', '#f6e4ea'],
    owl_acorn: ['#a8703a', '#f8e8d4'], owl_snow: ['#6b86ac', '#e8eef8'], owl_copper: ['#c06438', '#fde5d8'], owl_barn: ['#c29152', '#faedd6'],
    frog_puddle: ['#4f9a48', '#e3f5da'], frog_berry: ['#cf4a66', '#ffe1e7'], frog_bluebell: ['#4f76c9', '#e2eafd'], frog_reed: ['#849a36', '#eef3d4'],
    turtle_moss: ['#5a8a4a', '#e6f2dc'], turtle_paint: ['#c65a42', '#fde4dc'], turtle_sunny: ['#c99a20', '#fdf0c4'], turtle_river: ['#3a8f96', '#dcf2f2'],
    ghost_wisp: ['#5a86d0', '#e3edff'], ghost_lantern: ['#d9762f', '#ffead6'], ghost_teacup: ['#6f944a', '#eaf3dd'], ghost_blossom: ['#d0608f', '#ffe4ee'],
    ghost_kitsune: ['#7a66c0', '#ebe6ff'], ghost_sleepy: ['#6f7cc4', '#e6eaff'],
    sea_beluga: ['#3f86b8', '#ddf0fb'], sea_lionfish: ['#d4553a', '#ffe3da'], sea_pudgy_octopus: ['#c9557a', '#ffe3ec'], sea_derp_axolotl: ['#d8628c', '#ffe6ee'],
    sea_noodle_jelly: ['#3e9cb8', '#dbf4fa'], sea_tiny_puffer: ['#c99012', '#fff0c2'], sea_hermit_mug: ['#d46a48', '#ffe6dc'],
    plant_sprout_buddy: ['#5c9a38', '#e8f6d8'], plant_shy_shroom: ['#cc4f48', '#ffe4e1'], plant_prickle_puff: ['#3f9a6a', '#def3e8'],
    plant_bonsai_spirit: ['#b8628a', '#fbe5ee'], plant_flytrap_bitey: ['#6a9a30', '#ecf6d6']
  };
  const accent = id => ACCENTS[id] || ['#7a6ab8', '#ece8fb'];

  // Small 24x24 ornaments. C is replaced with the creature's accent color.
  const SHAPES = {
    leaf: '<path d="M4 20C4 9 11 4 21 3C21 14 15 21 4 20Z" fill="C"/><path d="M5 19L15 9" stroke="#fff" stroke-width="1.4" fill="none" stroke-linecap="round"/>',
    paw: '<g fill="C"><ellipse cx="12" cy="16" rx="6" ry="5"/><circle cx="4.5" cy="10" r="2.6"/><circle cx="9" cy="5" r="2.6"/><circle cx="15" cy="5" r="2.6"/><circle cx="19.5" cy="10" r="2.6"/></g>',
    bone: '<g fill="C"><rect x="5" y="9.5" width="14" height="5" rx="2"/><circle cx="5" cy="9" r="3.2"/><circle cx="5" cy="15" r="3.2"/><circle cx="19" cy="9" r="3.2"/><circle cx="19" cy="15" r="3.2"/></g>',
    petal: '<path d="M12 2C21 7 19 17 12 22C5 17 3 7 12 2Z" fill="C"/>',
    berry: '<g fill="C"><circle cx="8" cy="15" r="5"/><circle cx="16" cy="16" r="5"/><circle cx="13" cy="9" r="4.4"/></g><path d="M13 6Q15 1 20 2Q18 7 13 6Z" fill="#6fae5a"/>',
    feather: '<path d="M4 21C7 9 13 3 21 3C21 12 14 18 7 18Z" fill="C"/><path d="M3 22L17 7" stroke="#fff" stroke-width="1.3" fill="none" stroke-linecap="round"/>',
    drop: '<path d="M12 2C17 9 20 12 20 16A8 7 0 0 1 4 16C4 12 7 9 12 2Z" fill="C"/><circle cx="9" cy="15" r="2" fill="#fff" opacity=".8"/>',
    bubble: '<circle cx="12" cy="12" r="9" fill="C" fill-opacity=".22" stroke="C" stroke-width="1.8"/><circle cx="9" cy="9" r="2.4" fill="#fff"/>',
    shell: '<path d="M12 21L3 10Q6 3 12 3T21 10Z" fill="C"/><path d="M12 20L7 6M12 20V4M12 20L17 6" stroke="#fff" stroke-width="1.3" fill="none" stroke-linecap="round"/>',
    lotus: '<g fill="C"><path d="M12 4C17 9 16 15 12 18C8 15 7 9 12 4Z"/><path d="M3 10C9 10 11 14 12 18C6 19 3 15 3 10Z"/><path d="M21 10C15 10 13 14 12 18C18 19 21 15 21 10Z"/></g>',
    star: '<path d="M12 2Q13.5 10.5 22 12Q13.5 13.5 12 22Q10.5 13.5 2 12Q10.5 10.5 12 2Z" fill="C"/>',
    maple: '<path d="M12 2L14.5 8L19 6L17.5 11.5L22 13L16.5 15.5L17 19L12.8 17.5L12 22L11.2 17.5L7 19L7.500 15.5L2 13L6.500 11.5L5 6L9.500 8Z" fill="C"/>',
    snow: '<path d="M12 2V22M3.500 7L20.500 17M3.500 17L20.500 7M9 3.500L12 6L15 3.500M9 20.500L12 18L15 20.500" fill="none" stroke="C" stroke-width="1.8" stroke-linecap="round"/>'
  };
  // Places with their own season. Anything else follows the creature's family.
  const PLACES = {
    fox_scene_shrine: { shapes: ['petal', 'petal'], colors: ['#f58fb6', '#ffb8d2'], move: 'fall', backdrop: '#f1e4fb' },
    fox_scene_autumn: { shapes: ['maple', 'leaf'], colors: ['#e4682f', '#f2a03a'], move: 'fall', backdrop: '#ffe8cc' },
    fox_scene_bamboo: { shapes: ['leaf', 'leaf'], colors: ['#6fae4a', '#9bcf6a'], move: 'fall', backdrop: '#e6f4d6' },
    fox_scene_snow: { shapes: ['snow', 'snow'], colors: ['#6f9fe0', '#9cc2f0'], move: 'fall', backdrop: '#e4eefc' },
    fox_scene_desert: { shapes: ['star', 'star'], colors: ['#eda52c', '#a886e8'], move: 'rise', backdrop: '#ffe9c9' }
  };
  // Ornaments used by each family, and how its loose ones move.
  const FAMILIES = {
    cat: { shapes: ['paw', 'petal'], move: 'fall' },
    dog: { shapes: ['paw', 'bone'], move: 'fall' },
    bear: { shapes: ['berry', 'leaf'], move: 'fall' },
    owl: { shapes: ['feather', 'star'], move: 'fall' },
    fox: { shapes: ['petal', 'leaf'], move: 'fall' },
    frog: { shapes: ['drop', 'lotus'], move: 'rise' },
    turtle: { shapes: ['lotus', 'shell'], move: 'rise' },
    ghost: { shapes: ['star', 'petal'], move: 'rise' },
    sea: { shapes: ['bubble', 'shell'], move: 'rise' },
    plant: { shapes: ['leaf', 'lotus'], move: 'fall' }
  };
  const familyOf = type => FAMILIES[type] || FAMILIES.fox;

  const shapeSvg = (name, color) => `<svg viewBox="0 0 24 24" aria-hidden="true">${SHAPES[name].replace(/"C"/g, `"${color}"`)}</svg>`;
  const shapeUrl = (name, color) => `url("data:image/svg+xml,${encodeURIComponent(shapeSvg(name, color).replace('<svg ', '<svg xmlns="http://www.w3.org/2000/svg" '))}")`;

  function apply(root, id, type) {
    const [main, soft] = accent(id);
    const [first, second] = familyOf(type).shapes;
    root.style.setProperty('--accent', main);
    root.style.setProperty('--tint', soft);
    root.style.setProperty('--deco-a', shapeUrl(first, main));
    root.style.setProperty('--deco-b', shapeUrl(second, main));
  }

  // The player's own color choices ({bg, border, items, drift}); anything unset follows the place.
  let look = {};
  const setLook = chosen => { look = chosen || {}; };

  function placeOf(type, id, sceneId) {
    const [main, soft] = accent(id);
    const family = familyOf(type);
    const place = PLACES[sceneId] || { shapes: family.shapes, colors: [main, main], move: family.move, backdrop: soft };
    return {
      ...place,
      colors: look.items ? [look.items, look.items] : place.colors,
      border: look.border || place.colors[0],
      backdrop: look.bg ? `linear-gradient(170deg,${look.bg},color-mix(in srgb,${look.bg} 75%,#fff))` : `linear-gradient(170deg,${place.backdrop},#fff6ee 75%)`
    };
  }

  // A few slow ornaments behind the framed care window, mostly down the open side margins.
  // Delays follow the clock so re-renders do not restart them.
  const LANES = [1, 94, 12, 95, 0, 78, 2, 93, 45];
  function backdrop(type, id, sceneId) {
    const place = placeOf(type, id, sceneId), now = Date.now() / 1000;
    const drifters = (look.drift === false ? [] : LANES).map((lane, i) => {
      const seconds = 16 + (i % 4) * 3;
      const delay = -((now + i * 4.3) % seconds);
      const size = 12 + (i * 5) % 9;
      return `<span class="drifter drift-${place.move}" style="left:${lane}%;width:${size}px;height:${size}px;animation-duration:${seconds}s;animation-delay:${delay.toFixed(2)}s">${shapeSvg(place.shapes[i % 2], place.colors[i % 2])}</span>`;
    }).join('');
    return `<div class="family-ambient" aria-hidden="true" style="background:${place.backdrop}">${drifters}</div>`;
  }

  // Border around the care window, dressed with small ornaments: [css position, size, turn].
  const GARLAND = [
    ['left:-9px;top:-10px', 30, -40], ['left:17px;top:-11px', 20, 25], ['left:-11px;top:20px', 18, -10],
    ['left:46%;top:-11px', 17, 10],
    ['right:-9px;bottom:-9px', 30, 140], ['right:18px;bottom:-11px', 20, 200], ['right:-11px;bottom:22px', 18, 160],
    ['left:-9px;bottom:-9px', 26, 220], ['right:-9px;top:-9px', 26, 40]
  ];
  function frame(type, id, sceneId) {
    const place = placeOf(type, id, sceneId);
    return `<div class="care-frame" aria-hidden="true" style="--frame:${place.border}">${GARLAND.map(([at, size, turn], i) => `<span style="${at};width:${size}px;height:${size}px;transform:rotate(${turn}deg)">${shapeSvg(place.shapes[i % 2], place.colors[i % 2])}</span>`).join('')}</div>`;
  }

  const edge = 'stroke="#5a4356" stroke-width="2.4" stroke-linejoin="round" stroke-linecap="round"';
  const OBJECTS = {
    charge: `<path d="M12 34Q14 16 24 19Q30 10 38 19Q50 17 50 34Z" fill="#f2b25a" ${edge}/><path d="M6 33H58Q55 54 32 54Q9 54 6 33Z" style="fill:var(--accent)" ${edge}/><path d="M14 42Q22 48 30 49" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round" opacity=".7"/>`,
    oil: `<path d="M6 34H58Q55 54 32 54Q9 54 6 34Z" fill="#fff6ea" ${edge}/><ellipse cx="32" cy="34" rx="26" ry="9" fill="#8fd6f2" ${edge}/><path d="M20 33q8 4 16 0" fill="none" stroke="#fff" stroke-width="2.4" stroke-linecap="round"/><path d="M32 6Q40 17 40 20A8 8 0 0 1 24 20Q24 17 32 6Z" fill="#8fd6f2" ${edge}/>`,
    shower: `<g transform="rotate(-24 32 34)"><rect x="27" y="4" width="11" height="28" rx="5" fill="#e3b27a" ${edge}/><rect x="14" y="28" width="37" height="16" rx="8" style="fill:var(--accent)" ${edge}/><path d="M19 45v10M27 45v11M35 45v11M43 45v10" fill="none" ${edge}/></g><circle cx="53" cy="14" r="5" fill="#fff" ${edge}/><circle cx="10" cy="22" r="3.4" fill="#fff" ${edge}/>`,
    workbench: `<ellipse cx="32" cy="42" rx="29" ry="15" style="fill:var(--accent)" ${edge}/><ellipse cx="32" cy="39" rx="21" ry="9" fill="#fff1dc" ${edge}/><path d="M40 8h11l-11 12h11M25 18h7l-7 8h7" fill="none" ${edge}/>`
  };
  const careObject = kind => `<svg viewBox="0 0 64 60" aria-hidden="true">${OBJECTS[kind]}</svg>`;

  // Five places along a winding path, as percentages of the map.
  const NODES = [[24, 17], [73, 29], [31, 48], [70, 66], [36, 84]];
  const ISLAND = 'M8 12Q30 0 52 8Q96 4 92 34Q104 52 90 74Q96 98 60 94Q30 106 10 90Q-6 70 8 52Q-4 30 8 12Z';

  // The little corner island, with a dot for each place.
  function miniMap(scenes, currentId) {
    const current = Math.max(0, scenes.findIndex(scene => scene.id === currentId));
    const dots = NODES.slice(0, scenes.length).map(([x, y], i) => i === current % NODES.length
      ? `<circle cx="${x}" cy="${y}" r="12" style="fill:var(--accent)" stroke="#fff" stroke-width="5"/>`
      : `<circle cx="${x}" cy="${y}" r="7" fill="#fff" stroke="#7fae6e" stroke-width="2.5"/>`).join('');
    return `<svg viewBox="-6 -4 112 108" aria-hidden="true"><path d="${ISLAND}" fill="#cdeab4" stroke="#8fbd7e" stroke-width="3"/>${dots}</svg>`;
  }

  function map(scenes, currentId, familyScenes, groups) {
    const close = '<button id="mapCloseBtn" class="map-close" type="button" aria-label="Close map">✕</button>';
    if (!familyScenes) {
      const chip = scene => `<button type="button" class="map-chip ${scene.id === currentId ? 'selected' : ''}" data-scene="${scene.id}"><svg viewBox="0 200 400 400" aria-hidden="true" style="border-radius:50%;background:${scene.bg || '#cdeab4'}">${scene.art.replace(/ class="prop [^"]*"[^>]*?role="button"[^>]*>/g, '>')}</svg><span>${scene.label}</span></button>`;
      const sections = groups.map(group => `<div class="map-group">${group.archetype.label}</div>${group.habitats.map(chip).join('')}`).join('');
      return `<div class="scene-map scene-list deco" role="dialog" aria-label="Choose a place">${close}<b>Where to?</b><div class="map-list">${sections}</div></div>`;
    }
    const nodes = scenes.map((scene, i) => {
      const [x, y] = NODES[i % NODES.length];
      return `<button type="button" class="map-node ${scene.id === currentId ? 'selected' : ''}" data-scene="${scene.id}" style="left:${x}%;top:${y}%"><span class="map-thumb" style="background:${scene.bg}"><svg viewBox="0 300 360 360" aria-hidden="true">${scene.art.replace(/ class="prop [^"]*"[^>]*?role="button"[^>]*>/g, '>')}</svg></span><span class="map-label">${scene.label}</span></button>`;
    }).join('');
    return `<div class="scene-map scene-island" role="dialog" aria-label="Choose a place">${close}<svg class="map-land" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><path d="${ISLAND}" fill="#cdeab4" stroke="#8fbd7e" stroke-width="1"/><path d="M24 17C55 8 80 16 73 29S26 36 31 48S78 52 70 66S30 72 36 84" fill="none" stroke="#fff6df" stroke-width="3.4" stroke-linecap="round" stroke-dasharray="2.4 3.2"/></svg>${nodes}</div>`;
  }

  return { accent, apply, setLook, backdrop, frame, careObject, map, miniMap, shapeSvg, familyOf };
})();
