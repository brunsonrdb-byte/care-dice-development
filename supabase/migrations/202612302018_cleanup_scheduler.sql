create extension if not exists pg_cron;

do $$
declare
  v_job record;
begin
  for v_job in
    select jobid
    from cron.job
    where jobname in (
      'care_dice_purge_expired_chat',
      'care_dice_purge_terminal_matches'
    )
  loop
    perform cron.unschedule(v_job.jobid);
  end loop;

  perform cron.schedule(
    'care_dice_purge_expired_chat',
    '*/5 * * * *',
    'select public.purge_expired_chat();'
  );
  perform cron.schedule(
    'care_dice_purge_terminal_matches',
    '15 3 * * *',
    'select public.purge_terminal_matches();'
  );
end;
$$;
