# AGENTS.md

This file provides guidance to coding agents when working with code in this repository. It holds
what applies to **every** change; the detail for one area lives in `docs/agents/`, listed under
[Area guides](#area-guides). Read an area's guide before changing that area.

## What this is

Magic Agenda is a drag-and-drop task board (calendar / week / agenda / kanban views — the four
`ViewName`s — recurring tasks, three visual themes, a per-Board calendar feed, and Boards shared
with invited members behind the `board-sharing` flag) built as a pure
React + TypeScript SPA on Supabase (Postgres + Auth), deployed as an assets-only Cloudflare Worker at
[magicagenda.app](https://magicagenda.app). Pages live in `src/pages/`: `BoardPage` (the app),
`SettingsPage`, `AdminPage` (aggregate-only, admins on an `aal2` session), `Landing` (the public
marketing page at `/` for signed-out visitors), `Login`, `AuthCallback`, `AuthConfirm`,
`ResetPassword`, `InvitePage` (the public `/invite` landing for Board Invitation links),
`UnsubscribePage` (the public `/unsubscribe` confirm page for Daily Agenda emails), and the
static legal pages `Privacy` / `Terms` (both rendered through
`src/components/LegalLayout.tsx`).

## Commands

```bash
npm run dev            # Vite dev server at http://localhost:5473 (ports: docs/agents/local-runs.md#ports)
npm run build          # tsc -b (typecheck) && vite build -> dist/
npm run worker:check   # dry-run the Cloudflare Worker deploy of dist/ (part of the "Build" job)
npm run worker:serve   # serve dist/ as that Worker, with its real headers, at http://127.0.0.1:41300
npm test               # vitest run (all tests once)
npm run test:watch     # vitest watch mode
npm run test:scripts   # the node:test suites (scripts/node-test-suites.ts): the canonical
                       # scripts' own and public/appearance.js's
npm run lint           # Oxlint, including TypeScript 7 type-aware linting
npm run lint:fix       # apply Oxlint's safe fixes
npm run format         # prettier --write (src, tests, scripts, and all .md; see .prettierignore)
npm run format:check   # prettier --check (the CI "Format" job runs this + lint)
npm run sync:agents        # regenerate .codex/agents, .claude/skills, AGENTS.md's shared blocks
                           # and the guard hooks in .claude/settings.json and .codex/hooks.json
npm run sync:agents:check  # verify they're current and docs/agents/guard.md parses ("Agents" CI job)
npm run lint:agents        # agent and skill sources stay tool-neutral (the "Agents" job runs this too)
npm run sync:main      # move public + private repos to main and fast-forward origin/main

# Run one test file, or one test by name in its file (a bare -t loads every file):
npx vitest run src/dnd/reorder.test.ts
npx vitest run src/dnd/useBoardDnd.test.ts -t "persists a cross-lane move"

# Database (Supabase CLI v3; project is linked). Bare commands target the LOCAL stack;
# --remote targets the linked (production) project:
npx supabase db push                                              # apply supabase/migrations/* locally
npx supabase gen types typescript --remote > src/types/database.types.ts
```

Tests are hermetic: `vite.config.ts` injects dummy `VITE_SUPABASE_*` and a placeholder
`VITE_TURNSTILE_SITE_KEY`; unit tests still mock browser integrations, so neither real service is
reached. Local dev needs a real `.env.local` (copy `.env.example`); `src/lib/supabase.ts` throws at
startup if the two `VITE_SUPABASE_*` vars are missing, while a missing Turnstile site key blocks
password sign-in, sign-up, and password reset requests.

The lint policy, the three test layers, and what each CI check actually runs:
[Testing layers and lint policy](docs/agents/testing.md).

## Required checks and releases

`main` is **protected: PR-only, no direct pushes** (no admin bypass; the release GitHub App is the
one bypass actor, for `Version`'s stamp commit). Land changes via a branch and a PR. Nine required status checks — `Format`, `Test`, `Build`, `Functions`, `Agents`, `Changelog`,
`Config`, `RLS`, `E2E` — plus the CodeQL gate must pass and review threads must be resolved; 0
approvals are required, so you can self-merge once green.

**Every merge to `main` is a release**, but no branch names its version: each PR writes its entries
to its own `changelog.d/<branch-slug>.md` fragment, never to `CHANGELOG.md`, and after the
merge the `Version` workflow stamps the fragment into the merge's dated section and tags the merge
commit (ADR 0005). The `open-pr` skill writes the fragment.

Version computation, the stamp commit, what the `Changelog` check enforces, the protected
`release/` branch namespace, and what each merge deploys:
[Required checks and releases](docs/agents/releases.md).

## Development flow

**Scope of “Tests are proven” below.** `/test-prover` skips RLS and E2E tests. Follow the
[manual proof steps](docs/agents/verification.md#tests-that-pass-for-the-wrong-reason) for those
tests and report the results in the PR body.

<!-- shared:development-flow -->

The flow skills are this repository's binding process for changing code. Read
`.agents/skills/open-pr/settings/dev-flow.md` (the routing, exemptions and issue linking) and
`docs/agents/dev-flow.md` (what this repository adds) before the first edit of a change, and
whenever no ready issue exists. `/ask-matt` maps the flow itself.

- **The gate.** Every code edit starts from a ready issue: an open `ready-for-agent` issue whose
  body is a `/to-spec` spec, a `/to-tickets` ticket or a Filing drift record (labelled
  `documentation`, with `## What's wrong`, `## What's needed` and `## Done when`), or that carries a
  `/triage` brief, or a `bug` issue worked through `/diagnosing-bugs`, which needs the number and
  no spec. With none, stop before the first edit and route the user. Reading code, running tests
  and answering questions need no issue.
- **Private work.** A ready issue in the private tracker counts. Its number stays out of the branch,
  the PR, commits and public issues, and it is closed by hand after the merge.
- **The human starts every phase.** `/wayfinder`, `/grill-with-docs`, `/to-spec`, `/to-tickets`,
  `/implement` and `/triage` stay user-invoked. At a phase boundary, name the next command, say in
  one line why, and wait. Inside a phase, use `/tdd`, `/code-review`, `/diagnosing-bugs`,
  `/domain-modeling`, `/codebase-design`, `/prototype` and `/research` whenever they fit. One
  exception, where `/deliver` is installed: a user who types it starts a delivery run, which takes
  the tickets on its list, and only those, from `/implement` to `/land` without stopping. No agent
  starts one.
- **Exempt from the gate:** dependency bumps, changes touching only docs and agent config, release
  prep, and an explicit user waiver recorded in the PR body as `Flow waived by the user: <reason>`.
- **Linking.** Branches are `<type>/<issue#>-<slug>`; the PR body opens with `Closes #N` or
  `Part of #N`.
- **The flow ends at `/open-pr`.** `/implement` stops at a commit; `/open-pr` refreshes the docs,
  writes the changelog and the PR body, and opens the PR (Claude Code's built-in `/ship` is a
  different command, outside this flow). When the user says to merge it, `/land` merges it
  and confirms its release. `/dependabot` reviews the open Dependabot PRs and hands the ones the
  user names to `/land`; nothing merges a Dependabot PR on its own. `/ask-matt` also routes to
  `/pr`, `/retro` and `/implement-spec`, which are not installed here.
- **Tests are proven, reds are read.** Before `/implement` commits a change that adds or changes
  tests, and in `/code-review`, run `/test-prover`: in a scratch worktree it reverts the fix and
  breaks its guards, and every new test must go red. `/open-pr` runs it too. `/land` and
  `/dependabot` read a red check with `/ci-triage`, which never re-runs anything.
  `/records-audit` checks the board, the trackers, the follow-up wiki and the changelog against
  each other; run it weekly, and `/what-next` says when it is due.
- **`/handoff` is the shared skill.** It parks the session for the next one, on either machine or
  harness, closes it out with `/end-session`, and `/lets-go` resumes it. It does not write the
  portable file `/ask-matt` describes, so a `/prototype` detour stays in the session or uses a
  branch.
- **A wizard is not the record.** A step only a human can take follows the `## Procedure` in
  `.agents/skills/open-pr/settings/human-follow-up.md`, whose instructions stand without the script.
- **Research goes where it is safe to keep.** `/research` findings that would expose private
  material go to the private companion, where there is one, never to an ignored folder with no
  repository behind it. Details of an unpublished vulnerability are a draft advisory, never a
  research file.

<!-- /shared:development-flow -->

## Architecture (the parts that span multiple files)

**When changing production host redirects or checking preview routing**, read the
[canonical-host runbook](docs/runbooks/canonical-host.md). It describes the two redirects to the apex:
a zone redirect rule for `www`, and an account-level Bulk Redirect for the bare `pages.dev` alias that
leaves deployment preview subdomains direct. The redirect JSON records only the Bulk Redirect;
a merge deploys neither. The two redirects have been live since 2026-09-09 (#299); confirm
with `node scripts/check-canonical-hosts.mjs <preview-url>`, which is the only thing that
shows what the edge is actually doing.

Pure SPA -> Supabase, no server of our own. Postgres **Row-Level Security is the only authorization
boundary** (every table default-denies; `user_settings` scopes to `auth.uid() = user_id`, while
`tasks`, `labels`, and the Board tables all scope through **Membership** — see
[Boards](docs/agents/boards.md)); the anon key
is public by design.

This paragraph said `tasks` scoped to `user_id` until #180, which was left behind by the v1.2.78
authorization cutover and contradicted by [Boards](docs/agents/boards.md) itself. Worth noticing
how it survived: it is the summary, so it is what a reader trusts before they know enough to doubt
it, and nothing executable depends on it. `tasks.user_id` was never an authorization input under the
Board model, and the column itself is gone (#197).

Dated security reviews live in `private/` — **git-ignored here, and a separate private Git
repository of its own** (the "private companion"), so it is absent from a fresh clone until
`npm run bootstrap:private` installs it. They are where accepted risks and open findings are
recorded, with the reasoning. If that directory is present, read the newest one before changing
auth, RLS, realtime publication, or the Edge Functions; several non-obvious decisions in this repo
(the redirect allow-list wildcards, tokens in `localStorage`, the realtime DELETE fan-out) are
accepted risks argued there, or for the Worker preview wildcard in `supabase/config.toml`, not
oversights to "fix". If it is absent, treat those decisions as
load-bearing and ask before changing them — **its absence never authorizes weakening a boundary**.

The companion's rules, in brief (`private/OPERATING-POLICY.md` is authoritative once it is
present): `private/.git` existing is the test for "installed", not the directory existing; pull it
`--ff-only` at the start of a session before trusting its index; never force-push it or
auto-resolve a divergence; and nothing in it — its **contents** — may enter this repository, an
issue, a PR, a log, or a chat transcript. **Its name and remote URL are not secret** (decided
2026-09-22): a private repository answers 404 to anyone without access, so the name discloses nothing
an outsider can use, and pretending otherwise was already false — `docs/plans/2026-08-25-private-companion-repository.md`
names it, as a live script's usage example did at the time, which is the natural thing to write. A rule contradicted by the files it governs protects nothing and teaches
readers to discount it. **The commit SHA of a push you just made** is likewise reportable, and the
operating policy requires it so the maintainer can confirm the push landed. Its staged diff is
likewise **inspected, not printed** — describe what changed and hand over the command, and the
maintainer reads it locally. Its durable records stay Markdown.
**1Password is the credential authority**, reached through the `op` CLI: `op://` secret
_references_ may cross into the companion's `onepassword/*.env.tpl` templates, but resolved values
may not appear in either repository. `private/` is `.prettierignore`d and outside every lint and
test project, so the public checks never see it. Contributors without access to the companion
work from public code and docs alone; see `docs/runbooks/maintainer-workstation-recovery.md` for
what a maintainer does on a new machine.

### Area guides

Each file under `docs/agents/` is the canonical account of one area. Read the guide before changing
the area it covers; do not rely on this page's summaries for it.

- [**Auth**](docs/agents/auth.md) — `src/auth/`, the blocking emailed-token bootstrap in `public/`,
  the `authGateway` seam (the only module that may call `supabase.auth`), PKCE vs. `#access_token`
  fragments, Turnstile on password auth and reset, single-use email-token redemption
  and the session-fixation guard, and the two-factor step-up gate.
- [**Boards, membership, attachments, and account administration**](docs/agents/boards.md) —
  `boards` / `board_memberships` / `account_profiles`, the Membership-scoped policies and column
  grants, the attachment upload command and quotas, `create_board` / `handle_new_user` /
  `handle_account_deletion`, task attribution, admin roles and feature flags.
- [**Labels and the import/export file format**](docs/agents/labels.md) — Board-owned Label
  vocabulary, Owner-only management, the retired Category bridge, and `src/data/exportImport.ts`
  import planning.
- [**Client state and realtime sync**](docs/agents/state-and-sync.md) — which provider mounts where,
  `BoardPage` / `TaskBoardContext` ownership, `useSyncedTable` and its four adapters, offline
  snapshots and the `hasSession` write-gate.
- [**Recurrence**](docs/agents/recurrence.md) — hidden Series definitions, materialized Occurrences,
  the pure planners in `src/data/series.ts`, the `Task` union, and the Rule fields (weekdays, count,
  Excluded Dates).
- [**Completion**](docs/agents/completion.md) — the Workflow Status vocabulary,
  `completionDecision()`, the database lifecycle trigger that is the record, and durable Archive
  plus Completion History (Settings → History).
- [**Drag-and-drop**](docs/agents/drag-and-drop.md) — the pure decision modules, dnd-kit as an
  adapter, the keyboard bindings, and why the unfiltered board must be the one passed in.
- [**UI: responsive layout, dates, and theming**](docs/agents/ui.md) — `useIsMobile()` branching
  instead of media queries, the timezone context, the inline-style-object theme model, and the
  reference prototype.
- [**Installable PWA and offline read**](docs/agents/pwa-offline.md) — the Settings "Install the
  app" section and the held `beforeinstallprompt`, the hand-authored service worker, network-first
  navigation, what is never cached, `lazyPage()` for every lazy-loaded page, the CSP in
  `public/_headers`, the `localStorage` snapshot envelopes, and Web Push: the `send-reminders`
  reminder sender and its browser-push-service endpoint allow-list. It also holds the
  Daily Agenda email: the `send-daily-agenda` sender, its once-a-day ledger, and the
  `daily-agenda-unsubscribe` endpoint.
- [**Testing layers and lint policy**](docs/agents/testing.md) — the hermetic unit suite, the RLS
  integration project, isolated-stack Playwright E2E plus deployed-preview probes, explicit Data
  API grants, and `.oxlintrc.json`.
- [**When changing Supabase config**](docs/agents/supabase-config.md) — `supabase/config.toml` is
  production, the CLI-version and auth-secret wiring, Turnstile, the two auth email templates, and
  retiring an Edge Function.
- [**Agents, skills, and docs automation**](docs/agents/tooling.md) — the two authored trees and
  their generated mirrors, `npm run sync:agents`, and which documents a change must keep aligned.
- [**Development flow**](docs/agents/dev-flow.md) — what this repository adds to the shared flow.
- [**Backups**](docs/agents/backups.md) — the nightly encrypted dump, what the bundle must contain,
  and what a restore actually requires.
- [**Merging**](docs/agents/merging.md) — reading CI, merging, everything "complete all follow ups"
  covers, several PRs at once, and dependency PRs.
- [**Local runs**](docs/agents/local-runs.md) — judging a local result, formatting, Edge Functions,
  this repository's host ports, the local stack, and the Windows machine's traps.
- [**Verification**](docs/agents/verification.md) — tests that pass for the wrong reason,
  checking specs, records and claims before reporting them, and reading production read-only.

### Required human follow-up

Whenever completed agent work leaves a required human action, follow
[the human follow-up workflow](docs/agents/human-follow-up.md) before reporting completion:
record or update a private follow-up issue labeled `ready-for-human`, place it on the private
board, and publish cross-linked step-by-step instructions in the private wiki. Verify all three
surfaces; report any access blocker explicitly. The final summary or a temporary wizard is not
the durable record. Keep private identifiers and contents within private surfaces.

### App / DB boundary conventions: get these wrong and data breaks subtly

- **`'inbox'` <-> `NULL`**: the app `Task.day` is the literal `'inbox'` (unscheduled) or `'YYYY-MM-DD'`.
  The `'inbox'` sentinel stays everywhere in app/DnD logic and maps to a `NULL` `day` **only** in
  `src/data/mappers.ts`.
- **`order` is reserved SQL** -> the column is `order_index`; the app keeps `order`/`korder`.
- **Workflow Status vocabulary is translated at the seam**: the app uses `completed`, while the
  database's frozen token remains `done`. Checklist Step `done` is independent and is stored inside
  `checklist` JSON.
- These conversions live entirely in `mappers.ts` (`rowToTask` / `taskToRow`). Everything else works in
  app-domain `Task` objects (`src/types/task.ts`).

**Task content limits live in `src/data/taskLimits.ts` and database CHECK constraints (#290).**
Consult both when changing editor validation, import payloads, or Task persistence. The editor
counts Unicode code points for title/description fields, matching PostgreSQL `char_length`, and
`intendSave` blocks invalid drafts, including those loaded from old snapshots. Database constraints
remain the boundary for imports and callers that bypass the editor.

Checklist size means UTF-8 bytes of PostgreSQL's canonical `jsonb::text`, including JSON escaping
and spacing. `checklistBytes()` mirrors that representation for the persisted fields;
`tests/rls/task_content_limits.test.ts` compares it directly with PostgreSQL and checks INSERT/UPDATE
refusals and exact boundaries. Keep this measure stable: `pg_column_size` depends on TOAST
compression, so the same logical content can have different stored sizes. Unit and editor coverage
lives in `taskLimits.test.ts` and `TaskEditor.test.tsx`.

**Due Moment is derived, not stored.** `src/data/dueMoment.ts` combines Scheduled Day, optional Due
Time, and the Account Timezone. Untimed Tasks become overdue at the next local midnight; timed Tasks
become overdue immediately after their wall-clock Due Time. `DueClockProvider` schedules the next
boundary for all rendered Tasks and catches up when the tab becomes visible. Inbox Tasks have no Due
Moment: editor and drag-and-drop moves clear Due Time atomically, imports reject the invalid pair,
and both `mappers.ts` and the offline snapshot reader defensively normalize older data. The
`tasks_due_time_requires_scheduled_day` CHECK is the database boundary; RLS integration coverage
lives in `tests/rls/task_due_moment.test.ts`.

**Whole-Board Task reads use `src/data/loadBoardTasks.ts`**: `useTasks.reload()`, `DataSection`
export and `HistorySection`'s Completion History. PostgREST can return success while capping rows,
so the reader pages in stable id order and checks exact counts and duplicate ids before publishing
any rows. A failed or inconsistent page returns no partial data. `useTasks` revokes its
successful-load flag on every reload, and Series plans can execute only after a complete
authenticated load; offline snapshots cannot authorize a definition deletion that cascades to unseen
Occurrences. Pagination is not a transactional snapshot: simultaneous edits with unchanged row
counts can still race across pages.

## When changing the schema

Add a new file under `supabase/migrations/`. Migrations **auto-apply to production on merge to `main`**
via the `Deploy Migrations` workflow (`.github/workflows/deploy-migrations.yml`, which runs
`supabase db push --remote --yes`); run `npx supabase db push` yourself only to apply to the local
stack (bare `db push` targets it since Supabase CLI v3, #640) or to get the schema in place before
regenerating types. Regenerate `src/types/database.types.ts` with `supabase gen types` once the
schema is applied (`gen types --remote` reads the linked project; bare `gen types` reads the local
stack). Keep the `mappers.ts` conventions above intact.
Prefer test-first for pure logic in `src/data` and `src/dnd` (these have thorough unit tests).

**Adding or dropping a column the client writes takes more than one release.** `Deploy Migrations`
races the Worker's deploy on every merge, and a client that sends a column the database lacks
gets `400 PGRST204` on every write. Adding one is a migration first, then the client, with a default
so the still-deployed client keeps writing valid rows. Dropping a `NOT NULL` column with no default
is three: relax it, stop sending it, drop it. [Labels](docs/agents/labels.md) and
[Client state](docs/agents/state-and-sync.md) record the cases that proved it.

**A new function migration must revoke EXECUTE from `anon` and `service_role` explicitly, never
only from `public` (#384).** `revoke ... from public` drops PostgreSQL's built-in PUBLIC grant and
nothing else. Production additionally carries legacy `pg_default_acl` entries granting all three
API roles EXECUTE on every function created in `public`, which a fresh local stack does not have —
so seven functions drifted while the required `RLS` check stayed green, because it can only see a
local stack. `supabase/reviewed-functions.json` is the shared expectation:
`tests/rls/baseline.test.ts` asserts it locally and `scripts/verify-function-grants.mjs` asserts it
against **production** in `Deploy Migrations`. Fix a failure there with a migration, never by
editing the expectation.

**A new function in `public` or `app_private` must also carry `set search_path = ''` and
schema-qualify every _schema object_ its body names (#390)** — PL/pgSQL variables like `new` are not
schema objects and stay bare, and `pg_catalog` is qualified for the rule rather than from necessity,
since it is on the implicit path regardless. That is now true of every reviewed function without
exception, so a new one without it is the anomaly, not one more case to weigh. The same
`reviewed-functions.json` / `baseline.test.ts` / `verify-function-grants.mjs` trio above enforces
this too, via the `config` field.

**A new foreign key needs a covering index, and a new table in `public` needs RLS enabled with at
least one policy — both are checked against production too.** The policy half is scoped to `public`
because that is the schema the Data API exposes: a table in `app_private` still enables RLS, and
having no policy there is the intended default-deny, not an omission.
`scripts/verify-schema-posture.mjs` runs alongside `verify-function-grants.mjs` in
`Deploy Migrations`, asserting RLS-with-a-policy, policy
role targeting and hoisted `auth.*()` calls, and foreign-key index coverage directly against
production (#397). `tests/rls/production_posture.test.ts` imports the same queries and comparisons
and runs them against the local stack, so the two can never ask different questions. **Which one
fails tells you what is wrong:** locally it is this branch's own migrations — a new table without
RLS, a new key without an index — and in `Deploy Migrations` it is production drift. Fix either
with a migration, never by widening an expectation. Detail: [Testing layers and lint
policy](docs/agents/testing.md).

Two standing rules for any table in the `supabase_realtime` publication (today `tasks`,
`user_settings`, `labels`, and `board_memberships`): **never put a secret or semantically meaningful value in the primary key**, because
DELETE events are fanned out to every subscriber without an owner check (Postgres cannot check access
to an already-deleted row), and **never `disable row level security`** on one — that is the single
change that would escalate the leak from primary keys to full deleted rows. See the header comment on
`supabase/migrations/20260704090000_realtime_tasks.sql`.

**A `not null default` does not protect a multi-row insert, and the reason is PostgREST rather than
Postgres.** PostgREST unions the keys across the rows of one batch and sends an explicit `NULL` for
every row that omits one, so a batch where _some_ rows name a column is refused on that column's
NOT NULL rather than taking its default. The app never meets this — `taskToRow` names every column
on every row, and the generated `Insert` type is what keeps it honest — but a test fixture or a
one-off script that varies its payload per row will, and the failure names the column rather than
the batch. Measured while adding `recur_weekdays`; `tests/rls/recurrence_rule_columns.test.ts`
inserts one row per case for exactly this reason and says so.

## Testing layers

Three layers, and each exists because the one below it cannot reach the failure: `npm test`
(hermetic Vitest under jsdom, Supabase mocked), `npm run test:rls` (a separate Vitest project
against a real local stack — where the authorization boundary is actually exercised), and
Playwright E2E. CI runs authenticated browser behavior against an isolated local Supabase stack and
the branch build, then runs `tests/e2e/preview.spec.ts` against the real Worker preview for
Cloudflare-specific headers, CSP, and service-worker behavior. None of the three ever reads
production; two dependency-free scripts do that separately, after every migration deploy (see
"When changing the schema" above).

What belongs in each layer, the RLS structural/baseline split, the E2E preview-URL and
encrypted-trace machinery, the a11y baseline's strict-equality rule, the visual canary merge gate
and Linux-baseline refresh, the explicit Data API grants, and what the production posture scripts
assert: [Testing layers and lint policy](docs/agents/testing.md).

## When changing Supabase config

`supabase/config.toml` and `supabase/templates/**` describe **production**, and merging to `main`
pushes them (`Deploy Auth Config`). Every edit there is a production change, not local scaffolding.
**Never run `supabase config push` locally** — it deploys straight to production, bypassing the PR
preview. **A green `Config` check means the diff ran, not that nothing is pending**: read the diff
before merging.

The `Config` preview job's exact invocation and when it skips, which `[db.pooler]` keys reach
production and the two settings left undeclared on purpose, the CLI-version and auth-secret wiring,
Turnstile, the email templates' constraints, and why deleting an Edge Function directory does not
delete the function:
[When changing Supabase config](docs/agents/supabase-config.md).

## Agents and docs automation

`AGENTS.md` is the **canonical agent guide**; `CLAUDE.md` is only an `@AGENTS.md` import so Claude
Code loads the same content. Edit `AGENTS.md` — never duplicate content into `CLAUDE.md` — and put
area detail in `docs/agents/` rather than growing this page. Keep `AGENTS.md` and `README.md`
aligned when a change affects project behavior, commands, or architecture. A change's release notes
go in the branch's `changelog.d/<branch-slug>.md` fragment, which `open-pr` writes, never in
`CHANGELOG.md` ([Required checks and releases](docs/agents/releases.md)).

The `code-reviewer` subagent; the [shared skills](#shared-skills); and the two authored trees whose
generated mirrors (`.codex/agents/`, `.claude/skills/`) must never be hand-edited:
[Agents, skills, and docs automation](docs/agents/tooling.md).

### MCP servers

The shared set is committed, so every contributor works with the same servers: `.mcp.json` (Claude
Code) and `.codex/config.toml` (Codex, once you trust the project) both declare **Context7**, for
current library docs, and nothing else. Change the two files together. GitHub goes through the `gh`
CLI rather than an MCP server, and a browser check uses whichever browser your harness provides.
The maintainer also runs the **Cloudflare API** server at user scope in both tools; it needs their
Cloudflare account, so it is not committed.

Two rules hold for every server, committed or personal:

- **No MCP server that returns secret values.** Credentials stay behind `op://` references resolved
  by `op run` / `op inject`, so the agent never sees a value. A 1Password MCP server was removed for
  exactly this reason.
- **No production change through an MCP server.** The database changes through migrations, Supabase
  config through `config.toml` and its deploy, and edge settings through their runbooks. The
  Cloudflare server is for reading; no Supabase MCP server is used.

Setup, and the servers deliberately left out:
[Agents, skills, and docs automation](docs/agents/tooling.md#mcp-servers).

## Backups

Supabase's own daily backups (Pro plan, kept 7 days) are the first route for a recent incident, but
they stay on the platform and hold no attached files. So `.github/workflows/backup.yml` also takes
a nightly logical dump with the files, GPG-encrypted on the runner before upload and kept
off-platform for 90 days. **Treat every artifact this repo uploads as public**: never add a step
that uploads anything unencrypted, and never echo dump contents to the log.

What the bundle must contain, why each verification assertion exists, and what restoring actually
requires: [Backups](docs/agents/backups.md).

## Agent skills

### Shared skills

<!-- shared:shared-skills -->

`end-session`, `handoff`, `lets-go`, `open-pr`, `land`, `dependabot`, `docs-updater`, `what-next`,
`test-prover`, `ci-triage`, `records-audit`, `memory-audit`, `deliver` and `tldr` install from
`jwh3times/skills`. Never edit them here. Reinstalling overwrites a local edit.
A fix goes upstream, and what they need to know about this repository goes in the settings files
under `docs/agents/`. Most skills propose missing settings on first run. To opt in to `deliver`,
the maintainer must write both held-path lists and allow runs in the merging guide on `main`.
See `.agents/skills/deliver/settings/delivery.md`.

The other shared skills come from one `mattpocock/skills` snapshot, pinned by commit: v1.3.2 plus
the unreleased upstream commits up to `4cf254eb8a`. It is the same in every repository, and its
skills are never edited here either: what they need to know goes in this file or `docs/agents/`.
Moving to a newer snapshot is a change in `jwh3times/skills`. Keep
`.agents/skills/` out of every formatter: `scripts/check-skills.mjs` fails when an installed copy
differs from `skills-lock.json`, or the lock from these commands.

Re-running the install is the update; never run `npx skills update`, which leaves `.claude/skills/`
linked to its source instead of copied:

```bash
npx skills add jwh3times/skills -s end-session -s handoff -s lets-go -s open-pr -s land -s dependabot -s docs-updater -s what-next -s test-prover -s ci-triage -s records-audit -s memory-audit -s deliver -s tldr -a codex --copy -y
npx skills add mattpocock/skills#4cf254eb8ad1036500595515332f8b3030c25cce \
  -s ask-matt -s code-review -s codebase-design -s diagnosing-bugs -s domain-modeling -s grill-me \
  -s grill-with-docs -s grilling -s implement -s improve-codebase-architecture -s prototype \
  -s research -s setup-matt-pocock-skills -s tdd -s teach -s to-questionnaire -s to-spec \
  -s to-tickets -s triage -s wait-what -s wayfinder -s wizard -s writing-for-agents \
  -a codex --copy -y
node scripts/sync-agents.mjs
```

`scripts/sync-agents.mjs`, `lint-agent-neutrality.mjs`, `check-docs.mjs`, `check-skills.mjs`,
`guard.mjs`, and `sync-main.mjs`, `next-version.mjs`, `check-changelog.mjs` and
`stamp-changelog.mjs` where this repository carries them, are canonical in `jwh3times/skills` with
their tests: fix them there, then copy them here.
`sync-agents.mjs` also writes the marked blocks in this file: change them in `jwh3times/skills`, not
here. It registers `guard.mjs` in `.claude/settings.json` and `.codex/hooks.json` to stop commands and
edits these rules forbid. In Codex, review and trust the entry in `/hooks` after installation and
whenever the entry changes. Codex skips untrusted hooks and lets `ask` through. This repository's
own additions go in `docs/agents/guard.md`.

<!-- /shared:shared-skills -->

### Issue tracker

Issues and specs live in GitHub Issues for jwh3times/magic-agenda. See `docs/agents/issue-tracker.md`.

### Triage labels

The default five-role vocabulary (needs-triage, needs-info, ready-for-agent, ready-for-human,
wontfix) **plus two of our own**. **`deferred`**: decided, and deliberately not now. This project
reaches that state often, and the five can't express it. It replaces `ready-for-agent` or
`ready-for-human` rather than joining them. **`blocked`**: the issue can't progress until the
condition it names is met. It sits beside `deferred`, `needs-info` or `ready-for-human`, never beside
`ready-for-agent`, and it moves together with the board's `Gate`. What can be picked up now is
`ready-for-agent` without `blocked`. See `docs/agents/triage-labels.md`.

### Domain docs

Single-context layout: `CONTEXT.md` + `docs/adr/` at the repo root. See `docs/agents/domain.md`.
