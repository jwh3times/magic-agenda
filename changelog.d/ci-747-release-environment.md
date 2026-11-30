### Security

- **Only workflows on `main` can read the release App's private key.** The key that lets the
  `Version` workflow push its stamp commit past the `main` ruleset was a repository secret, which a
  workflow on any branch could read. It is now a secret of the `release` environment, whose
  deployment-branch policy admits only `main`, and the `Version` job runs in that environment. The
  environment and its policy are set in repository settings. `docs/agents/releases.md` says where
  the key lives.
