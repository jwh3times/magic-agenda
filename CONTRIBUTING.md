# Contributing to Magic Agenda

Thanks for your interest! This guide covers how to set up, make changes, and submit them.

By participating, you agree to abide by our [Code of Conduct](./CODE_OF_CONDUCT.md).

## Getting set up

Follow the [Getting started](./README.md#getting-started) section of the README (Node 26+, a Supabase
project, `.env.local`). Then:

```bash
npm install
npm run dev
```

## Workflow

`main` is protected: **no direct pushes** — every change lands through a Pull Request whose checks pass.

1. **Open an issue first** for non‑trivial changes so we can agree on the approach.
2. Create a branch from `main` named `<type>/<issue#>-<slug>` (e.g.
   `feat/123-week-view-keyboard-nav`). Don't start the name with `release/` — that namespace is
   protected by a repository ruleset and the push will be rejected; use a prefix like
   `chore/release-vX.Y.Z` instead.
3. Make your change with tests (see below).
4. Ensure everything is green locally — these mirror the required CI checks:

   ```bash
   npm run format:check && npm run lint     # the "Format" check
   npm test                                 # the "Test" check
   npm run build && npm run worker:check    # the "Build" check
   # The "Functions" check: edge functions, run from inside supabase/functions (see below). The
   # parentheses keep the cd from leaking into the lines after it.
   (cd supabase/functions && deno fmt --check && deno check */index.ts && deno test)
   # The "Agents" check, every step in the job's order (see Agent configuration below):
   npm run test:scripts && npm run sync:agents:check && node scripts/check-skills.mjs
   npm run check:claude-md && npm run lint:agents && node scripts/check-docs.mjs
   ```

   Also write your changelog entries to `changelog.d/<branch-slug>.md` (see
   [Changelog](#changelog)) and verify them with the same script CI runs:

   ```bash
   node scripts/check-changelog.mjs        # the "Changelog" check
   ```

   There is deliberately **no local equivalent of the `Config` check**. It previews
   `supabase config push` against the production project with `supabase config diff`, which needs
   the production access token; running `config push` itself would apply your changes to
   production. Let CI preview it in the PR, and read the diff in the job log: the check is green
   whenever the diff ran, even when it lists pending production changes (see
   [When changing Supabase config](docs/agents/supabase-config.md)).

   `npm test` is deliberately hermetic — it mocks Supabase and never needs Docker, a database, or a
   network, so it says nothing about whether Row-Level Security itself still holds. If you touched
   a policy, a grant, or anything under `supabase/migrations/`, also run the separate integration
   suite against a real local stack:

   ```bash
   npm run test:rls:up   # starts a local Supabase stack (Docker; slow on the first run)
   npm run test:rls      # runs tests/rls/** against it
   npm run test:rls:down # stop it when you're done
   ```

   The `RLS` suite is a required CI check. See [Testing layers](./docs/agents/testing.md)
   for what it covers and how the separate required `E2E` check exercises the deployed preview.

5. Open a Pull Request against `main` and fill in the template. Satisfy the
   [required checks and merge rules](./AGENTS.md#required-checks-and-releases) before merging.
   No approvals are required, so you can self-merge once the checks pass and review threads are
   resolved.

## Versioning

Releases use three-part SemVer tags `v<major>.<minor>.<build>`, where the patch component is an
auto-incrementing build number. **Every merge to `main` is a release**: the `Version` workflow computes
the next version with [`scripts/next-version.mjs`](./scripts/next-version.mjs)'s rule, stamps the
merge's changelog section, tags the merge commit, and creates a GitHub Release — and Cloudflare's Workers Builds deploys the same merge, so a tag and a production
deploy are one and the same.

For normal merges, leave `package.json` on the current major/minor line and the build increments
automatically. To start a new major or minor line, set `package.json` to `x.y.0` and match
`package-lock.json` (two spots: the top-level `version` and the `packages[""].version` entry — don't
touch dependency entries that happen to share the number); if no `v<x>.<y>.0` tag exists yet, the
workflow releases `v<x>.<y>.0` exactly and does not force it to `v<x>.<y>.1`.

### Changelog

A branch never writes its entries into [CHANGELOG.md](./CHANGELOG.md) and never names the version
its merge will mint. It writes them to its own `changelog.d/<branch-slug>.md` fragment, grouped
under category headings with no version or date (see
[`changelog.d/README.md`](./changelog.d/README.md)). After the merge, the `Version` workflow stamps
the fragment into the merge's dated section, adds its compare link, deletes the fragment, and tags
the merge commit ([ADR 0005](./docs/adr/0005-stamp-changelog-on-tag.md)). A PR with no fragment,
such as Dependabot's, gets a one-bullet section from its PR title. Open PRs therefore merge in any
order without renumbering.

The required **`Changelog` check** runs [`scripts/check-changelog.mjs`](./scripts/check-changelog.mjs),
which fails when a fragment doesn't parse, or when the branch adds a version section of its own,
removes or renumbers one, adds entries to `## [Unreleased]`, or edits or deletes another merge's
fragment. The check doesn't read the body of a released section, so a change there rewrites
release history and only review catches it. The exceptions, such as a backfill section, are in
[Required checks and releases](./docs/agents/releases.md). Run it with:

```bash
node scripts/check-changelog.mjs
```

Agents can do the whole flow — write the fragment, run the checks, open the PR — with the `open-pr`
skill (see [AGENTS.md](./AGENTS.md)).

### Agent configuration

Claude Code and Codex read different files. Edit subagents in **`.claude/agents/`** and skills in
**`.agents/skills/`**. [`scripts/sync-agents.mjs`](./scripts/sync-agents.mjs) generates
`.codex/agents/` from the subagent sources and `.claude/skills/` from the skill sources. It also
writes the shared blocks in `AGENTS.md` and registers the guard hooks in `.claude/settings.json`.
After editing either authored tree, or any other source the script reads, run:

```bash
npm run sync:agents        # regenerate; commit the result
npm run sync:agents:check  # one step of the "Agents" check (the checklist above lists all)
```

Never hand-edit the generated trees — the script owns them, and the check fails on any file that is
missing, edited, or left over from a deleted source. See
[Agents, skills, and docs automation](./docs/agents/tooling.md) for the mapping.

The shared MCP servers are declared in `.mcp.json` (Claude Code asks you to approve them on first
use) and `.codex/config.toml` (Codex loads it once you trust the project). Both are hand-written:
change them together. See [MCP servers](./docs/agents/tooling.md#mcp-servers) for what is in them
and what is deliberately left out.

## Standards

- **Tests are required.** Pure logic (`src/data`, `src/dnd`, `src/theme`) is unit‑tested with Vitest;
  prefer **test‑first** for new behaviour and bug fixes (write a failing test, then make it pass).
  Reproduce bugs with a failing test before fixing. That unit suite mocks Supabase entirely, so
  Row‑Level Security — the app's only authorization boundary — has its own separate integration
  suite instead (`tests/rls/`, `npm run test:rls`, against a real local stack); see the note in
  step 4 above.
- **TypeScript strict** — no `any` escape hatches without good reason; `npm run build` type‑checks.
- **Formatting & linting** — Prettier + Oxlint, including TypeScript 7 type-aware and React Compiler
  rules. Run `npm run format` before committing; `npm run format:check` and
  `npm run lint` must both pass (together they are the CI `Format` check).
- **Line endings are LF everywhere**, enforced by `.gitattributes` — no editor or `core.autocrlf`
  configuration needed. If a checkout that predates `.gitattributes` shows Prettier line-ending
  failures, refresh it once with `git rm --cached -r . && git reset --hard`.
- **Styling model** — the UI uses per‑theme inline style objects (ported from the prototype), not a CSS
  framework. Match the surrounding code; keep theme branching in `src/theme`.
- **Commits** — clear, imperative messages ("Add week keyboard navigation"). Keep PRs focused.

## Conventions to honour

- **`'inbox'` ↔ `NULL`** — the `'inbox'` sentinel stays in app/DnD logic; map it to a `NULL` `day` only
  in the DB mappers (`src/data/mappers.ts`).
- **`order` is reserved SQL** → the column is `order_index`; `done` is derived from `status`, never
  stored. Reindex both source and destination on cross‑container moves.
- **`design/` is reference only** — the original prototype and the brand kit. Don't edit it or let formatters touch it
  (it's in `.prettierignore`).
- **Schema changes** go through a new file in `supabase/migrations/` (CLI‑managed) and **auto‑apply to
  production on merge** via the `Deploy Migrations` workflow; regenerate `src/types/database.types.ts`
  with `npx supabase gen types typescript --remote` once the schema is applied (bare `gen types`
  reads the local stack since Supabase CLI v3).

## Edge functions

Server-side code lives in `supabase/functions/` (Deno 2, not Node). Each function is a
directory with `handler.ts` (the testable request handler, or a `createHandler` factory for
it) and `index.ts` (the entry point, which wires in the production secrets, stores and clients
and calls `Deno.serve`); shared helpers live in `supabase/functions/_shared/`.
Every function holds the service-role key, which bypasses RLS, so each one checks its
caller itself before the key reaches any data: a user's JWT via `requireUser()`, the cron
bearer secret via `sameSecret()`, or a signed or capability token. `SECURITY.md`'s
"Where things live" says which function uses which.

- Test: `cd supabase/functions && deno test` (Deno only picks up the dir's deno.json from inside it; the CI `Functions` job does the same).
- Serve locally: `npx supabase start` (needs Docker), then `npx supabase functions serve <name>`.
- Deploy: automatic on merge to `main` via the `Deploy Functions` workflow.

Node tooling deliberately ignores this directory (the Oxlint config ignores it;
Vitest `test.exclude`) — Deno code doesn't parse under the Node toolchain. That same
`test.exclude` (in `vite.config.ts`) also carves out `tests/**`, which is not Deno code but a
second, non-hermetic Vitest project (`tests/rls/`, run separately via `npm run test:rls`) — see
above and [Testing layers](./docs/agents/testing.md).

## Project layout

See [Project structure](./README.md#project-structure) in the README.

Questions? Open a [discussion or issue](https://github.com/jwh3times/magic-agenda/issues). Thank you!
