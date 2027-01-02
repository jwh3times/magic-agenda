# Testing layers and lint policy

The three test layers, what each is allowed to touch, and the lint policy the `Format` job enforces.

`npm test` is the fast unit/component suite: Vitest under jsdom with Supabase mocked, and it is
**hermetic by contract** — it must never need Docker, a database, or a network. `vite.config.ts`
injects dummy `VITE_SUPABASE_*` values to enforce that, pointed at port 1 — privileged, and
nothing listens there — plus a placeholder `VITE_TURNSTILE_SITE_KEY`, so an unmocked call fails fast
with `ECONNREFUSED` rather than reaching
the local stack, which is live whenever `test:rls` is running. Keep `tests/**` excluded from
that project.

DOM matchers are registered in `src/test/setup.ts` with `expect.extend`; their Vitest 5
`Matchers<R, T>` types live in `src/test/domMatchers.d.ts`. Keep these together when upgrading
the test stack: jest-dom 7.0.1's Vitest adapter still augments the older `Assertion<T>` interface,
and global Jest matcher declarations do not supply Vitest 5's types. `domMatchers.test.ts`
checks runtime registration and synchronous/asynchronous return types; run the TypeScript
build as well as Vitest to verify the type assertions.

`npm run test:rls` is a **separate Vitest project** (`vitest.rls.config.ts`) running integration
tests in `tests/rls/` against a real local stack — start one with `npm run test:rls:up`. It is
where the authorization boundary is actually exercised: RLS is the only thing standing between
one user's rows and another's, and every unit test mocks it away. Its tests come in two kinds,
split across two files, and the distinction matters when adding one.

