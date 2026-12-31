-- PROPOSAL ONLY: do not apply to a Supabase project yet.
-- This includes the table/RLS design and proposed authenticated RPCs. It still
-- needs execution against a local Supabase/PostgreSQL instance, review of the
-- client contract, scheduled cleanup setup, and provider logging review.

create table public.active_handles (
  user_id uuid primary key references auth.users (id) on delete cascade,
  handle text not null unique
    check (handle ~ '^[A-Z0-9]{3}$'),
  claimed_at timestamptz not null default now()
);

create table public.friend_requests (
  id uuid primary key default gen_random_uuid(),
  requester_id uuid not null references auth.users (id) on delete cascade,
  recipient_id uuid not null references auth.users (id) on delete cascade,
  status text not null default 'pending'
    check (status in ('pending', 'accepted', 'declined')),
  created_at timestamptz not null default now(),
  responded_at timestamptz,
  check (requester_id <> recipient_id),
  check ((status = 'pending') = (responded_at is null))
);

create unique index friend_requests_one_pending_per_pair
  on public.friend_requests (
    least(requester_id, recipient_id),
    greatest(requester_id, recipient_id)
  )
  where status = 'pending';

create table public.friendships (
  user_a uuid not null references auth.users (id) on delete cascade,
  user_b uuid not null references auth.users (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_a, user_b),
  check (user_a < user_b)
);

create table public.matches (
  id uuid primary key default gen_random_uuid(),
  mode text not null check (mode in ('one_v_one', 'group')),
  created_by_user_id uuid references auth.users (id) on delete cascade,
  invited_user_id uuid references auth.users (id) on delete cascade,
  status text not null default 'pending_invite'
    check (status in ('pending_invite', 'active', 'completed', 'abandoned')),
  current_turn_user_id uuid references auth.users (id) on delete set null,
  turn_version bigint not null default 0 check (turn_version >= 0),
  battle_state jsonb not null default '{}'::jsonb
    check (jsonb_typeof(battle_state) = 'object'),
  result jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  completed_at timestamptz,
  check (
    mode <> 'one_v_one'
    or (
      created_by_user_id is not null
      and invited_user_id is not null
      and created_by_user_id <> invited_user_id
    )
  )
);

create unique index matches_one_pending_invite_per_pair
  on public.matches (
    least(created_by_user_id, invited_user_id),
    greatest(created_by_user_id, invited_user_id)
  )
  where mode = 'one_v_one' and status = 'pending_invite';

comment on column public.matches.battle_state is
  'Battle phase and pending exchange only; never store the full local creature save or chat text here.';

create or replace function public.is_valid_battle_profile(p_profile jsonb)
returns boolean
language plpgsql
immutable
set search_path = pg_catalog, public
as $$
declare
  v_level integer;
  v_hp integer;
  v_atk_pen integer;
  v_def_pen integer;
  v_cell jsonb;
  v_cell_text text;
  v_grid_count integer := 0;
  v_attack_tiles integer := 0;
  v_defense_tiles integer := 0;
  v_hazard_tiles integer := 0;
  v_tile jsonb;
  v_tile_text text;
  v_index integer;
  v_seen_tiles integer[] := array[]::integer[];
begin
  if p_profile is null or jsonb_typeof(p_profile) <> 'object' then
    return false;
  end if;
  if not (p_profile ?& array['level', 'hp', 'atk_pen', 'def_pen', 'grid', 'used_tiles']) then
    return false;
  end if;
  if p_profile - array['level', 'hp', 'atk_pen', 'def_pen', 'grid', 'used_tiles'] <> '{}'::jsonb then
    return false;
  end if;

  if jsonb_typeof(p_profile->'level') <> 'number'
     or jsonb_typeof(p_profile->'hp') <> 'number'
     or jsonb_typeof(p_profile->'atk_pen') <> 'number'
     or jsonb_typeof(p_profile->'def_pen') <> 'number' then
    return false;
  end if;

  v_tile_text := p_profile->>'level';
  if v_tile_text !~ '^[0-9]{1,2}$' then return false; end if;
  v_level := v_tile_text::integer;
  v_tile_text := p_profile->>'hp';
  if v_tile_text !~ '^[0-9]{1,3}$' then return false; end if;
  v_hp := v_tile_text::integer;
  v_tile_text := p_profile->>'atk_pen';
  if v_tile_text !~ '^[0-9]{1,2}$' then return false; end if;
  v_atk_pen := v_tile_text::integer;
  v_tile_text := p_profile->>'def_pen';
  if v_tile_text !~ '^[0-9]{1,2}$' then return false; end if;
  v_def_pen := v_tile_text::integer;

  if v_level < 1 or v_level > 10
     or v_hp < 1 or v_hp > 30 + (v_level - 1) * 8
     or v_atk_pen < 0 or v_atk_pen > 4
     or v_def_pen < 0 or v_def_pen > 4 then
    return false;
  end if;

  if jsonb_typeof(p_profile->'grid') <> 'array'
     or jsonb_typeof(p_profile->'used_tiles') <> 'array' then
    return false;
  end if;
  if jsonb_array_length(p_profile->'grid') <> 36 then
    return false;
  end if;

  for v_cell in select value from jsonb_array_elements(p_profile->'grid') as cell(value)
  loop
    if jsonb_typeof(v_cell) <> 'string' then return false; end if;
    v_cell_text := v_cell #>> '{}';
    if v_cell_text not in ('', 'A', 'D', 'H') then return false; end if;
    v_grid_count := v_grid_count + 1;
    if v_cell_text = 'A' then v_attack_tiles := v_attack_tiles + 1; end if;
    if v_cell_text = 'D' then v_defense_tiles := v_defense_tiles + 1; end if;
    if v_cell_text = 'H' then v_hazard_tiles := v_hazard_tiles + 1; end if;
  end loop;

  if v_grid_count <> 36 or v_attack_tiles <> 4
     or v_defense_tiles <> 4 or v_hazard_tiles <> 1 then
    return false;
  end if;

  for v_tile in select value from jsonb_array_elements(p_profile->'used_tiles') as tile(value)
  loop
    if jsonb_typeof(v_tile) <> 'number' then return false; end if;
    v_tile_text := v_tile #>> '{}';
    if v_tile_text !~ '^[0-9]{1,2}$' then return false; end if;
    v_index := v_tile_text::integer;
    if v_index < 0 or v_index > 35 or v_index = any(v_seen_tiles) then
      return false;
    end if;
    v_seen_tiles := array_append(v_seen_tiles, v_index);
  end loop;

  return true;
end;
$$;

