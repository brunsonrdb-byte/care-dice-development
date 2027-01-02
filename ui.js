function renderLogs() {
  if ($('logFeed')) $('logFeed').innerHTML = state.logs.slice().reverse().map(l => `<div>${esc(l)}</div>`).join('');
}

let sceneMapOpen = false;

function openBattleArena() {
  if (!state.bot || view !== 'hangar') return;
  radarOpen = true;
  render();
  multiplayer.tick();
}

async function accountSignOut() {
  try {
    SaveStore.save(state);
    await CareDiceNetwork.signOut();
    location.reload(); // Clears the previous account's lobby and battle state.
  }
  catch (err) { toast(err.message || 'Sign-out failed.', 2600); }
}

async function guestToAccount() {
  if (!confirm('Create an account? You will choose a new creature, and this guest creature will be left behind.')) return;
  // Frees the friend code so the new account can use it.
  try { await window.CareDiceSupabase.releaseOwnHandle(); } catch {}
  await accountSignOut();
}

async function accountChangePassword() {
  const password = prompt('Enter a new password (at least 6 characters):');
  if (!password) return;
  if (password.length < 6) return toast('Password must be at least 6 characters.');
  try {
    await CareDiceNetwork.updatePassword(password);
    toast('Password changed.', 2200);
  } catch (err) { toast(err.message || 'Password change failed.', 2600); }
}

function applyTheme() {
  const root = $('amoled');
  root.dataset.view = view === 'hangar' && !radarOpen && state.bot ? 'care' : view;
  const id = view === 'callsign' ? pendingBotId : state.bot?.templateId;
  const creature = view === 'picker' || view === 'guest' || view === 'death' ? null : findCreature(id);
  phoneTheme.setLook(state.look);
  phoneTheme.apply(root, creature?.id, creature?.type || (view === 'picker' ? pendingTypeId : 'fox'));
}

