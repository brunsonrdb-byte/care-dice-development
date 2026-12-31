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

revoke all on function public.list_my_1v1_matches() from public, anon;
grant execute on function public.list_my_1v1_matches() to authenticated;
