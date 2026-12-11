### Docs

- **The agent guides now say where to look when a Daily Agenda email doesn't arrive, and how to
  read production safely (#782).** `docs/agents/pwa-offline.md` names the three sources (the
  `send-daily-agenda` job's runs in `cron.job_run_details`, the handler's counts in
  `net._http_response`, and the day's `daily_agenda_deliveries` row) and why no row is not proof
  the Account was never offered. It also states that a settled day stays settled: after a send or
  a skip, `empty` included, a later hour or new Tasks send nothing more that day.
  `docs/agents/verification.md` gains "Reading production": the read-only
  `npx supabase db query --remote --read-only -f <file>` route, its refusal on
  `service_role`-only functions, and the statuses-timestamps-and-counts rule.
- **`db query --remote` without `--read-only` is now on the Never-run list, and the repository's
  command guard denies it** (`docs/agents/workspace.md`, `docs/agents/guard.md`).
- **`docs/agents/ui.md` states the Timezone rule as it works today**: Automatic stores NULL, the
  preference trigger refuses a Reminder lead time or a Daily Agenda hour without a concrete zone,
  and Settings → Dates disables Automatic while either is on (#773). It replaces wording left over
  from planning.
- **`docs/agents/issue-tracker.md` says that no board value parks an issue**: parking is the
  `deferred` label, a `Gate` means waiting, and `Priority` only ranks.
