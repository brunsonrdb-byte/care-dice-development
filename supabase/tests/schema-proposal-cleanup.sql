-- Run only in a disposable Supabase database.
-- Rolls back all fixture and cleanup changes.
begin;

do $$
declare
  v_sender uuid := gen_random_uuid();
  v_recipient uuid := gen_random_uuid();
  v_match uuid := gen_random_uuid();
  v_expired_chat uuid;
  v_live_chat uuid;
  v_deleted integer;
begin
  insert into auth.users (
    id, aud, role, email, encrypted_password, email_confirmed_at,
    raw_app_meta_data, raw_user_meta_data, created_at, updated_at
  )
  values
    (v_sender, 'authenticated', 'authenticated', v_sender || '@cleanup.test', '',
     now(), '{"provider":"email","providers":["email"]}'::jsonb, '{}'::jsonb, now(), now()),
    (v_recipient, 'authenticated', 'authenticated', v_recipient || '@cleanup.test', '',
     now(), '{"provider":"email","providers":["email"]}'::jsonb, '{}'::jsonb, now(), now());

  insert into public.active_handles (user_id, handle)
  values
    (v_sender, 'C' || upper(substr(replace(v_sender::text, '-', ''), 1, 2))),
    (v_recipient, 'D' || upper(substr(replace(v_recipient::text, '-', ''), 1, 2)));
  insert into public.friendships (user_a, user_b)
  values (least(v_sender, v_recipient), greatest(v_sender, v_recipient));

  insert into public.chat_queue (
    sender_id, sender_message_id, recipient_id, match_id, body,
    created_at, expires_at
  )
  values
    (v_sender, gen_random_uuid(), v_recipient, null,
     'Expired chat', now() - interval '8 days',
     now() - interval '7 days')
  returning id into v_expired_chat;

  insert into public.chat_queue (
    sender_id, sender_message_id, recipient_id, match_id, body, expires_at
  )
  values
    (v_sender, gen_random_uuid(), v_recipient, null,
     'Live chat', now() + interval '1 hour')
  returning id into v_live_chat;

  v_deleted := public.purge_expired_chat();
  if v_deleted <> 1
     or exists (select 1 from public.chat_queue where id = v_expired_chat)
     or not exists (select 1 from public.chat_queue where id = v_live_chat) then
    raise exception 'Expired chat cleanup did not preserve live chat';
  end if;

  insert into public.matches (
    id, mode, created_by_user_id, invited_user_id, status,
    current_turn_user_id, turn_version, battle_state, completed_at
  )
  values (
    v_match, 'one_v_one', v_sender, v_recipient, 'completed',
    v_sender, 1, jsonb_build_object('phase', 'completed'),
    now() - interval '31 days'
  );

  v_deleted := public.purge_terminal_matches();
  if v_deleted <> 1
     or exists (select 1 from public.matches where id = v_match) then
    raise exception 'Terminal match cleanup did not delete expired match';
  end if;
end;
$$;

rollback;