create table public.match_participants (
  match_id uuid not null references public.matches (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  handle_at_match_start text not null
    check (handle_at_match_start ~ '^[A-Z0-9]{3}$'),
  battle_profile jsonb check (
    battle_profile is null or public.is_valid_battle_profile(battle_profile)
  ),
  seat smallint not null check (seat between 1 and 8),
  status text not null default 'invited'
    check (status in ('invited', 'active', 'left', 'finished', 'dead')),
  joined_at timestamptz not null default now(),
  result_acknowledged_at timestamptz,
  check (status <> 'active' or battle_profile is not null),
  primary key (match_id, user_id),
  unique (match_id, seat)
);

comment on column public.match_participants.battle_profile is
  'Battle-only fields; bounds are checked, but local progression cannot be verified while saves remain on-device.';

create unique index match_participants_one_active_match_per_user
  on public.match_participants (user_id)
  where status = 'active';

create index matches_terminal_cleanup
  on public.matches (completed_at)
  where status in ('completed', 'abandoned');

create table public.match_actions (
  match_id uuid not null references public.matches (id) on delete cascade,
  action_id uuid not null,
  actor_user_id uuid not null references auth.users (id) on delete cascade,
  action_type text not null
    check (action_type in ('attack', 'defend', 'critical_roll')),
  expected_turn_version bigint not null check (expected_turn_version >= 0),
  result jsonb not null check (jsonb_typeof(result) = 'object'),
  created_at timestamptz not null default now(),
  primary key (match_id, action_id),
  unique (match_id, expected_turn_version)
);

create table public.friend_code_attempt_limits (
  user_id uuid primary key references auth.users (id) on delete cascade,
  window_started_at timestamptz not null default now(),
  attempts integer not null default 0 check (attempts >= 0)
);

create table public.chat_send_limits (
  user_id uuid primary key references auth.users (id) on delete cascade,
  window_started_at timestamptz not null default now(),
  attempts integer not null default 0 check (attempts >= 0)
);

create table public.chat_queue (
  id uuid primary key default gen_random_uuid(),
  sender_id uuid not null references auth.users (id) on delete cascade,
  sender_message_id uuid not null,
  recipient_id uuid not null references auth.users (id) on delete cascade,
  match_id uuid references public.matches (id) on delete cascade,
  body text not null check (char_length(btrim(body)) between 1 and 1000),
  created_at timestamptz not null default now(),
  expires_at timestamptz not null default (now() + interval '7 days'),
  check (sender_id <> recipient_id),
  check (expires_at > created_at),
  check (expires_at <= created_at + interval '7 days'),
  unique (sender_id, sender_message_id)
);

create index chat_queue_recipient_created
  on public.chat_queue (recipient_id, created_at);

create index chat_queue_expiry
  on public.chat_queue (expires_at);

create or replace function public.can_read_match(p_match_id uuid)
returns boolean
language sql
stable
security definer
set search_path = pg_catalog, public
as $$
  select exists (
    select 1
    from public.match_participants as participant
    where participant.match_id = p_match_id
      and participant.user_id = auth.uid()
      and (
        participant.status in ('invited', 'active', 'finished', 'dead')
        or (
          participant.status = 'left'
          and exists (
            select 1 from public.matches as match
            where match.id = participant.match_id
              and match.status = 'abandoned'
          )
        )
      )
  );
$$;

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
        'status', participant.status
      )
      ||
      case
        when participant.user_id = v_user_id
          and participant.battle_profile is not null then
          jsonb_build_object('battle_profile', participant.battle_profile)
        when v_match.status = 'active'
          and v_match.battle_state->>'phase' = 'await_critical_roll'
          and participant.user_id =
            (v_match.battle_state->>'critical_defender_user_id')::uuid
          and participant.battle_profile is not null then
          jsonb_build_object(
            'level', (participant.battle_profile->>'level')::integer,
            'hp', (participant.battle_profile->>'hp')::integer,
            'max_hp', 30 + ((participant.battle_profile->>'level')::integer - 1) * 8,
            'atk_pen', (participant.battle_profile->>'atk_pen')::integer,
            'def_pen', (participant.battle_profile->>'def_pen')::integer,
            'grid', participant.battle_profile->'grid',
            'used_tiles', participant.battle_profile->'used_tiles'
          )
        when v_match.status = 'active'
          and participant.battle_profile is not null then
          jsonb_build_object(
            'level', (participant.battle_profile->>'level')::integer,
            'hp', (participant.battle_profile->>'hp')::integer,
            'max_hp', 30 + ((participant.battle_profile->>'level')::integer - 1) * 8,
            'atk_pen', (participant.battle_profile->>'atk_pen')::integer,
            'def_pen', (participant.battle_profile->>'def_pen')::integer
          )
        else '{}'::jsonb
      end
      order by participant.seat
    ),
    '[]'::jsonb
  )
  into v_participants
  from public.match_participants as participant
  where participant.match_id = p_match_id;

  return jsonb_build_object(
    'match_id', v_match.id,
    'mode', v_match.mode,
    'status', v_match.status,
    'current_turn_user_id', v_match.current_turn_user_id,
    'turn_version', v_match.turn_version,
    'critical_grid_user_id',
      case
        when v_match.status = 'active'
          and v_match.battle_state->>'phase' = 'await_critical_roll'
          then v_match.battle_state->>'critical_defender_user_id'
        else null
      end,
    'battle_state', v_match.battle_state,
    'result', v_match.result,
    'participants', v_participants
  );
end;
$$;

revoke all on function public.is_valid_battle_profile(jsonb) from public, anon;
grant execute on function public.is_valid_battle_profile(jsonb) to authenticated;
revoke all on function public.can_read_match(uuid) from public, anon;
grant execute on function public.can_read_match(uuid) to authenticated;

alter table public.active_handles enable row level security;
alter table public.friend_requests enable row level security;
alter table public.friendships enable row level security;
alter table public.matches enable row level security;
alter table public.match_participants enable row level security;
alter table public.match_actions enable row level security;
alter table public.friend_code_attempt_limits enable row level security;
alter table public.chat_send_limits enable row level security;
alter table public.chat_queue enable row level security;

create policy friend_requests_read_involved_accounts
  on public.friend_requests
  for select to authenticated
  using (requester_id = auth.uid() or recipient_id = auth.uid());

create policy friendships_read_members
  on public.friendships
  for select to authenticated
  using (user_a = auth.uid() or user_b = auth.uid());

create policy matches_read_participants
  on public.matches
  for select to authenticated
  using (public.can_read_match(id));

create policy match_participants_read_members
  on public.match_participants
  for select to authenticated
  using (public.can_read_match(match_id));

revoke all on table
  public.active_handles,
  public.friend_requests,
  public.friendships,
  public.matches,
  public.match_participants,
  public.match_actions,
  public.friend_code_attempt_limits,
  public.chat_send_limits,
  public.chat_queue
from public, anon, authenticated;

grant usage on schema public to authenticated, service_role;
grant select on table
  public.friend_requests,
  public.friendships,
  public.matches
to authenticated;

create or replace function public.reserve_handle(p_handle text)
returns text
language plpgsql
security definer
set search_path = pg_catalog, public
as $$
declare
  v_user_id uuid := auth.uid();
  v_handle text := upper(btrim(p_handle));
  v_existing text;
begin
  if v_user_id is null then
    raise exception 'Authentication required' using errcode = '28000';
  end if;
  if v_handle is null or v_handle !~ '^[A-Z0-9]{3}$' then
    raise exception 'Handle must be three letters or digits' using errcode = '22023';
  end if;

  insert into public.active_handles (user_id, handle)
  values (v_user_id, v_handle)
  on conflict do nothing;

  select handle into v_existing
  from public.active_handles
  where user_id = v_user_id;

  if v_existing = v_handle then return v_existing; end if;
  if v_existing is not null then
    raise exception 'Release the current handle before choosing another'
      using errcode = '23505';
  end if;
  raise exception 'Handle unavailable' using errcode = '23505';
end;
$$;

create or replace function public.release_own_handle()
returns boolean
language plpgsql
security definer
set search_path = pg_catalog, public
as $$
declare
  v_user_id uuid := auth.uid();
  v_handle text;
