// The battle screen. It is built once per battle and then updated in place, so
// the regular refreshes do not restart its animations.
const battleScene = (() => {
  const TUTORIAL_KEY = 'careDiceBattleTutorialSeen';
  let step = null;

  const petals = Array.from({ length: 14 }, (_, i) => {
    const angle = i / 14 * Math.PI * 2;
    return `<circle cx="${(50 + 40 * Math.cos(angle)).toFixed(1)}" cy="${(18 + 11 * Math.sin(angle)).toFixed(1)}" r="8"/>`;
  }).join('');
  const pad = `<div class="bt-pad"><svg viewBox="0 0 100 36" preserveAspectRatio="none" aria-hidden="true"><g class="bt-petals">${petals}<ellipse cx="50" cy="18" rx="40" ry="11"/></g><ellipse class="bt-centre" cx="50" cy="18" rx="36" ry="10"/></svg><b>✿</b><b>✿</b><b>✿</b></div>`;

  const meadow = `<svg class="bt-scene" viewBox="0 0 360 590" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
    <defs>
      <linearGradient id="btSky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#9fd0dc"/><stop offset="1" stop-color="#ffe6d6"/></linearGradient>
      <linearGradient id="btMeadow" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#b9dc94"/><stop offset=".45" stop-color="#6ca86a"/><stop offset="1" stop-color="#244f3c"/></linearGradient>
      <radialGradient id="btSun"><stop offset="0" stop-color="#fffbe8"/><stop offset=".35" stop-color="#ffe7a8"/><stop offset="1" stop-color="#ffe7a8" stop-opacity="0"/></radialGradient>
    </defs>
    <rect width="360" height="590" fill="url(#btSky)"/>
    <circle cx="262" cy="150" r="70" fill="url(#btSun)"/>
    <path d="M0 225 70 160 122 207 188 138 262 214 310 176 360 215V300H0Z" fill="#9db9c4" opacity=".75"/>
    <path d="M0 232C60 192 120 205 180 238S300 200 360 222V330H0Z" fill="#8dbb8a"/>
    <path d="M0 262C80 232 150 272 220 258S310 240 360 256V590H0Z" fill="url(#btMeadow)"/>
    <path d="M196 262C230 292 130 330 150 372S250 420 210 470H120C190 420 60 390 104 340S200 290 184 262Z" fill="#f1e4bd" opacity=".45"/>
    <g fill="#5f9a70"><circle cx="16" cy="216" r="25"/><circle cx="38" cy="232" r="18"/><circle cx="346" cy="206" r="28"/><circle cx="322" cy="230" r="17"/></g>
    <path d="M-5 40C40 52 74 44 112 66M48 50C60 72 66 82 82 92" fill="none" stroke="#7b5648" stroke-width="5" stroke-linecap="round"/>
    <g fill="#ffc3d2"><circle cx="20" cy="40" r="15"/><circle cx="45" cy="58" r="12"/><circle cx="74" cy="48" r="14"/><circle cx="104" cy="68" r="10"/><circle cx="84" cy="93" r="9"/><circle cx="8" cy="70" r="11"/></g>
    <g fill="#4f8f68"><path d="M360 20C326 22 310 44 306 62 334 64 354 50 360 20Z"/><path d="M362 54C336 66 332 90 336 108 356 98 368 80 362 54Z"/></g>
    <g fill="#ffd9e2" class="bt-drift"><ellipse cx="124" cy="150" rx="5" ry="3"/><ellipse cx="300" cy="120" rx="4" ry="2.5"/><ellipse cx="52" cy="300" rx="4" ry="2.5"/><ellipse cx="322" cy="370" rx="5" ry="3"/></g>
    <g fill="#1f4636"><path d="M-6 590C4 548 22 526 40 518 36 546 26 572 22 590Z"/><path d="M16 590C34 560 56 550 74 552 60 566 50 580 46 590Z"/><path d="M366 590C358 546 340 522 320 514 322 546 332 572 338 590Z"/><path d="M344 590C326 562 304 554 286 556 300 568 310 580 314 590Z"/></g>
  </svg>`;

  const template = `${meadow}
    <div class="bt-box"><div class="bt-main">
      <div class="bt-banner" aria-live="assertive"><strong></strong><span></span></div>
      <section class="bt-arena" aria-label="Battle arena">
        <div class="bt-hp p0"><div></div><div class="bt-bar"><i></i></div></div>
        <div class="bt-hp p1"><div></div><div class="bt-bar"><i></i></div></div>
        <div class="bt-fighter p0"><i class="bt-badge"></i><div class="bt-pet"></div>${pad}</div>
        <div class="bt-fighter p1"><i class="bt-badge"></i><div class="bt-pet"></div>${pad}</div>
        <div class="bt-damage"></div>
      </section>
      <div class="bt-tray"><div class="bt-slot"></div><div class="bt-slot"></div></div>
      <div class="bt-confirm"></div>
      <p class="bt-log"></p>
    </div></div>
    <nav class="bt-actions">
      <button type="button" data-bt="help">How to play</button>
      <button type="button" data-bt="chat">Chat</button>
      <button type="button" data-bt="pause">Pause &amp; Save</button>
      <button type="button" data-bt="leave" class="danger">Leave Match</button>
    </nav>
    <div class="chat-panel" hidden><div class="chat-head"><b>Battle Chat</b><button type="button" class="pill" data-bt="chat">Close</button></div><div class="chat-log"></div><div class="chat-send"><input maxlength="160" placeholder="Message" aria-label="Message"><button type="button" data-bt="send">Send</button></div></div>
    <div class="bt-help" role="dialog" aria-modal="true" aria-label="How to play" hidden><div class="bt-card">
      <div class="bt-art" aria-hidden="true"></div><h2></h2><p aria-live="polite"></p><div class="bt-dots" aria-hidden="true"></div>
      <div class="bt-steps"><button type="button" data-bt="back">Back</button><button type="button" data-bt="next">Next</button></div>
      <button type="button" class="bt-skip" data-bt="skip">Skip</button>
    </div></div>`;

  const creatureOf = player => findCreature(player.templateId) || LAUNCH_ROSTER[0];
  const nameOf = player => creatureOf(player).name;
  const die = (value, skin) => `<span class="bt-die">${diceSkins.svg(value, skin)}</span>`;
  const friend = player => `<span class="bt-friend">${renderCreatureSvg(creatureOf(player), false)}</span>`;

  const TUTORIAL = [
    { title: 'Pet battle!', art: ([me, foe]) => friend(me) + 'VS' + friend(foe),
      text: 'Your pet against your friend’s pet. Bring your rival down to <b>0 HP</b> to win.' },
    { title: 'Whose turn?', art: () => '<i class="bt-badge atk">ATK</i><i class="bt-badge def">DEF</i>',
      text: 'The big banner tells you what to do. <b>Pink ATK</b> means you attack. <b>Blue DEF</b> means you defend. A glowing flower cushion marks who’s up.' },
    { title: 'Tap your die', art: ([me]) => die('ATK', me.skin) + '➜' + die(15, me.skin),
      text: 'When a dashed die appears, <b>tap it</b>. It drops in and rolls 1 to your die size — a D10 at level 1, up to a D20 at level 10. No die to tap means you’re waiting.' },
    { title: 'Send and answer', art: ([me]) => die(15, me.skin) + '➜<span class="got">Got it: 15</span>',
      text: 'The attacker rolls first. The defender taps <b>Got it</b>, then rolls. The attacker taps <b>Got it</b> to finish. Then you swap.' },
    { title: 'Highest roll wins', art: ([me, foe]) => die(15, me.skin) + die(7, foe.skin) + '<span class="hit">-8</span>',
      text: 'The loser takes the difference: 15 against 7 is <b>8 damage</b>. A higher defence hits back! A tie does nothing.' },
    { title: 'Watch out!', art: ([me]) => die(GameRules.dieSidesForLevel(me.level), me.skin) + '<span class="hit">1%</span>',
      text: `Any damaging hit has a 1% chance to be a <b>hard hit</b>: straight to 0 HP. That pet goes home and loses ${RULES.HARD_HIT_XP_LOSS} XP.` }
  ];

  const root = () => document.querySelector('#screen .fight');
  const part = selector => root()?.querySelector(selector);

  function banner() {
    const [me, foe] = battle.participants;
    const rival = nameOf(foe);
    const result = battle.reveal;
    if (result) {
      if (result.winner === null) return ['solid bad', 'TIE!', `Both rolled ${result.values[0]}. No damage.`];
      const counter = result.winner !== result.attacker;
      const score = `${result.values[0]} vs ${result.values[1]}`;
      if (result.winner === 0) return ['solid good', result.hard ? 'HARD HIT!' : counter ? 'COUNTER!' : 'YOU HIT!', `${score}: ${rival} loses ${result.damage} HP`];
      return ['solid bad', result.hard ? 'HARD HIT ON YOU!' : counter ? 'YOU GOT COUNTERED!' : 'YOU GOT HIT!', `${score}: you lose ${result.damage} HP`];
    }
    if (battle.phase === 'done') {
      return me.hp > 0 ? ['solid good', 'YOU WIN!', `${rival} is heading home.`] : ['solid bad', 'HEADING HOME', 'Your pet needs some care.'];
    }
    const attacking = battle.attacker === 0;
    const mine = attacking ? 'solid atk' : 'solid def';
    if (battle.rolling !== null) return [mine, 'ROLLING…', 'Let it land'];
    const sent = battle.rolls[battle.attacker];
    switch (battle.phase) {
      case 'attack': return attacking ? [mine, 'YOUR TURN: ATTACK', `Tap the ATK die to hit ${rival}`] : ['', `${rival.toUpperCase()}’S TURN`, `${rival} is attacking you. Wait for the roll.`];
      case 'confirmAttack': return attacking ? ['', `ATTACK SENT: ${sent}`, `Waiting for ${rival} to get it`] : [mine, `INCOMING ATTACK: ${sent}`, 'Tap “Got it” below'];
      case 'defend': return attacking ? ['', `${rival.toUpperCase()}’S TURN`, `${rival} is defending against your ${sent}`] : [mine, 'YOUR TURN: DEFEND', `Beat ${sent} to counter. Tap the DEF die.`];
      default: {
        const defence = battle.rolls[1 - battle.attacker];
        return attacking ? [mine, `${rival.toUpperCase()} DEFENDED: ${defence}`, 'Tap “Got it” to finish the round'] : ['', `DEFENSE SENT: ${defence}`, `Waiting for ${rival} to get it`];
      }
    }
  }

  function renderSlot(slot, index) {
    const player = battle.participants[index];
    const result = battle.reveal;
    const own = index === 0;
    const value = result ? result.values[index] : battle.rolls[index];
    const attacker = result ? result.attacker : battle.attacker;
    const role = index === attacker ? 'ATK' : 'DEF';
    let kind = 'empty';
    if (own && battle.rolling !== null) kind = 'tumble';
    else if (value !== null) kind = result && result.winner === index ? 'won' : 'value';
    else if (own && battleActor(battle) === 0 && (battle.phase === 'attack' || battle.phase === 'defend')) kind = 'ready';

    const key = [kind, value, role, player.skin, player.level].join('|');
    if (slot.dataset.key === key) return;
    const landed = slot.dataset.kind === 'tumble';
    slot.dataset.key = key;
    slot.dataset.kind = kind;

    const caption = `${own ? 'YOUR' : 'THEIR'} ${role} D${GameRules.dieSidesForLevel(player.level)}`;
    if (kind === 'empty') slot.innerHTML = '';
    else if (kind === 'ready') {
      slot.innerHTML = `<button type="button" class="bt-die ${role.toLowerCase()}" data-bt="roll" aria-label="Roll ${role}"><svg viewBox="0 0 100 104" aria-hidden="true"><polygon points="50,4 93,28 93,76 50,100 7,76 7,28"/><text x="50" y="62">${role}</text></svg><span>${caption}</span><span>TAP TO ROLL</span></button>`;
    } else if (kind === 'tumble') slot.innerHTML = `<div class="bt-die tumble">${diceSkins.svg('?', player.skin)}${caption}</div>`;
    else slot.innerHTML = `<div class="bt-die ${landed ? '' : 'drop'} ${kind === 'won' ? 'won' : ''}">${diceSkins.svg(value, player.skin)}${caption}: ${value}</div>`;
  }

  function restart(element, className) {
    element.classList.remove(className);
    element.getBoundingClientRect();
    element.classList.add(className);
    setTimeout(() => element.classList.remove(className), 900);
  }

  function playResult() {
    const result = battle.reveal;
    if (!result || result.played || result.winner === null) return;
    result.played = true;
    const loser = 1 - result.winner;
    restart(part(`.bt-fighter.p${result.winner}`), `bt-lunge${result.winner}`);
    restart(part(`.bt-fighter.p${loser} .bt-pet svg`), 'bt-hurt');
    restart(root(), result.hard || result.winner === result.attacker ? 'bt-shake' : 'bt-nudged');
    part('.bt-damage').innerHTML = `<div class="bt-float">${loser === 0 ? 'You' : nameOf(battle.participants[loser])} -${result.damage}</div>`;
  }

  function renderChat() {
    const panel = part('.chat-panel');
    panel.hidden = !chatOpen;
    part('.bt-actions [data-bt="chat"]').textContent = chatOpen ? 'Chat Open' : 'Chat';
    if (!chatOpen) return;
    const log = EphemeralChatLobby.messages.map(m => `<div><b>${esc(m.by)}</b> ${esc(m.text)}</div>`).join('') || '<div class="muted">No messages yet.</div>';
    const box = panel.querySelector('.chat-log');
    if (box.innerHTML !== log) box.innerHTML = log;
  }

  function renderHelp() {
    const help = part('.bt-help');
    help.hidden = step === null;
    if (step === null || help.dataset.step === String(step)) return;
    help.dataset.step = step;
    const page = TUTORIAL[step];
    help.querySelector('.bt-art').innerHTML = page.art(battle.participants);
    help.querySelector('h2').textContent = page.title;
    help.querySelector('p').innerHTML = page.text;
    help.querySelector('.bt-dots').innerHTML = TUTORIAL.map((_, i) => i === step ? '<b>●</b>' : '●').join('');
    help.querySelector('[data-bt="back"]').disabled = step === 0;
    help.querySelector('[data-bt="next"]').textContent = step === TUTORIAL.length - 1 ? 'Let’s battle!' : 'Next';
  }

  function closeHelp() {
    step = null;
    try { localStorage.setItem(TUTORIAL_KEY, '1'); } catch {}
  }

  async function sendChat() {
    const input = part('.chat-send input');
    if (!input?.value.trim()) return;
    const matchId = battle?.serverMatchId || null;
    const opponent = matchId ? battle.participants[1].userId : null;
    try {
      await EphemeralChatLobby.send(input.value, opponent, matchId);
      input.value = '';
      if (matchId) await EphemeralChatLobby.receive(matchId);
      render();
    } catch (err) {
      toast(err.message || 'Chat message could not be sent.', 2200);
    }
  }

  const ACTIONS = {
    roll: () => rollBattleDie(),
    confirm: () => confirmBattleRoll(),
    pause: () => pauseBattleToHangar(),
    leave: () => { if (!busy) deliberatelyLeaveBattle(); },
    send: sendChat,
    chat: () => {
      chatOpen = !chatOpen;
      if (chatOpen && battle.serverMatchId) startChatPolling(battle.serverMatchId);
      if (!chatOpen && chatPollTimer) { clearInterval(chatPollTimer); chatPollTimer = null; }
      render();
    },
    help: () => { step = 0; render(); },
    back: () => { step -= 1; render(); },
    next: () => { if (step === TUTORIAL.length - 1) closeHelp(); else step += 1; render(); },
    skip: () => { closeHelp(); render(); }
  };

  function build(screen) {
    screen.innerHTML = `<div class="fight" data-session="${battleSessionId}">${template}</div>`;
    root().addEventListener('click', event => {
      const action = event.target.closest('[data-bt]')?.dataset.bt;
      if (action && battle) ACTIONS[action]();
    });
    let seen = false;
    try { seen = localStorage.getItem(TUTORIAL_KEY) === '1'; } catch {}
    step = seen ? null : 0;
  }

  function show(screen) {
    if (root()?.dataset.session !== String(battleSessionId)) build(screen);
    const result = battle.reveal;
    const attacker = result ? result.attacker : battle.attacker;

    const [style, title, detail] = banner();
    const box = part('.bt-banner');
    const signature = [style, title, detail].join('|');
    if (box.dataset.signature !== signature) {
      box.dataset.signature = signature;
      box.className = 'bt-banner';
      box.getBoundingClientRect();
      box.className = `bt-banner ${style}`;
      box.querySelector('strong').textContent = title;
      box.querySelector('span').textContent = detail;
    }

    battle.participants.forEach((player, index) => {
      const hp = part(`.bt-hp.p${index}`);
      const name = document.createElement('span');
      const points = document.createElement('span');
      name.textContent = nameOf(player);
      points.textContent = `${player.hp}/${player.maxHp}`;
      hp.firstElementChild.replaceChildren(name, points);
      hp.querySelector('i').style.width = `${player.hp / player.maxHp * 100}%`;

      const fighter = part(`.bt-fighter.p${index}`);
      const role = index === attacker ? 'atk' : 'def';
      const badge = fighter.querySelector('.bt-badge');
      badge.className = `bt-badge ${role}`;
      badge.textContent = role.toUpperCase();
      badge.hidden = battle.phase === 'done' && !result;
      fighter.classList.toggle('atk', role === 'atk');
      fighter.classList.toggle('def', role === 'def');
      fighter.classList.toggle('active', !result && (battleActor(battle) === index || battle.rolling === index));

      const pet = fighter.querySelector('.bt-pet');
      const ko = player.hp <= 0;
      const key = `${creatureOf(player).id}|${ko}`;
      if (pet.dataset.key !== key) {
        pet.dataset.key = key;
        pet.innerHTML = renderCreatureSvg(creatureOf(player), ko);
      }
      renderSlot(root().querySelectorAll('.bt-slot')[index], index);
    });

    const confirm = part('.bt-confirm');
    const needsConfirm = !result && !busy && battleActor(battle) === 0 && battle.phase.startsWith('confirm');
    const button = needsConfirm ? `<button type="button" data-bt="confirm">Got it: ${battle.rolls[1]}</button>` : '';
    if (confirm.innerHTML !== button) confirm.innerHTML = button;

    const [me, foe] = battle.participants;
    const turn = battle.phase === 'done' ? 'Battle over' : `${battle.attacker === 0 ? nameOf(me) : nameOf(foe)} attacks ${battle.attacker === 0 ? nameOf(foe) : nameOf(me)}`;
    part('.bt-log').replaceChildren(turn, ...(battle.last ? [document.createElement('br'), `Last round: ${battle.last}`] : []));
    part('.bt-actions [data-bt="leave"]').disabled = busy;

    renderChat();
    renderHelp();
    playResult();
  }

  return { show };
})();
