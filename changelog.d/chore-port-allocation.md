### Internal

- **Local servers use this repository's own host ports.** `npm run dev` now serves on 5473 and
  `vite preview` (local E2E and the CI `E2E` job) on 4473, both with `strictPort`, so a port
  already in use stops the server instead of moving it off the auth redirect allow-list. The
  `localhost` redirect entry in `supabase/config.toml` moves from 5173 to 5473, which also changes
  production's allow-list on merge. The local Supabase stack keeps 54320–54329; Mailpit's SMTP and
  POP3 ports are now set explicitly and the edge-runtime inspector moves from 8083 to 54328.
  `[storage.analytics]` now matches production (enabled, `max_namespaces` 10), so this merge's
  config push leaves Analytics Buckets as they are.
  `docs/agents/local-runs.md` gains a Ports section listing every port and where it is set.