begin
  if v_user_id is null then
    raise exception 'Authentication required' using errcode = '28000';
  end if;

  select handle into v_handle
  from public.active_handles
  where user_id = v_user_id
  for update;

  if not found then return false; end if;

  if exists (
    select 1
    from public.match_participants as participant
    join public.matches as match on match.id = participant.match_id
    where participant.user_id = v_user_id
      and participant.status = 'active'
      and match.status = 'active'
  ) then
    raise exception 'Finish or leave the active match before releasing the handle'
      using errcode = '55000';
  end if;

  perform 1
  from public.matches
  where status = 'pending_invite'
    and (created_by_user_id = v_user_id or invited_user_id = v_user_id)
  order by id
  for update;

  update public.matches as match
  set status = 'abandoned',
      battle_state = jsonb_build_object('phase', 'abandoned'),
      completed_at = now(),
      updated_at = now()
  where match.status = 'pending_invite'
    and (match.created_by_user_id = v_user_id or match.invited_user_id = v_user_id);

  update public.match_participants as participant
  set status = 'left',
      battle_profile = null
  from public.matches as match
  where participant.match_id = match.id
    and match.status = 'abandoned'
    and participant.status = 'invited'
    and (match.created_by_user_id = v_user_id or match.invited_user_id = v_user_id);

  delete from public.active_handles where user_id = v_user_id;
  return found;
end;
$$;

create or replace function public.request_friend_by_handle(p_handle text)
returns jsonb
language plpgsql
security definer
set search_path = pg_catalog, public
as $$
declare
  v_user_id uuid := auth.uid();
  v_handle text := upper(btrim(p_handle));
  v_attempts integer;
  v_recipient_id uuid;
begin
  if v_user_id is null then
    raise exception 'Authentication required' using errcode = '28000';
  end if;

  insert into public.friend_code_attempt_limits as limits
    (user_id, window_started_at, attempts)
  values (v_user_id, now(), 1)
  on conflict (user_id) do update
    set attempts = case
          when now() >= limits.window_started_at
            + interval '10 minutes' then 1
          else limits.attempts + 1
        end,
        window_started_at = case
          when now() >= limits.window_started_at
            + interval '10 minutes' then now()
          else limits.window_started_at
        end
  returning attempts into v_attempts;

  if v_attempts > 5 then
    return jsonb_build_object('status', 'rate_limited');
  end if;

  if v_handle ~ '^[A-Z0-9]{3}$' then
    select user_id into v_recipient_id
    from public.active_handles
    where handle = v_handle
    for update;

    if v_recipient_id is not null
       and v_recipient_id <> v_user_id
       and not exists (
         select 1
         from public.friendships
         where user_a = least(v_user_id, v_recipient_id)
           and user_b = greatest(v_user_id, v_recipient_id)
       ) then
      insert into public.friend_requests (requester_id, recipient_id)
      values (v_user_id, v_recipient_id)
      on conflict do nothing;
    end if;
  end if;

  -- The same response for missing, existing, and already-connected handles
  -- prevents the lookup RPC from becoming a handle-enumeration oracle.
  return jsonb_build_object('status', 'request_processed');
end;
$$;

create or replace function public.list_my_1v1_matches()
returns table (
  match_id uuid,
  status text,
  role text,
  opponent_handle text,
  turn_version bigint,
  phase text
)
language plpgsql
stable
security definer
set search_path = pg_catalog, public
as $$
declare
  v_user_id uuid := auth.uid();
begin
  if v_user_id is null then
    raise exception 'Authentication required' using errcode = '28000';
  end if;

  return query
  select
    match.id,
    match.status,
    case
      when match.created_by_user_id = v_user_id then 'inviter'
      else 'invitee'
    end,
    opponent.handle_at_match_start,
    match.turn_version,
    match.battle_state->>'phase'
  from public.matches as match
  join public.match_participants as own
    on own.match_id = match.id and own.user_id = v_user_id
  join public.match_participants as opponent
    on opponent.match_id = match.id and opponent.user_id <> v_user_id
  where match.mode = 'one_v_one'
    and (
      match.status = 'pending_invite'
      or match.status = 'active'
      or (
        match.status = 'completed'
        and own.result_acknowledged_at is null
      )
    )
  order by match.updated_at desc;
end;
$$;

create or replace function public.respond_to_friend_request(
  p_request_id uuid,
  p_accept boolean
)
returns boolean
language plpgsql
security definer
set search_path = pg_catalog, public
as $$
declare
  v_user_id uuid := auth.uid();
  v_request public.friend_requests%rowtype;
begin
  if v_user_id is null then
    raise exception 'Authentication required' using errcode = '28000';
  end if;
  if p_accept is null then
    raise exception 'Choose whether to accept or decline' using errcode = '22023';
  end if;

  select * into v_request
  from public.friend_requests
  where id = p_request_id
    and recipient_id = v_user_id
    and status = 'pending'
  for update;

  if not found then return false; end if;

  if p_accept then
    insert into public.friendships (user_a, user_b)
    values (
      least(v_request.requester_id, v_request.recipient_id),
      greatest(v_request.requester_id, v_request.recipient_id)
    )
    on conflict do nothing;
    update public.friend_requests
    set status = 'accepted',
        responded_at = now()
    where requester_id = v_request.recipient_id
      and recipient_id = v_request.requester_id
      and status = 'pending';
  end if;

  update public.friend_requests
  set status = case when p_accept then 'accepted' else 'declined' end,
      responded_at = now()
  where id = p_request_id;
  return true;
end;
$$;

create or replace function public.list_friend_handles()
returns table (friend_user_id uuid, active_handle text)
language plpgsql
stable
security definer
set search_path = pg_catalog, public
as $$
declare
  v_user_id uuid := auth.uid();
begin
  if v_user_id is null then
    raise exception 'Authentication required' using errcode = '28000';
  end if;

  return query
  select case when friendship.user_a = v_user_id
              then friendship.user_b else friendship.user_a end,
         handle.handle
  from public.friendships as friendship
  left join public.active_handles as handle
    on handle.user_id = case when friendship.user_a = v_user_id
                             then friendship.user_b else friendship.user_a end
  where friendship.user_a = v_user_id or friendship.user_b = v_user_id;
end;
$$;

create or replace function public.create_1v1_invite(
  p_friend_user_id uuid,
  p_battle_profile jsonb
)
returns uuid
language plpgsql
security definer
set search_path = pg_catalog, public
as $$
declare
  v_user_id uuid := auth.uid();
  v_own_handle text;
  v_friend_handle text;
  v_match_id uuid;
begin
  if v_user_id is null then
    raise exception 'Authentication required' using errcode = '28000';
  end if;
  if p_friend_user_id is null or p_friend_user_id = v_user_id then
    raise exception 'Choose a friend to invite' using errcode = '22023';
  end if;
  if not public.is_valid_battle_profile(p_battle_profile) then
    raise exception 'Invalid battle profile' using errcode = '22023';
  end if;
  if not exists (
    select 1
    from public.friendships
    where user_a = least(v_user_id, p_friend_user_id)
      and user_b = greatest(v_user_id, p_friend_user_id)
  ) then
    raise exception 'Battle invites are limited to friends' using errcode = '42501';
  end if;

  perform 1
  from public.active_handles
  where user_id in (v_user_id, p_friend_user_id)
  order by user_id
  for update;

  select handle into v_own_handle
  from public.active_handles where user_id = v_user_id;
  select handle into v_friend_handle
  from public.active_handles where user_id = p_friend_user_id;
  if v_own_handle is null or v_friend_handle is null then
    raise exception 'Both players need an active handle' using errcode = '55000';
  end if;

  if exists (
    select 1
    from public.match_participants as participant
    join public.matches as match on match.id = participant.match_id
    where participant.user_id in (v_user_id, p_friend_user_id)
      and participant.status = 'active'
      and match.status = 'active'
  ) then
    raise exception 'A player already has an active match' using errcode = '55000';
  end if;

  insert into public.matches (mode, created_by_user_id, invited_user_id)
  values ('one_v_one', v_user_id, p_friend_user_id)
  returning id into v_match_id;

  insert into public.match_participants (
    match_id, user_id, handle_at_match_start, battle_profile, seat, status
  )
  values
    (v_match_id, v_user_id, v_own_handle, p_battle_profile, 1, 'invited'),
    (v_match_id, p_friend_user_id, v_friend_handle, null, 2, 'invited');

  return v_match_id;