**`test:rls:up` goes through `scripts/rls-up.mjs` rather than calling the CLI directly, and the
reason is production auth secrets.** `config.toml` enables SMTP against `smtp.resend.com` through
`env(RESEND_API_KEY)` and Turnstile through `env(TURNSTILE_SECRET_KEY)`, so a local GoTrue started by
a shell holding real keys can send real email from a test stack — and the documented way a
maintainer holds production credentials is
`op run` with the production-operations template, which is exactly that shell. The script injects
the same dummy values CI's stack step does, **over** the ambient environment rather than under it:
`{ ...DUMMY_ENV, ...env }` would read as a sensible default and would hand the real key straight
back. The two sets are kept identical by `scripts/rls-up.test.mjs`, which parses the workflow and
compares them, rather than by a note here asking someone to remember (#296).

The Turnstile replacement is Cloudflare's published always-pass **test** secret, paired with
`XXXX.DUMMY.TOKEN.XXXX` only in `tests/rls/helpers.ts`. This is necessary because enabling CAPTCHA
also protects password sign-in, which the admin-created RLS fixtures still use to obtain ordinary
user sessions. A made-up secret cannot validate any token; a production secret must never enter the
local stack. The test secret accepts no production token and keeps fixture authentication
deterministic.

`structure.test.ts` holds **catch-alls** that need no knowledge of any particular table and hold
forever: RLS enabled everywhere, every RLS-enabled table has a policy, no security-definer views,
every table reachable by the Data API roles, a newly created table reachable by _none_ of them, and
every realtime-published table keyed on uuid only. That last one is the machine-checkable half of
the publication rule in [When changing the schema](../../AGENTS.md#when-changing-the-schema) —
DELETE fan-out caps its payload at the primary key, so the PK is the entire content of a
cross-tenant broadcast, and a `text` PK on a published table (an email, a slug, a board name) is
the realistic version of that mistake. It follows the publication rather than
assuming `public`, and it treats a published table with _no_ PK as a failure too: under replica
identity DEFAULT that table publishes no old record, so deletes stop reaching subscribers and the
client reducer silently diverges.

`baseline.test.ts` holds **baselines** — the security posture as it is _today_, asserted by strict
equality in both directions, so changing it is a deliberate act with a diff attached. Three of
them: every function in `public` with its definer flag / `search_path` / whether it carries its own
ACL / exact non-owner `EXECUTE` grantees, every schema reachable by the Data API roles, and every
policy that applies to `PUBLIC`
because it names no role. `set_updated_at` was the last function EXECUTE-able by `PUBLIC` via
PostgreSQL's default; #384 made it owner-only with the other invoker trigger functions, and #390
gave it the empty `search_path` it was still missing — so the `search_path` column is now uniform
across every entry, and a new one without it reads as the anomaly rather than as one more
exception to remember. **The `PUBLIC`-policy baseline is now empty as well**: it was seven, then
three after the authorization cutover replaced the `tasks` policies with Board ones naming
`authenticated`, and #385 retargeted the last three (`user_settings`, the oldest policies in the
schema) while giving them `(select auth.uid())` for the advisor's `auth_rls_initplan` lint. So that
assertion has become the strong form — no policy in `public` applies to `PUBLIC` at all — and a new
policy that omits its `to` clause fails a test instead of being added to a list. Retargeting is the
half worth re-checking rather than assuming: `anon` was already denied by predicate, so excluding it
by role must not turn "zero rows" into a `42501`, which `useSettings` branches on. This paragraph used
to also record `handle_new_user` as `security
definer` with `search_path=public` rather than the empty path a definer should have, and as
EXECUTE-able by `PUBLIC` — that was the
"specific point in the board work" the surrounding prose said it would stop being tolerable at:
`handle_new_user` is hardened now (empty `search_path`, EXECUTE revoked from `PUBLIC`), and the two
lifecycle functions the board work added beside it (`handle_account_deletion` and `create_board`,
both `security definer`) are hardened the same way from birth. `create_board` is `security definer`
in `public` rather than `app_private`, which the baseline's own docstring now spells out as a second
case rather than an exception: a **policy helper** belongs in `app_private`, but a **client-invoked
RPC** cannot live there at all, because `[api] schemas` lists only `public` and `graphql_public` and
PostgREST refuses an unlisted schema with `PGRST106` even for `service_role`. `app_private` now
exists: account administration introduced it for `is_admin()`, and the admin dashboard added
`require_admin_session()` beside it. The two dashboard RPCs, `admin_stats()` and `admin_users()`,
follow `create_board` into `public` (see [Boards](boards.md)).
Each remaining weakness is tolerable for a specific reason stated in the file; recording them is
what turns "someday" into a line someone has to delete. A baseline that _shrinks_ is a failure too:
that means it is stale and the smaller set must be committed.

Of the catch-alls, the definer-view check asserts over an **empty set** today because `public` holds no views, so the
option-spelling parser it depends on lives in `tests/rls/reloptions.ts` and is tested directly in
`reloptions.test.ts` — the same split that makes `src/sw/policy.ts` testable when `src/sw.ts`
itself cannot be. `policy.test.ts` runs inside `npm test` (the `Test` job) and `reloptions.test.ts`
only under `npm run test:rls` (the `RLS` job); **both jobs are required checks and both run on every
PR**, so `isSecurityInvoker` is genuinely gated. This paragraph previously recorded the opposite —
that `RLS` was neither required nor had ever executed — which was true when written and is no longer:
verified 2026-07-29 against the ruleset and six consecutive successful `RLS` job runs. The CLI is pinned as an exact
`supabase` devDependency rather than through `supabase/setup-cli`, because every call goes
through `npx`, which ignores a PATH binary in favour of a local one and otherwise installs
`latest`.

**A fourth thing runs where none of these can reach: production itself (#384, #397).** Every
posture assertion above is made against a _freshly migrated local stack_, which is the only
database CI can reach — and that is a weaker claim than it looks. Production carries legacy
`pg_default_acl` entries a fresh stack does not, which is how seven functions drifted while the
required `RLS` check stayed green. Two dependency-free scripts run in `Deploy Migrations`, after
`supabase db push --remote --yes`, reading production read-only through the Management API:
`scripts/verify-function-grants.mjs` for function posture against `supabase/reviewed-functions.json`,
and `scripts/verify-schema-posture.mjs` for RLS being enabled with a policy behind it, policy role
targeting and hoisted `auth.*()` calls, and every foreign key having a covering index.

Three things about that second script are worth knowing before changing it:

- **The local suite imports its queries and its comparisons rather than restating them**
  (`tests/rls/production_posture.test.ts`). The first failure mode of a production check is the
  obvious one — local proves nothing about production. The second is quieter: a production query
  that asks a subtly different question from the local one, so the two disagree and nobody can tell
  which is right. Sharing the text removes that by construction, and it means the required `RLS`
  check proves the SQL parses before it is ever pointed at production.
- **A foreign key is covered when an index's leading key columns equal its columns as a set.**
  Comparing per column falsely reports `tasks.label_id` and `tasks.recur_parent_id` — both belong
  to composite keys led by `board_id` — and comparing sequences falsely reports an index whose
  leading columns are the right ones in a different order, which a btree serves identically because
  the lookup constrains every column with equality.
- **The workflow fires on `supabase/migrations/**`,** so production is verified on every _migration_
  deploy. Drift introduced with no migration is caught on the next one rather than when it happens;
  closing that would mean a scheduled run, which has not been decided.

Both steps run _after_ the push, so a failure is an alarm on a state that already exists rather than
a gate that prevented it. Fix production with a migration; never widen an expectation to match what
production happens to have.

Playwright is the **third layer**, split at the deployment seam because the two adapters prove
different things:

- `playwright.config.ts` runs the authenticated smoke, accessibility, and visual suites against a
  branch build backed by an isolated local Supabase stack. CI creates a confirmed fixture account,
  builds with the local anon URL/key and Cloudflare's always-pass test site key, and serves `dist/`
  on localhost. The matching test secret lives only in the local GoTrue container. Production data
  and production CAPTCHA are never part of this adapter.
- `playwright.preview.config.ts` runs `tests/e2e/preview.spec.ts` against the real Worker preview of
  the pull request's head commit. These signed-out probes own everything `vite preview` cannot reproduce:
  `public/_headers`, external-resource CSP, service-worker behavior, and whether every icon the
  page and the manifest name is served as an image (Cloudflare answers a missing file with the SPA
  shell and a 200). Run them with
  `E2E_PREVIEW_URL=<preview> npm run test:e2e:preview`. They also run against the app served
  locally as that Worker, which applies `_headers` as Cloudflare does: build
  with Cloudflare's always-pass Turnstile site key, start `npm run worker:serve`, and use
  `E2E_PREVIEW_URL=http://127.0.0.1:41300`. That is a check before pushing, not a replacement for the
  deployed preview.
- `playwright.worker-upgrade.config.ts` runs `tests/e2e/worker-upgrade.spec.ts` locally via
  `npm run test:worker-upgrade`: one origin (`http://127.0.0.1:41301`) starts in Cloudflare Pages
  mode (`308 /index.html -> /`, `_headers`, `200` SPA fallback) and switches in-place to the local
  Miniflare Worker from `npm run worker:check` to rehearse the installed-app upgrade and open-tab
  recovery (#867).

`npm run test:e2e` is CI-oriented: it assumes `E2E_BASE_URL`, the local Supabase anon values, the
fixed local account credentials, a migrated stack, and a branch build are already prepared. The
workflow is the supported orchestration and `scripts/e2e-local-setup.ts` deliberately requires
`GITHUB_ENV`; mirror those workflow steps only when diagnosing the authenticated adapter locally.
The preview command above is independently runnable and needs no account credentials.

**Running E2E locally.** Start the stack (`node scripts/rls-up.mjs`), apply this branch's migrations
(`npx supabase db reset`, which targets the local stack by default since Supabase CLI v3; the
restored backup does not), then provision the accounts with
`GITHUB_ENV=<file> npx tsx scripts/e2e-local-setup.ts` and load that file into the shell. Build
with those values, serve with `npx vite preview --host 127.0.0.1 --port 4473` (plain `vite preview`
binds IPv6 localhost only), and run `npx playwright test --project=chromium`. **No reset was
needed between runs when measured (#572):** three consecutive full `chromium` runs on one stack
all passed on 2026-11-04, and the account kept its Board throughout. The failure #572 reported was
never reproduced. If the signed-in page ever
says "No boards yet", global setup stops at once rather than spending its minute on the toolbar,
and counts the account's active Memberships to say which case it hit. None means stack state, and
the message names the reset and setup commands above. Some means the app read a Board list that
exists and got no rows, which points at a grant or policy, and a reset does not fix it. A failed
load is a third case: since #629 it shows the "Couldn’t load your board" error screen with Retry
rather than the empty state, and global setup stops on that too, quoting what the screen said.

**The drag tests' hover retry warns when it fires (#644).** The `cancelling a drag (#583)` tests in
`smoke.spec.ts` carry the Inbox card with `hoverOutOfInbox`, which hovers again if the first hover
leaves the card in the Inbox. That keeps them steady, and it would also hide what #586 is waiting
for: a hover that did nothing during a drag. So when the retry fires, the test records a
`hover-retry` annotation, and CI's `scripts/hover-retry.ts` reporter shows it as a **"Hover retry
(#586)" warning** in the run's annotations, naming the test, the lane and the attempt count. A run
where every hover worked first time shows none. Look for it in the run summary or the `E2E` job's
annotations, never in an artifact: the warning carries nothing from the page, and traces stay
encrypted (below). When one turns up, take it to #586. The reporter is listed in
`playwright.config.ts` only for CI, so a local run shows no warning; its pure part is tested in
`scripts/hover-retry.test.ts`.

**The Content-Security-Policy is asserted at two layers, and neither replaces the other (#407).**
`scripts/csp-headers.test.ts` parses the policy as written in `public/_headers` and asserts, case
by case, the directives individual features depend on — it names the feature rather than the
directive, because a reader tightening the policy can already see the directive and not what dies.
It also pins `script-src` to an exact list, so loosening it fails too, as a hash or
`'unsafe-inline'` would (#853). It runs in `npm test`, so it fails in seconds on the branch.
`tests/e2e/preview.spec.ts` asserts the same `img-src` directive on the header **Cloudflare actually
served**, which additionally covers the file being renamed, not copied into `dist/`, or overridden
elsewhere. Both call `cspSources` from `scripts/csp.ts`, deliberately shared so the two cannot
drift.

Why it needs asserting at all: **jsdom enforces no CSP**, so the entire component suite passes
against a policy that refuses the resources those components load. Attachment thumbnails are the
live example — they are `<img>` elements pointed at signed Supabase Storage URLs, governed by
`img-src` alone, and `AttachmentsSection`'s `onError` degrades a refused image to the same `FILE`
placeholder a PDF shows, so a wholly broken board still looks approximately right.

**`X-Robots-Tag` is asserted at two layers as well (#865).** `public/_headers` sends `noindex` by
hostname, on `*.preview.magicagenda.app` only. `scripts/robots-header.test.ts` runs the file through the
simulator `cf` ships, for every host in `cloudflare.config.ts`, and fails if a production host would
send the header, which would take the site out of search with nothing on the page to show it.
`tests/e2e/preview.spec.ts` asserts that the real preview sends it on pages and assets. That probe
skips on `http://127.0.0.1:41300`, which the rule never matches.

The Turnstile preview probe requires the final challenge script response and a challenge frame in
Playwright's frame tree, then rejects failed challenge-host requests or console errors. The frame
lives in a closed shadow root, so a DOM locator cannot see it. Do not replace the browser probe with
a source-text assertion alone: the latter checks the intended header, while only the preview proves
Cloudflare served it and the browser accepted both the script and frame. The test deliberately does
not require a solved challenge; Cloudflare documents automated browsers as unsupported for managed
production challenges.

**The preview probes ignore Cloudflare Web Analytics failures, decided by URL host (#794).** Cloudflare
injects the analytics beacon at serve time, and its failures leave the app unaffected (the
"CLOUDFLARE WEB ANALYTICS" note in `public/_headers`). `collectErrors` drops a console error whose
location, or any URL in its text, is on `cloudflareinsights.com` or a subdomain, and the
service-worker probe drops such URLs from its `requestfailed` list. The location matters because
Chrome's `Failed to load resource: net::ERR_FAILED` names the failing URL only there, so a filter on
the message text alone lets it through. The rule lives in `scripts/cloudflare-analytics.ts`,
unit-tested in `scripts/cloudflare-analytics.test.ts` under `npm test`. It matches the host, never a
substring, so a real refusal of a URL that only mentions the host in a query string still fails the
probe; keep it that way rather than widening the match.

**The preview probes reach the preview only through the browser (#866).** Bot Fight Mode is on for the
whole `magicagenda.app` zone, the previews included, and Cloudflare allows no exception for one
hostname. On a CI runner it challenged each request sent from Node (`request.get()`,
`route.fetch()`) and none the browser sent. The challenge is an HTML page, so a probe that reads the
body must first check that it is the app, as `servedPage()` does. A local run never shows this.

**Finding the preview is not obvious and the obvious way does not work.** This repo has no GitHub
Deployments, and the `Workers Builds: magic-agenda` check links only to the Cloudflare dashboard. The
address is in Cloudflare's comment on the pull request, in a base64 JSON block above the visible table
that names each full commit. `scripts/preview-url.mjs` waits for the check, then for the row naming the
head commit, and answers that deployment's own address,
`https://<first 8 of the deployment id>.preview.magicagenda.app`. A branch's address is refused,
because it follows later pushes. Cloudflare deletes a branch's previews after the merge, so an
address in a merged pull request answers 500.

- **The comment lags the check** (6 s, measured on #860), so a green check beside a row for another
  commit, or beside a row that isn't `Deployed` yet, means wait. After two minutes it fails and says
  what the comment showed.
- **Only Cloudflare's own bot account is believed.** Anyone can comment on a public pull request.
- **The block is undocumented.** `scripts/preview-url.test.mjs` reads it from real recordings in
  `scripts/preview-url.fixtures.json`, and any other shape fails, naming the commit. It never falls
  back to another preview or to production. If Cloudflare changes the block, record a new response;
  the way out of the comment altogether is Cloudflare's API, with a token.

**Playwright traces are GPG-encrypted before upload, and that is not optional.** A trace records the
Supabase request headers verbatim, including `authorization: Bearer <JWT>` in full for the E2E
account — and this repository is public, so anything a job uploads is downloadable by anyone. It is
the same constraint that makes `backup.yml` encrypt its dump, and the fix is deliberately the same
shape (`--symmetric --cipher-algo AES256`, a no-op check, a round-trip check). If
`E2E_TRACE_GPG_PASSPHRASE` is absent the traces are **discarded, not uploaded** — losing a debug
artifact beats leaking a credential, and gpg would otherwise cheerfully "encrypt" with an empty
passphrase. `globalSetup` is outside Playwright's per-test trace setting, so it starts context
tracing itself and writes a screenshot plus trace under `test-results/global-setup/` on failure;
that location is what routes setup failures through the same encryption step. Do not replace this
with a plain upload of `test-results/`. The general rule: **treat every artifact this repo uploads as
public**, and check what a new one actually contains before adding it.

E2E still uses `workers: 1` within a run because every signed-in test shares one local account and
realtime seeding mutations can race across workers. Runs for different PRs may execute concurrently;
only a superseded run of the same PR is cancelled. Non-PR events and fork PRs report success from
inside the gate step, never through a job-level `if:` that would leave the required check pending.

`scripts/e2e-local-setup.ts` briefly uses the **ephemeral local** service-role key to create the
confirmed fixture users — the main account and, since #437, an invitee (`E2E_INVITEE_EMAIL` /
`E2E_INVITEE_PASSWORD`) that `invitation.spec.ts` invites to the main account's Board. The invitee is
replaced first, because an invitee left on that Board by a local run would make account deletion
refuse to replace the owner. **A UI sign-up cannot be driven on this stack**: it runs production's
`config.toml`, whose SMTP targets `smtp.resend.com` with a dummy key, so the confirmation email
fails; hence pre-confirmed accounts. It never writes that key to `GITHUB_ENV`; only the local anon URL/key and
fixed local-only credentials cross into later steps. A production service-role key must never enter
CI. The fixture now meets the branch's own freshly migrated schema, eliminating the former
one-release lag where a schema PR tested its client against production's previous schema.

**The E2E stack runs with `board-sharing` enabled, as production has since 2026-09-29 (#494).**
`e2e-local-setup.ts` upserts the flag with the runbook's own SQL over the local `DB_URL`:
`feature_flags` grants nothing to `service_role`, and the E2E account is deliberately not an admin
(an admin sees sharing whatever the flag says). Before this, every signed-in spec, a11y scan, and
canary saw the pre-sharing app: no **Members…** button, no member fetch on the board. Waiting for
that button is now how a Settings scan or screenshot knows the flags have loaded. `members.spec.ts`
drives the panel as an Owner (an invitation created in the UI, then a member label set and
cleared), and `fixtures/invitee.ts` signs the invitee in, joins it to the Board, and removes it
again. Any spec that adds the invitee must remove it before finishing: on a Board with two members
the board shows "Assigned to me" and the Assignee picker, which would change every later scan and
screenshot.

Five non-obvious constraints on the specs themselves. Four cost a real debugging pass; the fifth
is a deliberate tradeoff worth understanding before it costs one:

- **Seed data is dated relative to today.** `Board` anchors on today and `CalendarView` renders a
  fixed 42-cell grid around that month, so an absolutely-dated row is in the database and on no
  screen. The a11y baseline no longer keys on CSS target paths, but `page.clock` is still pinned
  and the seed anchor pinned to match — for a different reason: `nested-interactive` is counted one
  per rendered card, so an unpinned clock could place a seeded task on a day the fixed 42-cell grid
  doesn't carry that month, silently dropping it from the count. (`color-contrast` no longer needs
  this: its counts are zero in every cell state axe can judge, and the states it can't are held by
  numeric tests instead; see "What the scans can't judge" below.) The two must move together,
  because the clock moves only the browser while `seedBoard` runs in the test process in real time.
- **`document.fonts.check()` cannot detect the CSP regression.** It returns true for a family with no
  `FontFace` registered at all, which is exactly the broken state. The font assertion iterates
  `document.fonts` instead. (There is also no font named `Inter` in this app.)
- **`context.setOffline(true)` + `page.reload()` works, and its `net::ERR_FAILED` was a bug in the
  app (#284).** This bullet used to say CDP offline emulation failed the navigation before the
  worker was consulted. It never did. The worker answered with a precached shell that Pages had
  redirected (`/index.html` -> `/`), and a navigation may not be answered with a redirected
  response. A local build passed because `vite preview` does not redirect. The worker serving the shell offline
  is now covered in `tests/e2e/preview.spec.ts`, against the deployed preview. The smoke suite's
  snapshot test still aborts only Supabase, because that is the condition `useTasks` guards. The
  lesson: a failure attributed to the test tool deserves the same reproduction on a second
  environment as one attributed to the app.
- **A scan that races a loading state scores clean, it does not merely miss content.** `<Spinner/>`
  is `position: fixed; inset: 0`, and axe's `isModalOpen()` heuristic treats any absolute/fixed
  element covering ≥75% of the viewport as an open modal. `landmark-one-main` and
  `page-has-heading-one` both carry `passForModal: true`, so they pass for free against a loading
  screen. That is how the original baseline came to hold a single `region: #root` entry for
  `settings` and nothing else: it never scanned the settings page. Every scan waits for real
  content. Settings is now scanned in all three themes (#464) — labels `settings-cork`,
  `settings-brutal`, and `settings-glass` in `EXPECTED_LABELS`, with `parseScanCallSites` expanding
  every per-theme `<surface>-${theme}` loop — because Settings' controls are themed and a contrast
  failure there is per-theme. **The open task editor is scanned per theme too (#486)**:
  `editor-cork`, `editor-brutal`, `editor-glass`. It had never been scanned, which is how two of its
  controls and the dialog itself shipped with no accessible name, and its secondary text at 3.37:1.
  Its baseline holds the board's three `nested-interactive` cards and its one
  `label-content-name-mismatch` card, which sit behind the modal.
  **So is the open Members panel (#494)**: `members-cork`, `members-brutal`, `members-glass`, with
  the invitee joined for the scan so an Owner's per-member controls (role, Name…, Remove…) and the
  unassigned-reminder opt-in are on screen.
  **So are the other three views at the desktop viewport (#611)**: `week-<theme>`, with the Inbox
  open, `agenda-<theme>` and `kanban-<theme>`. The bulk action bar is scanned there in cork alone
  (`bulk`), because it's theme-neutral on purpose. Each waits for the search bar, which is shut on a
  phone until its button opens it, and each view scan also waits for something only that view draws,
  because the Calendar shows the same three cards.
  **So is a Completed card (#613)**: `completed-<theme>` seeds the first card Completed
  (`seedBoard({ completed: true })`) and opens Kanban, where every column then holds a card. The
  shared seed completes nothing, and must keep completing nothing, because every other scan's and
  canary's counts are measured against it. That is how a Completed card's whole-card fade took cork's
  and brutal's chips below 4.5:1 without any scan seeing it. `theme.test.ts` holds a Completed
  card's chips and title on every opaque paper too, compositing any fade it carries over the page,
  and cork's `COMPLETED` stamp, whose translucent red had read 2.3–2.8:1 on every paper.
  **The phone layouts are scanned at 390×844 (#570, #565, #576)**, because every other scan runs at
  the desktop viewport and nothing that renders only at or below the 760px breakpoint reaches axe
  otherwise. Each waits for something only the phone layout can satisfy, so a lost viewport can't
  pass as a desktop scan.
  - **Per theme:** the Calendar Board with the controls shut (`phone-board-<theme>`) and open
    (`phone-controls-<theme>`) and on an empty day (`phone-empty-<theme>`); the Week, Agenda and
    Kanban views, the Week one with the docked Inbox open (`phone-week-<theme>`,
    `phone-agenda-<theme>`, `phone-kanban-<theme>`); the task editor (`phone-editor-<theme>`);
    Settings with its Labels section (`phone-settings-<theme>`); and an active filter, with the
    header's marker and the bar's `Clear` (`phone-filtered-<theme>`).
  - **One theme, cork:** the bulk action bar (`phone-bulk`), which is theme-neutral on purpose, and
    Settings' Install the app section in its iPhone steps (`phone-install-ios`) and Install button
    (`phone-install-prompt`) states, which add no colour pair the Settings scans haven't met. The
    button state uses a simulated `beforeinstallprompt`.
  - **Not scanned at phone width:** `CommandPalette` and `ShortcutHelp`, which open only from a
    keyboard; the phone Calendar's Inbox tab, which shares the day panel's chrome; the bulk bar's
    delete confirmation; the install banner's Install button state; `BoardSwitcher`'s create form;
    the Members panel; the signed-out pages; and `AdminPage`, which only an admin reaches.

  The header of `tests/e2e/a11y.spec.ts` says why each baselined family is accepted, and names any
  entry that's pending.

  `FREEZE_ANIMATION` is injected before every scan because `page.clock` does not stop
  CSS animations and a drifting glass blob turns a `color-contrast` violation into an `incomplete`.

  **What the scans can't judge (#579).** A zero `color-contrast` count means no violation among the
  nodes axe could decide on, not that every colour passes. axe returns a node it can't decide on as
  `incomplete`, which the baseline ignores. Measured at `PINNED_DAY` on the month grid, it judged
  every day number in brutal but 1 of 43 in cork and 14 of 43 in glass on the desktop, and none of 42
  in either on the phone. Two reasons account for nearly all of them: `bgGradient`, a translucent
  cell over cork's dotted page or glass's blobs, and `shortTextContent`, any single character, so
  days 1 to 9 everywhere outside brutal. The out-of-month numbers in both themes and cork's today
  number were all below 4.5:1, and no check had ever judged them. Anything off screen when a scan
  runs can go unjudged too, such as the phone Kanban's columns other than the first (#615).

  So `scan()` logs a `color-contrast incomplete: N (reason count, …)` line for every surface,
  unasserted because it moves with seed data and layout. A colour that lands on a translucent
  surface, or as a single character, needs a numeric test in `src/theme/controls.test.ts`, which
  composites it over the theme's page with `src/test/contrast.ts`. The pages outside a Board draw
  from the public-page palette rather than a Theme, and their numeric test is
  `src/theme/publicPalette.test.ts` (#801; see [UI](ui.md#theming-is-an-inline-style-object-model-not-css)).
  The day numbers in every cell
  state, and the phone's selected day, have one. So do Settings' secondary and success text
  (#624), which cork's translucent card hid the same way: 67–90 `bgGradient` nodes on each cork
  Settings, Members and Install scan, against 0–4 in the other themes. Its hints, dimmed with
  `opacity`, read 3.6:1 there. They are now drawn in the theme's `mutedFg` and the notice in its
  `successFg`, both held to 4.5:1, and `mutedFg` also on the inset panel Admin's phone account list
  sits on (#642). `dimmedText()` (`src/test/dimmedText.ts`) fails the Settings, Members,
  Invitations, calendar-feed, Admin and `DailyChart` render tests if text slips back to opacity,
  because an opacity's contrast depends on where it is used, so no token check can hold it. On
  Admin those render tests are the only guard, since no scan reaches that page. These numeric
  tests use the page's base colour and leave out cork's grain dots and glass's blobs, so they check
  a representative background, not the worst one.

  The board, editor and bulk scans left 20–68 unjudged nodes each in cork and glass. #625 listed
  them by compositing each node's ancestor fills in the browser, from a temporary dump in `scan()`
  that was not kept. Below 4.5:1 were cork's board panels (the Inbox, the phone panel and a Kanban
  column: 2.68–4.23:1, the legal links lower) and the search bar's toggled-on controls (glass
  3.49:1, cork 4.46:1). Panel, weekday-header and filter-bar tests now hold them. When the dump was
  rerun after the fix, the only board text left under 4.5:1 was the ✓ in a checkbox. That's a
  state graphic, which needs 3:1, and it reads 3.74–3.87:1. That last result comes from that one
  measurement, and no test holds it. Since #802 the tick is the kit's `done` icon, an SVG stroke in
  the same colours, so axe's colour-contrast rule no longer judges it at all.

- **The a11y baseline asserts counts by strict equality, in both directions.** A count that rose is
  a regression; a count that FELL means the baseline is stale and the lower number must be
  committed. That second direction is deliberate — tolerating it is what lets a ratchet's ceiling
  drift above reality — but it has one confusing consequence: any merge that lands without an E2E
  run (for example, a fork PR) and incidentally reduces a count leaves the next PR red for a number
  it did not cause. The fix is always to commit the lower number. `E2E_A11Y_UPDATE_BASELINE=1` can
  regenerate the complete baseline against the isolated local adapter; no production account is
  involved.

### Visual regression canaries

`tests/e2e/visual.spec.ts` (#280) screenshots seventeen surfaces: landing on desktop and mobile, landing on desktop and Login in the Light Appearance (#803; Turnstile masked), the calendar in each of the three themes, week and kanban in `cork`, the task editor, settings, the phone Calendar in each of the three themes (#565), and (#359) a keyboard-focused card in each theme. The visual layer is an inline-style-object model with per-theme branching, so there
is no stylesheet to review and no CSS tooling that applies — these screenshots are the only
mechanical check that a token change did not wreck a theme. They are no check on a subtle colour
change, which passes them (see the tolerance below); the numeric contrast tests above hold specific
colours to 4.5:1. Every canary that opens the board seeds `seedBoard({ occurrence: true })` (#804):
a hidden Series definition whose Rule ends on the pinned day, and one Occurrence on that day, so
every Theme's phone Calendar, and the Cork Week and Kanban, show an Occurrence's repeat badge (the
desktop Calendar's short cell scrolls it out of sight). Ending the Rule there leaves materialization
nothing to add. The settings canary, the a11y scans and the smoke suite leave it off, because
their counts are measured against the three shared rows.
These things about them are load-bearing:

- **They are part of the required `E2E` merge gate, and they do not get a job of their own.**
  `playwright.config.ts` splits the local suite into two projects over the same browser: `chromium`
  (smoke + a11y) and `visual`. The `E2E` job runs them as consecutive gated steps, reusing the same
  branch build and local stack. A changed or missing baseline fails the required check while the
  always-running diagnostic steps add a warning, write the job summary, and upload candidate PNGs.
  The `visual` project writes to `test-results-visual/`, not `test-results/`, because
  Playwright clears `outputDir` at the start of every invocation and the second step would otherwise
  wipe the gated run's traces.
- **Baselines are generated on the Linux CI runner only.** A baseline rendered on Windows or macOS
  bakes in that platform's font rasterization and turns every CI run into a diff.
  `snapshotPathTemplate` puts the platform in the filename (`tests/e2e/__screenshots__/<name>-linux.png`),
  so a local run on another OS reports a missing baseline rather than a false mismatch.
- **A missing baseline behaves differently locally and in CI, on purpose.** The config sets
  `updateSnapshots: 'none'`, so a local run never writes a baseline silently. But under `'none'`
  Playwright writes **nothing** for a missing baseline — no `-actual.png` — which #280's first CI
  run measured: ten failures and not one usable image, only generic `test-failed-1.png` captures
  that are neither full-page nor taken with the screenshot options, and so are not baselines. CI
  therefore passes `--update-snapshots=missing`. Under it the canary **still fails** ("writing
  actual"), and Playwright writes the new baseline at its real path **plus an identical
  `-actual.png`** — measured on the second run. A committed baseline is never overwritten, so a
  changed one still fails and yields `-actual.png` beside `-expected.png` and `-diff.png`. The
  collect step classifies both: an untracked file under `tests/e2e/__screenshots__/` is a new
  baseline, and an `-actual.png` counts as a change only when no baseline of that name was just
  written, so a new canary is not reported twice.
- **Only PNGs leave the runner.** `test-results-visual/` also holds a trace zip for every failed
  canary, and a trace stores the Supabase `authorization: Bearer <JWT>` header verbatim — the reason
  the gated run's traces are GPG-encrypted. The collect step copies PNGs alone into the uploaded
  `visual-diffs-*` artifact. No surface renders the account email and the seeded board is fixture
  text, but the artifact and the committed baselines are public, so inspect every image.
- **Determinism is shared with the a11y scans, not duplicated.** `tests/e2e/fixtures/determinism.ts`
  holds `FREEZE_ANIMATION`, `settle()`, and the pinned clock day. Both specs assert something that
  moves when a page is not settled, so a second copy of those rules is how the two would drift into
  measuring different pages. Settings is the one surface with several independently loading
  sections; its canary waits for every `Loading…` placeholder to disappear and for History's empty
  state before it screenshots. **Every canary pins the clock, the signed-out ones included.** The
  landing preview is not seeded, but `src/data/mockTasks.ts` dates its cards from `new Date()` and
  the footer year reads the same clock, so the two landing canaries, which once skipped
  `page.clock.setFixedTime`, matched on every run until the week moved past their baselines and then
  failed on every PR by a few hundred pixels on the date labels (#365). No `seedBoard` runs there,
  so no anchor has to agree with the pin. A diff confined to dates means an unpinned clock, not a
  regression: fix the pin rather than refreshing the baseline, which would only hide it for a week.
  **The signed-out canaries and scans pin the colour scheme too (#803).** The pages outside a Board
  follow the device until a visitor picks an Appearance, and Playwright emulates a light device by
  default, so the signed-out blocks of `visual.spec.ts` and `a11y.spec.ts` set `colorScheme: 'dark'`
  and a nested `light` block sets `colorScheme: 'light'` (`landing-desktop-light`, `login-light`;
  the a11y labels `landing-light`, `login-light`). A landing canary that turns warm white means that
  pin was lost, not a regression.
  **The landing surfaces wait for `landingReady()`, not just the heading (#498).** The live board
  preview is a separate lazy chunk behind a blank placeholder, so a page with its heading can still
  be showing the placeholder. A canary that raced it captured the empty box, and at the time a
  shorter page too. The a11y landing scan and the deployed-preview console-error probe use the same
  wait. An empty preview box in a landing candidate means this wait was bypassed, not a regression:
  never commit that image as a baseline. **The placeholder and the preview now share one reserved
  height (#499)**, `PREVIEW_HEIGHT` in `src/components/landing/previewHeight.ts`, which the
  preview's cells stretch to fill, so the swap no longer moves the page. `smoke.spec.ts` holds the
  chunk back with `page.route`, measures the placeholder, and fails when any theme renders at another
  height at 360, 390, 761, or 1280 px. When it fails, raise the reservation rather than loosening
  the test; the landing canaries change with it.
- **Anything the board derives from a task's id must be fixed in the seed, and the tolerance
  must be absolute.** Card tilt is `rotOf(task.id)` in cork and brutal, and ties in a lane are read
  in id order, so a seed that let the database mint fresh UUIDs gave every run a different board.
  `seedBoard` therefore inserts `SEEDED_IDS`, and fixed ids for the opt-in Occurrence and its
  Series. That was found the hard way: the kanban canary matched
  on one run and differed by 14,936 pixels on the next. The other cork/brutal canaries drifted too
  and passed only because the first cut's `maxDiffPixelRatio: 0.01` (≈9,200 px on a 1280×720 page)
  forgave a small card rotating — which means it would have forgiven a real regression of the same
  size. The cap is now `maxDiffPixels: 50`, which bounds how many pixels may differ by more than
  Playwright's per-pixel `threshold`, left at its default of 0.2. **That threshold absorbs small,
  deliberate colour changes as well as rendering noise, so a green canary is no evidence either way
  about a colour change.** #624 redrew cork's Settings hints in a darker brown and `settings-cork`
  did not change. #579 brightened glass's out-of-month day numbers from 2.5:1 to 4.7:1 and neither
  glass calendar canary changed, while its bigger cork changes tripped four cork canaries and both
  `landing-*` ones. Check a colour change with a numeric contrast test (see "What the scans can't
  judge" above) or by comparing before and after screenshots yourself. **One matching run proves
  nothing about stability**; a new or reseeded canary needs two consecutive matching runs before it
  is trusted.
- **`@playwright/test` is pinned to an exact version and ignored by Dependabot.** A Playwright bump
  changes the bundled Chromium, which invalidates every baseline, and a bot cannot refresh
  baselines: a Dependabot bump would sit red until someone did it by hand anyway. Upgrade it by
  hand, and refresh the baselines in the same PR. The `E2E` job **does** run on Dependabot PRs —
  they come from a branch in this repository, and since #368 the job needs no secrets — so an
  `@axe-core/playwright` bump that changes the counts fails there, as #546 did. The one thing a
  Dependabot run lacks is `E2E_TRACE_GPG_PASSPHRASE`, which GitHub withholds from the `dependabot`
  actor, so its failure traces are not uploaded; reproduce locally instead.

#### Refreshing the visual baselines

The CI run produces the candidate images, so no separate workflow is needed. (A `workflow_dispatch`
that commits them with `GITHUB_TOKEN` was the original design and does not work: pushes made with
that token trigger no workflows, so every required check on the new commit would sit waiting.)

1. Push the change and let the PR's `E2E` job run. When anything is new or changed, the required
   check fails, its job summary lists the candidates, and a
   `visual-diffs-<run-id>-<attempt>` artifact is uploaded.
2. Download it: `gh run download <run-id> -n visual-diffs-<run-id>-<attempt> -D visual-diff`. The
   artifact mirrors repository paths.
3. **Open every image and confirm it shows the intended surface and nothing sensitive.** This is the
   human-in-the-loop step the design keeps on purpose.
4. Accept them:
   - a **new** baseline is already at `visual-diff/tests/e2e/__screenshots__/<name>-linux.png` —
     copy it to the same path in the repository;
   - a **changed** one is `visual-diff/test-results-visual/**/<name>-actual.png` — copy it to
     `tests/e2e/__screenshots__/<name>-linux.png`, after comparing it with its `-expected.png` and
     `-diff.png`.

   Ignore any `test-failed-*.png`: those are Playwright's generic failure captures, not baselines.

5. Commit and push before merge. The next `E2E` run must report every canary matching and pass.

**Data API grants are explicit, per table, full stop** (`20260729100000_explicit_data_api_grants.sql`)
and must stay that way. `config.toml` sets `auto_expose_new_tables = false` explicitly, so new
tables, views, sequences, and functions never inherit Data API grants merely because a CLI or cloud
default changed. A migration that adds a table must grant it explicitly right there; the fourth
structural test (`tests/rls/structure.test.ts`, "every table in public is reachable by the Data API
roles") is the backstop that catches one that doesn't. The function baseline separately pins every
non-owner `EXECUTE` grantee, because merely checking for an explicit ACL cannot distinguish a
reviewed grant from an inherited `anon` or `service_role` grant. Note `anon` is granted deliberately:
RLS, not the grant, is what denies it, and `useSettings` depends on an unauthenticated select
returning zero rows rather than an error.

That fail-closed premise was **not** true until `20260729190000`. `pg_default_acl` in `public`
granted `anon` and `authenticated` full DML on every future table, inherited from the legacy
auto-expose era, so any table shipped without `enable row level security` would have been
world-readable and writable through the public anon key. That migration revokes them for the
`postgres` role, which is what both migrations and the Studio table editor (pg-meta connects as
`postgres`) create through. **`authenticated` is revoked for the same reason as `anon`, not as
belt-and-braces**: signup is open, so `authenticated` is `anon` plus one free registration.
`service_role` is deliberately left alone — the Edge Functions hold the service key precisely to
cross this boundary. **But the service key crosses RLS, not privileges**: tables granted nothing,
like `boards` and `board_memberships`, refuse it with `42501`, and no local test runs an Edge
Function end to end (the stack excludes `edge-runtime`). A function reaching such a table goes
through a `service_role`-only definer, and the RLS project calls that definer as `service_role`
(#447, `tests/rls/deletion_commands.test.ts`).

**This paragraph used to call that a production-only problem, "invisible to CI, which always
builds a fresh database whose defaults are already restrictive". That was wrong** (#283, measured
2026-09-10). A freshly reset local stack carries the same permissive defaults, and the evidence is
inside the baseline: `anon`'s entry for `postgres`-created tables is exactly
`MAINTAIN,REFERENCES,TRIGGER,TRUNCATE`, the full set minus precisely the four privileges that
migration revokes — and a `pg_default_acl` entry exists only because something altered it. So the
migration is load-bearing in CI too, and the fifth structural test ("a newly created table is NOT
reachable by the Data API roles by default") passes **because of it**, not because a fresh database
is benign. The same mistaken claim still appears in that migration's own comment; it is left there
because an applied migration is a record of what ran, not a place to correct after the fact.

**One residual gap, by necessity:** `supabase_admin` carries the same permissive defaults and
`postgres` is neither superuser nor a member of that role, so the migration's second statement
raises `insufficient_privilege` and is skipped with a notice. Objects the Supabase platform itself
creates in `public` as `supabase_admin` are still auto-granted — and it is wider than tables:
sequences and functions are permissive too, so a platform-created function in `public` is
`EXECUTE`-able by `anon` by default. Nothing this repository can run will change that; the refusal
is structural rather than environmental.

**It is an accepted risk, and it is watched.** #283 was closed as not planned on 2026-11-13:
exposure today is zero, because every table here is created as `postgres`, by a migration or the
Studio table editor, so none inherits the `supabase_admin` defaults. Asking Supabase support would
change one project's platform role defaults, not close the gap. `baseline.test.ts` pins the whole
`pg_default_acl` picture for `public` by strict equality, and separately asserts that the
`supabase_admin` alter still fails with `42501`. #283 reopens on any of three triggers:

1. **The `42501` refusal stops**, because `postgres` has gained the membership and a migration could
   revoke the defaults. Watched: the `42501` assertion fails.
2. **Supabase starts creating platform tables in `public`.** Not watched by the baseline, because
   creating a table changes no `pg_default_acl` row. It is caught only in part: a table in `public`
   without RLS and a policy fails `production_posture.test.ts` locally and
   `verify-schema-posture.mjs` after each migration deploy, and a platform-created table would
   likely be one.
3. **This project needs a table in `public` created as a role other than `postgres`**, which means
   anything but a migration or the Studio table editor. Not watched; nothing automated can see it,
   so it is a rule for whoever adds such a table.

The strict-equality baseline still fails the day Supabase tightens or loosens the defaults
themselves; that is a signal to re-read #283, not just to commit the new set.

The fifth structural test still connects as `postgres` and still cannot create a table as
`supabase_admin` — that has not changed, and is why the baseline reads the ACL directly instead.

One residual is wider than #283's own summary and worth knowing before adding a sequence:
**`postgres`-created sequences still grant `UPDATE` to `anon`**, which is enough for `nextval()`.
The migration revoked table DML only. Inert today — `public` holds no sequences, every key being a
uuid — but a default ACL is a template, so it applies to the first one anybody adds.

## Lint policy

`.oxlintrc.json` owns the entire lint policy. `options.typeAware` delegates semantic rules to
`oxlint-tsgolint`, whose compiler engine is TypeScript 7, while Oxlint's category-specific
`react/*` rules cover the React Compiler diagnostics. `react/invariant` and `react/todo` stay off:
they report compiler bugs and skipped optimizations rather than app violations, and the removed
`react/react-compiler` rule filtered both by default. `react/hooks` also stays off because
`react/rules-of-hooks` already owns that check. `react/config` and `react/gating` are not enabled
because the Oxlint binary does not register them: 1.79's schema advertised both while its binary
rejected them, and 1.82 (checked 2026-09-12, #349) neither lists them in its schema nor registers
them. **Revisit them when the binary registers them, not on every Oxlint upgrade** — a
version-pinned trigger refires on each Dependabot bump whether or not anything changed, which is
how the earlier wording went stale unnoticed. To check, enable one in a scratch config and run
`npx oxlint -c <config> <file>`: an unregistered rule fails with
`Rule 'config' not found in plugin 'react'`, exactly like a misspelled one.
Since 1.86, `react/purity` treats a zero-argument `new Date()` as impure (#495). In render, read the
clock once in a lazy `useState` initializer. A handler passed bare through a custom component's
prop (`onAction={…}`, not a DOM `onClick`) also counts as render-time code, so wrap it in
`useCallback` rather than suppressing the rule.

Since 1.91, `react/immutability` can reject an effect- or callback-local `let` that a closure
reassigns later: a cleanup's `cancelled = true`, a handler's pending frame id, an async capture
(#654). It fires when the same callback also passes a function prop into another call. Hold the
value in a field of a `const` object (`const request = { cancelled: false }`) rather than
suppressing the rule. The behavior is identical, and the field form lints clean.
`options.reportUnusedDisableDirectives` makes stale inline suppressions errors, so every exception
remains tied to a diagnostic it actually covers. A small explicit React correctness set covers
invalid keys, props, and DOM children, while a test-file-only Vitest override rejects focused or
structurally invalid tests. Generated Supabase types and Deno Edge Functions stay outside the Node
lint project.
