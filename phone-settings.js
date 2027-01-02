// The ⋮ menu: care colors, battle arena shortcut and account options.
const phoneSettings = (() => {
  const SWATCHES = ['#f1e4fb', '#ffd6e7', '#ffe8cc', '#fff2a8', '#e6f4d6', '#bdf0dd', '#dbf2fb', '#8fb8ff', '#b48cff', '#ff7fa8', '#ff8a4c', '#3fbf8f', '#2f6fd6', '#6a3fa8', '#252a4d', '#ffffff'];
  const PARTS = [['bg', 'Background'], ['border', 'Border'], ['items', 'Falling items']];
  let open = false;

  // Nearest color a 16-bit (RGB565) LCD can show, so the choice carries over to the ESP32.
  function toLcd(hex) {
    const levels = [31, 63, 31];
    return '#' + levels.map((max, i) => {
      const value = parseInt(hex.slice(1 + i * 2, 3 + i * 2), 16);
      return Math.round(Math.round(value * max / 255) * 255 / max).toString(16).padStart(2, '0');
    }).join('');
  }

  function setLook(part, value) {
    state.look = { ...state.look };
    if (value === null) delete state.look[part];
    else state.look[part] = value;
    SaveStore.save(state);
    render();
    draw();
  }

  function colorRow([part, label]) {
    const chosen = state.look?.[part];
    const swatches = SWATCHES.map(color => {
      const lcd = toLcd(color);
      return `<button type="button" class="swatch ${chosen === lcd ? 'selected' : ''}" data-look="${part}" data-color="${lcd}" style="background:${lcd}" aria-label="${label} ${lcd}"></button>`;
    }).join('');
    return `<div class="look-row"><div class="look-head"><b>${label}</b><span><button type="button" class="pill ${chosen ? '' : 'selected'}" data-look="${part}">Match place</button><label class="pill custom-color">Any color<input type="color" data-custom="${part}" value="${chosen || '#ffd6e7'}"></label></span></div><div class="swatches">${swatches}</div></div>`;
  }

  function draw() {
    const sheet = $('settingsSheet');
    sheet.classList.toggle('hidden', !open);
    if (!open) { sheet.innerHTML = ''; return; }
    const online = CareDiceNetwork.enabled();
    const user = window.CareDiceSupabase?.currentUser();
    const member = online && user && !user.is_anonymous;
    const drifting = state.look?.drift !== false;
    const caring = state.bot && view === 'hangar';
    const account = !online
      ? '<p class="muted">Not connected to multiplayer.</p>'
      : member
        ? `<p class="muted">Signed in as ${esc(user.email || 'your account')}.</p><button type="button" id="setPassword">Change password</button><button type="button" id="setSignOut">Sign out</button>`
        : '<p class="muted">Playing as a guest. Keep browser data to retain your creature.</p><button type="button" id="setCreateAccount" class="primary">Create account</button>';
    const turns = [['auto', 'Auto'], ['portrait', 'Lock portrait'], ['landscape', 'Lock landscape']].map(([mode, label]) =>
      `<button type="button" class="pill ${screenRotation.mode === mode ? 'selected' : ''}" data-rotation="${mode}" aria-pressed="${screenRotation.mode === mode}">${label}</button>`).join('');
    sheet.innerHTML = `<div class="settings-card" role="dialog" aria-label="Settings">
      <div class="settings-head"><b>Settings</b><button type="button" id="setClose" aria-label="Close settings">✕</button></div>
      ${caring ? `<section><h3>Battle</h3><button type="button" id="setArena" class="primary">⚔ Battle Arena</button>${state.activeBattle ? '<button type="button" id="setResume">Resume saved battle</button>' : ''}</section>
      <section><h3>Family</h3><button type="button" id="setBaby">🍼 Baby screen mode</button><p class="muted">Little ones can play with your pet while care is locked away. To unlock, tap the four corner dots clockwise from the top left, two times around.</p></section>
      <section><h3>My care</h3><button type="button" id="setPlace">Change place</button><button type="button" id="setRename">Rename creature</button><button type="button" id="setDrift">Falling items: ${drifting ? 'On' : 'Off'}</button></section>` : ''}
      <section><h3>Screen rotation</h3><div class="turn-row">${turns}</div></section>
      <section><h3>Dice skin</h3><div class="skin-grid">${diceSkins.list.map(skin => `<button type="button" class="skin-chip ${diceSkinId() === skin.id ? 'selected' : ''}" data-skin="${skin.id}" aria-pressed="${diceSkinId() === skin.id}">${diceSkins.svg(state.bot ? GameRules.dieSidesForLevel(state.bot.level) : 10, skin.id)}<span>${skin.name}</span></button>`).join('')}</div></section>
      <section><h3>Colors</h3>${PARTS.map(colorRow).join('')}</section>
      <section><h3>Account</h3>${account}${state.bot ? '<button type="button" id="setAbandon" class="od91-destroy">Abandon Care</button>' : ''}</section>
    </div>`;

    const close = () => { open = false; draw(); };
    const then = action => () => { close(); action(); };
    const on = (id, action) => { if ($(id)) $(id).onclick = action; };
    sheet.onclick = event => { if (event.target === sheet) close(); };
    on('setClose', close);
    on('setBaby', then(() => babyMode.start()));
    on('setArena', then(openBattleArena));
    on('setResume', then(resumeSavedBattle));
    on('setPlace', then(() => { radarOpen = false; sceneMapOpen = true; render(); }));
    on('setRename', then(() => { radarOpen = false; renaming = true; render(); $('renameInp')?.focus(); }));
    on('setDrift', () => setLook('drift', drifting ? false : null));
    on('setAbandon', then(() => od91.confirmAbandon()));
    on('setPassword', then(accountChangePassword));
    on('setSignOut', then(accountSignOut));
    on('setCreateAccount', then(guestToAccount));
    sheet.querySelectorAll('[data-skin]').forEach(b => {
      b.onclick = () => {
        const scroll = sheet.querySelector('.settings-card').scrollTop;
        state.diceSkin = b.dataset.skin;
        SaveStore.save(state);
        multiplayer.publishLook().catch(() => {});
        render();
        draw();
        sheet.querySelector('.settings-card').scrollTop = scroll;
      };
    });
    sheet.querySelectorAll('[data-rotation]').forEach(b => { b.onclick = () => { screenRotation.set(b.dataset.rotation); draw(); }; });
    sheet.querySelectorAll('[data-look]').forEach(b => { b.onclick = () => setLook(b.dataset.look, b.dataset.color || null); });
    sheet.querySelectorAll('[data-custom]').forEach(input => { input.onchange = () => setLook(input.dataset.custom, toLcd(input.value)); });
  }

  document.getElementById('menuBtn').onclick = () => { open = true; draw(); };
  return { toLcd };
})();