end;
$$;

create or replace function public.respond_to_match_invite(
  p_match_id uuid,
  p_accept boolean,
  p_battle_profile jsonb default null
)
returns jsonb
language plpgsql
security definer
set search_path = pg_catalog, public
as $$
declare
  v_user_id uuid := auth.uid();
  v_match public.matches%rowtype;
  v_initiator_profile jsonb;
  v_user_handle text;
  v_initiator_handle text;
  v_initiative_user integer;
  v_initiative_inviter integer;
  v_first_user_id uuid;
begin
  if v_user_id is null then
    raise exception 'Authentication required' using errcode = '28000';
  end if;
  if p_accept is null then
    raise exception 'Choose whether to accept or decline' using errcode = '22023';
  end if;

  select * into v_match
  from public.matches
  where id = p_match_id;
  if found
     and v_match.invited_user_id = v_user_id
     and v_match.mode = 'one_v_one'
     and v_match.status = 'active'
     and p_accept then
    return jsonb_build_object(
      'status', 'active',
      'current_turn_user_id', v_match.current_turn_user_id,
      'turn_version', v_match.turn_version
    );
  end if;
  if found
     and v_match.invited_user_id = v_user_id
     and v_match.status = 'abandoned'
     and v_match.battle_state->>'phase' = 'declined'
     and not p_accept then
    return jsonb_build_object('status', 'declined');
  end if;
  if not found
     or v_match.status <> 'pending_invite'
     or v_match.mode <> 'one_v_one'
     or v_match.invited_user_id <> v_user_id then
    return jsonb_build_object('status', 'unavailable');
  end if;

  if not p_accept then
    select * into v_match
    from public.matches
    where id = p_match_id
    for update;
    if not found
       or v_match.status <> 'pending_invite'
       or v_match.invited_user_id <> v_user_id then
      return jsonb_build_object('status', 'unavailable');
    end if;
    update public.matches
    set status = 'abandoned',
        battle_state = jsonb_build_object('phase', 'declined'),
        completed_at = now(),
        updated_at = now()
    where id = p_match_id;
    update public.match_participants
    set status = 'left',
        battle_profile = null
    where match_id = p_match_id and status = 'invited';
    return jsonb_build_object('status', 'declined');
  end if;

  if not public.is_valid_battle_profile(p_battle_profile) then
    raise exception 'Invalid battle profile' using errcode = '22023';
  end if;

  perform 1
  from public.active_handles
  where user_id in (v_user_id, v_match.created_by_user_id)
  order by user_id
  for update;

  select * into v_match
  from public.matches
  where id = p_match_id
  for update;
  if not found
     or v_match.status <> 'pending_invite'
     or v_match.mode <> 'one_v_one'
     or v_match.invited_user_id <> v_user_id then
    return jsonb_build_object('status', 'unavailable');
  end if;

  select handle into v_user_handle
  from public.active_handles where user_id = v_user_id;
  select handle into v_initiator_handle
  from public.active_handles where user_id = v_match.created_by_user_id;
  if v_user_handle is null or v_initiator_handle is null
     or v_user_handle <> (
       select handle_at_match_start from public.match_participants
       where match_id = p_match_id and user_id = v_user_id
     )
     or v_initiator_handle <> (
       select handle_at_match_start from public.match_participants
       where match_id = p_match_id and user_id = v_match.created_by_user_id
     ) then
    raise exception 'A battle handle changed before acceptance' using errcode = '55000';
  end if;

  select battle_profile into v_initiator_profile
  from public.match_participants
  where match_id = p_match_id and user_id = v_match.created_by_user_id;
  if not public.is_valid_battle_profile(v_initiator_profile) then
    raise exception 'Inviter battle profile is unavailable' using errcode = '55000';
  end if;

  if exists (
    select 1
    from public.match_participants as participant
    join public.matches as match on match.id = participant.match_id
    where participant.user_id in (v_user_id, v_match.created_by_user_id)
      and participant.status = 'active'
      and match.status = 'active'
  ) then
    raise exception 'A player already has an active match' using errcode = '55000';
  end if;

  update public.matches as pending
  set status = 'abandoned',
      battle_state = jsonb_build_object('phase', 'superseded'),
      completed_at = now(),
      updated_at = now()
  where pending.status = 'pending_invite'
    and pending.id <> p_match_id
    and (
      pending.created_by_user_id in (v_user_id, v_match.created_by_user_id)
      or pending.invited_user_id in (v_user_id, v_match.created_by_user_id)
    );
  update public.match_participants as participant
  set status = 'left',
      battle_profile = null
  from public.matches as pending
  where participant.match_id = pending.id
    and pending.status = 'abandoned'
    and pending.battle_state->>'phase' = 'superseded'
    and participant.status = 'invited'
    and (
      pending.created_by_user_id in (v_user_id, v_match.created_by_user_id)
      or pending.invited_user_id in (v_user_id, v_match.created_by_user_id)
    );

  v_initiative_user := floor(random() * 20)::integer + 1;
  v_initiative_inviter := floor(random() * 20)::integer + 1;
  while v_initiative_user = v_initiative_inviter loop
    v_initiative_user := floor(random() * 20)::integer + 1;
    v_initiative_inviter := floor(random() * 20)::integer + 1;
  end loop;
  v_first_user_id := case
    when v_initiative_user > v_initiative_inviter then v_user_id
    else v_match.created_by_user_id
  end;

  update public.match_participants
  set battle_profile = p_battle_profile,
      status = 'active'
  where match_id = p_match_id and user_id = v_user_id;
  update public.match_participants
  set status = 'active'
  where match_id = p_match_id and user_id = v_match.created_by_user_id;

  if v_first_user_id = v_user_id then
    update public.match_participants
    set seat = 3
    where match_id = p_match_id and user_id = v_user_id;
    update public.match_participants
    set seat = 2
    where match_id = p_match_id and user_id = v_match.created_by_user_id;
    update public.match_participants
    set seat = 1
    where match_id = p_match_id and user_id = v_user_id;
  end if;

  update public.matches
  set status = 'active',
      current_turn_user_id = v_first_user_id,
      turn_version = 0,
      battle_state = jsonb_build_object('phase', 'await_attack'),
      updated_at = now()
  where id = p_match_id;

  return jsonb_build_object(
    'status', 'active',
    'current_turn_user_id', v_first_user_id,
    'first_roll', case when v_first_user_id = v_user_id
                       then v_initiative_user else v_initiative_inviter end,
    'second_roll', case when v_first_user_id = v_user_id
                        then v_initiative_inviter else v_initiative_user end,
    'turn_version', 0
  );
end;
$$;

create or replace function public.cancel_1v1_invite(p_match_id uuid)
returns boolean
language plpgsql
security definer
set search_path = pg_catalog, public
as $$
declare
  v_user_id uuid := auth.uid();
  v_match public.matches%rowtype;
