-- Roll-vs-roll battles: d20 each, higher roll deals the difference, and each side
-- confirms the other's roll before the fight moves on. Adds shared dice skins.

alter table public.active_handles
  add column if not exists dice_skin text check (dice_skin ~ '^[a-z]{1,20}$');

create or replace function public.set_own_dice_skin(p_skin text)
returns void
language plpgsql
security definer
set search_path = pg_catalog, public
as $$
begin
  if auth.uid() is null then
    raise exception 'Authentication required' using errcode = '28000';
  end if;
  update public.active_handles set dice_skin = p_skin where user_id = auth.uid();
end;
$$;
revoke all on function public.set_own_dice_skin(text) from public, anon;
grant execute on function public.set_own_dice_skin(text) to authenticated;

create or replace function public.get_match_snapshot(p_match_id uuid)
returns jsonb
language plpgsql
stable
security definer
set search_path = pg_catalog, public
as $$
declare
  v_user_id uuid := auth.uid();
  v_match public.matches%rowtype;
  v_participants jsonb;
begin
  if v_user_id is null then
    raise exception 'Authentication required' using errcode = '28000';
  end if;

  select * into v_match
  from public.matches
  where id = p_match_id
    and public.can_read_match(id);
  if not found then
    raise exception 'Match unavailable' using errcode = '42501';
  end if;

  select coalesce(
    jsonb_agg(
      jsonb_build_object(
        'user_id', participant.user_id,
        'handle', participant.handle_at_match_start,
        'seat', participant.seat,
        'status', participant.status,
        'template_id', profile.template_id,
        'dice_skin', profile.dice_skin
      )
      ||
      case
        when participant.user_id = v_user_id
          and participant.battle_profile is not null then
          jsonb_build_object('battle_profile', participant.battle_profile)
        when v_match.status = 'active'
          and participant.battle_profile is not null then
          jsonb_build_object(
            'level', (participant.battle_profile->>'level')::integer,
            'hp', (participant.battle_profile->>'hp')::integer,
            'max_hp', 30 + ((participant.battle_profile->>'level')::integer - 1) * 8
          )
        else '{}'::jsonb
      end
      order by participant.seat
    ),
    '[]'::jsonb
  )
  into v_participants
  from public.match_participants as participant
  left join public.active_handles as profile on profile.user_id = participant.user_id
  where participant.match_id = p_match_id;

  return jsonb_build_object(
    'match_id', v_match.id,
    'mode', v_match.mode,
    'status', v_match.status,
    'current_turn_user_id', v_match.current_turn_user_id,
    'turn_version', v_match.turn_version,
    'battle_state', v_match.battle_state,
    'result', v_match.result,
    'participants', v_participants
  );
end;
$$;

