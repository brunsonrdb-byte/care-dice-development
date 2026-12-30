function renderLogs() { $('logFeed').innerHTML = state.logs.slice().reverse().map(l => `<div>${esc(l)}</div>`).join(''); }

function render() {
  applyElapsedTime();
  $('hudClk').textContent = ClockProvider.format24h(state.clock);
  $('devCallsignInp').value = state.devCallsignOverride || '';
  $('amoled').classList.toggle('sleeping', Boolean(state.sleeping));
  $('alertLed').classList.toggle('on', view === 'battle' && battle?.phase === 'await_player_def');

  const bot = state.bot, screen = $('screen');
  if (view === 'death') {
    const loss = state.lastLoss || { templateId: ROBOTS[0].id, name: 'BOT', callsign: '---', level: 1, reason: 'destroyed' };
    const tpl = ROBOTS.find(r => r.id === loss.templateId) || ROBOTS[0];
    $('hudHp').textContent = 'OFFLINE'; $('hudLv').textContent = 'LOST';
    $('modAtk').textContent = 'ATK PEN -0'; $('modDef').textContent = 'DEF PEN -0'; $('modLoy').textContent = 'LOY --';
    screen.innerHTML = `<div class="glass death-card">${robotSvg(tpl, true, 'normal')}<div style="font-weight:900;font-size:12px;color:var(--red)">PERMADEATH</div><div style="font-size:11px"><b>${esc(loss.callsign)}</b> • ${esc(loss.name)} (LV ${esc(loss.level)})</div><div class="muted" style="font-size:9.5px">Cause: ${esc(loss.reason)}</div><div class="muted" style="font-size:9px">Total losses: ${state.stats.permadeaths}</div><button id="respawnBtn" class="primary" type="button" style="width:100%;margin-top:4px">Pick New Robot</button></div>`;
    $('respawnBtn').onclick = () => { view = 'picker'; render(); };
    renderLogs(); return;
  }
  if (view === 'picker') {
    $('hudHp').textContent = 'NO BOT'; $('hudLv').textContent = 'SELECT';
    $('modAtk').textContent = 'ATK PEN -0'; $('modDef').textContent = 'DEF PEN -0'; $('modLoy').textContent = 'LOY --';
    screen.innerHTML = `<div class="glass" style="text-align:center"><div style="font-weight:800;font-size:11.5px">SELECT ROBOT</div><div class="muted" style="font-size:9.5px">H tile = permadeath • KO = recover</div></div><div class="picker-grid">${ROBOTS.map(r => `<button class="bot-card" type="button" data-pick="${esc(r.id)}">${robotSvg(r)}<b style="font-size:10px">${esc(r.name)}</b><small class="muted" style="font-size:8.5px">${esc(r.role)}</small></button>`).join('')}</div>`;
    screen.querySelectorAll('[data-pick]').forEach(b => { b.onclick = () => startRobotSelection(b.dataset.pick); });
    renderLogs(); return;
  }
  if (view === 'callsign') {
    $('hudHp').textContent = 'CALLSIGN'; $('hudLv').textContent = 'LOCK';
    screen.innerHTML = `<div class="glass" style="text-align:center"><b style="font-size:11.5px">PERMANENT CALLSIGN</b><div class="muted" style="font-size:9.5px">Locked for this robot's life</div></div><div class="wheel-row">${[0,1,2].map(i => `<div class="wheel-col"><button type="button" data-step="${i}:1">▲</button><strong>${esc(draftCallsign[i])}</strong><button type="button" data-step="${i}:-1">▼</button></div>`).join('')}</div><button id="confirmCsBtn" class="primary" type="button" style="margin-top:auto">Confirm Callsign</button>`;
    screen.querySelectorAll('[data-step]').forEach(b => { b.onclick = () => { const [i, d] = b.dataset.step.split(':').map(Number); draftCallsign[i] = WHEEL_CHARS[(WHEEL_CHARS.indexOf(draftCallsign[i]) + d + WHEEL_CHARS.length) % WHEEL_CHARS.length]; render(); }; });
    $('confirmCsBtn').onclick = confirmCallsign;
    renderLogs(); return;
  }
  if (view === 'clock') {
    $('hudHp').textContent = 'CLOCK'; $('hudLv').textContent = '24H SET';
    screen.innerHTML = `<div class="glass" style="text-align:center"><b style="font-size:11.5px">SET 24-HOUR CLOCK</b><div class="muted" style="font-size:9.5px">One-time initial setup</div></div><div class="wheel-row" style="grid-template-columns:1fr 1fr"><div class="wheel-col"><button type="button" id="hrUp">▲</button><strong>${String(draftHour).padStart(2,'0')}</strong><button type="button" id="hrDn">▼</button></div><div class="wheel-col"><button type="button" id="minUp">▲</button><strong>${String(draftMinute).padStart(2,'0')}</strong><button type="button" id="minDn">▼</button></div></div><button id="confirmClkBtn" class="primary" type="button" style="margin-top:auto">Lock Clock</button>`;
    $('hrUp').onclick = () => { draftHour = (draftHour + 1) % 24; render(); };
    $('hrDn').onclick = () => { draftHour = (draftHour + 23) % 24; render(); };
    $('minUp').onclick = () => { draftMinute = (draftMinute + 5) % 60; render(); };
    $('minDn').onclick = () => { draftMinute = (draftMinute + 55) % 60; render(); };
    $('confirmClkBtn').onclick = confirmClock;
    renderLogs(); return;
  }
  if (!bot) { view = 'picker'; render(); return; }

  const battlePlayer = isBattleActive() ? battle.participants.find(p => p.isPlayer) : null;
  const hudHpCur = battlePlayer ? Math.floor(clampHp(battlePlayer.hp, battlePlayer.maxHp)) : Math.floor(clampHp(bot.hp, bot.maxHp));
  const hudHpMax = battlePlayer ? battlePlayer.maxHp : bot.maxHp;
  const hudAtkPen = battlePlayer ? battlePlayer.atkPen : bot.atkPenalty;
  const hudDefPen = battlePlayer ? battlePlayer.defPen : bot.defPenalty;
  const die = GameRules.dieSidesForLevel(bot.level);
  const xpNeed = GameRules.xpForNextLevel(bot.level);
  const xpPct = bot.level >= RULES.MAX_LEVEL ? 100 : Math.min(100, Math.round((bot.xp / xpNeed) * 100));
  const shownCallsign = state.devCallsignOverride || bot.callsign;
  $('hudHp').textContent = `HP ${hudHpCur}/${hudHpMax}`;
  $('hudLv').textContent = `LV ${bot.level} • D${die}`;
  $('modAtk').textContent = `ATK PEN -${hudAtkPen}`;
  $('modDef').textContent = `DEF PEN -${hudDefPen}`;
  $('modLoy').textContent = `LOY ${Math.round(bot.loyalty)}`;

  if (view === 'battle' && battle) {
    if (battle.critical) {
      const c = battle.critical;
      const target = battle.participants[c.targetIdx] || battle.participants.find(p => p.id === c.targetId) || battle.participants[0];
      const cells = target.grid.map((v, i) => {
        const used = target.usedTiles.includes(i);
        const hit = c.resolved && c.row === Math.floor(i / 6) + 1 && c.col === (i % 6) + 1;
        return `<div class="tile ${esc(v)} ${used ? 'used' : ''} ${hit ? `hit ${esc(v || 'SAFE')}` : ''}">${esc(v)}</div>`;
      }).join('');
      const isAwaitCol = c.isPlayer && c.stage === 'await_col';
      const isAwaitRow = c.isPlayer && c.stage === 'await_row';
      const showCritBtn = (isAwaitCol || isAwaitRow) && !busy && !critRollInFlight;
      const bannerText = c.tile === 'H' ? `C${c.col}R${c.row} • H: DESTRUCTION` : c.tile === 'A' ? `C${c.col}R${c.row} • A: ATK PEN` : c.tile === 'D' ? `C${c.col}R${c.row} • D: DEF PEN` : `C${c.col}R${c.row} • SAFE`;
      screen.innerHTML = `<div style="text-align:center;font-size:10px;font-weight:800;color:var(--red)">CRIT: ${esc(c.handle)} • ${c.damage} DMG</div><div class="crit-dice"><div class="crit-die ${c.stage === 'col_rolling' ? 'rolling' : c.col !== null ? 'settled' : ''}"><small>COL • D6</small><b id="critColVal">${c.col !== null ? c.col : '-'}</b></div><div class="crit-die ${c.stage === 'row_rolling' ? 'rolling' : c.row !== null ? 'settled' : ''}"><small>ROW • D6</small><b id="critRowVal">${c.row !== null ? c.row : '-'}</b></div></div><div class="grid6">${cells}</div>${c.resolved ? `<div class="crit-banner ${esc(c.tile || 'SAFE')}">${esc(bannerText)}</div>` : ''}${showCritBtn ? `<button id="critRollBtn" class="primary crit-roll-btn" type="button">${isAwaitCol ? 'ROLL COLUMN D6' : 'ROLL ROW D6'}</button>` : ''}<div class="ticker">${battle.ticker.map(t => `<div class="ticker-line">${esc(t)}</div>`).join('')}</div>`;
      const rollBtn = $('critRollBtn');
      if (rollBtn) {
        rollBtn.onclick = () => {
          if (!battle || !battle.critical || busy || critRollInFlight) return;
          const axis = battle.critical.stage === 'await_col' ? 'col' : battle.critical.stage === 'await_row' ? 'row' : null;
          if (!axis) return;
          rollBtn.disabled = true;
          resolveCriticalAxis(axis, battleSessionId);
        };
      }
      return;
    }

    const turnP = battle.participants[battle.turnIdx];
    const isMyAtk = turnP?.isPlayer && battle.phase === 'ready' && !busy;
    const isMyDef = battle.phase === 'await_player_def' && !busy;
    const foes = battle.participants.filter(p => !p.isPlayer && p.alive);
    const selectedFoe = ensureValidTarget();
    const selIdx = selectedFoe ? foes.findIndex(f => f.id === selectedFoe.id) : -1;
    const canCycle = foes.length > 1 && !busy;
    const pair = battle.activePair || {};
    const atkLabelHandle = isMyAtk ? turnP.handle : (pair.atkHandle || turnP?.handle || 'ATK');
    const defLabelHandle = isMyAtk ? (selectedFoe?.handle || 'DEF') : isMyDef ? shownCallsign : (pair.defHandle || selectedFoe?.handle || 'DEF');

    screen.innerHTML = `<div class="target-panel"><button id="tgtPrev" class="acq-btn" type="button" ${canCycle ? '' : 'disabled'}>◀</button><div class="target-meta"><b>${selectedFoe ? `TARGET: ${esc(selectedFoe.handle)} | HP ${Math.floor(selectedFoe.hp)}` : 'NO TARGETS'}</b><small>${selectedFoe ? `${selIdx + 1}/${foes.length} • PEN -${selectedFoe.atkPen}/-${selectedFoe.defPen}` : '0/0'}</small></div><button id="tgtNext" class="acq-btn" type="button" ${canCycle ? '' : 'disabled'}>▶</button></div><div class="wheels"><button id="atkWheel" class="wheel atk ${isMyAtk ? 'tap' : ''}" type="button" ${isMyAtk ? '' : 'disabled'}><small>${esc(atkLabelHandle)} • ATK</small><b id="atkVal">${isMyAtk ? 'TAP' : esc(battle.lastAtk)}</b></button><button id="defWheel" class="wheel def ${isMyDef ? 'tap' : ''}" type="button" ${isMyDef ? '' : 'disabled'}><small>${esc(defLabelHandle)} • DEF</small><b id="defVal">${isMyDef ? 'TAP' : esc(battle.lastDef)}</b></button></div><div class="combat-status"><span class="turn-pill">${isMyAtk ? 'YOUR ATK' : isMyDef ? 'DEFEND!' : `TURN: ${esc(turnP?.handle || '--')}`}</span><span class="pen-pill">${foes.length} FOES LEFT</span></div><div class="ticker">${battle.ticker.map(t => `<div class="ticker-line">${esc(t)}</div>`).join('')}</div><button id="retreatBtn" class="danger" type="button" style="margin-top:auto;font-size:10px" ${busy ? 'disabled' : ''}>Return to Hangar</button>`;
    $('tgtPrev').onclick = () => cycleTarget(-1); $('tgtNext').onclick = () => cycleTarget(1);
    $('atkWheel').onclick = playerAttackTarget; $('defWheel').onclick = playerDefendNow;
    $('retreatBtn').onclick = () => { abortBattleToHangar('hangar', true); render(); };
    return;
  }

  if (radarOpen) {
    screen.innerHTML = `<div class="glass" style="display:flex;justify-content:space-between;align-items:center"><b style="font-size:10px">RADAR (${1 + selectedPeerIds.size}/8)</b><button id="scanBtn" class="pill" type="button" style="padding:3px 8px;font-size:9.5px" ${busy ? 'disabled' : ''}>Scan</button></div>${peers.length ? peers.map(p => `<button class="glass peer-row ${selectedPeerIds.has(p.id) ? 'selected' : ''}" type="button" data-peer="${esc(p.id)}" ${p.available && !busy ? '' : 'disabled'}><div style="text-align:left"><b style="font-size:10.5px">${esc(p.handle)}</b> <span class="muted" style="font-size:9px">LV ${p.level}</span><div class="muted" style="font-size:8.5px">${p.available ? esc(p.rsvp) : 'BUSY'}</div></div><span style="font-size:9.5px;font-weight:800;color:${selectedPeerIds.has(p.id) ? 'var(--green)' : 'var(--cyan)'}">${selectedPeerIds.has(p.id) ? 'REMOVE' : 'PICK'}</span></button>`).join('') : '<div class="muted" style="text-align:center;padding:14px;font-size:10px">Tap Scan.</div>'}<div style="display:flex;gap:6px;margin-top:auto"><button id="inviteBtn" class="primary" type="button" style="flex:1;font-size:10px" ${selectedPeerIds.size && !busy ? '' : 'disabled'}>Invite (${selectedPeerIds.size})</button><button id="backHangarBtn" type="button" style="font-size:10px" ${busy ? 'disabled' : ''}>Back to Hangar</button></div>`;
    $('scanBtn').onclick = () => { selectedPeerIds.clear(); peers = SimulatedProximityProvider.scan(); render(); };
    $('backHangarBtn').onclick = () => { radarOpen = false; render(); };
    screen.querySelectorAll('[data-peer]').forEach(b => { b.onclick = () => togglePeerSelection(b.dataset.peer); });
    $('inviteBtn').onclick = sendInvitesAndStart; return;
  }

  const tpl = ROBOTS.find(r => r.id === bot.templateId) || ROBOTS[0], n = bot.needs || {};
  const st = ACTIVE_SKIN.stations;
  const mood = bot.loyalty >= 70 ? 'loyal' : bot.loyalty < 30 ? 'slow' : 'normal';
  screen.innerHTML = `<div class="glass"><div style="display:flex;justify-content:space-between;font-size:10.5px"><b>${esc(shownCallsign)} • ${esc(bot.name)}</b><span class="muted" style="font-size:9px">W${state.stats.wins} L${state.stats.losses}</span></div><div class="xp-wrap"><div class="xp-fill" style="width:${xpPct}%"></div></div></div><div class="hangar-bay"><div class="bay-grid"></div><button class="station charge ${n.charge ? 'needed' : ''}" type="button" data-st="charge"><span class="station-dot"></span>${esc(st.charge.icon)}<span>${esc(st.charge.label)}</span></button><button class="station oil ${n.oil ? 'needed' : ''}" type="button" data-st="oil"><span class="station-dot"></span>${esc(st.oil.icon)}<span>${esc(st.oil.label)}</span></button><button class="station shower ${n.clean ? 'needed' : ''}" type="button" data-st="shower"><span class="station-dot"></span>${esc(st.shower.icon)}<span>${esc(st.shower.label)}</span></button><button class="station workbench ${n.repair ? 'needed' : ''}" type="button" data-st="workbench"><span class="station-dot"></span>${esc(st.workbench.icon)}<span>${esc(st.workbench.label)}</span></button><div class="bot-actor">${renderCreatureSvg(tpl, bot.hp <= 1, mood)}</div><div class="fx-layer"></div></div><button id="openRadarBtn" class="primary" type="button">Radar / Battle Lobby</button>`;
  applyActorTransform();
  screen.querySelectorAll('[data-st]').forEach(b => { b.onclick = () => stationTap(b.dataset.st); });
  document.querySelector('.bot-actor').onclick = () => { botPos.hop = true; applyActorTransform(); setTimeout(() => { botPos.hop = false; applyActorTransform(); }, 420); };
  $('openRadarBtn').onclick = () => { if (!peers.length) peers = SimulatedProximityProvider.scan(); radarOpen = true; render(); };
  renderLogs();
}