begin
  if v_user_id is null then
    raise exception 'Authentication required' using errcode = '28000';
  end if;

  select * into v_match
  from public.matches
  where id = p_match_id;
  if found
     and v_match.created_by_user_id = v_user_id
     and v_match.mode = 'one_v_one'
     and v_match.status = 'abandoned'
     and v_match.battle_state->>'phase' = 'cancelled' then
    return true;
  end if;
  if not found or v_match.created_by_user_id <> v_user_id
     or v_match.mode <> 'one_v_one'
     or v_match.status <> 'pending_invite' then
    return false;
  end if;

  perform 1
  from public.active_handles
  where user_id in (v_user_id, v_match.invited_user_id)
  order by user_id
  for update;

  select * into v_match
  from public.matches
  where id = p_match_id
  for update;
  if not found or v_match.created_by_user_id <> v_user_id
     or v_match.status <> 'pending_invite' then
    return false;
  end if;

  update public.matches
  set status = 'abandoned',
      battle_state = jsonb_build_object('phase', 'cancelled'),
      completed_at = now(),
      updated_at = now()
  where id = p_match_id;
  update public.match_participants
  set status = 'left',
      battle_profile = null
  where match_id = p_match_id and status = 'invited';
  return true;
end;
$$;

create or replace function public.submit_attack(
  p_match_id uuid,
  p_expected_turn_version bigint,
  p_action_id uuid
)
returns jsonb
language plpgsql
security definer
set search_path = pg_catalog, public
as $$
declare
  v_user_id uuid := auth.uid();
  v_match public.matches%rowtype;
  v_attacker public.match_participants%rowtype;
  v_defender public.match_participants%rowtype;
  v_previous public.match_actions%rowtype;
  v_level integer;
  v_sides integer;
  v_roll integer;
  v_effective_attack integer;
  v_result jsonb;
  v_next_version bigint;
begin
  if v_user_id is null then
    raise exception 'Authentication required' using errcode = '28000';
  end if;
  if p_expected_turn_version is null or p_action_id is null then
    raise exception 'Turn version and action ID are required' using errcode = '22023';
  end if;

  select * into v_match
  from public.matches
  where id = p_match_id
  for update;
  if not found then
    raise exception 'Match not found' using errcode = 'P0002';
  end if;

  select * into v_previous
  from public.match_actions
  where match_id = p_match_id and action_id = p_action_id;
  if found then
    if v_previous.actor_user_id <> v_user_id
       or v_previous.action_type <> 'attack' then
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
  if v_match.current_turn_user_id <> v_user_id
     or v_match.battle_state->>'phase' <> 'await_attack' then
    raise exception 'It is not your attack turn' using errcode = '42501';
  end if;

  select * into v_attacker
  from public.match_participants
  where match_id = p_match_id and user_id = v_user_id and status = 'active';
  select * into v_defender
  from public.match_participants
  where match_id = p_match_id and user_id <> v_user_id and status = 'active';
  if v_attacker.user_id is null or v_defender.user_id is null then
    raise exception 'Match participants are unavailable' using errcode = '55000';
  end if;

  v_level := (v_attacker.battle_profile->>'level')::integer;
  v_sides := least(20, 10 + floor((v_level - 1) * 10.0 / 9)::integer);
  v_roll := floor(random() * v_sides)::integer + 1;
  v_effective_attack := greatest(
    1,
    v_roll - (v_attacker.battle_profile->>'atk_pen')::integer
  );
  v_next_version := v_match.turn_version + 1;
  v_result := jsonb_build_object(
    'status', 'awaiting_defense',
    'attacker_user_id', v_user_id,
    'defender_user_id', v_defender.user_id,
    'attack_roll', v_roll,
    'attack', v_effective_attack,
    'turn_version', v_next_version
  );

  update public.matches
  set current_turn_user_id = v_defender.user_id,
      turn_version = v_next_version,
      battle_state = jsonb_build_object(
        'phase', 'await_defense',
        'pending_attack', v_effective_attack,
        'pending_attacker_user_id', v_user_id
      ),
      updated_at = now()
  where id = p_match_id;

  insert into public.match_actions (
    match_id, action_id, actor_user_id, action_type, expected_turn_version, result
  )
  values (
    p_match_id, p_action_id, v_user_id, 'attack',
    p_expected_turn_version, v_result
  );
  delete from public.match_actions
  where match_id = p_match_id
    and expected_turn_version < p_expected_turn_version - 19;
  return v_result;
end;
$$;

create or replace function public.submit_defense(
  p_match_id uuid,
  p_expected_turn_version bigint,
  p_action_id uuid
)
returns jsonb
language plpgsql
security definer
set search_path = pg_catalog, public
as $$
declare
  v_user_id uuid := auth.uid();
  v_match public.matches%rowtype;
  v_defender public.match_participants%rowtype;
  v_attacker public.match_participants%rowtype;
  v_previous public.match_actions%rowtype;
  v_profile jsonb;
  v_level integer;
  v_sides integer;
  v_roll integer;
  v_defense integer;
  v_attack integer;
  v_damage integer;
  v_hp integer;
  v_winner_id uuid;
  v_terminal_reason text;
  v_next_version bigint;
  v_result jsonb;
