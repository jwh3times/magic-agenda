### Docs

- **The Doc map now routes the client state and sync code and Edge Function changes to the docs
  that describe them (#778).** A change to `useTasks`, `useSettings`, `useSyncedTable`,
  `SettingsProvider`, the offline snapshot, realtime or undo in `src/data/` now points the docs
  refresh at `docs/agents/state-and-sync.md` (and, for the `localStorage` snapshot envelopes, at
  `docs/agents/pwa-offline.md`); `TodayProvider` and `DueClockProvider` point at
  `docs/agents/ui.md`; and a change to an Edge Function's file layout or caller check points at
  `CONTRIBUTING.md`'s "Edge functions" section. Two recent refreshes found those docs only by
  searching their text.
