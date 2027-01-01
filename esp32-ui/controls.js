function setupControls() {
const clearSleepHold = () => {
  if (longPressTimer) { clearTimeout(longPressTimer); longPressTimer = null; }
};
$('sleepBtn').onpointerdown = () => {
  clearSleepHold();
  longPressTimer = setTimeout(() => { longPressTimer = null; state.sleeping = true; SaveStore.save(state); toast('Deep sleep simulated.', 1800); render(); }, 750);
};
$('sleepBtn').onpointerup = () => {
  if (!longPressTimer) return;
  clearSleepHold();
  state.sleeping = !state.sleeping; SaveStore.save(state); render();
};
$('sleepBtn').onpointercancel = clearSleepHold;
$('sleepBtn').onpointerleave = clearSleepHold;

if ($('devCallsignInp')) $('devCallsignInp').onchange = e => { state.devCallsignOverride = String(e.target.value || '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 3); SaveStore.save(state); render(); };
if ($('navHangar')) $('navHangar').onclick = () => { if (busy && isBattleActive()) return pauseBattleToHangar(); if (busy) return; radarOpen = false; abortBattleToHangar(state.bot ? 'hangar' : 'picker', true); render(); };
if ($('navRadar')) $('navRadar').onclick = () => { if (busy && isBattleActive()) pauseBattleToHangar(); if (busy) return; if (!state.bot) return toast('Pick a robot first.'); abortBattleToHangar('hangar', true); peers = SimulatedProximityProvider.scan(); radarOpen = true; render(); };
if ($('navPicker')) $('navPicker').onclick = () => { if (busy) return; radarOpen = false; abortBattleToHangar('picker', true); render(); };
if ($('forceCritBtn')) $('forceCritBtn').onclick = async () => {
  const btn = $('forceCritBtn');
  if (btn.dataset.running === '1') return;
  if (!isBattleActive()) return toast('Start a battle first.');
  if (busy || battle.critical) return toast('Finish current roll first.');
  const playerIdx = battle.participants.findIndex(p => p.isPlayer && p.alive);
  if (playerIdx < 0) return toast('No active player in battle.');
  btn.dataset.running = '1'; btn.disabled = true;
  try {
    await runCritical(playerIdx, RULES.CRIT_THRESHOLD + 3, async () => {
      if (isBattleActive() && !busy) { if (advanceTurn()) return; render(); await driveBattleLoop(); }
    });
  } finally { btn.dataset.running = '0'; btn.disabled = false; }
};
if ($('toggleLogBtn')) $('toggleLogBtn').onclick = () => { const f = $('logFeed'); f.classList.toggle('hidden'); $('toggleLogBtn').textContent = f.classList.contains('hidden') ? 'Show' : 'Hide'; };
if ($('exportBtn')) $('exportBtn').onclick = () => { navigator.clipboard?.writeText(JSON.stringify(state, null, 2)).catch(() => {}); toast('Save JSON copied.'); };
if ($('importBtn')) $('importBtn').onclick = () => {
  const raw = prompt('Paste saved JSON:');
  if (!raw) return;
  try {
    const parsed = JSON.parse(raw), base = SaveStore.defaultState();
    state = { ...base, ...parsed, schemaVersion: 3, clock: { ...base.clock, ...(parsed.clock || {}) }, stats: { ...base.stats, ...(parsed.stats || {}) } };
    SaveStore.save(state); radarOpen = false; selectedPeerIds.clear();
    abortBattleToHangar(!state.bot ? 'picker' : !state.bot.callsignLocked ? 'callsign' : !state.clock.configured ? 'clock' : 'hangar', true);
    render(); toast('Save imported.');
  } catch { toast('Invalid JSON.'); }
};
if ($('resetBtn')) $('resetBtn').onclick = () => {
  if (!confirm('Factory reset all robot progress?')) return;
  state = SaveStore.defaultState(); SaveStore.save(state);
  radarOpen = false; selectedPeerIds.clear(); abortBattleToHangar('picker', true);
  render(); toast('Factory reset complete.');
};
}
