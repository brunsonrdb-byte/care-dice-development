-- Run only against a disposable local Supabase database after applying
-- schema-proposal.sql. The transaction makes this smoke check non-persistent.
begin;

do $$
declare
  v_grid jsonb;
  v_profile jsonb;
  v_protected_tables integer;
begin
  v_grid := jsonb_build_array('A', 'A', 'A', 'A', 'D', 'D', 'D', 'D', 'H')
    || to_jsonb(array_fill(''::text, array[27]));
  v_profile := jsonb_build_object(
    'level', 1,
    'hp', 30,
    'atk_pen', 0,
    'def_pen', 0,
    'grid', v_grid,
    'used_tiles', '[]'::jsonb
  );

  if not public.is_valid_battle_profile(v_profile) then
    raise exception 'A valid level-one battle profile was rejected';
  end if;
  if public.is_valid_battle_profile(
    jsonb_set(v_profile, '{hp}', '31'::jsonb, true)
  ) then
    raise exception 'An over-limit HP value was accepted';
  end if;
  if public.is_valid_battle_profile(
    jsonb_set(v_profile, '{used_tiles}', '[3,3]'::jsonb, true)
  ) then
    raise exception 'Duplicate used critical-grid tiles were accepted';
  end if;

  select count(*) into v_protected_tables
  from pg_class as relation
  where relation.relnamespace = 'public'::regnamespace
    and relation.relname::text = any(array[
      'active_handles',
      'friend_requests',
      'friendships',
      'matches',
      'match_participants',
      'match_actions',
      'friend_code_attempt_limits',
      'chat_send_limits',
      'chat_queue'
    ])
    and relation.relrowsecurity;
  if v_protected_tables <> 9 then
    raise exception 'Expected RLS on all 9 multiplayer tables; found %',
      v_protected_tables;
  end if;

  if has_table_privilege('authenticated', 'public.active_handles', 'SELECT')
     or has_table_privilege('authenticated', 'public.chat_queue', 'SELECT')
     or has_table_privilege('authenticated', 'public.matches', 'INSERT')
     or has_table_privilege('authenticated', 'public.match_participants', 'SELECT')
     or has_column_privilege(
       'authenticated', 'public.match_participants', 'battle_profile', 'SELECT'
     )
     or has_table_privilege('anon', 'public.friend_requests', 'SELECT') then
    raise exception 'A direct client table grant bypasses the RPC boundary';
  end if;
  if not has_table_privilege('authenticated', 'public.matches', 'SELECT')
     or not has_function_privilege(
       'authenticated', 'public.submit_attack(uuid,bigint,uuid)', 'EXECUTE'
     )
     or not has_function_privilege(
       'authenticated', 'public.submit_critical_roll(uuid,bigint,uuid)', 'EXECUTE'
     )
     or has_function_privilege(
       'anon', 'public.submit_attack(uuid,bigint,uuid)', 'EXECUTE'
     )
     or has_function_privilege(
       'anon', 'public.submit_critical_roll(uuid,bigint,uuid)', 'EXECUTE'
     )
     or not has_function_privilege(
       'authenticated', 'public.get_match_snapshot(uuid)', 'EXECUTE'
     )
     or has_function_privilege(
       'authenticated', 'public.purge_expired_chat()', 'EXECUTE'
     ) then
    raise exception 'Authenticated or service-only grants are incorrect';
  end if;
end;
$$;

rollback;
