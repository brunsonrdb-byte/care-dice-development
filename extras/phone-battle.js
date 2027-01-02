// Battle arenas: each habitat brings its own dice, grid and scenery. Display only.
const phoneBattle = (() => {
  // Stable pick so a rival keeps the same place for the whole match.
  const hash = text => [...String(text)].reduce((sum, char) => (sum * 31 + char.charCodeAt(0)) >>> 0, 7);

  function arenaFor(p) {
    const creature = findCreature(p?.isPlayer ? state.bot?.templateId : p?.templateId);
    const familyScenes = creature ? FAMILY_SCENES[creature.type] : FAMILY_SCENES.fox;
    const list = familyScenes || groupedHabitats(creature.archetype).flatMap(group => group.habitats);
    const scene = p?.isPlayer
      ? list.find(item => item.id === state.careHabitat) || (familyScenes || CARE_HABITATS)[0]
      : list.find(item => item.id === p?.habitatId) || list[hash(`${p?.id}${p?.handle}`) % list.length];
    const die = habitatDice.get(scene.id);
    const look = (p?.isPlayer && state.look) || {};
    return {
      scene, creature, die, style: die.motion, shape: die.shape, tall: Boolean(familyScenes),
      color: look.border || die.color,
      soft: look.bg || `color-mix(in srgb,${die.color} 18%,#fff)`,
      items: look.items || die.color,
      drift: look.drift !== false
    };
  }

  function art(arena, half) {
    const viewBox = arena.tall ? (half ? '0 300 360 380' : '0 0 360 760') : (half ? '0 150 400 450' : '0 0 400 600');
    return `<div class="arena-half" style="--c:${arena.color}"><svg viewBox="${viewBox}" preserveAspectRatio="xMidYMax slice" style="background:${arena.scene.bg || arena.soft}">${arena.scene.art.replace(/ role="button"/g, '')}</svg></div>`;
  }

  // Drifting ornaments follow the clock so re-renders do not restart them.
  function drift(arena, lanes) {
    if (!arena.drift) return '';
    const now = Date.now() / 1000;
    return lanes.map((lane, i) => `<span class="arena-drift" style="left:${lane}%;animation-delay:-${((now + i * 3.6 + lane) % 14).toFixed(2)}s">${phoneTheme.shapeSvg(arena.shape, arena.items)}</span>`).join('');
  }

  // One place fills the whole critical screen.
  function backdrop(arena) {
    return `<div class="arena-bg" aria-hidden="true">${art(arena)}${drift(arena, [6, 30, 70, 88])}</div>`;
  }

  function card(p, arena, role) {
    if (!p) return '';
    const hp = Math.max(0, Math.floor(p.hp));
    return `<div class="fighter" style="--c:${arena.color};--soft:${arena.soft}"><div><b>${esc(role)} • ${esc(p.handle)}</b><div class="fighter-hp"><i style="width:${Math.min(100, 100 * hp / (p.maxHp || 1))}%"></i></div><small>HP ${hp} • ${esc(arena.scene.label)}</small></div></div>`;
  }

  const scenery = (arena, lanes) => `<div class="arena-bg" aria-hidden="true">${art(arena, true)}${drift(arena, lanes)}</div>`;

  // The fighter's creature stands beside their die and plays with it.
  function stage(arena, dice, mirrored, landed) {
    const pet = arena.creature ? renderCreatureSvg(arena.creature) : phoneTheme.shapeSvg('paw', arena.color);
    return `<div class="duel-stage ${arena.style === 'tea' ? 'table' : ''} ${mirrored ? 'mirrored' : ''} ${landed ? 'landed' : ''}" data-shape="${arena.shape}" data-color="${arena.items}"><button class="side-pet" type="button" aria-label="Pet your fighter">${pet}</button>${dice}</div>`;
  }

  // Each side keeps one die that flips over when it changes between ATK and DEF.
  const lastRole = new Map();
  function die(p, arena, role, value, tap, label) {
    const atk = role === 'ATK';
    const swap = lastRole.has(p.id) && lastRole.get(p.id) !== role;
    lastRole.set(p.id, role);
    return `<button id="${atk ? 'atkWheel' : 'defWheel'}" class="wheel obj ${atk ? 'atk' : 'def'} s-${arena.style} ${tap ? 'tap' : ''} ${swap ? 'swap' : ''}" style="--d:${arena.color}" type="button" title="${arena.die.name}" ${tap ? '' : 'disabled'}>${arena.die.art()}<small>${esc(label)} • ${role}</small><b id="${atk ? 'atkVal' : 'defVal'}">${tap ? 'TAP' : esc(value)}</b></button>`;
  }

  document.addEventListener('click', event => {
    const pet = event.target.closest?.('.side-pet');
    if (!pet) return;
    pet.classList.remove('poke');
    void pet.offsetWidth;
    pet.classList.add('poke');
    burst(pet.parentElement, pet, 8);
  });

  // Habitat ornaments fly off whatever the creature is playing with.
  function burst(stageEl, around, count) {
    for (let i = 0; i < count; i++) {
      const bit = document.createElement('span');
      const angle = Math.random() * Math.PI * 2;
      bit.className = 'duel-spark';
      bit.innerHTML = phoneTheme.shapeSvg(stageEl.dataset.shape, stageEl.dataset.color);
      bit.style.left = `${around.offsetLeft + around.offsetWidth / 2}px`;
      bit.style.top = `${around.offsetTop + around.offsetHeight / 2}px`;
      bit.style.setProperty('--dx', `${Math.cos(angle) * 80}px`);
      bit.style.setProperty('--dy', `${Math.sin(angle) * 70}px`);
      bit.onanimationend = () => bit.remove();
      stageEl.appendChild(bit);
    }
  }

  // While a die spins, throw sparks and run a highlight along the critical grid.
  let step = 0;
  setInterval(() => {
    document.querySelectorAll('.duel-stage .rolling').forEach(die => burst(die.closest('.duel-stage'), die.closest('.duel-stage > *'), 1));
    const rolling = document.querySelector('.grid6') && document.querySelector('.crit-die.rolling b');
    if (!rolling) return;
    const at = step++ % 6;
    const col = Number(document.getElementById('critColVal')?.textContent) - 1;
    const isRow = rolling.id === 'critRowVal';
    document.querySelectorAll('.grid6 .tile').forEach((tile, i) => {
      tile.classList.toggle('lane', isRow ? i % 6 === col && Math.floor(i / 6) === at : i % 6 === at);
    });
  }, 110);

  return { arenaFor, backdrop, card, scenery, stage, die };
})();
