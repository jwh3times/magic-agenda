# Workspace

Settings the shared `end-session`, `handoff`, `lets-go`, `open-pr` and `docs-updater` skills read
(installed from `jwh3times/skills`; each skill's `settings/` folder defines them). Each `##` heading
is one setting.

## Private companion

`private/` — an independent Git repository (not a submodule), git-ignored here and cloned by
`npm run bootstrap:private`. `private/.git` existing is the test for "installed", not the directory.
Repository: `discover: git -C private remote get-url origin`. `private/README.md` indexes it and
`private/OPERATING-POLICY.md` binds it. Nothing in it — its contents — may enter this repository, an
issue, a PR, a log or a chat transcript; a bare commit SHA may.

## Safe-to-remove paths

- `test-results/`, `test-results-visual/`, `playwright-report/` — Playwright output. Traces in
  `test-results/` hold a bearer token for the E2E account: delete them, never attach them anywhere.
- `dist/` — build output (`npm run build`).
- `.cloudflare/` — what `npm run worker:check` writes from `dist/`.
- `supabase/.temp/pgdelta/` — a regenerable schema-diff cache, and the only cache under
  `supabase/.temp/`.
- `*.tsbuildinfo` — the incremental typecheck cache; deleting it only makes the next `tsc -b` slow.

## Never-remove paths

- `.env.local` — local Supabase credentials; `.env.example` is a template, not a backup.
- `private/` — the companion checkout; its uncommitted work exists nowhere else.
- `tests/e2e/.auth/` — Playwright storage state for the E2E account.
- `supabase/.temp/` (all but `pgdelta/`) and `supabase/.branches/` — Supabase CLI link state.
  Deleting it unlinks the project, and relinking needs the database password.
- `node_modules/`, `supabase/functions/node_modules/` — reinstallable, but not cleanup.
- `.superpowers/` — workflow scratch that may still be mid-flight: ask first.

## Dev stack

`npx supabase status` shows the local stack; `npm run test:rls:down` stops it — only when this
session started it (`npm run test:rls:up`). Left running, the hermetic unit suite has something live
to reach by accident.

- **Never run:**
  - `npx supabase config push` — it deploys straight to production; the `Config` CI job previews it
    and the `Deploy Auth Config` workflow applies it on merge.
  - `npx supabase db reset --remote`, or any `--remote` write (or its deprecated `--linked` /
    `--project-ref` form) outside a documented runbook. Since Supabase CLI v3 a bare command targets
    the local stack, so `--remote` is what reaches production.
  - `npx supabase db query --remote` without `--read-only`: it runs arbitrary SQL against
    production. Reading production is `--read-only`, as
    [Verification](verification.md#reading-production) describes.
  - `npm run workers-builds:deploy`, `npm run workers-builds:preview`, or `cf deploy`,
    `cf previews deploy`, `cf workers versions create`, `cf workers deployments create` or
    `cf workers triggers deploy` without `--dry-run`: they change Cloudflare with this machine's
    sign-in. Only Workers Builds deploys.
  - Any Supabase CLI command with `--yes` (or `SUPABASE_YES` exported) against a hosted target:
    v3 asks before every hosted change and defaults to **no**, and `--yes` is the only thing that
    skips that question.

## Generated-config check

`npm run sync:agents:check && node scripts/check-skills.mjs`; regenerate with `npm run format`, then `npm run sync:agents` — in that
order, since `.claude/agents/*.md` is formatted and is the source for `.codex/agents/*.toml`. Run
it always: it is quick, and the required `Agents` check runs it.
