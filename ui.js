function renderLogs() {
  if ($('logFeed')) $('logFeed').innerHTML = state.logs.slice().reverse().map(l => `<div>${esc(l)}</div>`).join('');
}

function render() {
  applyElapsedTime();
  $('hudClk').textContent = ClockProvider.format24h(state.clock);
  if ($('devCallsignInp')) $('devCallsignInp').value = state.devCallsignOverride || '';
  $('amoled').classList.toggle('sleeping', Boolean(state.sleeping));
  $('alertLed').classList.toggle('on', view === 'battle' && battle?.phase === 'await_player_def');

  const bot = state.bot, screen = $('screen');
  if (view === 'auth') {
    const isSignup = accountMode === 'signup';
    $('hudHp').textContent = 'ACCOUNT'; $('hudLv').textContent = 'SIGN IN';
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
        <div class="auth-tabs">
          <button type="button" id="authSignInTab" class="${accountMode === 'signin' ? 'selected' : ''}">Sign in</button>
          <button type="button" id="authSignUpTab" class="${accountMode === 'signup' ? 'selected' : ''}">Create account</button>
        </div>
        <div class="oauth-row">
          <button type="button" id="googleSignInBtn" class="oauth-btn"><span>G</span> Continue with Google</button>
          <button type="button" id="appleSignInBtn" class="oauth-btn"><span>●</span> Continue with Apple</button>
        </div>
        <div class="auth-divider"><span>or use email</span></div>
        <label class="auth-field"><span>Email</span><input id="authEmailInp" type="email" autocomplete="email" value="${esc(accountEmailDraft)}" placeholder="you@example.com"></label>
        <label class="auth-field"><span>Password</span><input id="authPasswordInp" type="password" autocomplete="${isSignup ? 'new-password' : 'current-password'}" value="${esc(accountPasswordDraft)}" placeholder="${isSignup ? 'At least 6 characters' : 'Your password'}"></label>
        <button type="button" id="authEmailSubmit" class="primary auth-submit">${isSignup ? 'Create account' : 'Sign in'}</button>
        ${isSignup ? '' : '<button type="button" id="authForgotBtn" class="auth-text-btn">Forgot password?</button>'}
      </div>
      <div class="auth-note">Your creature save stays on this phone. Multiplayer account and lobby data are separate.</div>`;
    $('authSignInTab').onclick = () => { accountMode = 'signin'; render(); };
    $('authSignUpTab').onclick = () => { accountMode = 'signup'; render(); };
    $('authEmailInp').oninput = e => { accountEmailDraft = e.target.value; };
    $('authPasswordInp').oninput = e => { accountPasswordDraft = e.target.value; };
    $('googleSignInBtn').onclick = async () => {
      try { await CareDiceNetwork.signInWithOAuth('google'); }
      catch (err) { toast(err.message || 'Google sign-in is unavailable.', 2800); }
    };
    $('appleSignInBtn').onclick = async () => {
      try { await CareDiceNetwork.signInWithOAuth('apple'); }
      catch (err) { toast(err.message || 'Apple sign-in is unavailable.', 2800); }
    };
    $('authEmailSubmit').onclick = async () => {
      if (!accountEmailDraft || accountPasswordDraft.length < 6) return toast('Enter email and a password of at least 6 characters.', 2600);
      try {
        if (accountMode === 'signup') {
          const result = await CareDiceNetwork.signUp(accountEmailDraft, accountPasswordDraft);
          if (!result.session) return toast('Account created. Check email to confirm sign-in.', 3600);
        } else {
          await CareDiceNetwork.signIn(accountEmailDraft, accountPasswordDraft);
        }
        view = !state.bot
          ? 'picker'
          : !state.bot.callsignLocked
            ? 'callsign'
            : !state.clock.configured
              ? 'clock'
              : 'hangar';
        render();
      } catch (err) { toast(err.message || 'Account action failed.', 2800); }
    };
    if ($('authForgotBtn')) {
      $('authForgotBtn').onclick = async () => {
        if (!accountEmailDraft) return toast('Enter your email first.');
        try {
          await CareDiceNetwork.resetPassword(accountEmailDraft);
          toast('Password reset email sent.', 3200);
        } catch (err) { toast(err.message || 'Reset email failed.', 2800); }
      };
    }
    renderLogs(); return;
  }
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
    const packButtons = Object.values(SKIN_PACKS).map(pack =>
      `<button type="button" class="pill pack-tab ${pendingPackId === pack.id ? 'selected' : ''}" data-pack="${pack.id}">${esc(pack.label)}</button>`
    ).join('');
    const pack = SKIN_PACKS[pendingPackId] || ACTIVE_SKIN;
    screen.innerHTML = `<div class="glass" style="text-align:center"><div style="font-weight:800;font-size:11.5px">CHOOSE A COMPANION</div><div class="muted" style="font-size:9.5px">H tile = permadeath • KO = recover</div></div><div class="pack-tabs">${packButtons}</div><div class="picker-grid">${pack.roster.map(r => `<button class="bot-card" type="button" data-pick="${esc(r.id)}">${robotSvg(r)}<b style="font-size:10px">${esc(r.name)}</b><small class="muted" style="font-size:8.5px">${esc(r.role)}</small></button>`).join('')}</div>`;
    screen.querySelectorAll('[data-pack]').forEach(b => { b.onclick = () => { pendingPackId = b.dataset.pack; render(); }; });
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
    const accountPanel = networkEnabled
      ? `<div class="glass"><div style="display:flex;justify-content:space-between;align-items:center"><b style="font-size:9px">ACCOUNT CONNECTED</b><button id="accountSignOutBtn" class="pill" type="button">Sign out</button></div><div style="display:flex;gap:6px;margin-top:7px"><button id="refreshMatchesBtn" class="pill" type="button" style="flex:1">Refresh Matches</button><button id="generalChatBtn" class="pill" type="button" style="flex:1">Chat</button></div><div style="display:flex;gap:6px;margin-top:6px"><button id="changePasswordBtn" class="pill" type="button" style="flex:1">Change password</button></div>${pendingMatches.length ? pendingMatches.map(match => `<div class="glass" style="margin-top:6px;padding:7px"><b style="font-size:9px">${esc(match.status)} • ${esc(match.opponent_handle || 'OPP')}</b><div class="muted" style="font-size:8px">${esc(match.role)} • ${esc(match.phase || '')}</div>${match.status === 'pending_invite' && match.role === 'invitee' ? `<div style="display:flex;gap:5px;margin-top:5px"><button class="primary" type="button" data-match-accept="${esc(match.match_id)}">Accept</button><button class="danger" type="button" data-match-decline="${esc(match.match_id)}">Decline</button></div>` : match.status === 'active' ? `<button class="primary" type="button" style="margin-top:5px;width:100%" data-match-open="${esc(match.match_id)}">Open Match</button>` : ''}</div>`).join('') : '<div class="muted" style="font-size:8.5px;margin-top:6px">No pending or active matches.</div>'}</div>`
      : `<div class="glass"><b style="font-size:9px">DEVELOPMENT ACCOUNT</b><div class="friend-code" style="margin-top:7px"><input id="accountEmailInp" type="email" placeholder="Email" value="${esc(accountEmailDraft)}"><input id="accountPasswordInp" type="password" placeholder="Password" value="${esc(accountPasswordDraft)}"></div><div style="display:flex;gap:6px;margin-top:6px"><button id="accountSignInBtn" type="button" style="flex:1">Sign in</button><button id="accountSignUpBtn" type="button" style="flex:1">Create account</button></div><button id="forgotPasswordBtn" class="pill" type="button" style="margin-top:6px;width:100%">Forgot password</button></div>`;
    const generalChatPanel = generalChatOpen
      ? `<div class="chat-panel"><div class="chat-head"><b>Friend Chat</b><button id="closeGeneralChatBtn" class="pill" type="button">Close</button></div><div class="chat-log">${EphemeralChatLobby.messages.length ? EphemeralChatLobby.messages.map(m => `<div><b>${esc(m.by)}</b> ${esc(m.text)}</div>`).join('') : '<div class="muted">No saved chat records.</div>'}</div><div class="chat-send"><input id="generalChatInp" maxlength="160" placeholder="Message friend"><button id="generalChatSendBtn" type="button">Send</button></div></div>`
      : '';
    screen.innerHTML = `<div class="glass" style="display:flex;justify-content:space-between;align-items:center"><b style="font-size:10px">RADAR (${1 + selectedPeerIds.size}/8)</b><button id="scanBtn" class="pill" type="button" style="padding:3px 8px;font-size:9.5px" ${busy ? 'disabled' : ''}>Scan</button></div>${accountPanel}<div class="friend-code"><input id="friendCodeInp" maxlength="3" value="${esc(friendCodeDraft)}" placeholder="FRIEND CODE" autocomplete="off"><button id="friendCodeBtn" type="button" ${busy ? 'disabled' : ''}>Add</button></div>${peers.length ? peers.map(p => `<button class="glass peer-row ${selectedPeerIds.has(p.id) ? 'selected' : ''}" type="button" data-peer="${esc(p.id)}" ${p.available && !busy ? '' : 'disabled'}><div style="text-align:left"><b style="font-size:10.5px">${esc(p.handle)}</b> <span class="muted" style="font-size:9px">${p.level ? `LV ${p.level}` : 'FRIEND'}</span><div class="muted" style="font-size:8.5px">${p.available ? esc(p.rsvp) : 'BUSY'}</div></div><span style="font-size:9.5px;font-weight:800;color:${selectedPeerIds.has(p.id) ? 'var(--green)' : 'var(--cyan)'}">${selectedPeerIds.has(p.id) ? 'REMOVE' : 'PICK'}</span></button>`).join('') : '<div class="muted" style="text-align:center;padding:14px;font-size:10px">Tap Scan or add a friend code.</div>'}${generalChatPanel}<div style="display:flex;gap:6px;margin-top:auto"><button id="inviteBtn" class="primary" type="button" style="flex:1;font-size:10px" ${selectedPeerIds.size && !busy ? '' : 'disabled'}>Invite (${selectedPeerIds.size})</button><button id="backHangarBtn" type="button" style="font-size:10px" ${busy ? 'disabled' : ''}>Back to Hangar</button></div>`;
    $('scanBtn').onclick = async () => {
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
      } else {
        peers = SimulatedProximityProvider.scan();
      }
      render();
    };
    $('friendCodeInp').oninput = e => { friendCodeDraft = FriendCodeProvider.clean(e.target.value); };
    if ($('accountEmailInp')) {
      $('accountEmailInp').oninput = e => { accountEmailDraft = e.target.value; };
      $('accountPasswordInp').oninput = e => { accountPasswordDraft = e.target.value; };
      $('accountSignInBtn').onclick = async () => {
        if (!accountEmailDraft || !accountPasswordDraft) return toast('Enter email and password.');
        try {
          await CareDiceNetwork.signIn(accountEmailDraft, accountPasswordDraft);
          await CareDiceNetwork.reserveHandle(state.bot.callsign);
          toast('Account connected.');
          render();
        } catch (err) { toast(err.message || 'Sign-in failed.', 2600); }
      };
      $('accountSignUpBtn').onclick = async () => {
        if (!accountEmailDraft || accountPasswordDraft.length < 6) return toast('Use email and a 6-character password.');
        try {
          await CareDiceNetwork.signUp(accountEmailDraft, accountPasswordDraft);
          await CareDiceNetwork.reserveHandle(state.bot.callsign);
          toast('Account created. Check email if confirmation is enabled.');
          render();
        } catch (err) { toast(err.message || 'Account creation failed.', 2600); }
      };
    }
    if ($('accountSignOutBtn')) {
      $('accountSignOutBtn').onclick = async () => {
        try { await CareDiceNetwork.signOut(); render(); toast('Signed out.'); }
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
    if ($('forgotPasswordBtn')) {
      $('forgotPasswordBtn').onclick = async () => {
        const email = prompt('Enter your account email:');
        if (!email) return;
        try {
          await CareDiceNetwork.resetPassword(email.trim());
          toast('Password reset email sent.', 3200);
        } catch (err) { toast(err.message || 'Could not send reset email.', 2600); }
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
      if (!friendCodeDraft || friendCodeDraft.length !== 3) return toast('Enter a 3-character handle.', 1800);
      if (CareDiceNetwork.enabled()) {
        try {
          const handle = friendCodeDraft;
          await CareDiceNetwork.requestFriend(friendCodeDraft);
          friendCodeDraft = '';
          render();
          toast(`Friend request processed for ${handle}.`, 2200);
        } catch (err) { toast(err.message || 'Friend request failed.', 2600); }
      } else {
        const peer = FriendCodeProvider.lookup(friendCodeDraft);
        if (!peer) return toast('Enter a 3-character handle.', 1800);
        if (!peers.some(p => p.handle === peer.handle)) peers.push(peer);
        selectedPeerIds.add(peer.id);
        friendCodeDraft = '';
        render();
        toast(`Simulated friend request sent to ${peer.handle}.`, 2200);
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
    $('inviteBtn').onclick = sendInvitesAndStart; return;
  }

  const tpl = ROBOTS.find(r => r.id === bot.templateId) || ROBOTS[0], n = bot.needs || {};
  const botPack = SKIN_PACKS[tpl.pack] || ACTIVE_SKIN;
  const st = botPack.stations;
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
  const playButtonText = playRemaining ? `${botPack.play.icon} ${botPack.play.action} • ${playMinutes}M` : `${botPack.play.icon} ${botPack.play.action}`;
  const resumeBtn = state.activeBattle
    ? '<button id="resumeBattleBtn" class="primary resume-battle-btn" type="button">Resume Saved Battle</button>'
    : '';
  screen.innerHTML = `<div class="glass"><div style="display:flex;justify-content:space-between;font-size:10.5px"><b>${esc(shownCallsign)} • ${esc(bot.name)}</b><span class="muted" style="font-size:9px">W${state.stats.wins} L${state.stats.losses}</span></div><div class="xp-wrap"><div class="xp-fill" style="width:${xpPct}%"></div></div></div><div class="care-overview glass"><div class="care-vitals">${careBars}</div><div class="care-needs ${dueNeeds.length ? 'due' : ''}">${careNeedsText}</div></div><div class="hangar-bay"><div class="bay-grid"></div><button class="station charge ${n.charge ? 'needed' : ''}" type="button" data-st="charge"><span class="station-dot"></span>${esc(st.charge.icon)}<span>${esc(st.charge.label)}</span></button><button class="station oil ${n.oil ? 'needed' : ''}" type="button" data-st="oil"><span class="station-dot"></span>${esc(st.oil.icon)}<span>${esc(st.oil.label)}</span></button><button class="station shower ${n.clean ? 'needed' : ''}" type="button" data-st="shower"><span class="station-dot"></span>${esc(st.shower.icon)}<span>${esc(st.shower.label)}</span></button><button class="station workbench ${n.repair ? 'needed' : ''}" type="button" data-st="workbench"><span class="station-dot"></span>${esc(st.workbench.icon)}<span>${esc(st.workbench.label)}</span></button><div class="bot-actor">${renderCreatureSvg(tpl, bot.hp <= 1, mood)}</div><div class="fx-layer"></div></div><div class="hangar-actions">${resumeBtn}<button id="playBtn" type="button" ${busy || playRemaining ? 'disabled' : ''}>${esc(playButtonText)}</button><button id="openRadarBtn" class="primary" type="button">Radar / Battle Lobby</button></div>`;
  applyActorTransform();
  screen.querySelectorAll('[data-st]').forEach(b => { b.onclick = () => stationTap(b.dataset.st); });
  document.querySelector('.bot-actor').onclick = () => { botPos.hop = true; applyActorTransform(); setTimeout(() => { botPos.hop = false; applyActorTransform(); }, 420); };
  $('playBtn').onclick = playWithCreature;
  if ($('resumeBattleBtn')) $('resumeBattleBtn').onclick = resumeSavedBattle;
  $('openRadarBtn').onclick = () => { if (!peers.length) peers = SimulatedProximityProvider.scan(); radarOpen = true; render(); };
  renderLogs();
}
