-- The handle is the player's account tag, so a signed-in device needs to read it back.
create or replace function public.my_handle()
returns text
language sql
security definer
set search_path = pg_catalog, public
as $$
  select handle::text from public.active_handles where user_id = auth.uid();
$$;

revoke all on function public.my_handle() from public, anon;
grant execute on function public.my_handle() to authenticated;
