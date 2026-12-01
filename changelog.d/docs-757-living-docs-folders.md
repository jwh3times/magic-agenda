### Docs

- **`docs/agents/tooling.md` no longer calls `docs/runbooks/` the only living folder under `docs/`
  (#757).** It called runbooks "the exception" to the archived plans and specs, while
  `docs/README.md` lists four living folders: `agents/`, `runbooks/`, `adr/` and `cloudflare/`. The
  paragraph now says that `docs/research/` is historical too, that several folders are living, and
  that `docs/README.md` says which are which, without repeating that list. It keeps the rule that a
  runbook changes in the same PR as what it describes. In `docs/README.md`, the `agents/` bullet's
  list of process docs now reads as examples ("such as"), since it names only five of them.
