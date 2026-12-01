### Docs

- **The `docs/` folder index now names every folder (#754).** `docs/README.md` described six of
  the eight. `superpowers/` now sits with the historical plans and specs, with the same frozen
  lifecycle. `cloudflare/` is in the living group as the desired production redirect
  configuration, which a merge does not deploy: the canonical-host runbook applies and checks it.
  The Doc map gains a matching entry for `docs/cloudflare/production-redirects.json`.
  `docs/agents/tooling.md` lists `docs/superpowers/` among the archives. The Doc map's ADR entry
  now says that `frozen` applies to the docs refresh, and that ADRs are maintained through
  `domain-modeling`. That stops ADRs from reading as a living folder and a frozen one at once.
