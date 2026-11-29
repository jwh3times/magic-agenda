### Docs

- **The merging guide now names the AWS ECR rate-limit signature for a stack-start red.** The
  local Supabase stack pulls its images from `public.ecr.aws`, so a registry rate limit reads
  `error from registry: Rate exceeded` rather than Docker Hub's `toomanyrequests`. That is what
  PR #743's `RLS` red showed before the port 54322 bind failure. `docs/agents/merging.md`'s
  "Reading CI" entry names both signatures, still remedied by `gh run rerun <id> --failed`.
