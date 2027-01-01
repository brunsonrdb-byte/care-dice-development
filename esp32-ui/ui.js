function renderLogs() {
  if ($('logFeed')) $('logFeed').innerHTML = state.logs.slice().reverse().map(l => `<div>${esc(l)}</div>`).join('');
}

function render() {
  if (view !== 'guest') applyElapsedTime();
  $('hudClk').textContent = ClockProvider.format24h(state.clock);
  if ($('devCallsignInp')) $('devCallsignInp').value = state.devCallsignOverride || '';
  $('amoled').classList.toggle('sleeping', Boolean(state.sleeping));
  $('alertLed').classList.toggle('on', view === 'battle' && battle?.phase === 'await_player_def');

  const bot = state.bot, screen = $('screen');
  if (view === 'guest') {
    $('hudHp').textContent = 'CARE DICE'; $('hudLv').textContent = 'GUEST';
    $('modAtk').textContent = 'CARE'; $('modDef').textContent = 'BATTLE'; $('modLoy').textContent = 'LIVE';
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
          ? '<b>Connecting guest play…</b>'
          : `${guestStage === 'challenge'
              ? '<b>Verify to start guest play</b><button type="button" id="guestRetryBtn" class="pill">Retry verification</button>'
              : `<b>Could not start guest play</b><div class="auth-note" role="alert">${esc(guestError)}</div><button type="button" id="guestRetryBtn" class="primary auth-submit">Try again</button>`}
             <div id="guestCaptcha"></div>
             <div id="guestCaptchaStatus" class="auth-note" role="status">Loading verification…</div>
             ${guestStage === 'challenge' ? '<button type="button" id="guestContinueBtn" class="primary auth-submit" disabled>Continue as guest</button>' : ''}
             <details>
               <summary>Restore an existing email account</summary>
               <label class="auth-field"><span>Email</span><input id="authEmailInp" type="email" autocomplete="email" value="${esc(accountEmailDraft)}"></label>
               <label class="auth-field"><span>Password</span><input id="authPasswordInp" type="password" autocomplete="current-password"></label>
               <button type="button" id="authEmailSubmit" class="primary auth-submit">Restore account</button>
             </details>`}
      </div>
      <div class="auth-note">Guest progress and multiplayer access may be lost if you clear browser data or change phones. Recovery is not available yet.</div>`;
    if ($('guestRetryBtn')) $('guestRetryBtn').onclick = bootGuest;
    if ($('guestContinueBtn')) $('guestContinueBtn').onclick = () => completeGuest(guestToken);
    if (guestStage !== 'loading') {
      $('authEmailInp').oninput = e => { accountEmailDraft = e.target.value; };
      $('authPasswordInp').oninput = e => { accountPasswordDraft = e.target.value; };
      $('authEmailSubmit').onclick = async () => {
        if (!accountEmailDraft || !accountPasswordDraft) return toast('Enter your existing email and password.');
        if (!guestToken) return toast('Complete verification first.');
        const token = guestToken;
        guestToken = '';
        try {
          await CareDiceNetwork.signIn(accountEmailDraft, accountPasswordDraft, token);
          accountPasswordDraft = '';
          await bootGuest();
        } catch (err) {
          toast(err.message || 'Account restoration failed.', 2800);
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
    $('modAtk').textContent = 'ATK PEN -0'; $('modDef').textContent = 'DEF PEN -0'; $('modLoy').textContent = 'LOY --';
    screen.innerHTML = `<div class="glass death-card">${robotSvg(tpl, true, 'normal')}<div style="font-weight:900;font-size:12px;color:var(--red)">PERMADEATH</div><div style="font-size:11px"><b>${esc(loss.callsign)}</b> • ${esc(loss.name)} (LV ${esc(loss.level)})</div><div class="muted" style="font-size:9.5px">Cause: ${esc(loss.reason)}</div><div class="muted" style="font-size:9px">Total losses: ${state.stats.permadeaths}</div><button id="respawnBtn" class="primary" type="button" style="width:100%;margin-top:4px">Choose a New Companion</button></div>`;
    $('respawnBtn').onclick = () => { view = 'picker'; render(); };
    renderLogs(); return;
  }
  if (view === 'picker') {
    $('hudHp').textContent = 'NO BOT'; $('hudLv').textContent = 'SELECT';
    $('modAtk').textContent = 'ATK PEN -0'; $('modDef').textContent = 'DEF PEN -0'; $('modLoy').textContent = 'LOY --';
    const packButtons = ANIMAL_ARCHETYPES.map(group =>
      `<button type="button" class="pill pack-tab ${pendingPackId === group.id ? 'selected' : ''}" data-pack="${group.id}">${esc(group.label)}</button>`).join('');
    const types = ANIMAL_TYPES.filter(type => type.archetype === pendingPackId && LAUNCH_ROSTER.some(c => c.type === type.id));
    const activeType = types.find(type => type.id === pendingTypeId) || types[0];
    pendingTypeId = activeType.id;
    const typeChips = `<div class="type-chips" role="tablist">${types.map(type => `<button type="button" class="pill type-chip ${type.id === activeType.id ? 'selected' : ''}" data-type="${type.id}">${esc(type.label)}</button>`).join('')}</div>`;
    const roster = LAUNCH_ROSTER.filter(creature => creature.type === activeType.id);
    screen.innerHTML = `<div class="glass" style="text-align:center"><div style="font-weight:800;font-size:11.5px">CHOOSE A COMPANION</div><div class="muted" style="font-size:9.5px">H tile = permadeath • KO = recover</div></div><div class="pack-tabs">${packButtons}</div>${typeChips}<div class="picker-grid">${roster.map(r => `<button class="bot-card" type="button" data-pick="${esc(r.id)}">${renderCreatureSvg(r)}<b style="font-size:10px">${esc(r.name)}</b><small class="muted" style="font-size:8.5px">${esc(r.role)}</small></button>`).join('')}</div>`;
    screen.querySelectorAll('[data-pack]').forEach(b => { b.onclick = () => { pendingPackId = b.dataset.pack; render(); }; });
    screen.querySelectorAll('[data-type]').forEach(b => { b.onclick = () => { pendingTypeId = b.dataset.type; render(); }; });
    screen.querySelectorAll('[data-pick]').forEach(b => { b.onclick = () => startRobotSelection(b.dataset.pick); });
    renderLogs(); return;
  }
  if (view === 'callsign') {
    $('hudHp').textContent = 'CALLSIGN'; $('hudLv').textContent = 'LOCK';
    screen.innerHTML = `<div class="glass" style="text-align:center"><b style="font-size:11.5px">NAME & CALLSIGN</b><div class="muted" style="font-size:9.5px">Callsign is permanent; the name can change later</div></div><label class="name-field"><span>${esc((findCreature(pendingBotId) || ROBOTS[0]).name)} NAME (OPTIONAL)</span><input id="nicknameInp" maxlength="12" autocomplete="off" placeholder="Give a name" value="${esc(draftNickname)}"></label><div class="wheel-row">${[0,1,2].map(i => `<div class="wheel-col"><button type="button" data-step="${i}:1">▲</button><strong>${esc(draftCallsign[i])}</strong><button type="button" data-step="${i}:-1">▼</button></div>`).join('')}</div><button id="confirmCsBtn" class="primary" type="button" style="margin-top:auto">Confirm Callsign</button>`;
    $('nicknameInp').oninput = e => { draftNickname = e.target.value; };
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
      const isAwaitNetworkRoll = c.isPlayer && c.stage === 'await_network_roll';
      const showCritBtn = (isAwaitCol || isAwaitRow || isAwaitNetworkRoll) && !busy && !critRollInFlight;
      const bannerText = c.tile === 'H' ? `C${c.col}R${c.row} • H: DESTRUCTION` : c.tile === 'A' ? `C${c.col}R${c.row} • A: ATK PEN` : c.tile === 'D' ? `C${c.col}R${c.row} • D: DEF PEN` : `C${c.col}R${c.row} • SAFE`;
      screen.innerHTML = `<div style="text-align:center;font-size:10px;font-weight:800;color:var(--red)">CRIT: ${esc(c.handle)} • ${c.damage} DMG</div><div class="crit-dice"><div class="crit-die ${c.stage === 'col_rolling' ? 'rolling' : c.col !== null ? 'settled' : ''}"><small>COL • D6</small><b id="critColVal">${c.col !== null ? c.col : '-'}</b></div><div class="crit-die ${c.stage === 'row_rolling' ? 'rolling' : c.row !== null ? 'settled' : ''}"><small>ROW • D6</small><b id="critRowVal">${c.row !== null ? c.row : '-'}</b></div></div><div class="grid6">${cells}</div>${c.resolved ? `<div class="crit-banner ${esc(c.tile || 'SAFE')}">${esc(bannerText)}</div>` : ''}${showCritBtn ? `<button id="critRollBtn" class="primary crit-roll-btn" type="button">${isAwaitNetworkRoll ? 'ROLL CRITICAL GRID D6×2' : isAwaitCol ? 'ROLL COLUMN D6' : 'ROLL ROW D6'}</button>` : ''}<div class="ticker">${battle.ticker.map(t => `<div class="ticker-line">${esc(t)}</div>`).join('')}</div>`;
      const rollBtn = $('critRollBtn');
      if (rollBtn) {
        rollBtn.onclick = async () => {
          if (!battle || !battle.critical || busy || critRollInFlight) return;
          if (battle.serverMatchId && battle.critical.stage === 'await_network_roll') {
            busy = true;
            rollBtn.disabled = true;
            render();
            try {
              await CareDiceNetwork.submitCriticalRoll(battle.serverMatchId, battle.serverTurnVersion);
              await refreshNetworkMatch();
            } catch (err) {
              busy = false;
              render();
              toast(err.message || 'Critical roll could not be submitted.', 2600);
            }
            return;
          }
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

    const chatPanel = chatOpen ? `<div class="chat-panel"><div class="chat-head"><b>Battle Chat</b><button id="closeChatBtn" class="pill" type="button">Close</button></div><div class="chat-log">${EphemeralChatLobby.messages.length ? EphemeralChatLobby.messages.map(m => `<div><b>${esc(m.by)}</b> ${esc(m.text)}</div>`).join('') : '<div class="muted">No saved chat records.</div>'}</div><div class="chat-send"><input id="chatInp" maxlength="160" placeholder="Message"><button id="chatSendBtn" type="button">Send</button></div></div>` : '';
    screen.innerHTML = `<div class="target-panel"><button id="tgtPrev" class="acq-btn" type="button" ${canCycle ? '' : 'disabled'}>◀</button><div class="target-meta"><b>${selectedFoe ? `TARGET: ${esc(selectedFoe.handle)} | HP ${Math.floor(selectedFoe.hp)}` : 'NO TARGETS'}</b><small>${selectedFoe ? `${selIdx + 1}/${foes.length} • PEN -${selectedFoe.atkPen}/-${selectedFoe.defPen}` : '0/0'}</small></div><button id="tgtNext" class="acq-btn" type="button" ${canCycle ? '' : 'disabled'}>▶</button></div><div class="wheels"><button id="atkWheel" class="wheel atk ${isMyAtk ? 'tap' : ''}" type="button" ${isMyAtk ? '' : 'disabled'}><small>${esc(atkLabelHandle)} • ATK</small><b id="atkVal">${isMyAtk ? 'TAP' : esc(battle.lastAtk)}</b></button><button id="defWheel" class="wheel def ${isMyDef ? 'tap' : ''}" type="button" ${isMyDef ? '' : 'disabled'}><small>${esc(defLabelHandle)} • DEF</small><b id="defVal">${isMyDef ? 'TAP' : esc(battle.lastDef)}</b></button></div><div class="combat-status"><span class="turn-pill">${isMyAtk ? 'YOUR ATK' : isMyDef ? 'DEFEND!' : `TURN: ${esc(turnP?.handle || '--')}`}</span><span class="pen-pill">${foes.length} FOES LEFT</span></div><div class="ticker">${battle.ticker.map(t => `<div class="ticker-line">${esc(t)}</div>`).join('')}</div><div class="battle-actions"><button id="chatBtn" class="pill" type="button">${chatOpen ? 'Chat Open' : 'Chat'}</button><button id="pauseBattleBtn" class="pill" type="button" ${busy ? 'disabled' : ''}>Pause &amp; Save</button><button id="retreatBtn" class="danger" type="button" ${busy ? 'disabled' : ''}>Leave Match</button></div>${chatPanel}`;
    $('tgtPrev').onclick = () => cycleTarget(-1); $('tgtNext').onclick = () => cycleTarget(1);
    $('atkWheel').onclick = playerAttackTarget; $('defWheel').onclick = playerDefendNow;
    $('chatBtn').onclick = () => {
      chatOpen = !chatOpen;
      if (chatOpen && battle?.serverMatchId) startChatPolling(battle.serverMatchId);
      if (!chatOpen && chatPollTimer) { clearInterval(chatPollTimer); chatPollTimer = null; }
      render();
    };
    $('pauseBattleBtn').onclick = pauseBattleToHangar;
    if ($('closeChatBtn')) $('closeChatBtn').onclick = () => {
      chatOpen = false;
      if (chatPollTimer) { clearInterval(chatPollTimer); chatPollTimer = null; }
      render();
    };
    if ($('chatSendBtn')) $('chatSendBtn').onclick = async () => {
      const inp = $('chatInp');
      if (!inp?.value.trim()) return;
      try {
        if (battle?.serverMatchId) {
          const opponent = battle.participants.find(p => p.userId && !p.isPlayer);
          await EphemeralChatLobby.send(inp.value, opponent?.userId || null, battle.serverMatchId);
          inp.value = '';
          await EphemeralChatLobby.receive(battle.serverMatchId);
          render();
        } else {
          await EphemeralChatLobby.send(inp.value);
          inp.value = '';
          render();
        }
      } catch (err) {
        toast(err.message || 'Chat message could not be sent.', 2200);
      }
    };
    $('retreatBtn').onclick = deliberatelyLeaveBattle;
    return;
  }

  if (radarOpen) {
    const networkEnabled = CareDiceNetwork.enabled();
    const isGuest = Boolean(window.CareDiceSupabase?.currentUser()?.is_anonymous);
    const accountPanel = networkEnabled
      ? `<div class="glass"><div style="display:flex;justify-content:space-between;align-items:center"><b style="font-size:9px">${isGuest ? 'GUEST CONNECTED' : 'ACCOUNT CONNECTED'}</b>${isGuest ? '' : '<button id="accountSignOutBtn" class="pill" type="button">Sign out</button>'}</div>${isGuest ? '<div class="muted" style="font-size:8.5px;margin-top:6px">Keep browser data to retain guest access; recovery is not available yet.</div>' : ''}<div style="display:flex;gap:6px;margin-top:7px"><button id="refreshMatchesBtn" class="pill" type="button" style="flex:1">Refresh Matches</button><button id="generalChatBtn" class="pill" type="button" style="flex:1">Chat</button></div>${isGuest ? '' : '<div style="display:flex;gap:6px;margin-top:6px"><button id="changePasswordBtn" class="pill" type="button" style="flex:1">Change password</button></div>'}${pendingMatches.length ? pendingMatches.map(match => `<div class="glass" style="margin-top:6px;padding:7px"><b style="font-size:9px">${esc(match.status)} • ${esc(match.opponent_handle || 'OPP')}</b><div class="muted" style="font-size:8px">${esc(match.role)} • ${esc(match.phase || '')}</div>${match.status === 'pending_invite' && match.role === 'invitee' ? `<div style="display:flex;gap:5px;margin-top:5px"><button class="primary" type="button" data-match-accept="${esc(match.match_id)}">Accept</button><button class="danger" type="button" data-match-decline="${esc(match.match_id)}">Decline</button></div>` : match.status === 'active' ? `<button class="primary" type="button" style="margin-top:5px;width:100%" data-match-open="${esc(match.match_id)}">Open Match</button>` : ''}</div>`).join('') : '<div class="muted" style="font-size:8.5px;margin-top:6px">No pending or active matches.</div>'}</div>`
      : `<div class="glass"><b style="font-size:9px">MULTIPLAYER DISCONNECTED</b><button id="guestReconnectBtn" class="pill" type="button" style="margin-top:6px;width:100%">Reconnect</button></div>`;
    const generalChatPanel = generalChatOpen
      ? `<div class="chat-panel"><div class="chat-head"><b>Friend Chat</b><button id="closeGeneralChatBtn" class="pill" type="button">Close</button></div><div class="chat-log">${EphemeralChatLobby.messages.length ? EphemeralChatLobby.messages.map(m => `<div><b>${esc(m.by)}</b> ${esc(m.text)}</div>`).join('') : '<div class="muted">No saved chat records.</div>'}</div><div class="chat-send"><input id="generalChatInp" maxlength="160" placeholder="Message friend"><button id="generalChatSendBtn" type="button">Send</button></div></div>`
      : '';
    screen.innerHTML = `<div class="glass" style="display:flex;justify-content:space-between;align-items:center"><b style="font-size:10px">BATTLE LOBBY (${1 + selectedPeerIds.size}/8)</b><button id="scanBtn" class="pill" type="button" style="padding:3px 8px;font-size:9.5px" ${busy ? 'disabled' : ''}>Scan</button></div>${accountPanel}<div class="friend-code"><input id="friendCodeInp" maxlength="3" value="${esc(friendCodeDraft)}" placeholder="FRIEND CODE" autocomplete="off"><button id="friendCodeBtn" type="button" ${busy ? 'disabled' : ''}>Add</button></div>${peers.length ? peers.map(p => `<button class="glass peer-row ${selectedPeerIds.has(p.id) ? 'selected' : ''}" type="button" data-peer="${esc(p.id)}" ${p.available && !busy ? '' : 'disabled'}><div style="text-align:left"><b style="font-size:10.5px">${esc(p.handle)}</b> <span class="muted" style="font-size:9px">${p.level ? `LV ${p.level}` : 'FRIEND'}</span><div class="muted" style="font-size:8.5px">${p.available ? esc(p.rsvp) : 'BUSY'}</div></div><span style="font-size:9.5px;font-weight:800;color:${selectedPeerIds.has(p.id) ? 'var(--green)' : 'var(--cyan)'}">${selectedPeerIds.has(p.id) ? 'REMOVE' : 'PICK'}</span></button>`).join('') : '<div class="muted" style="text-align:center;padding:14px;font-size:10px">Tap Scan or add a friend code.</div>'}${generalChatPanel}<div style="display:flex;gap:6px;margin-top:auto"><button id="inviteBtn" class="primary" type="button" style="flex:1;font-size:10px" ${selectedPeerIds.size && !busy ? '' : 'disabled'}>Invite (${selectedPeerIds.size})</button><button id="backHangarBtn" type="button" style="font-size:10px" ${busy ? 'disabled' : ''}>Return to Care</button></div>`;
    $('scanBtn').onclick = async () => {
      if (!CareDiceNetwork.enabled()) return toast('Reconnect to use multiplayer.');
      selectedPeerIds.clear();
      if (CareDiceNetwork.enabled()) {
        try {
          const friends = await CareDiceNetwork.listFriends();
          peers = friends.filter(friend => friend.active_handle).map(friend => ({
            id: friend.friend_user_id,
            handle: friend.active_handle,
            level: 1,
            available: true,
            rsvp: 'FRIEND'
          }));
        } catch (err) { toast(err.message || 'Could not load friends.', 2600); peers = []; }
      }
      render();
    };
    $('friendCodeInp').oninput = e => { friendCodeDraft = FriendCodeProvider.clean(e.target.value); };
    if ($('guestReconnectBtn')) $('guestReconnectBtn').onclick = bootGuest;
    if ($('accountSignOutBtn')) {
      $('accountSignOutBtn').onclick = async () => {
        try { await CareDiceNetwork.signOut(); await bootGuest(); }
        catch (err) { toast(err.message || 'Sign-out failed.', 2600); }
      };
    }
    if ($('changePasswordBtn')) {
      $('changePasswordBtn').onclick = async () => {
        const password = prompt('Enter a new password (at least 6 characters):');
        if (!password) return;
        if (password.length < 6) return toast('Password must be at least 6 characters.');
        try {
          await CareDiceNetwork.updatePassword(password);
          toast('Password changed.', 2200);
        } catch (err) { toast(err.message || 'Password change failed.', 2600); }
      };
    }
    if ($('refreshMatchesBtn')) {
      $('refreshMatchesBtn').onclick = async () => {
        try {
          pendingMatches = await CareDiceNetwork.listMyMatches();
          render();
          toast(`${pendingMatches.length} multiplayer match(es).`, 1800);
        } catch (err) { toast(err.message || 'Could not refresh matches.', 2600); }
      };
    }
    if ($('generalChatBtn')) {
      $('generalChatBtn').onclick = async () => {
        if (!selectedPeerIds.size) {
          try {
            const friends = await CareDiceNetwork.listFriends();
            if (friends.length) {
              chatRecipientId = friends[0].friend_user_id;
            }
          } catch (err) { toast(err.message || 'Could not find a chat friend.', 2200); }
        } else {
          chatRecipientId = [...selectedPeerIds][0];
        }
        if (!chatRecipientId) return toast('Pick a friend or add a friend code first.');
        generalChatOpen = true;
        EphemeralChatLobby.clear();
        if (chatPollTimer) clearInterval(chatPollTimer);
        await EphemeralChatLobby.receive(null).catch(() => {});
        chatPollTimer = setInterval(() => {
          if (generalChatOpen && radarOpen) {
            EphemeralChatLobby.receive(null).then(() => render()).catch(() => {});
          }
        }, 4000);
        render();
      };
    }
    if ($('closeGeneralChatBtn')) {
      $('closeGeneralChatBtn').onclick = () => {
        generalChatOpen = false;
        if (chatPollTimer) { clearInterval(chatPollTimer); chatPollTimer = null; }
        render();
      };
    }
    if ($('generalChatSendBtn')) {
      $('generalChatSendBtn').onclick = async () => {
        const inp = $('generalChatInp');
        if (!inp?.value.trim()) return;
        if (!chatRecipientId) return toast('Pick a friend first.');
        try {
          await EphemeralChatLobby.send(inp.value, chatRecipientId, null);
          inp.value = '';
          await EphemeralChatLobby.receive(null);
          render();
        } catch (err) {
          toast(err.message || 'Chat message could not be sent.', 2200);
        }
      };
    }
    screen.querySelectorAll('[data-match-open]').forEach(button => {
      button.onclick = () => openNetworkMatch(button.dataset.matchOpen);
    });
    screen.querySelectorAll('[data-match-accept]').forEach(button => {
      button.onclick = async () => {
        try {
          const result = await CareDiceNetwork.respondToInvite(button.dataset.matchAccept, true, state.bot);
          toast(result.status === 'active' ? 'Match accepted.' : 'Invite updated.', 2200);
          pendingMatches = await CareDiceNetwork.listMyMatches();
          render();
        } catch (err) { toast(err.message || 'Could not accept invite.', 2600); }
      };
    });
    screen.querySelectorAll('[data-match-decline]').forEach(button => {
      button.onclick = async () => {
        try {
          await CareDiceNetwork.respondToInvite(button.dataset.matchDecline, false, state.bot);
          pendingMatches = await CareDiceNetwork.listMyMatches();
          render();
          toast('Invite declined.', 1800);
        } catch (err) { toast(err.message || 'Could not decline invite.', 2600); }
      };
    });
    $('friendCodeBtn').onclick = async () => {
      if (!CareDiceNetwork.enabled()) return toast('Reconnect to use multiplayer.');
      if (!friendCodeDraft || friendCodeDraft.length !== 3) return toast('Enter a 3-character handle.', 1800);
      if (CareDiceNetwork.enabled()) {
        try {
          const handle = friendCodeDraft;
          await CareDiceNetwork.requestFriend(friendCodeDraft);
          friendCodeDraft = '';
          render();
          toast(`Friend request processed for ${handle}.`, 2200);
        } catch (err) { toast(err.message || 'Friend request failed.', 2600); }
      }
    };
    $('backHangarBtn').onclick = () => {
      radarOpen = false;
      generalChatOpen = false;
      if (chatPollTimer) { clearInterval(chatPollTimer); chatPollTimer = null; }
      render();
    };
    screen.querySelectorAll('[data-peer]').forEach(b => {
      b.onclick = () => {
        togglePeerSelection(b.dataset.peer);
        if (selectedPeerIds.size) chatRecipientId = b.dataset.peer;
      };
    });
    $('inviteBtn').onclick = () => {
      if (!CareDiceNetwork.enabled()) return toast('Reconnect to use multiplayer.');
      sendInvitesAndStart();
    };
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
    { label: st.oil.label, value: bot.oil }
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
  const sceneList = familyScenes || CARE_HABITATS;
  const habitat = sceneList.find(item => item.id === state.careHabitat) || sceneList[0];
  const optionsFor = items => items.map(item => `<option value="${item.id}" ${item.id === habitat.id ? 'selected' : ''}>${esc(item.label)}</option>`).join('');
  const habitatOptions = familyScenes
    ? optionsFor(familyScenes)
    : groupedHabitats(tpl.archetype).map(group => `<optgroup label="${esc(group.archetype.label)}">${optionsFor(group.habitats)}</optgroup>`).join('');
  screen.innerHTML = `<div class="glass"><div style="display:flex;justify-content:space-between;font-size:10.5px">${renaming ? `<form id="renameForm" class="rename-row"><input id="renameInp" maxlength="12" autocomplete="off" value="${esc(bot.nickname || '')}" placeholder="${esc(bot.name)}" aria-label="Creature name"><button type="submit" class="pill">Save</button></form>` : `<span class="name-line"><b>${esc(shownCallsign)} • ${esc(petName)}</b><button id="renameBtn" class="pill rename-btn" type="button" aria-label="Rename creature">✎</button></span>`}<span class="muted" style="font-size:9px">W${state.stats.wins} L${state.stats.losses}</span></div><div class="xp-wrap"><div class="xp-fill" style="width:${xpPct}%"></div></div></div><div class="care-overview glass"><div class="care-vitals">${careBars}</div><div class="care-needs ${dueNeeds.length ? 'due' : ''}">${careNeedsText}</div></div><div class="hangar-bay habitat-${habitat.id}" ${habitat.bg ? `style="background:${habitat.bg}"` : ''}><svg class="habitat-landscape" viewBox="${familyScenes ? '0 0 360 430' : '0 0 400 600'}" preserveAspectRatio="${familyScenes ? 'xMidYMax slice' : 'none'}">${habitat.art}</svg><label class="habitat-picker"><span>HABITAT</span><select id="habitatSelect" aria-label="Choose habitat">${habitatOptions}</select></label><button class="bot-actor" type="button" aria-label="Interact with ${esc(petName)}">${renderCreatureSvg(tpl, bot.hp <= 1, mood)}</button><div class="fx-layer"></div></div><div class="care-actions" aria-label="Care actions"><button class="station ${n.charge ? 'needed' : ''}" type="button" data-st="charge"><span class="station-dot"></span>${esc(st.charge.icon)}<span>${esc(st.charge.label)}</span></button><button class="station ${n.oil ? 'needed' : ''}" type="button" data-st="oil"><span class="station-dot"></span>${esc(st.oil.icon)}<span>${esc(st.oil.label)}</span></button><button class="station ${n.clean ? 'needed' : ''}" type="button" data-st="shower"><span class="station-dot"></span>${esc(st.shower.icon)}<span>${esc(st.shower.label)}</span></button><button class="station ${n.repair ? 'needed' : ''}" type="button" data-st="workbench"><span class="station-dot"></span>${esc(st.workbench.icon)}<span>${esc(st.workbench.label)}</span></button></div><div class="hangar-actions">${resumeBtn}<button id="playBtn" type="button" ${busy || playRemaining ? 'disabled' : ''}>${esc(playButtonText)}</button><button id="openRadarBtn" class="primary" type="button">Battle Lobby</button></div>`;
  applyActorTransform();
  $('habitatSelect').onchange = e => {
    const selected = sceneList.find(item => item.id === e.target.value);
    if (!selected) return;
    const bay = screen.querySelector('.hangar-bay');
    sceneList.forEach(item => bay.classList.remove(`habitat-${item.id}`));
    bay.classList.add(`habitat-${selected.id}`);
    bay.style.background = selected.bg || '';
    bay.querySelector('.habitat-landscape').innerHTML = selected.art;
    state.careHabitat = selected.id;
    SaveStore.save(state);
  };
  screen.querySelectorAll('[data-st]').forEach(b => { b.onclick = () => stationTap(b.dataset.st); });
  document.querySelector('.bot-actor').onclick = () => { botPos.hop = true; applyActorTransform(); setTimeout(() => { botPos.hop = false; applyActorTransform(); }, 420); };
  const bayEl = screen.querySelector('.hangar-bay');
  bayEl.querySelector('.habitat-landscape').onclick = event => {
    const current = sceneList.find(item => item.id === state.careHabitat) || sceneList[0];
    const object = event.target.closest('.prop');
    if (object) {
      object.classList.remove('on');
      object.getBoundingClientRect(); // restart the animation on repeat taps
      object.classList.add('on');
      toast(object.dataset.tip, 1800);
      return;
    }
    if (!current.tap) return;
    spawnFx('play');
    toast(current.tap.text, 1800);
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
  $('openRadarBtn').onclick = () => { if (!peers.length) peers = SimulatedProximityProvider.scan(); radarOpen = true; render(); };
  renderLogs();
}