begin
  if v_user_id is null then
    raise exception 'Authentication required' using errcode = '28000';
  end if;
  if p_expected_turn_version is null or p_action_id is null then
    raise exception 'Turn version and action ID are required' using errcode = '22023';
  end if;

  select * into v_match
  from public.matches
  where id = p_match_id
  for update;
  if not found then
    raise exception 'Match not found' using errcode = 'P0002';
  end if;

  select * into v_previous
  from public.match_actions
  where match_id = p_match_id and action_id = p_action_id;
  if found then
    if v_previous.actor_user_id <> v_user_id
       or v_previous.action_type <> 'defend' then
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
  if v_match.current_turn_user_id <> v_user_id
     or v_match.battle_state->>'phase' <> 'await_defense' then
    raise exception 'It is not your defense turn' using errcode = '42501';
  end if;

  v_winner_id := (v_match.battle_state->>'pending_attacker_user_id')::uuid;
  v_attack := (v_match.battle_state->>'pending_attack')::integer;
  select * into v_defender
  from public.match_participants
  where match_id = p_match_id and user_id = v_user_id and status = 'active';
  select * into v_attacker
  from public.match_participants
  where match_id = p_match_id and user_id = v_winner_id and status = 'active';
  if v_defender.user_id is null or v_attacker.user_id is null then
    raise exception 'Pending exchange is invalid' using errcode = '55000';
  end if;

  v_profile := v_defender.battle_profile;
  v_level := (v_profile->>'level')::integer;
  v_sides := least(20, 10 + floor((v_level - 1) * 10.0 / 9)::integer);
  v_roll := floor(random() * v_sides)::integer + 1;
  v_defense := greatest(
    0,
    v_roll - (v_profile->>'def_pen')::integer
  );
  v_damage := greatest(0, v_attack - v_defense);
  v_hp := greatest(0, (v_profile->>'hp')::integer - v_damage);

  if v_damage > 5 and v_hp > 0 then
    v_profile := jsonb_set(v_profile, '{hp}', to_jsonb(v_hp), true);
    v_next_version := v_match.turn_version + 1;
    v_result := jsonb_build_object(
      'status', 'awaiting_critical_roll',
      'attacker_user_id', v_winner_id,
      'defender_user_id', v_user_id,
      'attack', v_attack,
      'defense_roll', v_roll,
      'defense', v_defense,
      'damage', v_damage,
      'hp', v_hp,
      'critical', true,
      'turn_version', v_next_version
    );
    update public.match_participants
    set battle_profile = v_profile
    where match_id = p_match_id and user_id = v_user_id;
    update public.matches
    set current_turn_user_id = v_user_id,
        turn_version = v_next_version,
        battle_state = jsonb_build_object(
          'phase', 'await_critical_roll',
          'pending_attacker_user_id', v_winner_id,
          'critical_defender_user_id', v_user_id,
          'pending_attack', v_attack,
          'pending_defense_roll', v_roll,
          'pending_defense', v_defense,
          'pending_damage', v_damage
        ),
        updated_at = now()
    where id = p_match_id;

    insert into public.match_actions (
      match_id, action_id, actor_user_id, action_type, expected_turn_version, result
    )
    values (
      p_match_id, p_action_id, v_user_id, 'defend',
      p_expected_turn_version, v_result
    );
    delete from public.match_actions
    where match_id = p_match_id
      and expected_turn_version < p_expected_turn_version - 19;
    return v_result;
  end if;

  if v_hp = 0 then
    v_terminal_reason := 'knockout';
    v_hp := 1;
  end if;

  v_profile := jsonb_set(v_profile, '{hp}', to_jsonb(greatest(1, v_hp)), true);
  v_next_version := v_match.turn_version + 1;

  if v_terminal_reason is not null then
    update public.match_participants
    set battle_profile = v_profile, status = 'finished'
    where match_id = p_match_id and user_id = v_user_id;

    update public.match_participants
    set status = 'finished'
    where match_id = p_match_id and user_id = v_winner_id;

    v_result := jsonb_build_object(
      'status', 'completed',
      'reason', v_terminal_reason,
      'winner_user_id', v_winner_id,
      'loser_user_id', v_user_id,
      'attack', v_attack,
      'defense_roll', v_roll,
      'defense', v_defense,
      'damage', v_damage,
      'hp', v_hp,
      'critical', false,
      'winner_xp_reward', 55,
      'turn_version', v_next_version
    );
    if v_terminal_reason = 'knockout' then
      v_result := v_result || jsonb_build_object('loser_ko_recovery_xp', 15);
    end if;
    update public.matches
    set status = 'completed',
        current_turn_user_id = v_winner_id,
        turn_version = v_next_version,
        battle_state = jsonb_build_object('phase', 'completed'),
        result = v_result,
        completed_at = now(),
        updated_at = now()
    where id = p_match_id;
  else
    update public.match_participants
    set battle_profile = v_profile
    where match_id = p_match_id and user_id = v_user_id;
    v_result := jsonb_build_object(
      'status', 'awaiting_attack',
      'attacker_user_id', v_winner_id,
      'defender_user_id', v_user_id,
      'attack', v_attack,
      'defense_roll', v_roll,
      'defense', v_defense,
      'damage', v_damage,
      'hp', v_hp,
      'critical', false,
      'turn_version', v_next_version
    );
    update public.matches
    set current_turn_user_id = v_user_id,
        turn_version = v_next_version,
        battle_state = jsonb_build_object('phase', 'await_attack'),
        updated_at = now()
    where id = p_match_id;
  end if;

  insert into public.match_actions (
    match_id, action_id, actor_user_id, action_type, expected_turn_version, result
  )
  values (
    p_match_id, p_action_id, v_user_id, 'defend',
    p_expected_turn_version, v_result
  );
  delete from public.match_actions
  where match_id = p_match_id
    and expected_turn_version < p_expected_turn_version - 19;
  return v_result;
end;
$$;

create or replace function public.submit_critical_roll(
  p_match_id uuid,
  p_expected_turn_version bigint,
  p_action_id uuid
)
returns jsonb
language plpgsql
security definer
set search_path = pg_catalog, public
as $$
declare
  v_user_id uuid := auth.uid();
  v_match public.matches%rowtype;
  v_defender public.match_participants%rowtype;
  v_attacker public.match_participants%rowtype;
  v_previous public.match_actions%rowtype;
  v_profile jsonb;
  v_used_tiles jsonb;
  v_column integer;
  v_row integer;
  v_tile_index integer;
  v_tile text;
  v_released_handle text;
  v_next_version bigint;
  v_result jsonb;
begin
  if v_user_id is null then
    raise exception 'Authentication required' using errcode = '28000';
  end if;
  if p_expected_turn_version is null or p_action_id is null then
    raise exception 'Turn version and action ID are required' using errcode = '22023';
  end if;

  select * into v_match
  from public.matches
  where id = p_match_id
  for update;
  if not found then
    raise exception 'Match not found' using errcode = 'P0002';
  end if;

  select * into v_previous
  from public.match_actions
  where match_id = p_match_id and action_id = p_action_id;
  if found then
    if v_previous.actor_user_id <> v_user_id
       or v_previous.action_type <> 'critical_roll' then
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
  if v_match.current_turn_user_id <> v_user_id
     or v_match.battle_state->>'phase' <> 'await_critical_roll'
     or v_match.battle_state->>'critical_defender_user_id' <> v_user_id::text then
    raise exception 'It is not your critical-grid roll' using errcode = '42501';
  end if;

  select * into v_defender
  from public.match_participants
  where match_id = p_match_id and user_id = v_user_id and status = 'active';
  select * into v_attacker
  from public.match_participants
  where match_id = p_match_id
    and user_id = (v_match.battle_state->>'pending_attacker_user_id')::uuid
    and status = 'active';
  if v_defender.user_id is null or v_attacker.user_id is null then
    raise exception 'Pending critical roll is invalid' using errcode = '55000';
  end if;

  v_profile := v_defender.battle_profile;
  v_column := floor(random() * 6)::integer + 1;
  v_row := floor(random() * 6)::integer + 1;
  v_tile_index := (v_row - 1) * 6 + v_column - 1;
  v_tile := coalesce(nullif(v_profile->'grid'->>v_tile_index, ''), 'SAFE');
  v_used_tiles := v_profile->'used_tiles';

  if not (v_used_tiles @> jsonb_build_array(v_tile_index)) then
    if v_tile = 'A' then
      v_profile := jsonb_set(
        v_profile, '{atk_pen}',
        to_jsonb(least(4, (v_profile->>'atk_pen')::integer + 1)), true
      );
    elsif v_tile = 'D' then
      v_profile := jsonb_set(
        v_profile, '{def_pen}',
        to_jsonb(least(4, (v_profile->>'def_pen')::integer + 1)), true
      );
    end if;
    v_profile := jsonb_set(
      v_profile,
      '{used_tiles}',
      v_used_tiles || jsonb_build_array(v_tile_index),
      true
    );
  end if;

  v_next_version := v_match.turn_version + 1;
  if v_tile = 'H' then
    v_profile := jsonb_set(v_profile, '{hp}', '1'::jsonb, true);
    update public.match_participants
    set battle_profile = v_profile, status = 'dead'
    where match_id = p_match_id and user_id = v_user_id;
    delete from public.active_handles
    where user_id = v_user_id
      and handle = v_defender.handle_at_match_start
    returning handle into v_released_handle;
    if not found then
      raise exception 'Dead creature handle could not be released'
        using errcode = '55000';
    end if;
    update public.match_participants
    set status = 'finished'
    where match_id = p_match_id and user_id = v_attacker.user_id;

    v_result := jsonb_build_object(
      'status', 'completed',
      'reason', 'critical_hazard',
      'winner_user_id', v_attacker.user_id,
      'loser_user_id', v_user_id,
      'attack', (v_match.battle_state->>'pending_attack')::integer,
      'defense_roll', (v_match.battle_state->>'pending_defense_roll')::integer,
      'defense', (v_match.battle_state->>'pending_defense')::integer,
      'damage', (v_match.battle_state->>'pending_damage')::integer,
      'hp', 0,
      'critical', true,
      'critical_column', v_column,
      'critical_row', v_row,
      'critical_tile', v_tile,
      'winner_xp_reward', 55,
      'turn_version', v_next_version
    );
    update public.matches
    set status = 'completed',
        current_turn_user_id = v_attacker.user_id,
        turn_version = v_next_version,
        battle_state = jsonb_build_object('phase', 'completed'),
        result = v_result,
        completed_at = now(),
        updated_at = now()
    where id = p_match_id;
  else
    update public.match_participants
    set battle_profile = v_profile
    where match_id = p_match_id and user_id = v_user_id;
    v_result := jsonb_build_object(
      'status', 'awaiting_attack',
      'attacker_user_id', v_attacker.user_id,
      'defender_user_id', v_user_id,
      'attack', (v_match.battle_state->>'pending_attack')::integer,
      'defense_roll', (v_match.battle_state->>'pending_defense_roll')::integer,
      'defense', (v_match.battle_state->>'pending_defense')::integer,
      'damage', (v_match.battle_state->>'pending_damage')::integer,
      'hp', (v_profile->>'hp')::integer,
      'critical', true,
      'critical_column', v_column,
      'critical_row', v_row,
      'critical_tile', v_tile,
      'turn_version', v_next_version
    );
    update public.matches
    set current_turn_user_id = v_user_id,
        turn_version = v_next_version,
        battle_state = jsonb_build_object('phase', 'await_attack'),
        updated_at = now()
    where id = p_match_id;
  end if;

  insert into public.match_actions (
    match_id, action_id, actor_user_id, action_type, expected_turn_version, result
  )
  values (
    p_match_id, p_action_id, v_user_id, 'critical_roll',
    p_expected_turn_version, v_result
  );
  delete from public.match_actions
  where match_id = p_match_id
    and expected_turn_version < p_expected_turn_version - 19;
  return v_result;
