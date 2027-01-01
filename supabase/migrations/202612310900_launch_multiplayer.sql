-- Additive launch support: incoming friend requests and creature looks.

alter table public.active_handles
  add column if not exists template_id text check (template_id ~ '^[a-z0-9_]{1,64}$'),
  add column if not exists habitat_id text check (habitat_id ~ '^[a-z0-9_]{1,64}$');

create or replace function public.set_own_look(p_template_id text, p_habitat_id text)
returns boolean
language plpgsql
security definer
set search_path = pg_catalog, public
as $$
begin
  if auth.uid() is null then
    raise exception 'Authentication required' using errcode = '28000';
  end if;
  update public.active_handles
  set template_id = p_template_id, habitat_id = p_habitat_id
  where user_id = auth.uid();
  return found;
end;
$$;

-- Looks are visible only to friends.
create or replace function public.list_friend_looks()
returns table (friend_user_id uuid, template_id text, habitat_id text)
language sql
stable
security definer
set search_path = pg_catalog, public
as $$
  select handle.user_id, handle.template_id, handle.habitat_id
  from public.friendships as friendship
  join public.active_handles as handle
    on handle.user_id = case when friendship.user_a = auth.uid()
                             then friendship.user_b else friendship.user_a end
  where friendship.user_a = auth.uid() or friendship.user_b = auth.uid();
$$;

create or replace function public.list_friend_requests()
returns table (request_id uuid, handle text)
language sql
stable
security definer
set search_path = pg_catalog, public
as $$
  select request.id, sender.handle
  from public.friend_requests as request
  join public.active_handles as sender on sender.user_id = request.requester_id
  where request.recipient_id = auth.uid() and request.status = 'pending'
  order by request.created_at;
$$;

revoke all on function public.set_own_look(text, text) from public, anon;
grant execute on function public.set_own_look(text, text) to authenticated;
revoke all on function public.list_friend_looks() from public, anon;
grant execute on function public.list_friend_looks() to authenticated;
revoke all on function public.list_friend_requests() from public, anon;
grant execute on function public.list_friend_requests() to authenticated;

do $$
begin
  if to_regprocedure('public.rls_auto_enable()') is not null then
    revoke all on function public.rls_auto_enable() from public, anon, authenticated;
  end if;
end;
$$;
