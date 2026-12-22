### Docs

- The pre-push checks in `docs/agents/open-pr.md` now run `npm test` for a branch that changes only
  `public/_headers`, `public/auth-token-bootstrap.js`, `public/appearance.js`, a workflow,
  `supabase/config.toml` or `supabase/reviewed-functions.json`. Tests in that suite read those files,
  so a break in one now shows up before the push instead of on the pull request (#844).
