### Docs

- The pre-push checks in `docs/agents/open-pr.md` now run `npm run test:scripts` for a branch that
  changes only `.agents/skills/open-pr/settings/agents-md.md`, such as a reinstall of the shared
  skills. One of those suites reads the file, so a break now shows up before the push instead of on
  the pull request (#846).
