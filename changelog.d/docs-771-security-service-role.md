### Docs

- **`SECURITY.md` now says which Edge Functions hold the service-role key, and how each checks its
  caller (#771).** It named account deletion as the key's only production use, but all nine Edge
  Functions read it. "Where things live" now lists the four ways a caller is checked: a verified
  user JWT (`delete-board`, `upload-attachment`), the cron bearer secret (`send-reminders`,
  `send-daily-agenda`, `materialize-series`, `sweep-attachments`), a signed unsubscribe token
  (`daily-agenda-unsubscribe`), and a Membership's calendar feed token, which the `service_role`-only
  `ical_feed` command checks (`ical`).
- **`CONTRIBUTING.md` no longer says every Edge Function verifies a JWT through `requireUser()`.**
  Three of the nine do; it now names the kinds of check and points to `SECURITY.md`. The header
  comment of `supabase/functions/_shared/bearer.ts` also names `send-daily-agenda` among the cron
  callers it serves.
