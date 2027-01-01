const SimulatedProximityProvider = {
  scan() {
    const handles = ['KAI', 'NYX', 'VEX', 'ROOK', 'NOVA', 'ZED', 'LYRA'];
    const count = 3 + Math.floor(Math.random() * 5);
    const pool = [...LAUNCH_ROSTER].sort(() => Math.random() - 0.5);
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

const FriendCodeProvider = {
  clean(code) {
    return String(code || '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 3);
  },
  lookup(code) {
    const handle = this.clean(code);
    if (handle.length !== 3) return null;
    const tpl = LAUNCH_ROSTER[Math.floor(Math.random() * LAUNCH_ROSTER.length)];
    return {
      id: `friend_${handle}_${Math.random().toString(36).slice(2, 6)}`,
      handle,
      robotId: tpl.id,
      level: 1 + Math.floor(Math.random() * 5),
      available: true,
      rsvp: 'FRIEND REQUEST'
    };
  }
};

const EphemeralChatLobby = {
  messages: [],
  async send(text, recipientId = null, matchId = null) {
    const clean = String(text || '').trim().slice(0, 160);
    if (!clean) return;
    if (CareDiceNetwork.enabled()) {
      if (!recipientId) throw new Error('Choose a chat recipient');
      const clientMessageId = crypto.randomUUID();
      await window.CareDiceSupabase.enqueueChat(
        clientMessageId,
        recipientId,
        matchId,
        clean
      );
    }
    this.messages.push({ by: 'YOU', text: clean, at: ClockProvider.nowEpochMs() });
  },
  async receive(matchId = null) {
    if (!CareDiceNetwork.enabled()) return;
    const ownUserId = window.CareDiceSupabase.currentUser()?.id;
    const queued = await window.CareDiceSupabase.fetchChat(50);
    const relevant = queued.filter(message =>
      matchId ? message.match_id === matchId : message.match_id == null
    );
    if (!relevant.length) return;

    for (const message of relevant) {
      const duplicate = this.messages.some(item =>
        item.clientMessageId === message.client_message_id
      );
      if (duplicate) continue;
      this.messages.push({
        by: message.sender_id === ownUserId ? 'YOU' : 'FRIEND',
        text: String(message.body || '').slice(0, 1000),
        at: Date.parse(message.created_at || '') || ClockProvider.nowEpochMs(),
        clientMessageId: message.client_message_id
      });
    }

    await window.CareDiceSupabase.acknowledgeChat(
      relevant.map(message => message.message_id)
    );
  },
  clear() { this.messages = []; }
};

const CareDiceNetwork = {
  enabled() {
    return Boolean(window.CareDiceSupabase?.currentUser());
  },

  battleProfile(bot) {
    return {
      level: Number(bot.level || 1),
      hp: Math.max(1, Math.min(GameRules.maxHpForLevel(bot.level || 1), Number(bot.hp || 1))),
      atk_pen: Math.max(0, Math.min(4, Number(bot.atkPenalty || 0))),
      def_pen: Math.max(0, Math.min(4, Number(bot.defPenalty || 0))),
      grid: Array.isArray(bot.grid) ? bot.grid : GameRules.createGrid(),
      used_tiles: Array.isArray(bot.disabledTiles) ? [...bot.disabledTiles] : []
    };
  },

  async signUp(email, password, captchaToken) {
    if (!window.CareDiceSupabase) throw new Error('Development Supabase is unavailable');
    return window.CareDiceSupabase.signUp(email, password, captchaToken);
  },

  async signIn(email, password, captchaToken) {
    if (!window.CareDiceSupabase) throw new Error('Development Supabase is unavailable');
    return window.CareDiceSupabase.signIn(email, password, captchaToken);
  },

  async signOut() {
    if (!window.CareDiceSupabase) return;
    await window.CareDiceSupabase.signOut();
  },

  async signInWithOAuth(provider) {
    if (!window.CareDiceSupabase) throw new Error('Development Supabase is unavailable');
    return window.CareDiceSupabase.signInWithOAuth(provider);
  },

  async resetPassword(email) {
    if (!window.CareDiceSupabase) throw new Error('Development Supabase is unavailable');
    return window.CareDiceSupabase.resetPassword(email);
  },

  async updatePassword(password) {
    if (!window.CareDiceSupabase) throw new Error('Sign in before changing password');
    return window.CareDiceSupabase.updatePassword(password);
  },

  async reserveHandle(handle) {
    if (!window.CareDiceSupabase) throw new Error('Development Supabase is unavailable');
    return window.CareDiceSupabase.reserveHandle(handle);
  },

  async listFriends() {
    if (!window.CareDiceSupabase) return [];
    return window.CareDiceSupabase.listFriends();
  },

  async requestFriend(handle) {
    if (!window.CareDiceSupabase) throw new Error('Sign in before adding friends');
    return window.CareDiceSupabase.requestFriend(handle);
  },

  async createInvite(friendUserId, bot) {
    if (!window.CareDiceSupabase) throw new Error('Sign in before inviting friends');
    return window.CareDiceSupabase.createInvite(friendUserId, this.battleProfile(bot));
  },

  async getSnapshot(matchId) {
    return window.CareDiceSupabase.getSnapshot(matchId);
  },

  async listMyMatches() {
    if (!window.CareDiceSupabase) return [];
    return window.CareDiceSupabase.listMyMatches();
  },

  async respondToInvite(matchId, accept, bot) {
    if (!window.CareDiceSupabase) throw new Error('Sign in before responding to invites');
    return window.CareDiceSupabase.respondToInvite(
      matchId,
      accept,
      accept ? this.battleProfile(bot) : null
    );
  },

  async submitAttack(matchId, turnVersion) {
    const actionId = crypto.randomUUID();
    return window.CareDiceSupabase.submitAttack(matchId, turnVersion, actionId);
  },

  async submitDefense(matchId, turnVersion) {
    const actionId = crypto.randomUUID();
    return window.CareDiceSupabase.submitDefense(matchId, turnVersion, actionId);
  },

  async submitCriticalRoll(matchId, turnVersion) {
    const actionId = crypto.randomUUID();
    return window.CareDiceSupabase.submitCriticalRoll(matchId, turnVersion, actionId);
  },

  async leaveMatch(matchId, turnVersion) {
    return window.CareDiceSupabase.leaveMatch(matchId, turnVersion);
  }
};
