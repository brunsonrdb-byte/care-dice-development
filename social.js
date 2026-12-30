const SimulatedProximityProvider = {
  scan() {
    const handles = ['KAI', 'NYX', 'VEX', 'ROOK', 'NOVA', 'ZED', 'LYRA'];
    const count = 3 + Math.floor(Math.random() * 5);
    const pool = [...ROBOTS].sort(() => Math.random() - 0.5);
    return Array.from({ length: count }, (_, i) => {
      const tpl = pool[i % pool.length];
      return {
        id: `peer_${i}_${Math.random().toString(36).slice(2, 6)}`,
        handle: handles[i % handles.length], robotId: tpl.id,
        level: 1 + Math.floor(Math.random() * 5), available: Math.random() > 0.18, rsvp: 'IDLE'
      };
    });
  },
  async invite() {
    await new Promise(r => setTimeout(r, 420 + Math.random() * 340));
    const roll = Math.random() * 100;
    if (roll < 72) return 'ACCEPTED';
    if (roll < 89) return 'DECLINED';
    return 'TIMEOUT';
  }
};

function togglePeerSelection(id) {
  if (selectedPeerIds.has(id)) selectedPeerIds.delete(id);
  else if (selectedPeerIds.size < 7) selectedPeerIds.add(id);
  else toast('Max 7 opponents (8 total).');
  render();
}
