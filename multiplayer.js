// Friends, challenges, live updates and match results for real multiplayer.
const multiplayer = (() => {
  let requests = [], friends = [], looks = {}, players = [];
  let lobbySig = '', publishedLook = '', seenAlerts = null, ticking = false;

  const online = () => CareDiceNetwork.enabled();
  const api = () => window.CareDiceSupabase;
  const lookOf = userId => looks[userId] || {};
  const alertCount = () => requests.length
    + pendingMatches.filter(m => (m.status === 'pending_invite' && m.role === 'invitee') || m.status === 'active').length;

  async function publishLook() {
    const bot = state.bot;
    if (!bot?.callsignLocked) return;
    const sig = `${bot.callsign}|${bot.templateId}|${state.careHabitat || ''}`;
    if (sig === publishedLook) return;
    await api().setOwnLook(bot.templateId, state.careHabitat || null);
    publishedLook = sig;
  }

  async function refresh() {
    const safe = (request, fallback) => Promise.resolve().then(request).then(value => value || fallback, () => fallback);
    const [nextRequests, nextFriends, nextLooks, nextMatches, nextPlayers] = await Promise.all([
      safe(() => api().listFriendRequests(), requests),
      safe(() => api().listFriends(), friends),
      safe(() => api().listFriendLooks(), null),
      safe(() => api().listMyMatches(), pendingMatches),
      safe(() => api().listPlayers(), players)
    ]);
    requests = nextRequests; friends = nextFriends; pendingMatches = nextMatches; players = nextPlayers;
    if (nextLooks) looks = Object.fromEntries(nextLooks.map(l => [l.friend_user_id, { templateId: l.template_id, habitatId: l.habitat_id }]));
  }

  // Apply a finished match once, using the same rewards and losses as a local brawl.
  async function settle(snapshot) {
    const matchId = snapshot?.match_id, result = snapshot?.result;
    if (!matchId || snapshot.status !== 'completed' || !result) return false;
    const me = api().currentUser()?.id;
    const own = snapshot.participants?.find(p => p.user_id === me);
    const done = state.settledMatches || [];
    const watching = battle?.serverMatchId === matchId;
    const ownCreature = Boolean(state.bot && own && own.handle === state.bot.callsign);
    const forfeiter = result.reason === 'forfeit' && result.forfeiter_user_id === me;
    let outcome = null;

    if (!done.includes(matchId)) {
      state.settledMatches = [...done, matchId].slice(-50);
      if (state.activeBattle?.battle?.serverMatchId === matchId) state.activeBattle = null;
      if (watching) abortBattleToHangar('hangar', true);
      if (ownCreature && !forfeiter) {
        if (result.winner_user_id === me) {
          const profile = own.battle_profile;
          if (profile) {
            Object.assign(state.bot, {
              hp: clampHp(Number(profile.hp), state.bot.maxHp),
              atkPenalty: Number(profile.atk_pen || 0), defPenalty: Number(profile.def_pen || 0),
              disabledTiles: profile.used_tiles || state.bot.disabledTiles
            });
          }
          state.stats.wins += 1; state.stats.brawls += 1; state.stats.streak += 1;
          if (state.bot.loyalty >= 35) adjustXp(Number(result.winner_xp_reward || RULES.WIN_XP_REWARD), 'Duel victory');
          outcome = { title: 'Victory!', text: result.reason === 'forfeit' ? 'Your friend left the battle.' : 'You won the duel.' };
        } else if (result.reason === 'critical_hazard') {
          triggerPermadeath('fatal H tile');
          // The server frees the tag with the pet; take it straight back, as it belongs to the player.
          await Promise.resolve(api().reserveHandle?.(state.accountTag)).catch(() => {});
          publishedLook = '';
        } else {
          state.bot.hp = 1; state.bot.needs.repair = true;
          state.stats.losses += 1; state.stats.brawls += 1; state.stats.streak = 0;
          if (state.bot.loyalty >= 35) adjustXp(Number(result.loser_ko_recovery_xp || RULES.KO_XP_REWARD), 'KO recovery');
          outcome = { title: 'Knocked out', text: 'Your creature needs some care to recover.' };
        }
      }
      SaveStore.save(state);
    }
    pendingMatches = pendingMatches.filter(m => m.match_id !== matchId);
    await Promise.resolve(api().acknowledgeMatch(matchId)).catch(() => {});
    render();
    if (outcome) showResult(outcome);
    return true;
  }

  function showResult({ title, text }) {
    document.getElementById('matchResult')?.remove();
    const creature = findCreature(state.bot?.templateId);
    const sheet = document.createElement('div');
    sheet.id = 'matchResult';
    sheet.className = 'match-result';
    sheet.innerHTML = `<div class="glass deco" role="dialog" aria-label="${esc(title)}">${creature ? renderCreatureSvg(creature) : ''}<b>${esc(title)}</b><p>${esc(text)}</p><button type="button" class="primary">Continue</button></div>`;
    sheet.querySelector('button').onclick = () => sheet.remove();
    $('screen').parentElement.appendChild(sheet);
  }

  async function settleFinished() {
    for (const match of pendingMatches.filter(m => m.status === 'completed')) {
      await settle(await CareDiceNetwork.getSnapshot(match.match_id));
    }
  }

  async function tick() {
    if (ticking || typeof view === 'undefined' || view === 'guest' || document.hidden || !online() || !state.bot) return;
    ticking = true;
    try {
      await publishLook();
      await refresh();
      if (!busy) await settleFinished();
      const count = alertCount();
      if (view === 'hangar' && radarOpen) {
        if (signature() !== lobbySig && !busy) render();
      } else if (view === 'hangar' && count !== seenAlerts) {
        if (count > (seenAlerts || 0)) toast('Something is waiting in the Battle Lobby!', 3000);
        render();
      }
      seenAlerts = count;
    } catch {
      // A dropped connection just means we try again on the next tick.
    } finally {
      ticking = false;
    }
  }

  const signature = () => JSON.stringify([requests, friends, looks, pendingMatches, players]);

  async function run(action, success) {
    if (busy) return;
    busy = true;
    try {
      await action();
      if (success) toast(success, 2400);
      await refresh();
    } catch (err) {
      toast(err.message || 'That did not work. Please try again.', 2800);
    } finally {
      busy = false;
      render();
    }
  }

  function matchRow(match) {
    const id = esc(match.match_id), who = esc(match.opponent_handle || '???');
    const row = (note, buttons) => `<div class="lobby-row"><div><b>${who}</b><small>${note}</small></div>${buttons}</div>`;
    if (match.status === 'active') return row('Battle in progress', `<button type="button" class="primary" data-open="${id}">Play</button>`);
    if (match.status !== 'pending_invite') return '';
    return match.role === 'invitee'
      ? row('challenged you!', `<button type="button" class="primary" data-accept="${id}">Fight</button><button type="button" data-decline="${id}">No</button>`)
      : row('Waiting for them to accept…', `<button type="button" data-cancel="${id}">Cancel</button>`);
  }

  function friendRow(friend) {
    const creature = findCreature(lookOf(friend.friend_user_id).templateId);
    const id = esc(friend.friend_user_id);
    const ready = Boolean(friend.active_handle);
    return `<div class="lobby-row">${creature ? renderCreatureSvg(creature) : '<span class="lobby-blank">?</span>'}<div><b>${esc(friend.active_handle || '---')}</b><small>${ready ? esc(creature?.name || 'Friend') : 'No creature right now'}</small></div><button type="button" data-chat="${id}">Chat</button><button type="button" class="primary" data-challenge="${id}" ${ready ? '' : 'disabled'}>Battle</button></div>`;
  }

  function playerRow(player) {
    const creature = findCreature(player.template_id);
    const request = requests.find(r => r.handle === player.handle);
    const action = player.relation === 'friend' ? '<small>Friends ✓</small>'
      : player.relation === 'sent' ? '<small>Request sent</small>'
      : player.relation === 'incoming' && request ? `<button type="button" class="primary" data-friend-yes="${esc(request.request_id)}">Accept</button>`
      : `<button type="button" data-add="${esc(player.handle)}">Add friend</button>`;
    return `<div class="lobby-row">${creature ? renderCreatureSvg(creature) : '<span class="lobby-blank">?</span>'}<div><b>${esc(player.handle)}</b><small><span class="presence ${player.online ? 'on' : ''}"></span>${player.online ? 'Online now' : 'Offline'}${creature ? ` · ${esc(creature.name)}` : ''}</small></div>${action}</div>`;
  }

  function playerList() {
    const guest = api().currentUser()?.is_anonymous;
    const rows = [...players].sort((a, b) => b.online - a.online).map(playerRow).join('');
    return `<section class="glass lobby-card"><h3>Players</h3>${guest ? '<p>You are playing as a guest, so others can\'t see you here. Create an account in ⋮ Settings to appear.</p>' : ''}${rows || '<small>No other players with accounts yet.</small>'}</section>`;
  }

  function sendRequest(handle) {
    return run(async () => {
      const reply = await CareDiceNetwork.requestFriend(handle);
      if (reply?.status === 'rate_limited') throw new Error('Too many tries. Wait a few minutes.');
      friendCodeDraft = '';
    }, `Request sent to ${handle}.`);
  }

  function chatPanel() {
    if (!generalChatOpen) return '';
    const log = EphemeralChatLobby.messages.map(m => `<div><b>${esc(m.by)}</b> ${esc(m.text)}</div>`).join('') || '<div class="muted">No messages yet.</div>';
    return `<div class="chat-panel"><div class="chat-head"><b>Friend Chat</b><button id="closeGeneralChatBtn" class="pill" type="button">Close</button></div><div class="chat-log">${log}</div><div class="chat-send"><input id="generalChatInp" maxlength="160" placeholder="Message friend"><button id="generalChatSendBtn" type="button">Send</button></div></div>`;
  }

  function closeChat() {
    generalChatOpen = false;
    if (chatPollTimer) { clearInterval(chatPollTimer); chatPollTimer = null; }
  }

  function renderLobby(screen) {
    const focused = document.activeElement?.id;
    const chatDraft = $('generalChatInp')?.value || '';
    const section = (title, rows) => rows ? `<section class="glass lobby-card"><h3>${title}</h3>${rows}</section>` : '';
    const body = !online()
      ? '<section class="glass lobby-card"><h3>Not connected</h3><small>Reconnect to battle your friends.</small><button id="guestReconnectBtn" class="primary" type="button">Reconnect</button></section>'
      : `<section class="glass lobby-card lobby-code"><small>Your account tag (friend code)</small><strong>${esc(state.bot.callsign)}</strong><p>This tag is you, not your pet: it stays with your account when you get a new pet. Share it, or type a friend's tag below. Once they accept, you can battle.</p><form id="friendForm" class="friend-code"><input id="friendCodeInp" maxlength="3" value="${esc(friendCodeDraft)}" placeholder="Friend's tag" autocomplete="off"><button type="submit" class="primary">Add</button></form></section>
        ${section('Friend requests', requests.map(r => `<div class="lobby-row"><div><b>${esc(r.handle)}</b><small>wants to be friends</small></div><button type="button" class="primary" data-friend-yes="${esc(r.request_id)}">Accept</button><button type="button" data-friend-no="${esc(r.request_id)}">No</button></div>`).join(''))}
        ${section('Battles', pendingMatches.map(matchRow).join(''))}
        ${section('Friends', friends.map(friendRow).join('') || '<small>No friends yet. Add someone by tag above or from Players below.</small>')}
        ${playerList()}`;
    const scroll = screen.querySelector('.lobby')?.scrollTop || 0;
    screen.innerHTML = `<div class="lobby"><div class="lobby-head"><b>Battle Lobby</b><button id="backHangarBtn" class="pill" type="button">Back to care</button></div>${body}</div>${chatPanel()}`;
    lobbySig = signature();
    screen.querySelector('.lobby').scrollTop = scroll;

    $('backHangarBtn').onclick = () => { radarOpen = false; closeChat(); render(); };
    if ($('guestReconnectBtn')) $('guestReconnectBtn').onclick = bootGuest;
    if ($('friendForm')) {
      $('friendCodeInp').oninput = e => { friendCodeDraft = FriendCodeProvider.clean(e.target.value); };
      $('friendForm').onsubmit = event => {
        event.preventDefault();
        const handle = friendCodeDraft;
        if (handle.length !== 3) return toast('Friend codes are 3 characters.', 1800);
        if (handle === state.bot.callsign) return toast('That is your own code!', 1800);
        sendRequest(handle);
      };
    }
    const each = (attribute, handler) => screen.querySelectorAll(`[${attribute}]`).forEach(button => {
      button.onclick = () => handler(button.getAttribute(attribute));
    });
    each('data-friend-yes', id => run(() => api().respondFriend(id, true), 'You are now friends!'));
    each('data-add', sendRequest);
    each('data-friend-no', id => run(() => api().respondFriend(id, false)));
    each('data-challenge', id => run(() => CareDiceNetwork.createInvite(id, state.bot), 'Challenge sent!'));
    each('data-cancel', id => run(() => api().cancelInvite(id)));
    each('data-decline', id => run(() => CareDiceNetwork.respondToInvite(id, false, state.bot)));
    each('data-accept', async id => {
      await run(() => CareDiceNetwork.respondToInvite(id, true, state.bot));
      if (pendingMatches.some(m => m.match_id === id && m.status === 'active')) openNetworkMatch(id);
    });
    each('data-open', id => openNetworkMatch(id));
    each('data-chat', async id => {
      closeChat();
      chatRecipientId = id;
      generalChatOpen = true;
      EphemeralChatLobby.clear();
      await EphemeralChatLobby.receive(null).catch(() => {});
      chatPollTimer = setInterval(() => {
        if (generalChatOpen && radarOpen) EphemeralChatLobby.receive(null).then(() => render()).catch(() => {});
      }, 4000);
      render();
    });
    if (generalChatOpen) {
      $('generalChatInp').value = chatDraft;
      $('closeGeneralChatBtn').onclick = () => { closeChat(); render(); };
      $('generalChatSendBtn').onclick = async () => {
        const input = $('generalChatInp');
        if (!input?.value.trim()) return;
        try {
          await EphemeralChatLobby.send(input.value, chatRecipientId, null);
          input.value = '';
          render();
        } catch (err) { toast(err.message || 'Message could not be sent.', 2200); }
      };
    }
    if (focused === 'friendCodeInp' || focused === 'generalChatInp') $(focused)?.focus();
  }

  setInterval(tick, 4000);
  return { renderLobby, settle, refresh, tick, lookOf, alertCount };
})();
