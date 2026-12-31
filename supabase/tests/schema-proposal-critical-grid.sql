-- Run only against a disposable local Supabase database after applying
-- schema-proposal.sql. The transaction removes all test fixtures on rollback.
begin;

do $$
declare
  v_attacker_id uuid := gen_random_uuid();
  v_defender_id uuid := gen_random_uuid();
  v_stranger_id uuid := gen_random_uuid();
  v_match_id uuid := gen_random_uuid();
  v_critical_action_id uuid := gen_random_uuid();
  v_attacker_handle text;
  v_defender_handle text;
  v_tiles text[] := array_fill(''::text, array[36]);
  v_grid jsonb;
  v_profile jsonb;
  v_snapshot jsonb;
  v_opponent jsonb;
  v_result jsonb;
  v_retry jsonb;
  v_column integer;
  v_row integer;
  v_hazard_index integer;
  v_attack_tiles integer := 0;
  v_defense_tiles integer := 0;
  v_index integer;
begin
  v_attacker_handle := 'A' || upper(substr(replace(v_attacker_id::text, '-', ''), 1, 2));
  v_defender_handle := 'B' || upper(substr(replace(v_defender_id::text, '-', ''), 1, 2));

  insert into auth.users (
    id, aud, role, email, encrypted_password, email_confirmed_at,
    raw_app_meta_data, raw_user_meta_data, created_at, updated_at
  )
  values
    (
      v_attacker_id, 'authenticated', 'authenticated',
      v_attacker_id || '@schema-proposal.test', '', now(),
      '{"provider":"email","providers":["email"]}'::jsonb, '{}'::jsonb, now(), now()
    ),
    (
      v_defender_id, 'authenticated', 'authenticated',
      v_defender_id || '@schema-proposal.test', '', now(),
      '{"provider":"email","providers":["email"]}'::jsonb, '{}'::jsonb, now(), now()
    ),
    (
      v_stranger_id, 'authenticated', 'authenticated',
      v_stranger_id || '@schema-proposal.test', '', now(),
      '{"provider":"email","providers":["email"]}'::jsonb, '{}'::jsonb, now(), now()
    );

  insert into public.active_handles (user_id, handle)
  values (v_attacker_id, v_attacker_handle), (v_defender_id, v_defender_handle);

  perform setseed(0.237);
  v_column := floor(random() * 6)::integer + 1;
  v_row := floor(random() * 6)::integer + 1;
  v_hazard_index := (v_row - 1) * 6 + v_column;
  for v_index in 1..36 loop
    if v_index = v_hazard_index then
      v_tiles[v_index] := 'H';
    elsif v_attack_tiles < 4 then
      v_tiles[v_index] := 'A';
      v_attack_tiles := v_attack_tiles + 1;
    elsif v_defense_tiles < 4 then
      v_tiles[v_index] := 'D';
      v_defense_tiles := v_defense_tiles + 1;
    end if;
  end loop;

  v_grid := to_jsonb(v_tiles);
  v_profile := jsonb_build_object(
    'level', 1,
    'hp', 30,
    'atk_pen', 0,
    'def_pen', 0,
    'grid', v_grid,
    'used_tiles', '[]'::jsonb
  );

  insert into public.matches (
    id, mode, created_by_user_id, invited_user_id, status,
    current_turn_user_id, turn_version, battle_state
  )
  values (
    v_match_id, 'one_v_one', v_attacker_id, v_defender_id, 'active',
    v_defender_id, 1,
    jsonb_build_object(
      'phase', 'await_defense',
      'pending_attacker_user_id', v_attacker_id,
      'pending_attack', 8
    )
  );
  insert into public.match_participants (
    match_id, user_id, handle_at_match_start, battle_profile, seat, status
  )
  values
    (v_match_id, v_attacker_id, v_attacker_handle, v_profile, 1, 'active'),
    (v_match_id, v_defender_id, v_defender_handle, v_profile, 2, 'active');

  perform set_config('request.jwt.claim.sub', v_attacker_id::text, true);
  v_snapshot := public.get_match_snapshot(v_match_id);
  select item.value into v_opponent
  from jsonb_array_elements(v_snapshot->'participants') as item(value)
  where item.value->>'user_id' = v_defender_id::text;
  if v_opponent ? 'grid' or v_snapshot->>'critical_grid_user_id' is not null then
    raise exception 'Opponent grid was visible outside the critical-roll phase';
  end if;

  update public.matches
  set current_turn_user_id = v_defender_id,
      turn_version = 2,
      battle_state = jsonb_build_object(
        'phase', 'await_critical_roll',
        'pending_attacker_user_id', v_attacker_id,
        'critical_defender_user_id', v_defender_id,
        'pending_attack', 8,
        'pending_defense_roll', 1,
        'pending_defense', 1,
        'pending_damage', 7
      )
  where id = v_match_id;

  v_snapshot := public.get_match_snapshot(v_match_id);
  select item.value into v_opponent
  from jsonb_array_elements(v_snapshot->'participants') as item(value)
  where item.value->>'user_id' = v_defender_id::text;
  if v_snapshot->>'critical_grid_user_id' is distinct from v_defender_id::text
     or jsonb_array_length(v_opponent->'grid') <> 36
     or jsonb_array_length(v_opponent->'used_tiles') <> 0 then
    raise exception 'Opponent could not see the roller grid during its phase';
  end if;

  perform set_config('request.jwt.claim.sub', v_defender_id::text, true);
  v_snapshot := public.get_match_snapshot(v_match_id);
  select item.value into v_opponent
  from jsonb_array_elements(v_snapshot->'participants') as item(value)
  where item.value->>'user_id' = v_defender_id::text;
  if not (v_opponent->'battle_profile' ? 'grid') then
    raise exception 'The critical-grid roller could not see their own grid';
  end if;

  perform set_config('request.jwt.claim.sub', v_stranger_id::text, true);
  begin
    perform public.get_match_snapshot(v_match_id);
    raise exception 'Non-participant could read a match snapshot';
  exception
    when insufficient_privilege then null;
  end;

  perform set_config('request.jwt.claim.sub', v_attacker_id::text, true);
  begin
    perform public.submit_critical_roll(
      v_match_id, 2, gen_random_uuid()
    );
    raise exception 'Opponent was allowed to submit the defender critical roll';
  exception
    when insufficient_privilege then null;
  end;

  perform set_config('request.jwt.claim.sub', v_defender_id::text, true);
  perform setseed(0.237);
  v_result := public.submit_critical_roll(
    v_match_id, 2, v_critical_action_id
  );
  if v_result->>'reason' is distinct from 'critical_hazard'
     or v_result->>'critical_tile' is distinct from 'H'
     or exists (
       select 1 from public.active_handles
       where user_id = v_defender_id and handle = v_defender_handle
     ) then
    raise exception 'Critical H tile did not resolve and release the handle';
  end if;

  v_retry := public.submit_critical_roll(
    v_match_id, 2, v_critical_action_id
  );
  if v_retry <> v_result then
    raise exception 'Retrying a critical roll did not return its original result';
  end if;

  perform set_config('request.jwt.claim.sub', v_attacker_id::text, true);
  v_snapshot := public.get_match_snapshot(v_match_id);
  select item.value into v_opponent
  from jsonb_array_elements(v_snapshot->'participants') as item(value)
  where item.value->>'user_id' = v_defender_id::text;
  if v_snapshot->>'critical_grid_user_id' is not null
     or v_opponent ? 'grid' then
    raise exception 'Opponent grid remained visible after the critical phase';
  end if;
end;
$$;

rollback;
