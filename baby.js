// Baby screen mode: a locked, full-screen playground with no care controls. The pet follows little fingers.
const babyMode = (() => {
  const TOYS = ['⚽', '🦋', '⭐', '🎈', '🫧', '🌸'];
  const HEARTS = ['💖', '✨', '💛', '⭐'];
  const TRICKS = ['jump', 'spin', 'wiggle'];
  const CORNERS = ['tl', 'tr', 'br', 'bl'];
  const UNLOCK_TAPS = CORNERS.length * 2;
  const TAP_GAP_MS = 4000, IDLE_MS = 6000, HALF_PET = 85;
  let root = null, petEl, toyEl, frame, wakeLock;
  let step, lastTapAt, pos, target, arrived, lastTouchAt, lastFrameAt, finger, toys = 0;

  const pick = list => list[Math.floor(Math.random() * list.length)];
  const clamp = (value, low, high) => Math.max(low, Math.min(high, value));

  function scene(bot) {
    const tpl = creatureProfile(bot.templateId).tpl;
    const family = FAMILY_SCENES[tpl.type];
    const list = family || groupedHabitats(tpl.archetype).flatMap(group => group.habitats);
    const habitat = list.find(item => item.id === state.careHabitat) || (family || CARE_HABITATS)[0];
    const world = extra => `<div class="world ${extra}"><svg class="habitat-landscape" viewBox="${family ? '0 0 360 760' : '0 0 400 600'}" preserveAspectRatio="xMidYMax slice">${habitat.art}</svg><div class="theme-tint"></div></div>`;
    return `<div class="baby-scene habitat-${habitat.id}" ${habitat.bg ? `style="background:${habitat.bg}"` : ''}>
        ${world('side left')}${world('side right')}${world('')}
      </div>
      <div class="baby-pet"><div class="baby-trick"><div class="baby-face">${renderCreatureSvg(tpl, false, 'loyal')}</div></div></div>`;
  }

  function open() {
    if (root) return;
    root = document.createElement('div');
    root.className = 'baby-root';
    root.innerHTML = scene(state.bot)
      + '<div class="baby-toy" aria-hidden="true"></div>'
      + CORNERS.map(c => `<i class="baby-corner ${c}" data-corner="${c}"></i>`).join('');
    document.body.appendChild(root);
    document.querySelector('.app').inert = true;
    petEl = root.querySelector('.baby-pet');
    toyEl = root.querySelector('.baby-toy');
    step = 0; finger = null;
    lastTouchAt = lastFrameAt = performance.now();
    recenter();
    root.addEventListener('pointerdown', onDown);
    root.addEventListener('pointermove', onMove);
    root.addEventListener('pointerup', onUp);
    root.addEventListener('pointercancel', onUp);
    // Stops iOS from scrolling, zooming or showing a callout under little fingers.
    ['touchstart', 'touchmove', 'contextmenu', 'gesturestart'].forEach(type =>
      root.addEventListener(type, event => event.preventDefault(), { passive: false }));
    frame = requestAnimationFrame(tick);
    keepAwake();
  }

  function close() {
    if (!root) return;
    cancelAnimationFrame(frame);
    root.remove();
    root = null;
    document.querySelector('.app').inert = false;
    wakeLock?.release().catch(() => {});
    wakeLock = null;
  }

  async function keepAwake() {
    try {
      const lock = await navigator.wakeLock?.request('screen');
      if (root) wakeLock = lock;
      else lock?.release();
    } catch {}
  }

  function recenter() {
    pos = { x: root.clientWidth / 2, y: root.clientHeight * 0.65 };
    target = { ...pos };
    arrived = true;
    draw();
  }

  function draw() {
    petEl.style.transform = `translate(${pos.x - HALF_PET}px, ${pos.y - HALF_PET}px)`;
  }

  function tick(now) {
    if (!root) return;
    const passed = Math.min(64, now - lastFrameAt);
    lastFrameAt = now;
    if (finger === null && now - lastTouchAt > IDLE_MS) {
      // Wanders on its own to draw little eyes back.
      moveTo(Math.random() * root.clientWidth, root.clientHeight * (0.45 + Math.random() * 0.4));
      arrived = true;
      lastTouchAt = now - IDLE_MS + 3500;
    }
    const dx = target.x - pos.x, dy = target.y - pos.y;
    const moving = Math.hypot(dx, dy) > 8;
    petEl.classList.toggle('moving', moving);
    if (moving) {
      const ease = 1 - Math.exp(-passed / 240);
      pos = { x: pos.x + dx * ease, y: pos.y + dy * ease };
      if (Math.abs(dx) > 14) petEl.classList.toggle('left', dx < 0);
      draw();
    } else if (!arrived) {
      arrived = true;
      play();
    }
    frame = requestAnimationFrame(tick);
  }

  function moveTo(x, y) {
    target = {
      x: clamp(x, HALF_PET, root.clientWidth - HALF_PET),
      y: clamp(y, HALF_PET + 40, root.clientHeight - HALF_PET)
    };
  }

  function play() {
    const trick = petEl.querySelector('.baby-trick');
    trick.className = 'baby-trick';
    void trick.offsetWidth;
    trick.classList.add(pick(TRICKS));
    toyEl.classList.remove('show');
    burst(pos.x, pos.y - 50, HEARTS, 9);
  }

  function burst(x, y, shapes, count) {
    for (let i = 0; i < count; i++) {
      const bit = document.createElement('span');
      const angle = (Math.PI * 2 * i) / count + Math.random() * 0.5;
      const reach = 40 + Math.random() * 60;
      bit.className = 'baby-bit';
      bit.textContent = pick(shapes);
      bit.style.left = `${x}px`;
      bit.style.top = `${y}px`;
      bit.style.setProperty('--dx', `${Math.cos(angle) * reach}px`);
      bit.style.setProperty('--dy', `${Math.sin(angle) * reach}px`);
      root.appendChild(bit);
      setTimeout(() => bit.remove(), 900);
    }
  }

  // The toy lands under the finger and the pet stops just above it, so it stays in view.
  function follow(x, y) {
    moveTo(x, y - 100);
    toyEl.style.left = `${x}px`;
    toyEl.style.top = `${y}px`;
    arrived = false;
    lastTouchAt = performance.now();
  }

  // Eight taps in the corners, clockwise from top left, unlock. Anything else starts over.
  function unlockTap(corner) {
    const now = performance.now();
    const next = corner === CORNERS[step % CORNERS.length] && (!step || now - lastTapAt <= TAP_GAP_MS);
    step = next ? step + 1 : corner === CORNERS[0] ? 1 : 0;
    lastTapAt = now;
    if (!step) return false;
    const dot = root.querySelector(`[data-corner="${corner}"]`);
    dot.classList.remove('hit');
    void dot.offsetWidth;
    dot.classList.add('hit');
    return true;
  }

  function onDown(event) {
    event.preventDefault();
    if (unlockTap(event.target.dataset?.corner)) {
      if (step === UNLOCK_TAPS) stop();
      return;
    }
    finger = event.pointerId;
    toyEl.textContent = TOYS[toys++ % TOYS.length];
    toyEl.classList.add('show');
    const at = screenRotation.local(event.clientX, event.clientY);
    follow(at.x, at.y);
    burst(at.x, at.y, ['✨'], 5);
    // Playing counts for the pet too, on the usual cooldown.
    if (applyPlayCare(state.bot, ClockProvider.nowEpochMs()).played) SaveStore.save(state);
  }

  function onMove(event) {
    if (event.pointerId !== finger) return;
    toyEl.classList.add('show');
    const at = screenRotation.local(event.clientX, event.clientY);
    follow(at.x, at.y);
  }

  function onUp(event) {
    if (event.pointerId === finger) finger = null;
  }

  // The lock is saved, so reopening the app does not let a toddler out.
  function start() {
    if (!state.bot) return;
    state.babyMode = true;
    SaveStore.save(state);
    open();
  }

  function stop() {
    state.babyMode = false;
    SaveStore.save(state);
    close();
    render();
    toast('Baby mode off.');
  }

  function sync() {
    if (!state.bot) close();
    else if (state.babyMode && view === 'hangar') open();
  }

  const baseRender = render;
  render = () => { baseRender(); sync(); };
  document.addEventListener('visibilitychange', () => { if (root && !document.hidden) keepAwake(); });
  window.addEventListener('resize', () => { if (root) recenter(); });
  sync();

  return { start };
})();
