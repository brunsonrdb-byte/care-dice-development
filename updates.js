// Care fixes, care icons, underwater habitats, themes and Abandon Care. Loaded after the game; replaces or wraps its functions.
const od91 = (() => {
  const INK = '#5a4356';
  const THEMES = ['#e5486d', '#ec7a2f', '#d99a1f', '#4f9a48', '#2f9e9a', '#3f86b8', '#5b6ee1', '#8a5fc0', '#c9559a', '#8a6446', '#55607a', '#fff2a8', '#bdf0dd', '#ffd6e7'];

  /* ---------- Care stats ---------- */
  // The 15 s refresh rounded each tiny decay step away, so stats never dropped while the game was open.
  const baseElapsed = applyElapsedTime;
  applyElapsedTime = (now = ClockProvider.nowEpochMs()) => {
    const bot = state.bot;
    const elapsed = bot ? now - (bot.lastTickAt || now) : 0;
    const before = bot && { clean: bot.clean, energy: bot.energy, oil: bot.oil, loyalty: bot.loyalty };
    baseElapsed(now);
    if (!bot || state.bot !== bot || elapsed < 1000 || isBattleActive()) return;
    const hours = elapsed / 3600000;
    const clamp = value => Math.max(0, Math.min(100, value));
    const low = (before.clean + before.energy + before.oil) / 3 - hours * 2.5 < 35;
    bot.clean = clamp(before.clean - hours * 2.5);
    bot.energy = clamp(before.energy - hours * 2.8);
    bot.oil = clamp(before.oil - hours * 2.2);
    bot.loyalty = clamp((Number(before.loyalty) || 0) - (low ? hours * 4 : 0));
    SaveStore.save(state);
  };

  /* ---------- Care wording and icons ---------- */
  ANIMAL_TYPE_BY_ID.sea.care.oil = { ...ANIMAL_TYPE_BY_ID.sea.care.oil, label: 'SEA WATER', line: 'swam in fresh sea water' };
  findCreature('sea_derp_axolotl').careOverrides = { oil: { icon: '💧', label: 'POND WATER', line: 'swam in fresh pond water' } };

  const edge = `stroke="${INK}" stroke-width="2.4" stroke-linejoin="round" stroke-linecap="round"`;
  const A = 'style="fill:var(--accent)"';
  const p = (d, fill) => `<path d="${d}" ${fill ? `fill="${fill}"` : A} ${edge}/>`;
  const l = (d, color = INK, width = 2.4) => `<path d="${d}" fill="none" stroke="${color}" stroke-width="${width}" stroke-linecap="round" stroke-linejoin="round"/>`;
  const e = (x, y, rx, ry, fill, turn = 0) => `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" ${fill ? `fill="${fill}"` : A} ${edge} transform="rotate(${turn} ${x} ${y})"/>`;
  const c = (x, y, r, fill) => e(x, y, r, r, fill);
  const r = (x, y, w, h, fill, round = 5) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${round}" ${fill ? `fill="${fill}"` : A} ${edge}/>`;
  const drop = (x, y, s, fill = '#8fd6f2') => p(`M${x} ${y - 11 * s}Q${x + 8 * s} ${y} ${x + 8 * s} ${y + 3 * s}A${8 * s} ${8 * s} 0 0 1 ${x - 8 * s} ${y + 3 * s}Q${x - 8 * s} ${y} ${x} ${y - 11 * s}Z`, fill);
  const dish = (food, fill) => food + p('M8 36H56Q52 55 32 55Q12 55 8 36Z', fill);
  const zz = l('M42 6h10l-10 11h10M30 18h6l-6 7h6');

  // Four bespoke objects per family: food (charge), drink (oil), grooming (shower), rest (workbench).
  const ICONS = {
    robot: {
      charge: r(14, 40, 36, 14, '#c9d2e0') + r(22, 12, 20, 30, '#eef2f8', 8) + p('M35 16L26 30H32L29 40L39 25H33Z', '#ffd34d') + l('M50 47H62', INK, 3.5),
      oil: p('M12 24H40V54H12Z') + p('M40 30L56 16L60 20L44 40Z', '#c9d2e0') + l('M18 24Q18 12 34 16V24', INK, 3) + drop(27, 39, .75, '#3b2f3f') + drop(57, 33, .5, '#ffb43a'),
      shower: l('M10 56V16Q10 8 20 8H30', INK, 5) + p('M22 18Q36 2 50 18Z', '#c9d2e0') + drop(28, 31, .45) + drop(38, 37, .45) + drop(48, 31, .45) + drop(30, 48, .45) + drop(46, 50, .45),
      workbench: r(6, 34, 52, 8, '#c99262') + r(12, 42, 6, 14, '#8a6446', 2) + r(46, 42, 6, 14, '#8a6446', 2) + p('M18 8a9 9 0 1 0 12 12L46 34L50 30L34 16A9 9 0 0 0 24 6L28 12L22 16Z', '#c9d2e0')
    },
    cat: {
      charge: dish(p('M14 34Q28 14 46 30L56 20V42L46 34Q28 48 14 34Z', '#8fc4e8') + c(22, 31, 1.8, INK)),
      oil: p('M22 6H42V18L48 28V54H16V28L22 18Z', '#fffaf4') + r(16, 32, 32, 13, null, 0) + r(22, 4, 20, 7, '#8fd6f2', 2),
      shower: e(32, 20, 22, 14) + r(27, 32, 10, 24, '#e3b27a') + l('M18 12v8M26 10v8M34 10v8M42 11v8', '#fff', 3),
      workbench: p('M8 56V26Q12 8 32 8T56 26V56Z') + p('M18 56V34Q32 18 46 34V56Z', '#fff1dc') + l('M12 18L8 6L22 12M52 18L56 6L42 12') + zz
    },
    dog: {
      charge: dish(r(20, 20, 24, 12, '#fff1dc', 2) + c(19, 22, 7, '#fff1dc') + c(19, 31, 7, '#fff1dc') + c(45, 22, 7, '#fff1dc') + c(45, 31, 7, '#fff1dc')),
      oil: p('M6 38H58L52 54H12Z') + e(32, 38, 26, 7, '#8fd6f2') + drop(22, 18, .7) + drop(42, 14, .9),
      shower: p('M6 28H58Q58 52 44 52H20Q6 52 6 28Z', '#fffaf4') + l('M14 52v6M50 52v6', INK, 4) + c(18, 26, 9, '#dff3ff') + c(32, 20, 11, '#dff3ff') + c(46, 26, 9, '#dff3ff') + r(4, 28, 56, 7),
      workbench: p('M6 56V26L32 6L58 26V56Z') + p('M20 56V42Q20 30 32 30T44 42V56Z', '#5a4356') + l('M6 28L32 7L58 28', '#fff', 3)
    },
    bear: {
      charge: p('M14 20H50Q58 30 56 42Q54 56 32 56T8 42Q6 30 14 20Z', '#ffc94a') + r(14, 12, 36, 10) + p('M22 22Q26 38 30 24Q34 32 38 22Z', '#e89a1f') + l('M22 44h20', INK, 3),
      oil: p('M4 40Q16 20 32 32T60 24V56H4Z', '#8fd6f2') + l('M10 44q8-7 16 0t16 0t14 0', '#fff') + drop(20, 16, .7),
      shower: p('M10 14Q32 0 54 14L50 34Q32 46 14 34Z', '#a8763f') + l('M14 36v16M23 40v16M32 42v16M41 40v16M50 36v16', INK, 3),
      workbench: p('M4 56Q4 8 32 8T60 56Z', '#a9a29a') + p('M16 56Q16 26 32 26T48 56Z', '#5a4356') + p('M22 52Q32 44 42 52V56H22Z') + zz
    },
    turtle: {
      charge: dish(p('M12 34Q8 12 30 20Q34 2 46 20Q62 14 52 36Z', '#8fd072') + l('M30 34Q32 22 40 14M22 34L20 24')),
      oil: e(32, 42, 28, 14, '#8fd6f2') + p('M32 44L18 36A18 10 0 1 1 30 48Z', '#6fae52') + c(42, 30, 7, '#f7a8c0') + c(42, 30, 2.5, '#ffe48a'),
      shower: r(8, 28, 48, 24, '#ffd766', 10) + c(20, 38, 3, '#e0a82a') + c(34, 44, 4, '#e0a82a') + c(46, 36, 3, '#e0a82a') + c(18, 18, 7, '#dff3ff') + c(34, 12, 5, '#dff3ff') + c(46, 20, 6, '#dff3ff'),
      workbench: c(44, 18, 11, '#ffd34d') + l('M44 1v4M60 18h-4M56 6l-3 3M30 6l3 3') + p('M4 54Q8 30 26 34T56 54Z', '#b9b2a6') + l('M16 46h10M32 50h10')
    },
    fox: {
      charge: dish(p('M18 34Q14 14 32 14Q42 16 40 26L52 14Q62 14 56 24L44 32Q38 40 18 34Z', '#d9824a')),
      oil: p('M4 44Q20 30 34 42T60 40V56H4Z', '#8fd6f2') + p('M20 10H44L40 30H24Z', '#c9e7b0') + l('M20 10h24M26 18h12', '#5f8f45', 3) + drop(32, 40, .5),
      shower: p('M4 46Q2 18 28 22Q36 2 60 10Q54 40 30 46Q16 56 4 46Z', '#f2913a') + p('M44 9L60 10Q58 20 52 26Q52 14 44 9Z', '#fff') + r(8, 48, 34, 9) + l('M12 48v-9M20 48v-9M28 48v-9M36 48v-9', INK, 3),
      workbench: p('M2 56Q14 14 34 14T62 56Z', '#c99262') + p('M18 56Q20 30 34 30T50 56Z', '#5a4356') + p('M24 56Q34 44 44 56Z', '#f2913a') + l('M44 14Q46 4 56 4Q54 14 44 14Z') + zz
    },
    frog: {
      charge: p('M6 44Q32 24 58 44Q32 58 6 44Z', '#8fd072') + e(32, 28, 12, 9, '#c9a062') + c(25, 22, 5, '#fffaf4') + c(39, 22, 5, '#fffaf4') + l('M22 34l-9 5M24 36l-5 10M42 34l9 5M40 36l5 10'),
      oil: r(18, 24, 24, 30, null, 9) + r(23, 14, 14, 10, '#c9d2e0', 2) + l('M30 14V8H44', INK, 4) + drop(52, 10, .4) + drop(56, 22, .4) + drop(48, 24, .4),
      shower: e(32, 40, 28, 15, '#8fd6f2') + l('M16 38q6-5 12 0t12 0t10 0', '#fff') + c(18, 18, 7, '#dff3ff') + c(34, 12, 9, '#dff3ff') + c(48, 24, 5, '#dff3ff'),
      workbench: p('M6 46L32 38L24 50L58 44Q50 58 28 56Q8 56 6 46Z', '#6fae52') + p('M12 24Q32-2 52 24Q32 16 12 24Z') + l('M32 14V46', '#5f8f45', 4)
    },
    owl: {
      charge: dish(c(22, 28, 9, '#c9935a') + c(40, 26, 11, '#e0b070') + l('M22 20q2-8 8-8M40 16q0-8 8-10', '#5f8f45', 3)),
      oil: p('M14 16H46L42 54H18Z', '#dff3ff') + p('M17 34H43L41 51H19Z', '#8fd6f2') + drop(54, 18, .6),
      shower: p('M8 54Q10 16 54 6Q56 44 22 46Z') + l('M8 56L44 18', '#fff', 3) + l('M22 40l-2-12M30 32l-2-10M30 40l12 0', '#fff'),
      workbench: l('M4 44H60', '#8a6446', 8) + l('M44 44l8 12', '#8a6446', 5) + p('M34 4A17 17 0 1 0 50 30A14 14 0 0 1 34 4Z', '#ffe08a') + l('M16 44v-6M24 44v-6', '#d98a2f', 4)
    },
    ghost: {
      charge: l('M12 56L52 8', '#c99262', 4) + c(22, 44, 9, '#f7b6cd') + c(32, 32, 9, '#fffaf4') + c(42, 20, 9, '#b6e583'),
      oil: l('M24 14q-6-6 0-12M36 14q-6-6 0-12', '#b48ae0', 3) + p('M10 24H48Q48 54 29 54T10 24Z', '#eaf3dd') + l('M48 30q14-2 8 10t-12 6', INK, 4) + e(29, 24, 19, 5, '#a8b860'),
      shower: p('M32 4Q35 24 56 28Q35 32 32 54Q29 32 8 28Q29 24 32 4Z', '#fff2a8') + r(34, 40, 26, 16) + p('M50 6l3 8l8 3l-8 3l-3 8l-3-8l-8-3l8-3Z', '#fff'),
      workbench: l('M32 2v8', INK, 3) + r(20, 8, 24, 8, '#6f5a7a') + e(32, 34, 22, 19, '#ffe08a') + l('M22 20q-6 14 0 28M42 20q6 14 0 28M32 16v36', '#d98a2f') + r(20, 50, 24, 8, '#6f5a7a')
    },
    sea: {
      charge: dish(p('M46 14Q18 4 16 24Q16 34 30 32L34 26Q26 26 26 22Q28 16 42 22L48 32L52 20Z', '#ff9a8a') + c(42, 17, 1.8, INK) + l('M46 14Q58 4 60 12')),
      oil: p('M2 30Q18 10 34 24Q40 12 52 18Q46 20 48 28Q54 40 62 34V56H2Z', '#6cc0e8') + l('M8 42q8-7 16 0t16 0t16 0', '#fff', 3),
      shower: c(22, 34, 18, '#dff3ff') + c(46, 20, 12, '#dff3ff') + c(46, 46, 8, '#dff3ff') + l('M12 28q3-8 11-9M40 16q2-4 6-4', '#fff', 3.5),
      workbench: p('M6 38Q2 6 32 6T58 38L32 46Z', '#ffb8c8') + l('M32 44L14 16M32 44V8M32 44L50 16') + p('M6 40Q32 62 58 40L32 46Z', '#ffd6df') + c(32, 44, 7, '#fffaf4')
    },
    plant: {
      charge: l('M32 2v8M32 50v8M4 30h8M52 30h8M12 10l6 6M46 44l6 6M52 10l-6 6M18 44l-6 6', '#d99a1f', 4) + c(32, 30, 15, '#ffd34d') + c(27, 28, 1.8, INK) + c(37, 28, 1.8, INK) + l('M27 34q5 5 10 0'),
      oil: p('M10 26H40L37 54H13Z') + p('M39 34L58 18L61 24L42 44Z') + l('M14 26Q14 10 26 10T36 26', INK, 4) + drop(59, 36, .45) + drop(52, 44, .45),
      shower: l('M14 56L40 26', '#d9605a', 5) + l('M50 56L24 26', '#d9605a', 5) + p('M22 28L46 4Q52 18 40 28Z', '#c9d2e0') + p('M42 28L18 4Q12 18 24 28Z', '#c9d2e0') + c(32, 34, 3, INK) + e(9, 22, 7, 4, '#8fd072', 30),
      workbench: p('M16 36H48L44 56H20Z', '#d98a5f') + l('M32 36V26', '#5f8f45', 4) + e(24, 24, 10, 5, '#8fd072', 25) + e(40, 24, 10, 5, '#8fd072', -25) + p('M46 2A11 11 0 1 0 58 18A9 9 0 0 1 46 2Z', '#ffe08a') + l('M6 6h9l-9 9h9')
    }
  };
  const iconFamily = creature => creature?.kind === 'animal' ? (ICONS[creature.type] ? creature.type : 'cat') : 'robot';
  const iconSvg = (family, kind) => `<svg viewBox="0 0 64 60" aria-hidden="true">${ICONS[family][kind]}</svg>`;
  phoneTheme.careObject = kind => iconSvg(iconFamily(findCreature(state.bot?.templateId)), kind);

  /* ---------- Underwater habitats ---------- */
  const reef = (id, label, sky, deep, sand, tip) => {
    const ray = (x, w, delay) => `<path class="uw-ray" style="animation-delay:-${delay}s" d="M${x} -10L${x + w} -10L${x + w * 2.6} 470L${x + w * .6} 470Z" fill="#fff" opacity=".13"/>`;
    const kelp = (x, h, color, delay) => `<g class="uw-kelp" style="animation-delay:-${delay}s"><path d="M${x} 520q-22-${h / 4} 0-${h / 2}t0-${h / 2}" fill="none" stroke="${color}" stroke-width="13" stroke-linecap="round"/><path d="M${x} ${520 - h * .3}q24-8 30-30q-26 0-30 30M${x - 6} ${520 - h * .62}q-24-6-32-28q26-2 32 28" fill="${color}"/></g>`;
    const coral = (x, y, color) => `<path d="M${x} ${y}v-34m0 14q-18-2-18-26m18 14q20-4 20-30m-20 12q-6-14 0-24" fill="none" stroke="${color}" stroke-width="10" stroke-linecap="round"/>`;
    const fish = (x, y, s, color) => `<g class="uw-swim" style="animation-delay:-${x % 7}s"><path transform="translate(${x} ${y}) scale(${s})" d="M-16 0Q0-14 14 0Q0 14-16 0ZM12 0L24-9V9Z" fill="${color}"/></g>`;
    const bubbles = [[40, 5, 0], [88, 3, 4], [150, 4, 9], [238, 3, 2], [300, 6, 7], [352, 4, 11], [196, 3, 13]]
      .map(([x, r, delay]) => `<circle class="amb uw-bubble" style="animation-delay:-${delay}s" cx="${x}" cy="570" r="${r}" fill="#fff" fill-opacity=".25" stroke="#fff" stroke-width="1.4"/>`).join('');
    return {
      id, label, archetype: 'water', collection: 'sea', bg: `linear-gradient(${sky},${deep})`,
      tap: { effect: 'bubbles', text: tip },
      art: `${ray(40, 34, 0)}${ray(160, 22, 3)}${ray(260, 40, 5)}
        <path d="M0 360Q60 310 120 355T250 340T400 345V600H0Z" fill="#0d4f66" opacity=".45"/>
        ${fish(90, 150, 1, '#0d4f66')}${fish(122, 172, .7, '#0d4f66')}${fish(300, 225, .9, '#ffb86b')}
        ${kelp(70, 270, '#2f8a6a', 0)}${kelp(100, 180, '#3fae7a', 2)}${kelp(332, 300, '#2f8a6a', 1)}${kelp(304, 170, '#3fae7a', 3)}
        <path d="M0 455Q100 420 200 450T400 440V600H0Z" fill="${sand}"/>
        <path d="M0 520Q120 492 240 522T400 510V600H0Z" fill="#fff" opacity=".22"/>
        ${coral(82, 478, '#f2788a')}${coral(322, 470, '#f2a04a')}${coral(292, 496, '#c77ad0')}
        <g class="prop bounce" data-tip="The clam shows off its pearl!" role="button" aria-label="Clam"><circle cx="104" cy="470" r="26" fill="transparent"/><g class="prop-body"><path d="M80 472Q78 444 104 446T128 472Z" fill="#ffc6d2" stroke="#5a4356" stroke-width="2"/><path d="M80 474Q104 496 128 474Z" fill="#ffd9e0" stroke="#5a4356" stroke-width="2"/><circle cx="104" cy="472" r="7" fill="#fff" stroke="#5a4356" stroke-width="1.6"/></g></g>
        <path transform="translate(-74 -74)" d="M272 540l6 13 14 2-10 10 3 14-13-7-13 7 3-14-10-10 14-2Z" fill="#ff9a62"/>
        ${bubbles}`
    };
  };
  const SEA_SCENES = [
    reef('sea_coral_cove', 'Underwater Coral Cove', '#5fd0d8', '#10527a', '#e8cf9a', 'Bubbles dance up from the reef!'),
    reef('sea_kelp_deep', 'Deep Kelp Forest', '#2f8f9a', '#0a2748', '#a89a7a', 'The kelp sways in the current!')
  ];
  HABITAT_ARCHETYPES.push({ id: 'water', label: 'Underwater' });
  HABITAT_COLLECTIONS.sea = { label: 'Sea', archetype: 'water' };
  CARE_HABITATS.push(...SEA_SCENES);

  const dieSvg = body => () => `<svg class="die-art" viewBox="0 0 100 100" aria-hidden="true">${body}</svg>`;
  const SEA_DICE = {
    sea_coral_cove: {
      name: 'Pearl Shell', color: '#d95f86', motion: 'bubble', shape: 'shell',
      art: dieSvg('<path d="M34 94L28 80Q-2 62 6 32Q18 30 24 18Q38 22 50 6Q62 22 76 18Q82 30 94 32Q102 62 72 80L66 94Z" fill="#ffc0d0" stroke="#5a3d4a" stroke-width="3"/><path d="M38 86L12 38M46 86L28 24M50 84V12M54 86L72 24M62 86L88 38" fill="none" stroke="#e0809a" stroke-width="2"/>')
    },
    sea_kelp_deep: {
      name: 'Sea Urchin', color: '#6a4fa8', motion: 'bubble', shape: 'bubble',
      art: dieSvg(`${Array.from({ length: 16 }, (_, i) => `<path d="M50 50L50 2" stroke="#4a3578" stroke-width="5" stroke-linecap="round" transform="rotate(${i * 22.5} 50 50)"/>`).join('')}<circle cx="50" cy="50" r="34" fill="#8a6ac0" stroke="#3b2a5a" stroke-width="3"/><circle cx="36" cy="34" r="5" fill="#fff" opacity=".6"/>`)
    }
  };
  const baseDie = habitatDice.get;
  habitatDice.get = id => SEA_DICE[id] || baseDie(id);
  const baseHas = habitatDice.has;
  habitatDice.has = id => Boolean(SEA_DICE[id]) || baseHas(id);

  const isSea = id => findCreature(id)?.type === 'sea';
  const baseArena = phoneBattle.arenaFor;
  phoneBattle.arenaFor = player => {
    const arena = baseArena(player);
    if (arena.creature?.type !== 'sea' || player?.isPlayer || player?.habitatId) return arena;
    const scene = SEA_SCENES[String(player?.handle).length % SEA_SCENES.length];
    const die = SEA_DICE[scene.id];
    return { ...arena, scene, die, style: die.motion, shape: die.shape, color: die.color, items: die.color, soft: `color-mix(in srgb,${die.color} 18%,#fff)` };
  };

  const baseConfirm = confirmCallsign;
  confirmCallsign = async () => {
    const sea = isSea(pendingBotId);
    if (sea) state.careHabitat = 'sea_coral_cove';
    else if (state.careHabitat?.startsWith('sea_')) delete state.careHabitat;
    await baseConfirm();
  };

  /* ---------- Theme colors and particles ---------- */
  const rgb = hex => [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16));
  const mix = (a, b, amount) => '#' + rgb(a).map((v, i) => Math.round(v * amount + rgb(b)[i] * (1 - amount)).toString(16).padStart(2, '0')).join('');
  const luminance = hex => rgb(hex).reduce((sum, v, i) => sum + v / 255 * [.299, .587, .114][i], 0);
  // Pale themes are deepened for buttons so white text stays readable.
  const readable = hex => { let color = hex; while (luminance(color) > .58) color = mix(color, '#4a3552', .85); return color; };

  function setTheme(color) {
    const look = { ...state.look };
    if (!color) ['theme', 'bg', 'border', 'items'].forEach(key => delete look[key]);
    else Object.assign(look, { theme: color, bg: mix(color, '#ffffff', .28), border: color, items: color });
    state.look = look;
    SaveStore.save(state);
    render();
  }

  function setParticles(on) {
    state.look = { ...state.look };
    if (on) delete state.look.drift;
    else state.look.drift = false;
    SaveStore.save(state);
    render();
  }
  const particlesOn = () => state.look?.drift !== false;

  function paint() {
    const theme = state.look?.theme;
    const roots = [document.documentElement, $('amoled')];
    const bg = state.look?.bg;
    document.body.classList.toggle('themed', Boolean(theme));
    document.body.classList.toggle('themed-bg', Boolean(bg));
    document.body.classList.toggle('no-particles', !particlesOn());
    if (bg) document.documentElement.style.setProperty('--page-bg', bg);
    if (theme) {
      const accent = readable(theme);
      roots.forEach(root => {
        root.style.setProperty('--accent', accent);
        root.style.setProperty('--tint', mix(theme, '#ffffff', .16));
      });
      document.documentElement.style.setProperty('--theme', theme);
    } else {
      document.documentElement.style.removeProperty('--accent');
      document.documentElement.style.removeProperty('--tint');
    }
  }

  /* ---------- Render wrapper ---------- */
  const baseRender = render;
  render = () => {
    // The timed refresh rebuilds the screen, so keep a half-typed name and the map's scroll place.
    const typing = renaming && $('renameInp');
    const kept = typing && { value: typing.value, focus: document.activeElement === typing, caret: typing.selectionStart };
    const mapScroll = sceneMapOpen ? document.querySelector('.map-list')?.scrollTop : undefined;
    baseRender();
    paint();
    const input = $('renameInp');
    if (kept && input) {
      input.value = kept.value;
      if (kept.focus) { input.focus(); input.setSelectionRange(kept.caret, kept.caret); }
    }
    const list = document.querySelector('.map-list');
    if (list && mapScroll !== undefined) list.scrollTop = mapScroll;

    document.querySelector('.world .habitat-landscape')?.insertAdjacentHTML('afterend', '<div class="theme-tint"></div>');
  };

  /* ---------- Abandon care ---------- */
  // Online battles and invites are closed first; if that fails nothing is erased.
  // The account tag and friends belong to the player, so they are kept.
  async function closeMatches() {
    const service = window.CareDiceSupabase;
    for (const match of (await service.listMyMatches()) || []) {
      if (match.status === 'pending_invite') {
        await (match.role === 'invitee' ? service.respondToInvite(match.match_id, false) : service.cancelInvite(match.match_id));
      }
      if (match.status !== 'active') continue;
      await CareDiceNetwork.leaveMatch(match.match_id, match.turn_version);
      state.settledMatches = [...(state.settledMatches || []), match.match_id].slice(-50);
      service.acknowledgeMatch?.(match.match_id)?.catch(() => {});
    }
  }

  async function abandon() {
    if (!state.bot || busy) return;
    const name = creatureDisplayName(state.bot);
    if (CareDiceNetwork.enabled()) {
      busy = true;
      try {
        await closeMatches();
      } catch (err) {
        toast(err.message || 'Could not abandon. Check your connection and try again.', 3000);
        return;
      } finally {
        busy = false;
      }
    }
    abortBattleToHangar('picker', true);
    const fresh = SaveStore.defaultState();
    Object.assign(state, { bot: null, activeBattle: null, lastLoss: null, stats: fresh.stats, logs: fresh.logs });
    delete state.careHabitat;
    renaming = false; sceneMapOpen = false; radarOpen = false;
    selectedPeerIds.clear();
    SaveStore.save(state);
    localStorage.removeItem(SaveStore.backupKey());
    render();
    toast(`${name} was released. Choose a new care.`, 2600);
  }

  function confirmAbandon() {
    if (!state.bot) return toast('There is no care to abandon.');
    if ($('od91Confirm')) return;
    document.body.insertAdjacentHTML('beforeend', `<div id="od91Confirm" class="od91-modal"><div role="alertdialog" aria-modal="true" aria-labelledby="od91ConfirmText"><b>Abandon care?</b><p id="od91ConfirmText">You will lose all progress with ${esc(creatureDisplayName(state.bot))} and go back to the main screen to select a new care. Your account tag and friends stay.</p><div><button type="button" id="od91Cancel">Cancel</button><button type="button" id="od91Reset" class="od91-destroy">Abandon Care</button></div></div></div>`);
    const close = () => $('od91Confirm').remove();
    $('od91Cancel').onclick = close;
    $('od91Reset').onclick = () => { close(); abandon(); };
    $('od91Cancel').focus();
  }

  /* ---------- Settings additions ---------- */
  function extendSettings() {
    const card = document.querySelector('#settingsSheet .settings-card');
    if (!card || card.dataset.od91) return;
    card.dataset.od91 = '1';
    $('setDrift')?.remove();
    const sheet = $('settingsSheet');
    const redraw = () => { const top = card.scrollTop; $('menuBtn').onclick(); sheet.querySelector('.settings-card').scrollTop = top; };
    const colors = [...card.querySelectorAll('section')].find(s => s.querySelector('h3').textContent === 'Colors');
    const chosen = state.look?.theme;
    colors.querySelector('h3').insertAdjacentHTML('afterend', `<div class="look-row"><div class="look-head"><b>Theme color</b><span><button type="button" class="pill ${chosen ? '' : 'selected'}" data-theme="">Creature default</button></span></div><div class="swatches">${THEMES.map(color => `<button type="button" class="swatch ${chosen === color ? 'selected' : ''}" data-theme="${color}" style="background:${color}" aria-label="Theme ${color}"></button>`).join('')}</div></div><p class="muted">Changes border, buttons, background and falling effects together. Fine-tune below.</p>`);
    colors.insertAdjacentHTML('beforebegin', `<section><h3>Effects</h3><label class="od91-switch"><span>Background Effects / Falling Particles</span><input type="checkbox" role="switch" id="od91Particles" ${particlesOn() ? 'checked' : ''}><i></i><em>${particlesOn() ? 'On' : 'Off'}</em></label></section>`);
    card.querySelectorAll('[data-theme]').forEach(b => { b.onclick = () => { setTheme(b.dataset.theme || null); redraw(); }; });
    $('od91Particles').onchange = event => { setParticles(event.target.checked); redraw(); };
  }
  new MutationObserver(extendSettings).observe($('settingsSheet'), { childList: true });

  return { confirmAbandon };
})();
// Redrawing the sign-in screen would discard its human-verification widget.
if (view !== 'guest') render();
