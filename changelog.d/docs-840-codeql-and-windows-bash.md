### Docs

- `docs/agents/merging.md` covers a pull request blocked with every required check green because
  CodeQL never analyzed it: how to tell that from a pending or failed run, a finding, a fork or a
  neutral check, and the empty-commit recovery that worked on #838, which needs the maintainer's
  approval each time (#840).
- `docs/agents/local-runs.md` explains which `bash` the tests that spawn it get on Windows, where
  PowerShell can pick the WSL launcher and fail nearly all of them, how to check, and a standalone
  run to try. The intermittent timeouts are still open in #834 (#840).
