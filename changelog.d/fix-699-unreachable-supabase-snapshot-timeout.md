### Fixed

- **Opening the app while Supabase is unreachable shows your saved Board within a moment, not
  after about 14 seconds.** The Supabase client retried each failed read after 1, 2 and 4 seconds,
  and the app makes two rounds of reads one after the other before the Board can show, so the
  "Offline." Board waited for both rounds of retries. The Board list, Tasks, Labels and settings
  now go straight to their saved copy when a read fails. The app still reloads them when the
  network returns, when the tab regains focus and when the live connection comes back. Export and
  Completion History, which have no saved copy, still retry (#699).

### Internal

- **The snapshot-fallback smoke test is no longer flaky.** It waited about 14 s for the
  "Offline." banner against a 15 s limit, and it timed out on a docs-only PR (#698). It now allows
  5 s, so a snapshot-backed read that loses `SNAPSHOT_READ_RETRY` fails every run.
  `docs/agents/merging.md` lists the signature and its remedy.
