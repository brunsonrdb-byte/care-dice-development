-- Additive: a lobby directory of players with accounts. Exposes callsign, creature and presence only.

alter table public.active_handles
  add column if not exists last_seen_at timestamptz;

create or replace function public.list_players()
returns table (user_id uuid, handle text, template_id text, online boolean, relation text)
language plpgsql
security definer
set search_path = pg_catalog, public
as $$
#variable_conflict use_column
declare
  v_me uuid := auth.uid();
begin
  if v_me is null then
    raise exception 'Authentication required' using errcode = '28000';
  end if;

  update public.active_handles set last_seen_at = now() where user_id = v_me;

  return query
  select player.user_id,
         player.handle::text,
         player.template_id,
         coalesce(player.last_seen_at > now() - interval '45 seconds', false),
         case
           when exists (select 1 from public.friendships f
                        where (f.user_a = v_me and f.user_b = player.user_id)
                           or (f.user_b = v_me and f.user_a = player.user_id)) then 'friend'
           when exists (select 1 from public.friend_requests r
                        where r.requester_id = v_me and r.recipient_id = player.user_id
                          and r.status = 'pending') then 'sent'
           when exists (select 1 from public.friend_requests r
                        where r.requester_id = player.user_id and r.recipient_id = v_me
                          and r.status = 'pending') then 'incoming'
           else 'none'
         end
  from public.active_handles as player
  join auth.users as account on account.id = player.user_id
  where player.user_id <> v_me
    and not coalesce(account.is_anonymous, false)
  order by player.last_seen_at desc nulls last
  limit 100;
end;
$$;

revoke all on function public.list_players() from public, anon;
grant execute on function public.list_players() to authenticated;
