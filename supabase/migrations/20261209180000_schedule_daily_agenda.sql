-- ---------------------------------------------------------------------------
-- Schedule the Daily Agenda sender (#770, second release)
-- ---------------------------------------------------------------------------
-- 20261209120000 shipped the `send-daily-agenda` function, its ledger and its candidate query a
-- release ahead of this, so the job never calls code that is not deployed yet.
--
-- Every five minutes, like `send-task-reminders`: the sender opens each Account's three-hour window
-- at the chosen hour and sends once per local day, so the job's own period only bounds how late
-- inside the window an email can go. Each run is cheap when nobody is due: one candidate read.
--
-- Same shape as `materialize-series` (20260923120000) and `sweep-attachments` (20261008140000), and
-- the same two Vault entries: the reminder function's URL with its function name swapped, and the
-- one cron bearer secret. Rotating `reminder_cron_secret` now rotates this job's credential too.
-- No resolved value appears here.
--
-- Until the function's runtime secrets (`RESEND_API_KEY`, `DAILY_AGENDA_UNSUBSCRIBE_SECRET`) are
-- set, a run with an Account due fails with a 500 before it claims anything, so nothing is sent
-- or recorded; a run with nobody due answers its zero counts as usual.
select cron.unschedule(jobid)
  from cron.job
 where jobname = 'send-daily-agenda';

select cron.schedule(
  'send-daily-agenda',
  '*/5 * * * *',
  $$
    select net.http_post(
      url := pg_catalog.replace(
        (
          select decrypted_secret
            from vault.decrypted_secrets
           where name = 'reminder_function_url'
        ),
        '/send-reminders',
        '/send-daily-agenda'
      ),
      headers := jsonb_build_object(
        'Content-Type', 'application/json',
        'Authorization', 'Bearer ' || (
          select decrypted_secret
            from vault.decrypted_secrets
           where name = 'reminder_cron_secret'
        )
      ),
      body := jsonb_build_object('scheduled_at', pg_catalog.now())
    );
  $$
);
