-- Run only against a disposable Supabase development database.
-- Rolls back all test rows and verifies general and match chat delivery.
begin;

do $$
declare
  v_sender uuid := gen_random_uuid();
  v_recipient uuid := gen_random_uuid();
  v_match uuid := gen_random_uuid();
  v_client_message uuid := gen_random_uuid();
  v_sent jsonb;
  v_messages jsonb[];
  v_queued_count integer;
  v_deleted integer;
  v_tiles text[] := array_fill(''::text, array[36]);
  v_grid jsonb;
  v_sender_handle text;
  v_recipient_handle text;
begin
  v_tiles[1] := 'A';
  v_tiles[2] := 'A';
  v_tiles[3] := 'A';
  v_tiles[4] := 'A';
  v_tiles[5] := 'D';
  v_tiles[6] := 'D';
  v_tiles[7] := 'D';
  v_tiles[8] := 'D';
  v_tiles[9] := 'H';
  v_grid := to_jsonb(v_tiles);
  v_sender_handle := 'C' || upper(substr(replace(v_sender::text, '-', ''), 1, 2));
  v_recipient_handle := 'D' || upper(substr(replace(v_recipient::text, '-', ''), 1, 2));

  insert into auth.users (
    id, aud, role, email, encrypted_password, email_confirmed_at,
    raw_app_meta_data, raw_user_meta_data, created_at, updated_at
  )
  values
    (v_sender, 'authenticated', 'authenticated', v_sender || '@chat-test.test', '',
     now(), '{"provider":"email","providers":["email"]}'::jsonb, '{}'::jsonb, now(), now()),
    (v_recipient, 'authenticated', 'authenticated', v_recipient || '@chat-test.test', '',
     now(), '{"provider":"email","providers":["email"]}'::jsonb, '{}'::jsonb, now(), now());

  insert into public.active_handles (user_id, handle)
  values (v_sender, v_sender_handle),
         (v_recipient, v_recipient_handle);
  insert into public.friendships (user_a, user_b)
  values (least(v_sender, v_recipient), greatest(v_sender, v_recipient));

  perform set_config('request.jwt.claim.sub', v_sender::text, true);
  v_sent := public.enqueue_chat(
    v_client_message,
    v_recipient,
    null,
    'Temporary general chat'
  );
  if v_sent->>'status' <> 'queued' then
    raise exception 'General chat was not queued';
  end if;

  perform set_config('request.jwt.claim.sub', v_recipient::text, true);
  select count(*) into v_queued_count
  from public.fetch_chat(50)
  where sender_id = v_sender
    and body = 'Temporary general chat'
    and match_id is null;
  if v_queued_count <> 1 then
    raise exception 'General chat was not delivered to the recipient';
  end if;

  v_deleted := public.acknowledge_chat(
    array(
      select message_id
      from public.fetch_chat(50)
      where sender_id = v_sender
        and body = 'Temporary general chat'
    )
  );
  if v_deleted <> 1 then
    raise exception 'General chat acknowledgement did not delete the queued row';
  end if;

  insert into public.matches (
    id, mode, created_by_user_id, invited_user_id, status,
    current_turn_user_id, turn_version, battle_state
  )
  values (
    v_match, 'one_v_one', v_sender, v_recipient, 'active',
    v_sender, 0, jsonb_build_object('phase', 'await_attack')
  );
  insert into public.match_participants (
    match_id, user_id, handle_at_match_start, battle_profile, seat, status
  )
  values
    (v_match, v_sender, v_sender_handle,
     jsonb_build_object(
       'level', 1, 'hp', 30, 'atk_pen', 0, 'def_pen', 0,
       'grid', v_grid, 'used_tiles', '[]'::jsonb
     ), 1, 'active'),
    (v_match, v_recipient, v_recipient_handle,
     jsonb_build_object(
       'level', 1, 'hp', 30, 'atk_pen', 0, 'def_pen', 0,
       'grid', v_grid, 'used_tiles', '[]'::jsonb
     ), 2, 'active');

  perform set_config('request.jwt.claim.sub', v_sender::text, true);
  v_sent := public.enqueue_chat(
    gen_random_uuid(), v_recipient, v_match, 'Temporary battle chat'
  );
  if v_sent->>'status' <> 'queued' then
    raise exception 'Battle chat was not queued';
  end if;

  perform set_config('request.jwt.claim.sub', v_recipient::text, true);
  select count(*) into v_queued_count
  from public.fetch_chat(50)
  where sender_id = v_sender
    and body = 'Temporary battle chat'
    and match_id = v_match;
  if v_queued_count <> 1 then
    raise exception 'Battle chat was not delivered to the match participant';
  end if;
end;
$$;

rollback;
