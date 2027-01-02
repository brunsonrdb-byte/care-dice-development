(() => {
  'use strict';

  const config = window.CareDiceSupabaseConfig;
  if (!config?.enabled || !config.url || !config.publishableKey || !window.supabase) {
    window.CareDiceSupabase = null;
    return;
  }

  const client = window.supabase.createClient(config.url, config.publishableKey, {
    auth: {
      persistSession: true,
      autoRefreshToken: true,
      detectSessionInUrl: true
    }
  });

  let session = null;

  async function refreshSession() {
    const { data, error } = await client.auth.getSession();
    if (error) throw error;
    session = data.session;
    return session;
  }

  async function signUp(email, password, captchaToken) {
    const { data, error } = await client.auth.signUp({ email, password, options: { captchaToken } });
    if (error) throw error;
    session = data.session;
    return data;
  }

  async function signIn(email, password, captchaToken) {
    const { data, error } = await client.auth.signInWithPassword({
      email, password, options: { captchaToken }
    });
    if (error) throw error;
    session = data.session;
    return data;
  }

  async function signInAnonymously(captchaToken) {
    const { data, error } = await client.auth.signInAnonymously({ options: { captchaToken } });
    if (error) throw error;
    if (!data.session?.user) throw new Error('Guest session was not created');
    session = data.session;
    return data.session;
  }

  async function signOut() {
    const { error } = await client.auth.signOut();
    if (error) throw error;
    session = null;
  }

  async function signInWithOAuth(provider) {
    const redirectTo = `${window.location.origin}${window.location.pathname}`;
    const { data, error } = await client.auth.signInWithOAuth({
      provider,
      options: { redirectTo }
    });
    if (error) throw error;
    return data;
  }

  async function resetPassword(email) {
    const redirectTo = `${window.location.origin}${window.location.pathname}`;
    const { data, error } = await client.auth.resetPasswordForEmail(email, {
      redirectTo
    });
    if (error) throw error;
    return data;
  }

  async function updatePassword(password) {
    const { data, error } = await client.auth.updateUser({ password });
    if (error) throw error;
    await refreshSession();
    return data;
  }

  async function rpc(name, args = {}) {
    await refreshSession();
    if (!session) throw new Error('Sign in required');
    const { data, error } = await client.rpc(name, args);
    if (error) throw error;
    return data;
  }

  function currentUser() {
    return session?.user || null;
  }

  const api = Object.freeze({
    client,
    refreshSession,
    signUp,
    signIn,
    signInAnonymously,
    signOut,
    signInWithOAuth,
    resetPassword,
    updatePassword,
    rpc,
    currentUser,
    reserveHandle(handle) {
      return rpc('reserve_handle', { p_handle: handle });
    },
    myHandle() {
      return rpc('my_handle');
    },
    releaseOwnHandle() {
      return rpc('release_own_handle');
    },
    requestFriend(handle) {
      return rpc('request_friend_by_handle', { p_handle: handle });
    },
    listPlayers() {
      return rpc('list_players');
    },
    listFriends() {
      return rpc('list_friend_handles');
    },
    listFriendRequests() {
      return rpc('list_friend_requests');
    },
    respondFriend(requestId, accept) {
      return rpc('respond_to_friend_request', { p_request_id: requestId, p_accept: accept });
    },
    listFriendLooks() {
      return rpc('list_friend_looks');
    },
    setOwnLook(templateId, habitatId) {
      return rpc('set_own_look', { p_template_id: templateId, p_habitat_id: habitatId });
    },
    setOwnDiceSkin(skin) {
      return rpc('set_own_dice_skin', { p_skin: skin });
    },
    acknowledgeMatch(matchId) {
      return rpc('acknowledge_match_result', { p_match_id: matchId });
    },
    createInvite(friendUserId, battleProfile) {
      return rpc('create_1v1_invite', {
        p_friend_user_id: friendUserId,
        p_battle_profile: battleProfile
      });
    },
    cancelInvite(matchId) {
      return rpc('cancel_1v1_invite', { p_match_id: matchId });
    },
    respondToInvite(matchId, accept, battleProfile = null) {
      return rpc('respond_to_match_invite', {
        p_match_id: matchId,
        p_accept: accept,
        p_battle_profile: battleProfile
      });
    },
    listMyMatches() {
      return rpc('list_my_1v1_matches');
    },
    getSnapshot(matchId) {
      return rpc('get_match_snapshot', { p_match_id: matchId });
    },
    submitAttack(matchId, turnVersion, actionId) {
      return rpc('submit_attack', {
        p_match_id: matchId,
        p_expected_turn_version: turnVersion,
        p_action_id: actionId
      });
    },
    submitDefense(matchId, turnVersion, actionId) {
      return rpc('submit_defense', {
        p_match_id: matchId,
        p_expected_turn_version: turnVersion,
        p_action_id: actionId
      });
    },
    confirmExchange(matchId, turnVersion) {
      return rpc('confirm_exchange', {
        p_match_id: matchId,
        p_expected_turn_version: turnVersion
      });
    },
    leaveMatch(matchId, turnVersion) {
      return rpc('leave_1v1', {
        p_match_id: matchId,
        p_expected_turn_version: turnVersion
      });
    },
    enqueueChat(clientMessageId, recipientId, matchId, body) {
      return rpc('enqueue_chat', {
        p_client_message_id: clientMessageId,
        p_recipient_id: recipientId,
        p_match_id: matchId,
        p_body: body
      });
    },
    fetchChat(limit = 50) {
      return rpc('fetch_chat', { p_limit: limit });
    },
    acknowledgeChat(messageIds) {
      return rpc('acknowledge_chat', { p_message_ids: messageIds });
    }
  });

  window.CareDiceSupabase = api;
  client.auth.onAuthStateChange((_event, nextSession) => {
    session = nextSession;
  });
})();
