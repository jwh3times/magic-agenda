### Docs

- **`AGENTS.md` now names Completion History as a caller of the whole-Board Task reader (#738).**
  Its "Whole-Board Task reads" paragraph listed `useTasks.reload()` and the `DataSection` export as
  the users of `src/data/loadBoardTasks.ts`, but `HistorySection`'s Completion History reads through
  it too. The paragraph now names all three, as `docs/agents/state-and-sync.md` already did.