end;
$$;

create or replace function public.leave_1v1(
  p_match_id uuid,
  p_expected_turn_version bigint
)
returns jsonb
language plpgsql
security definer
set search_path = pg_catalog, public
as $$
declare
  v_user_id uuid := auth.uid();
  v_match public.matches%rowtype;
  v_opponent_id uuid;
  v_result jsonb;
  v_next_version bigint;
begin
  if v_user_id is null then
    raise exception 'Authentication required' using errcode = '28000';
  end if;
  if p_expected_turn_version is null then
    raise exception 'Turn version is required' using errcode = '22023';
  end if;

  select * into v_match
  from public.matches
  where id = p_match_id
  for update;
  if not found then
    raise exception 'Match not found' using errcode = 'P0002';
  end if;
  if v_match.status = 'completed'
     and v_match.result->>'reason' = 'forfeit'
     and v_match.result->>'forfeiter_user_id' = v_user_id::text then
    return v_match.result;
  end if;
  if v_match.status <> 'active' or v_match.mode <> 'one_v_one' then
    raise exception 'Match is not an active 1v1' using errcode = '55000';
  end if;
  if v_match.turn_version <> p_expected_turn_version then
    raise exception 'Stale turn version' using errcode = '40001';
  end if;
  if not exists (
    select 1 from public.match_participants
    where match_id = p_match_id and user_id = v_user_id and status = 'active'
  ) then
    raise exception 'Only a participant can leave this match' using errcode = '42501';
  end if;

  select user_id into v_opponent_id
  from public.match_participants
  where match_id = p_match_id and user_id <> v_user_id and status = 'active';
  if v_opponent_id is null then
    raise exception 'Opponent is unavailable' using errcode = '55000';
  end if;

  v_next_version := v_match.turn_version + 1;
  v_result := jsonb_build_object(
    'status', 'completed',
    'reason', 'forfeit',
    'forfeiter_user_id', v_user_id,
    'winner_user_id', v_opponent_id,
    'forfeiter_xp_delta', -ceil(55 * 0.20)::integer,
    'winner_xp_reward', 55,
    'turn_version', v_next_version
  );

  update public.match_participants
  set status = 'finished'
  where match_id = p_match_id and status = 'active';
  update public.matches
  set status = 'completed',
      current_turn_user_id = v_opponent_id,
      turn_version = v_next_version,
      battle_state = jsonb_build_object('phase', 'completed'),
      result = v_result,
      completed_at = now(),
      updated_at = now()
  where id = p_match_id;
  return v_result;
end;
$$;