create or replace function public.submit_attack(p_match_id uuid, p_expected_turn_version bigint, p_action_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = pg_catalog, public
as $$
declare
  v_user_id uuid := auth.uid();
  v_match public.matches%rowtype;
  v_defender_id uuid;
  v_previous public.match_actions%rowtype;
  v_roll integer;
  v_next_version bigint;
  v_result jsonb;
begin
  if v_user_id is null then
    raise exception 'Authentication required' using errcode = '28000';
  end if;
  if p_expected_turn_version is null or p_action_id is null then
    raise exception 'Turn version and action ID are required' using errcode = '22023';
  end if;

  select * into v_match from public.matches where id = p_match_id for update;
  if not found then
    raise exception 'Match not found' using errcode = 'P0002';
  end if;

  select * into v_previous
  from public.match_actions
  where match_id = p_match_id and action_id = p_action_id;
  if found then
    if v_previous.actor_user_id <> v_user_id or v_previous.action_type <> 'attack' then
      raise exception 'Action ID already used' using errcode = '22023';
    end if;
    return v_previous.result;
  end if;

  if v_match.status <> 'active' or v_match.mode <> 'one_v_one' then
    raise exception 'Match is not an active 1v1' using errcode = '55000';
  end if;
  if v_match.turn_version <> p_expected_turn_version then
    raise exception 'Stale turn version' using errcode = '40001';
  end if;
  if v_match.current_turn_user_id is distinct from v_user_id
     or v_match.battle_state->>'phase' is distinct from 'await_attack' then
    raise exception 'It is not your attack turn' using errcode = '42501';
  end if;

  select user_id into v_defender_id
  from public.match_participants
  where match_id = p_match_id and user_id <> v_user_id and status = 'active';
  if v_defender_id is null or not exists (
    select 1 from public.match_participants
    where match_id = p_match_id and user_id = v_user_id and status = 'active'
  ) then
    raise exception 'Match participants are unavailable' using errcode = '55000';
  end if;

  v_roll := floor(random() * 20)::integer + 1;
  v_next_version := v_match.turn_version + 1;
  v_result := jsonb_build_object(
    'status', 'awaiting_defense',
    'attacker_user_id', v_user_id,
    'defender_user_id', v_defender_id,
    'attack', v_roll,
    'turn_version', v_next_version
  );

  update public.matches
  set current_turn_user_id = v_defender_id,
      turn_version = v_next_version,
      battle_state = jsonb_build_object(
        'phase', 'await_defense',
        'pending_attack', v_roll,
        'pending_attacker_user_id', v_user_id,
        'attack_seen', false,
        'last_exchange', v_match.battle_state->'last_exchange'
      ),
      updated_at = now()
  where id = p_match_id;

  insert into public.match_actions (
    match_id, action_id, actor_user_id, action_type, expected_turn_version, result
  ) values (
    p_match_id, p_action_id, v_user_id, 'attack', p_expected_turn_version, v_result
  );
  delete from public.match_actions
  where match_id = p_match_id and expected_turn_version < p_expected_turn_version - 19;
  return v_result;
end;
$$;

create or replace function public.submit_defense(p_match_id uuid, p_expected_turn_version bigint, p_action_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = pg_catalog, public
as $$
declare
  v_user_id uuid := auth.uid();
  v_match public.matches%rowtype;
  v_previous public.match_actions%rowtype;
  v_attacker_id uuid;
  v_attacker_hp integer;
  v_defender_hp integer;
  v_attack integer;
  v_roll integer;
  v_loser_id uuid;
  v_loser_hp integer;
  v_damage integer := 0;
  v_hard boolean := false;
  v_before jsonb;
  v_next_version bigint;
  v_exchange jsonb;
begin
  if v_user_id is null then
    raise exception 'Authentication required' using errcode = '28000';
  end if;
  if p_expected_turn_version is null or p_action_id is null then
    raise exception 'Turn version and action ID are required' using errcode = '22023';
  end if;

  select * into v_match from public.matches where id = p_match_id for update;
  if not found then
    raise exception 'Match not found' using errcode = 'P0002';
  end if;

  select * into v_previous
  from public.match_actions
  where match_id = p_match_id and action_id = p_action_id;
  if found then
    if v_previous.actor_user_id <> v_user_id or v_previous.action_type <> 'defend' then
      raise exception 'Action ID already used' using errcode = '22023';
    end if;
    return v_previous.result;
  end if;

  if v_match.status <> 'active' or v_match.mode <> 'one_v_one' then
    raise exception 'Match is not an active 1v1' using errcode = '55000';
  end if;
  if v_match.turn_version <> p_expected_turn_version then
    raise exception 'Stale turn version' using errcode = '40001';
  end if;
  if v_match.current_turn_user_id is distinct from v_user_id
     or v_match.battle_state->>'phase' is distinct from 'await_defense' then
    raise exception 'It is not your defense turn' using errcode = '42501';
  end if;
  if not coalesce((v_match.battle_state->>'attack_seen')::boolean, false) then
    raise exception 'Confirm the attack roll first' using errcode = '55000';
  end if;

  v_attacker_id := (v_match.battle_state->>'pending_attacker_user_id')::uuid;
  v_attack := (v_match.battle_state->>'pending_attack')::integer;
  select (battle_profile->>'hp')::integer into v_defender_hp
  from public.match_participants
  where match_id = p_match_id and user_id = v_user_id and status = 'active';
  select (battle_profile->>'hp')::integer into v_attacker_hp
  from public.match_participants
  where match_id = p_match_id and user_id = v_attacker_id and status = 'active';
  if v_defender_hp is null or v_attacker_hp is null then
    raise exception 'Pending exchange is invalid' using errcode = '55000';
  end if;

  v_roll := floor(random() * 20)::integer + 1;
  v_before := jsonb_build_object(v_attacker_id::text, v_attacker_hp, v_user_id::text, v_defender_hp);

  if v_attack <> v_roll then
    v_loser_id := case when v_attack > v_roll then v_user_id else v_attacker_id end;
    v_loser_hp := case when v_attack > v_roll then v_defender_hp else v_attacker_hp end;
    v_hard := random() < 0.01;
    v_damage := case when v_hard then v_loser_hp else least(v_loser_hp, abs(v_attack - v_roll)) end;
  end if;

  v_next_version := v_match.turn_version + 1;
  v_exchange := jsonb_build_object(
    'attacker_user_id', v_attacker_id,
    'defender_user_id', v_user_id,
    'attack', v_attack,
    'defense', v_roll,
    'damage', v_damage,
    'loser_user_id', v_loser_id,
    'hard', v_hard,
    'hp_before', v_before,
    'hp', case
      when v_loser_id is null then v_before
      else jsonb_set(v_before, array[v_loser_id::text], to_jsonb(v_loser_hp - v_damage))
    end,
    'turn_version', v_next_version
  );

  if v_loser_id is not null then
    update public.match_participants
    set battle_profile = jsonb_set(battle_profile, '{hp}', to_jsonb(greatest(1, v_loser_hp - v_damage)))
    where match_id = p_match_id and user_id = v_loser_id;
  end if;

  update public.matches
  set current_turn_user_id = v_attacker_id,
      turn_version = v_next_version,
      battle_state = jsonb_build_object('phase', 'await_confirm', 'last_exchange', v_exchange),
      updated_at = now()
  where id = p_match_id;

  insert into public.match_actions (
    match_id, action_id, actor_user_id, action_type, expected_turn_version, result
  ) values (
    p_match_id, p_action_id, v_user_id, 'defend', p_expected_turn_version, v_exchange
  );
  delete from public.match_actions
  where match_id = p_match_id and expected_turn_version < p_expected_turn_version - 19;
  return v_exchange;
end;
$$;

-- The defender confirms the attack roll; the attacker confirms the defense roll.
create or replace function public.confirm_exchange(p_match_id uuid, p_expected_turn_version bigint)
returns jsonb
language plpgsql
security definer
set search_path = pg_catalog, public
as $$
declare
  v_user_id uuid := auth.uid();
  v_match public.matches%rowtype;
  v_last jsonb;
  v_loser_id uuid;
  v_winner_id uuid;
  v_result jsonb;
begin
  if v_user_id is null then
    raise exception 'Authentication required' using errcode = '28000';
  end if;

  select * into v_match from public.matches where id = p_match_id for update;
  if not found then
    raise exception 'Match not found' using errcode = 'P0002';
  end if;
  if v_match.status <> 'active' or v_match.mode <> 'one_v_one' then
    raise exception 'Match is not an active 1v1' using errcode = '55000';
  end if;
  if v_match.turn_version is distinct from p_expected_turn_version then
    raise exception 'Stale turn version' using errcode = '40001';
  end if;
  if v_match.current_turn_user_id is distinct from v_user_id then
    raise exception 'It is not your turn to confirm' using errcode = '42501';
  end if;

  if v_match.battle_state->>'phase' = 'await_defense'
     and not coalesce((v_match.battle_state->>'attack_seen')::boolean, false) then
    update public.matches
    set battle_state = jsonb_set(battle_state, '{attack_seen}', 'true'::jsonb),
        turn_version = turn_version + 1,
        updated_at = now()
    where id = p_match_id;
    return jsonb_build_object('status', 'awaiting_defense');
  end if;

  if v_match.battle_state->>'phase' is distinct from 'await_confirm' then
    raise exception 'Nothing to confirm' using errcode = '55000';
  end if;

  v_last := v_match.battle_state->'last_exchange';
  v_loser_id := (v_last->>'loser_user_id')::uuid;

  if v_loser_id is not null and (v_last->'hp'->>(v_loser_id::text))::integer <= 0 then
    v_winner_id := case
      when v_loser_id = (v_last->>'attacker_user_id')::uuid then (v_last->>'defender_user_id')::uuid
      else (v_last->>'attacker_user_id')::uuid
    end;
    v_result := jsonb_build_object(
      'status', 'completed',
      'reason', case when (v_last->>'hard')::boolean then 'hard_hit' else 'knockout' end,
      'winner_user_id', v_winner_id,
      'loser_user_id', v_loser_id,
      'winner_xp_reward', 55,
      'loser_ko_recovery_xp', 15,
      'last_exchange', v_last
    );
    update public.match_participants set status = 'finished' where match_id = p_match_id;
    update public.matches
    set status = 'completed',
        current_turn_user_id = v_winner_id,
        turn_version = turn_version + 1,
        battle_state = jsonb_build_object('phase', 'completed', 'last_exchange', v_last),
        result = v_result,
        completed_at = now(),
        updated_at = now()
    where id = p_match_id;
    return v_result;
  end if;

  update public.matches
  set current_turn_user_id = (v_last->>'defender_user_id')::uuid,
      turn_version = turn_version + 1,
      battle_state = jsonb_build_object('phase', 'await_attack', 'last_exchange', v_last),
      updated_at = now()
  where id = p_match_id;
  return jsonb_build_object('status', 'awaiting_attack');
end;
$$;
revoke all on function public.confirm_exchange(uuid, bigint) from public, anon;
grant execute on function public.confirm_exchange(uuid, bigint) to authenticated;

-- Matches left waiting on the retired critical grid carry on with the next attack.
update public.matches
set battle_state = jsonb_build_object('phase', 'await_attack'),
    turn_version = turn_version + 1,
    updated_at = now()
where status = 'active' and battle_state->>'phase' = 'await_critical_roll';
