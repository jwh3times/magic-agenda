### Docs

- `docs/agents/local-runs.md` notes that a stale install can hide a unit-test failure as well as
  cause one: compare the installed versions with `package-lock.json` and run `npm ci` before
  investigating a test that is red only in CI.