create or replace function public.acknowledge_match_result(p_match_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = pg_catalog, public
as $$
declare
  v_user_id uuid := auth.uid();
  v_result jsonb;
  v_all_acknowledged boolean;
begin
  if v_user_id is null then
    raise exception 'Authentication required' using errcode = '28000';
  end if;

  select match.result into v_result
  from public.matches as match
  join public.match_participants as participant on participant.match_id = match.id
  where match.id = p_match_id
    and match.status = 'completed'
    and participant.user_id = v_user_id
    and participant.status in ('finished', 'dead')
  for update of match;
  if not found then
    raise exception 'Completed match result unavailable' using errcode = '55000';
  end if;

  update public.match_participants
  set result_acknowledged_at = coalesce(result_acknowledged_at, now())
  where match_id = p_match_id and user_id = v_user_id;

  select not exists (
    select 1 from public.match_participants
    where match_id = p_match_id
      and status in ('finished', 'dead')
      and result_acknowledged_at is null
  ) into v_all_acknowledged;

  if v_all_acknowledged then
    update public.match_participants
    set battle_profile = null
    where match_id = p_match_id;
    update public.matches
    set battle_state = jsonb_build_object('phase', 'completed')
    where id = p_match_id;
    delete from public.match_actions where match_id = p_match_id;
  end if;

  return jsonb_build_object(
    'result', v_result,
    'all_acknowledged', v_all_acknowledged
  );
end;
$$;

create or replace function public.enqueue_chat(
  p_client_message_id uuid,
  p_recipient_id uuid,
  p_match_id uuid,
  p_body text
)
returns jsonb
language plpgsql
security definer
set search_path = pg_catalog, public
as $$
declare
  v_user_id uuid := auth.uid();
  v_attempts integer;
  v_message_id uuid;
  v_expires_at timestamptz;
  v_body text := btrim(p_body);
begin
  if v_user_id is null then
    raise exception 'Authentication required' using errcode = '28000';
  end if;
  if p_client_message_id is null or p_recipient_id is null
     or p_recipient_id = v_user_id
     or v_body is null or char_length(v_body) not between 1 and 1000 then
    raise exception 'Invalid chat message' using errcode = '22023';
  end if;

  select id, expires_at into v_message_id, v_expires_at
  from public.chat_queue
  where sender_id = v_user_id
    and sender_message_id = p_client_message_id
  for update;
  if found then
    return jsonb_build_object(
      'status', case when v_expires_at > now() then 'duplicate' else 'expired' end,
      'client_message_id', p_client_message_id,
      'message_id', v_message_id
    );
  end if;

  insert into public.chat_send_limits as limits (user_id, window_started_at, attempts)
  values (v_user_id, now(), 1)
  on conflict (user_id) do update
    set attempts = case
          when now() >= limits.window_started_at
            + interval '1 minute' then 1
          else limits.attempts + 1
        end,
        window_started_at = case
          when now() >= limits.window_started_at
            + interval '1 minute' then now()
          else limits.window_started_at
        end
  returning attempts into v_attempts;

  if v_attempts > 30 then
    return jsonb_build_object('status', 'rate_limited');
  end if;

  if p_match_id is null then
    if not exists (
      select 1 from public.friendships
      where user_a = least(v_user_id, p_recipient_id)
        and user_b = greatest(v_user_id, p_recipient_id)
    ) then
      raise exception 'Chat is limited to friends' using errcode = '42501';
    end if;
  elsif not exists (
    select 1
    from public.matches as match
    join public.match_participants as sender
      on sender.match_id = match.id and sender.user_id = v_user_id
    join public.match_participants as recipient
      on recipient.match_id = match.id and recipient.user_id = p_recipient_id
    where match.id = p_match_id
      and match.status = 'active'
      and match.mode = 'one_v_one'
      and sender.status = 'active'
      and recipient.status = 'active'
  ) then
    raise exception 'Chat requires an active shared match' using errcode = '42501';
  end if;

  insert into public.chat_queue (
    sender_id, sender_message_id, recipient_id, match_id, body
  )
  values (v_user_id, p_client_message_id, p_recipient_id, p_match_id, v_body)
  on conflict (sender_id, sender_message_id) do nothing
  returning id into v_message_id;
  if not found then
    select id, expires_at into v_message_id, v_expires_at
    from public.chat_queue
    where sender_id = v_user_id
      and sender_message_id = p_client_message_id;
    return jsonb_build_object(
      'status', case when v_expires_at > now() then 'duplicate' else 'expired' end,
      'client_message_id', p_client_message_id,
      'message_id', v_message_id
    );
  end if;
  return jsonb_build_object(
    'status', 'queued',
    'message_id', v_message_id,
    'client_message_id', p_client_message_id
  );
end;
$$;

create or replace function public.fetch_chat(p_limit integer default 50)
returns table (
  message_id uuid,
  client_message_id uuid,
  sender_id uuid,
  match_id uuid,
  body text,
  created_at timestamptz
)
language plpgsql
stable
security definer
set search_path = pg_catalog, public
as $$
declare
  v_user_id uuid := auth.uid();
  v_limit integer := least(50, greatest(1, coalesce(p_limit, 50)));
begin
  if v_user_id is null then
    raise exception 'Authentication required' using errcode = '28000';
  end if;

  return query
  select message.id, message.sender_message_id, message.sender_id,
         message.match_id, message.body, message.created_at
  from public.chat_queue as message
  where message.recipient_id = v_user_id
    and message.expires_at > now()
  order by message.created_at, message.id
  limit v_limit;
end;
$$;

create or replace function public.acknowledge_chat(p_message_ids uuid[])
returns integer
language plpgsql
security definer
set search_path = pg_catalog, public
as $$
declare
  v_user_id uuid := auth.uid();
  v_deleted integer;
begin
  if v_user_id is null then
    raise exception 'Authentication required' using errcode = '28000';
  end if;
  if p_message_ids is null
     or cardinality(p_message_ids) < 1
     or cardinality(p_message_ids) > 100 then
    raise exception 'Provide between 1 and 100 message IDs' using errcode = '22023';
  end if;

  delete from public.chat_queue
  where recipient_id = v_user_id
    and id = any(p_message_ids);
  get diagnostics v_deleted = row_count;
  return v_deleted;
end;
$$;

create or replace function public.purge_expired_chat()
returns integer
language plpgsql
security definer
set search_path = pg_catalog, public
as $$
declare
  v_deleted integer;
begin
  delete from public.chat_queue where expires_at <= now();
  get diagnostics v_deleted = row_count;
  return v_deleted;
end;
$$;

create or replace function public.purge_terminal_matches()
returns integer
language plpgsql
security definer
set search_path = pg_catalog, public
as $$
declare
  v_deleted integer;
begin
  delete from public.matches
  where status in ('completed', 'abandoned')
    and completed_at <= now() - interval '30 days';
  get diagnostics v_deleted = row_count;
  return v_deleted;
end;
$$;

revoke all on function public.reserve_handle(text) from public, anon;
grant execute on function public.reserve_handle(text) to authenticated;
revoke all on function public.release_own_handle() from public, anon;
grant execute on function public.release_own_handle() to authenticated;
revoke all on function public.request_friend_by_handle(text) from public, anon;
grant execute on function public.request_friend_by_handle(text) to authenticated;
revoke all on function public.respond_to_friend_request(uuid, boolean) from public, anon;
grant execute on function public.respond_to_friend_request(uuid, boolean) to authenticated;
revoke all on function public.list_friend_handles() from public, anon;
grant execute on function public.list_friend_handles() to authenticated;
revoke all on function public.get_match_snapshot(uuid) from public, anon;
grant execute on function public.get_match_snapshot(uuid) to authenticated;
revoke all on function public.list_my_1v1_matches() from public, anon;
grant execute on function public.list_my_1v1_matches() to authenticated;
revoke all on function public.create_1v1_invite(uuid, jsonb) from public, anon;
grant execute on function public.create_1v1_invite(uuid, jsonb) to authenticated;
revoke all on function public.respond_to_match_invite(uuid, boolean, jsonb) from public, anon;
grant execute on function public.respond_to_match_invite(uuid, boolean, jsonb) to authenticated;
revoke all on function public.cancel_1v1_invite(uuid) from public, anon;
grant execute on function public.cancel_1v1_invite(uuid) to authenticated;
revoke all on function public.submit_attack(uuid, bigint, uuid) from public, anon;
grant execute on function public.submit_attack(uuid, bigint, uuid) to authenticated;
revoke all on function public.submit_defense(uuid, bigint, uuid) from public, anon;
grant execute on function public.submit_defense(uuid, bigint, uuid) to authenticated;
revoke all on function public.submit_critical_roll(uuid, bigint, uuid) from public, anon;
grant execute on function public.submit_critical_roll(uuid, bigint, uuid) to authenticated;
revoke all on function public.leave_1v1(uuid, bigint) from public, anon;
grant execute on function public.leave_1v1(uuid, bigint) to authenticated;
revoke all on function public.acknowledge_match_result(uuid) from public, anon;
grant execute on function public.acknowledge_match_result(uuid) to authenticated;
revoke all on function public.enqueue_chat(uuid, uuid, uuid, text) from public, anon;
grant execute on function public.enqueue_chat(uuid, uuid, uuid, text) to authenticated;
revoke all on function public.fetch_chat(integer) from public, anon;
grant execute on function public.fetch_chat(integer) to authenticated;
revoke all on function public.acknowledge_chat(uuid[]) from public, anon;
grant execute on function public.acknowledge_chat(uuid[]) to authenticated;
revoke all on function public.purge_expired_chat() from public, anon, authenticated;
grant execute on function public.purge_expired_chat() to service_role;
revoke all on function public.purge_terminal_matches() from public, anon, authenticated;
grant execute on function public.purge_terminal_matches() to service_role;

-- Schedule both purge functions server-side. Never log chat bodies or send
-- them to analytics; temporary queueing is not E2E encryption. PostgreSQL
-- random() is used only for this non-monetized game's dice; use a cryptographic
-- RNG if the game ever needs adversarial fairness. Chat IDs deduplicate retries
-- only while queued; deleting the row on delivery also deletes that dedupe key,
-- so a late client retry may create a duplicate rather than retain history.