function render() {
  if (view !== 'guest') applyElapsedTime();
  applyTheme();
  $('hudClk').textContent = ClockProvider.time();
  if ($('devCallsignInp')) $('devCallsignInp').value = state.devCallsignOverride || '';
  $('amoled').classList.toggle('sleeping', Boolean(state.sleeping));
  $('alertLed').classList.toggle('on', view === 'battle' && battleActor(battle) === 0);

  const bot = state.bot, screen = $('screen');
  if (view === 'guest') {
    $('hudHp').textContent = 'CARE DICE'; $('hudLv').textContent = 'WELCOME';
    $('modAtk').textContent = 'CARE'; $('modDef').textContent = 'BATTLE'; $('modLoy').textContent = 'LIVE';
    const creating = authMode === 'create';
    screen.innerHTML = `
      <div class="auth-brand">
        <div class="auth-mark"><span></span></div>
        <div>
          <b>CARE DICE</b>
          <small>Care. Battle. Stay connected.</small>
        </div>
      </div>
      <div class="auth-card">
        ${guestStage === 'loading'
          ? '<b>Connecting…</b>'
          : `${guestStage === 'error' ? `<b>Could not connect</b><div class="auth-note" role="alert">${esc(guestError)}</div><button type="button" id="guestRetryBtn" class="primary auth-submit">Try again</button>` : ''}
             <div class="auth-tabs">
               <button type="button" id="authCreateTab" class="${creating ? 'selected' : ''}">Create account</button>
               <button type="button" id="authLoginTab" class="${creating ? '' : 'selected'}">Log in</button>
             </div>
             <label class="auth-field"><span>Email</span><input id="authEmailInp" type="email" autocomplete="email" value="${esc(accountEmailDraft)}"></label>
             <label class="auth-field"><span>Password (6 or more characters)</span><input id="authPasswordInp" type="password" autocomplete="${creating ? 'new-password' : 'current-password'}"></label>
             <label class="auth-field" id="authConfirmField" style="${creating ? '' : 'display:none'}"><span>Type password again</span><input id="authConfirmInp" type="password" autocomplete="new-password"></label>
             <div id="guestCaptcha"></div>
             <div id="guestCaptchaStatus" class="auth-note" role="status">Loading verification…</div>
             <button type="button" id="authEmailSubmit" class="primary auth-submit" disabled>${creating ? 'Create account' : 'Log in'}</button>
             ${guestStage === 'challenge' ? '<button type="button" id="guestContinueBtn" class="auth-text-btn" disabled>Play as guest instead</button><button type="button" id="guestRetryBtn" class="auth-text-btn">Retry verification</button>' : ''}`}
      </div>
      <div class="auth-note">Your creature is saved on this phone. Password reset is not available yet, so keep your password safe.</div>`;
    if ($('guestRetryBtn')) $('guestRetryBtn').onclick = bootGuest;
    if ($('guestContinueBtn')) $('guestContinueBtn').onclick = () => completeGuest(guestToken);
    if (guestStage !== 'loading') {
      // Switches in place so the verification widget is not rebuilt.
      const setMode = mode => {
        authMode = mode;
        const create = mode === 'create';
        $('authCreateTab').classList.toggle('selected', create);
        $('authLoginTab').classList.toggle('selected', !create);
        $('authConfirmField').style.display = create ? '' : 'none';
        $('authPasswordInp').autocomplete = create ? 'new-password' : 'current-password';
        $('authEmailSubmit').textContent = create ? 'Create account' : 'Log in';
      };
      $('authCreateTab').onclick = () => setMode('create');
      $('authLoginTab').onclick = () => setMode('login');
      $('authEmailInp').oninput = e => { accountEmailDraft = e.target.value; };
      $('authPasswordInp').oninput = e => { accountPasswordDraft = e.target.value; };
      $('authConfirmInp').oninput = e => { accountConfirmDraft = e.target.value; };
      $('authEmailSubmit').onclick = async () => {
        const create = authMode === 'create';
        const email = accountEmailDraft.trim(), password = accountPasswordDraft;
        if (!email || !password) return toast('Enter your email and password.');
        if (create && password.length < 6) return toast('Password must be at least 6 characters.');
        if (create && password !== accountConfirmDraft) return toast('Passwords do not match.');
        if (!guestToken) return toast('Complete verification first.');
        const token = guestToken;
        guestToken = '';
        $('authEmailSubmit').disabled = true;
        try {
          if (create) await createAccount(email, password, token);
          else { await CareDiceNetwork.signIn(email, password, token); await bootGuest(); }
          accountPasswordDraft = accountConfirmDraft = '';
        } catch (err) {
          toast(err.message || (create ? 'Could not create the account.' : 'Log in failed.'), 2800);
          if (guestCaptchaId !== null) window.turnstile.reset(guestCaptchaId);
        }
      };
    }
    renderLogs(); return;
  }
  if (view === 'death') {
    const loss = state.lastLoss || { templateId: ROBOTS[0].id, name: 'BOT', callsign: '---', level: 1, reason: 'destroyed' };
    const tpl = findCreature(loss.templateId) || ROBOTS[0];
    $('hudHp').textContent = 'OFFLINE'; $('hudLv').textContent = 'LOST';
    $('modAtk').textContent = 'W --'; $('modDef').textContent = 'L --'; $('modLoy').textContent = 'LOY --';
    screen.innerHTML = `<div class="glass death-card">${robotSvg(tpl, true, 'normal')}<div style="font-weight:900;font-size:12px;color:var(--red)">PERMADEATH</div><div style="font-size:11px"><b>${esc(loss.name)}</b> (LV ${esc(loss.level)})</div><div class="muted" style="font-size:9.5px">Your account tag and friends are still yours.</div><div class="muted" style="font-size:9.5px">Cause: ${esc(loss.reason)}</div><div class="muted" style="font-size:9px">Total losses: ${state.stats.permadeaths}</div><button id="respawnBtn" class="primary" type="button" style="width:100%;margin-top:4px">Choose a New Companion</button></div>`;
    $('respawnBtn').onclick = () => { view = 'picker'; render(); };
    renderLogs(); return;
  }
  if (view === 'picker') {
    $('hudHp').textContent = 'NO BOT'; $('hudLv').textContent = 'SELECT';
    $('modAtk').textContent = 'W --'; $('modDef').textContent = 'L --'; $('modLoy').textContent = 'LOY --';
    const types = ANIMAL_TYPES.filter(type => LAUNCH_ROSTER.some(c => c.type === type.id));
    const activeType = types.find(type => type.id === pendingTypeId) || types[0];
    pendingTypeId = activeType.id;
    const tabs = types.map(type => `<button type="button" role="tab" aria-selected="${type.id === activeType.id}" class="family-tab ${type.id === activeType.id ? 'selected' : ''}" data-type="${type.id}">${renderCreatureSvg(LAUNCH_ROSTER.find(c => c.type === type.id))}<span>${esc(type.id === 'sea' ? 'Sea' : type.label)}</span></button>`).join('');
    const cards = LAUNCH_ROSTER.filter(creature => creature.type === activeType.id).map(r => {
      const [main, soft] = phoneTheme.accent(r.id);
      return `<button class="bot-card deco" type="button" data-pick="${esc(r.id)}" style="--card-accent:${main};--card-tint:${soft}">${renderCreatureSvg(r)}<b>${esc(r.name)}</b><small>${esc(r.role)}</small></button>`;
    }).join('');
    screen.innerHTML = `<div class="picker-head"><b>Choose a companion</b><span class="muted">Lose a battle? Care brings them back</span></div><div class="family-tabs" role="tablist">${tabs}</div><div class="picker-grid">${cards}</div>`;
    screen.querySelectorAll('[data-type]').forEach(b => { b.onclick = () => { pendingTypeId = b.dataset.type; render(); }; });
    screen.querySelectorAll('[data-pick]').forEach(b => { b.onclick = () => startRobotSelection(b.dataset.pick); });
    renderLogs(); return;
  }
  if (view === 'callsign') {
    $('hudHp').textContent = 'NEW PET'; $('hudLv').textContent = 'SETUP';
    const tag = state.accountTag;
    const tagPicker = tag
      ? `<strong class="tag-value">${esc(tag)}</strong><p>Already yours. It stays the same with every pet.</p>`
      : `<p>3 letters or numbers that identify <b>you</b>, not your pet. Friends type it to add you. Pick once; you keep it with every pet.</p><div class="wheel-row">${[0,1,2].map(i => `<div class="wheel-col"><button type="button" data-step="${i}:1">▲</button><strong>${esc(draftCallsign[i])}</strong><button type="button" data-step="${i}:-1">▼</button></div>`).join('')}</div>`;
    screen.innerHTML = `<div class="glass setup-card"><b>Your pet's name</b><p>Just for this ${esc((findCreature(pendingBotId) || ROBOTS[0]).name)}. Change it any time with ✎.</p><label class="name-field"><span>PET NAME (OPTIONAL)</span><input id="nicknameInp" maxlength="12" autocomplete="off" placeholder="Give your pet a name" value="${esc(draftNickname)}"></label></div><div class="glass setup-card"><b>Your account tag (friend code)</b>${tagPicker}</div><button id="confirmCsBtn" class="primary" type="button" style="margin-top:auto">Meet your pet</button>`;
    $('nicknameInp').oninput = e => { draftNickname = e.target.value; };
    screen.querySelectorAll('[data-step]').forEach(b => { b.onclick = () => { const [i, d] = b.dataset.step.split(':').map(Number); draftCallsign[i] = WHEEL_CHARS[(WHEEL_CHARS.indexOf(draftCallsign[i]) + d + WHEEL_CHARS.length) % WHEEL_CHARS.length]; render(); }; });
    $('confirmCsBtn').onclick = confirmCallsign;
    renderLogs(); return;
  }
  if (!bot) { view = 'picker'; render(); return; }

  const battlePlayer = isBattleActive() ? battle.participants.find(p => p.isPlayer) : null;
  const hudHpCur = battlePlayer ? Math.floor(clampHp(battlePlayer.hp, battlePlayer.maxHp)) : Math.floor(clampHp(bot.hp, bot.maxHp));
  const hudHpMax = battlePlayer ? battlePlayer.maxHp : bot.maxHp;
  const die = GameRules.dieSidesForLevel(bot.level);
  const xpNeed = GameRules.xpForNextLevel(bot.level);
  const xpPct = bot.level >= RULES.MAX_LEVEL ? 100 : Math.min(100, Math.round((bot.xp / xpNeed) * 100));
  const shownCallsign = state.devCallsignOverride || bot.callsign;
  $('hudHp').textContent = `HP ${hudHpCur}/${hudHpMax}`;
  $('hudLv').textContent = `LV ${bot.level} • D${die}`;
  $('modHp').textContent = `♥ ${hudHpCur}/${hudHpMax}`;
  $('modAtk').textContent = `W ${state.stats.wins}`;
  $('modDef').textContent = `L ${state.stats.losses}`;
  $('modLoy').textContent = `LOY ${Math.round(bot.loyalty)}`;

  if (view === 'battle' && battle) {
    battleScene.show(screen);
    renderLogs(); return;
  }

  if (radarOpen) {
    multiplayer.renderLobby(screen);
    return;
  }

  const profile = creatureProfile(bot.templateId), tpl = profile.tpl, n = bot.needs || {};
  const st = profile.stations;
  const petName = creatureDisplayName(bot);
  const prevPlayChoice = bot.playChoice;
  const playActivity = ensurePlayChoice(bot, profile.play) || profile.play[0];
  if (bot.playChoice !== prevPlayChoice) SaveStore.save(state);
  const mood = bot.loyalty >= 70 ? 'loyal' : bot.loyalty < 30 ? 'slow' : 'normal';
  const careVitals = [
    { label: st.shower.label, value: bot.clean },
    { label: st.charge.label, value: bot.energy },
    { label: st.oil.label, value: bot.oil },
    { label: 'LOVE', value: bot.loyalty }
  ];
  const careBars = careVitals.map(vital => {
    const value = Math.max(0, Math.min(100, Math.round(Number(vital.value) || 0)));
    return `<div class="care-vital"><div><span>${esc(vital.label)}</span><b>${value}</b></div><div class="care-track"><div class="care-fill ${value < 35 ? 'low' : ''}" style="width:${value}%"></div></div></div>`;
  }).join('');
  const dueNeeds = [];
  if (n.clean) dueNeeds.push(st.shower.label);
  if (n.charge) dueNeeds.push(st.charge.label);
  if (n.oil) dueNeeds.push(st.oil.label);
  if (n.repair) dueNeeds.push(st.workbench.label);
  const careNeedsText = dueNeeds.length ? `DUE: ${dueNeeds.map(esc).join(' • ')}` : 'ALL CARE NEEDS MET';
  const playRemaining = playCooldownRemaining(bot, ClockProvider.nowEpochMs());
  const playMinutes = Math.ceil(playRemaining / 60000);
  const playButtonText = playRemaining ? `${playActivity.icon} ${playActivity.action} • ${playMinutes}M` : `${playActivity.icon} ${playActivity.action}`;
  const resumeBtn = state.activeBattle
    ? '<button id="resumeBattleBtn" class="primary resume-battle-btn" type="button">Resume Saved Battle</button>'
    : '';
  const familyScenes = FAMILY_SCENES[tpl.type];
  const sceneList = familyScenes || groupedHabitats(tpl.archetype).flatMap(group => group.habitats);
  const habitat = sceneList.find(item => item.id === state.careHabitat) || (familyScenes || CARE_HABITATS)[0];
  // Evenly spaced along a gentle arc under the creature, in 360x760 scene units.
  const spots = { charge: [48, 648], shower: [134, 692], workbench: [226, 692], oil: [312, 648] };
  const stations = ['charge', 'oil', 'shower', 'workbench'].map(kind => {
    const needed = n[kind === 'shower' ? 'clean' : kind === 'workbench' ? 'repair' : kind];
    const [x, y] = spots[kind];
    return `<button class="station ${needed ? 'needed' : ''}" type="button" data-st="${kind}" style="left:${x / 3.6}%;top:${y / 7.6}%"><span class="station-dot"></span>${phoneTheme.careObject(kind)}<span class="station-name">${esc(st[kind].label)}</span></button>`;
  }).join('');
  const nameRow = renaming
    ? `<form id="renameForm" class="rename-row"><input id="renameInp" maxlength="12" autocomplete="off" value="${esc(bot.nickname || '')}" placeholder="${esc(bot.name)}" aria-label="Creature name"><button type="submit" class="pill">Save</button></form>`
    : `<span class="name-line"><b>${esc(petName)}</b><button id="renameBtn" class="pill rename-btn" type="button" aria-label="Rename pet">✎</button><small class="account-tag">Your tag: ${esc(shownCallsign)}</small></span>`;
  screen.innerHTML = `
    ${phoneTheme.backdrop(tpl.type, tpl.id, habitat.id)}
    <div class="hangar-bay habitat-${habitat.id}" ${habitat.bg ? `style="background:${habitat.bg}"` : ''}>
      <div class="world">
        <svg class="habitat-landscape" viewBox="${familyScenes ? '0 0 360 760' : '0 0 400 600'}" preserveAspectRatio="xMidYMax slice">${habitat.art}</svg>
        <div class="care-actions" aria-label="Care actions">${stations}</div>
        <button class="bot-actor" type="button" aria-label="Interact with ${esc(petName)}">${renderCreatureSvg(tpl, bot.hp <= 1, mood)}</button>
        <div class="fx-layer"></div>
      </div>
    </div>
    ${phoneTheme.frame(tpl.type, tpl.id, habitat.id)}
    <button id="mapBtn" class="map-btn" type="button" aria-expanded="${sceneMapOpen}" aria-label="Map: ${esc(habitat.label)}">${phoneTheme.miniMap(sceneList, habitat.id)}</button>
    <div class="care-top">
      <div class="glass name-card deco"><div class="name-head">${nameRow}<span class="muted">W${state.stats.wins} L${state.stats.losses}</span></div><div class="pet-stats"><span class="pet-hp">♥ ${hudHpCur}/${hudHpMax}</span><span class="pet-lv">LV ${bot.level}</span><span class="pet-die" title="Your battle die">${diceSkins.svg(die, state.diceSkin)}</span><div class="xp-wrap"><div class="xp-fill" style="width:${xpPct}%"></div></div></div></div>
      <div class="care-overview glass"><div class="care-vitals">${careBars}</div><div class="care-needs ${dueNeeds.length ? 'due' : ''}">${careNeedsText}</div></div>
    </div>
    <div class="care-corners hangar-actions">${resumeBtn}<button id="playBtn" type="button" ${busy || playRemaining ? 'disabled' : ''}>${esc(playButtonText)}</button><button id="openRadarBtn" class="primary" type="button">Battle Lobby</button>${multiplayer.alertCount() ? `<span class="lobby-badge">${multiplayer.alertCount()}</span>` : ''}</div>
    ${sceneMapOpen ? phoneTheme.map(sceneList, habitat.id, Boolean(familyScenes), familyScenes ? null : groupedHabitats(tpl.archetype)) : ''}`;
  applyActorTransform();
  const mapList = screen.querySelector('.map-list');
  const currentChip = mapList && mapList.querySelector('.selected');
  if (currentChip) mapList.scrollTop = currentChip.offsetTop - mapList.offsetTop - 30;
  $('mapBtn').onclick = () => { sceneMapOpen = !sceneMapOpen; render(); };
  if ($('mapCloseBtn')) $('mapCloseBtn').onclick = () => { sceneMapOpen = false; render(); };
  screen.querySelectorAll('[data-scene]').forEach(b => {
    b.onclick = () => {
      state.careHabitat = b.dataset.scene;
      SaveStore.save(state);
      sceneMapOpen = false;
      botPos = { x: 0, y: 0, rot: 0, hop: false };
      render();
    };
  });
  screen.querySelectorAll('[data-st]').forEach(b => { b.onclick = () => stationTap(b.dataset.st); });
  document.querySelector('.bot-actor').onclick = () => { botPos.hop = true; applyActorTransform(); setTimeout(() => { botPos.hop = false; applyActorTransform(); }, 420); };
  const bayEl = screen.querySelector('.hangar-bay');
  bayEl.querySelector('.habitat-landscape').onclick = event => {
    const object = event.target.closest('.prop');
    if (object) {
      object.classList.remove('on');
      object.getBoundingClientRect(); // restart the animation on repeat taps
      object.classList.add('on');
      toast(object.dataset.tip, 1800);
      return;
    }
    if (!habitat.tap) return;
    spawnFx('play');
    toast(habitat.tap.text, 1800);
    if (Math.random() < 0.5) { botPos.hop = true; applyActorTransform(); setTimeout(() => { botPos.hop = false; applyActorTransform(); }, 420); }
  };
  const renameButton = $('renameBtn');
  if (renameButton) renameButton.onclick = () => { renaming = true; render(); const inp = $('renameInp'); if (inp) inp.focus(); };
  const renameFormEl = $('renameForm');
  if (renameFormEl) renameFormEl.onsubmit = e => {
    e.preventDefault();
    bot.nickname = cleanNickname($('renameInp').value);
    renaming = false;
    SaveStore.save(state);
    render();
  };
  $('playBtn').onclick = playWithCreature;
  if ($('resumeBattleBtn')) $('resumeBattleBtn').onclick = resumeSavedBattle;
  $('openRadarBtn').onclick = openBattleArena;
  renderLogs();
}
