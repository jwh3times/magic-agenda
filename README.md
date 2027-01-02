# Magic Agenda

A tactile, multi-user task board — a draggable sticky‑note calendar that syncs across your devices.

[![CI](https://github.com/jwh3times/magic-agenda/actions/workflows/ci.yml/badge.svg)](https://github.com/jwh3times/magic-agenda/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](./LICENSE)

🔗 **Live:** [magicagenda.app](https://magicagenda.app)

Magic Agenda turns a desktop calendar/kanban board into a real product: sign up, get a private board
that persists and syncs, and organize tasks by dragging sticky notes across days and columns — in one
of three hand‑built themes.

## Features

- **Four views** — Calendar (month), Week, Agenda, and Kanban (To Do / In Progress / Completed). Set
  your default view in Settings — that's where you land when you open the app; whichever view you
  switch to during a session is remembered for that browser tab.
- **Three themes** — Cork (corkboard), Neon‑Brutalist, and Aurora‑Glass — each with its own typography,
  shadows, and feel. Your choice persists.
- **Drag‑and‑drop** — reorder within a day/column and move tasks across days, the week, columns, and the
  inbox, with a floating drag ghost (powered by [dnd‑kit](https://dndkit.com)).
- **Bulk multi-select** — Ctrl/⌘-click cards or turn on **Select**, then move the selection to a day
  or the Inbox, set its status or color, or delete it at once. Deleting recurring occurrences skips
  them in their series rather than letting them come back.
- **Undo** — completing, deleting, dragging, rolling forward, or a bulk change shows a toast with
  **Undo** for six seconds. Undo restores your earlier version, even over a change made on another
  device in the meantime, and says so.
- **Rich task editor** — title, description, Note Color, an optional Board Label (or Unlabeled),
  checklist, status, schedule, an optional due time, a pin toggle for priority, and PNG, JPEG, GIF,
  WebP, or PDF attachments up to 10 MiB each. Each Board can hold up to 1,000 attachments and
  100 MiB total.
  Tasks allow 500-character titles, 20,000-character descriptions, up to 200 checklist items within
  64 KiB of serialized checklist data, repeat intervals from 1 to 366, and repeats that end after
  1 to 1,000 occurrences. The editor provides feedback; database constraints also enforce these
  limits for imports and direct API writes.
- **Custom Labels** — create, rename, recolor, reorder, and delete your board's Labels from
  Settings → Labels; the five starter Labels are ordinary, editable definitions, not built-ins.
  Deleting a Label leaves its tasks in place and Unlabeled.
- **Search & filter** — by text, Label (including Unlabeled), status, and a "Pinned" quick filter; non‑matching
  cards hide live.
- **Command palette, quick-add & keyboard shortcuts** — press Ctrl+K (⌘K on a Mac) for a command
  palette: type "groceries tomorrow" to add a task straight onto tomorrow, or switch views and themes
  and jump to today. On the board, `n` starts a new task, `t` goes to today, `1`–`4` switch views,
  `/` searches, and `?` lists every shortcut. Numeric dates follow your browser's date format, and
  single-letter shortcuts can be turned off in Settings → Keyboard shortcuts.
- **Recurring tasks** — daily / weekly / monthly with an interval, specific weekdays for a weekly
  repeat, and an end that is either a date or a number of repeats. Materialized over a rolling
  90‑day horizon, with **this‑occurrence vs. all‑future** edit and delete semantics. Each
  occurrence's card carries a repeat badge.
- **Due times & priority pins** — give a task an optional time of day (shown as a card chip and
  sorted first in the Agenda) and pin the notes that matter most, with a themed visual on every
  card.
- **Overdue handling** — unfinished past‑due tasks get a red accent, a count badge on the Today
  button, and an Agenda "Overdue" group with one‑click "Move all to today".
- **Completion history & Archive** — Settings → History lists every currently Completed task by the
  week it was completed, alongside a weekly throughput chart and your current completion streak.
  Archive a Completed task to keep it out of the board without losing it, Unarchive it back, or
  Reopen it straight from history. History reflects current state, not a log: Reopening or deleting
  a task changes its past statistics too.
- **Week start & timezone** — pick which day your week starts on (Sunday, Monday, or Saturday) and
  set your timezone from the full IANA list, or leave it "Automatic" to follow the browser, in
  Settings → Dates (Automatic is unavailable while reminders or the Daily Agenda is on, since their
  sender needs a concrete timezone). The timezone decides which day counts as "today" for the board's today‑highlight,
  overdue badges, and roll‑forward, so a traveling user's board stays on their home date; the week
  start re‑pads the month grid and rotates the weekday headers.
- **Export & import** — export one Board's tasks, repeating series, Label definitions, and current
  Completion lifecycle state as v4 JSON from Settings → Data, then import additively with fresh ids
  and preserved series links. Every referenced source Label must be mapped explicitly to an existing
  destination Label or Unlabeled; Labels are never created or matched automatically by name.
  Existing v3, v2, and Category-shaped v1 files remain importable through the same mapping flow.
  Account preferences are not part of Board backups. Large Boards load and export across multiple
  pages; an incomplete read reports an error rather than exporting a partial backup.
- **A public front door** — signed out, `magicagenda.app` is a landing page with a live, themed
  preview of the real board (rendered, not screenshotted); signed in, the same URL is your board.
  The pages outside a Board (landing, sign-in, invitations, the legal pages) have an Appearance
  control: System (follow the device), Light or Dark, remembered on that device.
- **Accounts & sync** — email/password and Google sign‑in, with optional two‑factor authentication
  (TOTP authenticator apps) from Settings → Two‑factor authentication; every task is visible only to
  the members of its Board, enforced by Postgres Row‑Level Security; optimistic updates with rollback.
- **Multiple Boards** — every account starts with one private Board; create more and switch between
  them from the Board switcher in the Toolbar. Each Board has its own Tasks, Series, and Labels.
  Rename a Board you own from Settings → Boards, or delete it there behind a
  type‑the‑Board's‑name confirmation — deletion destroys everything in it. Deleting your last Board
  is allowed; you land on a screen offering to create a new one.
- **Shared Boards** (#279; the `board-sharing` flag has been on for everyone since 2026-09-29) — an
  Owner invites someone by email from Settings → Boards → Members and sends them the link
  themselves; it works only for a signed-in account with that verified address, once, for 14 days. Owners change roles
  (Owner, Editor, Viewer) and remove members, and anyone can leave; a Board always keeps an Owner,
  and removal reaches an open tab within seconds. Tasks can be assigned to a member, with an
  "Assigned to me" filter, and reminders on a shared Board go to the Assignee. Every member can
  export, and each export is recorded for the Owners. Two people editing the same Task or Series at
  once get a conflict screen instead of silently overwriting each other. Members see each other by
  the Display Name each sets in Settings → Profile, or when accepting an invitation, and an
  Owner can give a member a private name on that Board that only its Owners see.
- **Calendar feed** — subscribe to a Board from Google Calendar, Apple Calendar, or Outlook with a
  read‑only iCalendar link from Settings → Boards → Calendar feed, available to every role including
  Viewer. The link is a capability — anyone holding it can read the board's scheduled tasks without
  signing in — so rotate it to cut off a copy you've shared.
- **Works on your phone** — responsive layouts for every view (whole‑month calendar with a day and
  Inbox panel, stacked week with a collapsible inbox, swipeable kanban, bottom‑sheet editor) and
  long‑press touch drag‑and‑drop.
- **Installable, and readable offline** — Settings → Install the app shows how to put it on your
  device as a standalone app, with your browser's own prompt where it offers one; with no network,
  the last‑synced board renders read‑only from a local snapshot instead of a dead login screen.
- **Per-device notifications** — choose an Account reminder lead and subscribe each supported
  browser or installed app independently, and remove any of them from Settings on another
  device. A concrete IANA timezone keeps server delivery aligned with the same Due Moment used for
  Overdue.
- **Daily Agenda email** (#770; behind the `daily-agenda` flag, which administrators bypass) — turn
  it on in Settings → Notifications and pick an hour (07:00 by default) in your timezone; once a
  day an email to your sign-in address lists your open Tasks for that day and any that are
  Overdue, counting the same Tasks Reminders do, and a day with nothing to list sends nothing.
  Every email has a one-click unsubscribe, and its link opens a `/unsubscribe` page that works
  signed out.

## Tech stack

| Area        | Choice                                                                                     |
| ----------- | ------------------------------------------------------------------------------------------ |
| Frontend    | [Vite](https://vite.dev) + [React](https://react.dev) 19 + TypeScript (SPA, React Router)  |
| Backend     | [Supabase](https://supabase.com) — Postgres, Auth, RLS, and Edge Functions                 |
| Drag & drop | `@dnd-kit/core` + `@dnd-kit/sortable`                                                      |
| Hosting     | [Cloudflare Workers](https://workers.cloudflare.com) (static SPA, auto‑deploy from GitHub) |
| Tests       | [Vitest](https://vitest.dev) + Testing Library (jsdom)                                     |

## Getting started

### Prerequisites

- **Node.js 26+** and npm
- A free **Supabase** project (for the database + auth)

### 1. Clone & install

```bash
git clone https://github.com/jwh3times/magic-agenda.git
cd magic-agenda
npm install
```

### 2. Set up the database

The schema (tables, indexes, RLS policies, triggers) lives in [`supabase/migrations/`](./supabase/migrations).
Apply it to your Supabase project with the [Supabase CLI](https://supabase.com/docs/guides/cli):

```bash
npx supabase login
npx supabase link <your-project-ref>
npx supabase db push --remote
```

> `<your-project-ref>` is the subdomain of your project URL: `https://<ref>.supabase.co`. Keep
> `--remote`: the Supabase CLI (v3) pushes to its local stack without it, and asks before it writes
> to your hosted project.

### 3. Configure environment

Copy the example env file and fill in your project's **URL** and **anon key**
(Supabase dashboard → Project Settings → API) plus a Cloudflare Turnstile site key:

```bash
cp .env.example .env.local
```

```dotenv
VITE_SUPABASE_URL=https://<your-project-ref>.supabase.co
VITE_SUPABASE_ANON_KEY=<your-anon-key>
VITE_TURNSTILE_SITE_KEY=<your-turnstile-site-key>
VITE_VAPID_PUBLIC_KEY=<your-public-vapid-key>
```

> The anon key is **public by design** — it ships in the browser bundle and is safe because RLS
> default‑denies. Never put the **service‑role key** in the app. See [SECURITY.md](./SECURITY.md).

### 4. Configure auth

For **your own** Supabase project: in the dashboard → **Authentication → URL Configuration**, add
`http://localhost:5473/**` to the redirect allow‑list. For Google sign‑in, enable the Google provider
and add a Google Cloud OAuth client whose redirect URI is
`https://<ref>.supabase.co/auth/v1/callback`.

> **Contributing to this repo?** Production auth settings are **code**, not dashboard state:
> `supabase/config.toml`'s `[auth]` tree and the email templates in `supabase/templates/` describe
> the live project exactly and deploy on merge to `main`. Change them by editing those files in a PR
> — a dashboard edit drifts until the next push overwrites it. **Never run `supabase config push`
> locally**: it applies straight to production, skipping the PR preview. See
> [AGENTS.md](./AGENTS.md#when-changing-supabase-config).

### 5. Run

```bash
npm run dev      # start the dev server at http://localhost:5473 (it fails if the port is taken)
```

## Scripts

| Command                     | Description                                                       |
| --------------------------- | ----------------------------------------------------------------- |
| `npm run dev`               | Start the Vite dev server                                         |
| `npm run build`             | Type‑check and build for production (`dist/`)                     |
| `npm run preview`           | Preview the production build locally                              |
| `npm run worker:check`      | Dry-run the Cloudflare Worker deploy of `dist/` (part of "Build") |
| `npm run worker:serve`      | Serve `dist/` locally as the Cloudflare Worker, headers included  |
| `npm test`                  | Run the test suite once                                           |
| `npm run test:watch`        | Run tests in watch mode                                           |
| `npm run test:scripts`      | Run the `node:test` suites (part of "Agents")                     |
| `npm run test:rls:up`       | Start a local Supabase stack for the RLS tests (Docker)           |
| `npm run test:rls`          | Run the RLS integration tests against that stack                  |
| `npm run test:rls:down`     | Stop the local stack                                              |
| `npm run test:e2e`          | CI-oriented smoke, a11y + visual canaries against `E2E_BASE_URL`  |
| `npm run test:e2e:preview`  | Deployed-preview header/CSP probes against `E2E_PREVIEW_URL`      |
| `npm run lint`              | Lint with Oxlint, including type-aware rules                      |
| `npm run lint:fix`          | Apply safe lint fixes                                             |
| `npm run format`            | Format with Prettier                                              |
| `npm run format:check`      | Check formatting without writing (run in CI)                      |
| `npm run bootstrap:private` | Maintainer-only: install the private companion repo (see below)   |
| `npm run sync:main`         | Move the public and private repos to `main` and fast-forward both |

> **Maintainer-only:** dated security reviews and other non-public material live in a separate
> private companion Git repository, cloned into the git-ignored `private/` via
> `npm run bootstrap:private`. Contributors without access to it work from this repo and
> `.env.example` alone — nothing here requires it. See
> [docs/runbooks/maintainer-workstation-recovery.md](./docs/runbooks/maintainer-workstation-recovery.md)
> for the full setup, including 1Password.

## Project structure

```
src/
├─ access/       session-scoped account role and feature-flag hooks
├─ admin/        AdminPage API client and aggregate charts
├─ auth/         AuthProvider + ProtectedRoute + the auth gateway (only module calling supabase.auth)
├─ board/        Board directory/selection/creation/rename/deletion, role capabilities,
│                BoardDirectoryProvider
├─ components/   Board, views (Calendar/Week/Agenda/Kanban), TaskEditor, Toolbar, …
├─ data/         useTasks / useSettings hooks, mappers, selectors, filters, recurrence
├─ dnd/          pure drag logic (unit‑tested) + dnd‑kit wiring
├─ install/      Install the app guidance and the held browser install prompt
├─ invite/       Board Invitation commands and the pending-invitation store
├─ labels/       selected-Board Label directory, presentation, offline read path, and Owner-only
│                management (create/rename/recolor/reorder/delete)
├─ lib/          supabase client, date + id helpers
├─ notifications/ Web Push gateway, push-endpoint validation, Daily Agenda unsubscribe
├─ pages/        Landing, Login, AuthCallback, AuthConfirm, ResetPassword, SettingsPage, BoardPage,
│                AdminPage, InvitePage, UnsubscribePage, Privacy, Terms
├─ sw/           service-worker policy and notification helpers (sw.ts is the worker entry)
├─ test/         shared test setup and helpers
├─ theme/        constants, per‑theme tokens, card styles, ThemeProvider, the public-page palettes
│                and Appearance
└─ types/        domain + generated database types
supabase/migrations/   SQL schema (CLI‑managed)
supabase/functions/    Edge Functions (daily-agenda-unsubscribe, delete-account, delete-board, ical,
                       materialize-series, send-daily-agenda, send-reminders, sweep-attachments,
                       upload-attachment) and _shared/
design/                the original prototype and the brand kit, brand-kit/ (reference only — not built)
```

## Architecture notes

- **Pure SPA + Supabase** — the browser talks directly to Supabase over HTTPS; there is no server of
  our own. A Cloudflare Worker with no code of its own serves static assets.
- **RLS is the only authorization boundary** — `user_settings` scopes to `auth.uid() = user_id`;
  `tasks` scopes through Board membership (`boards`, `board_memberships`, `account_profiles`) —
  see [AGENTS.md](./AGENTS.md).
- **Account roles and feature flags** — SQL-assigned administrators manage rollout flags;
  Board permissions remain Membership-scoped. See the [administration runbook](./docs/runbooks/roles-and-feature-flags.md)
  for role assignment, flag management, and React hook usage.
- **`'inbox'` ↔ `NULL`** — unscheduled tasks use the `'inbox'` sentinel in app/DnD logic and map to a
  `NULL` `day` only at the database boundary.
- **Recurrence** stores a Recurring Series as a hidden definition row plus one materialized row per
  occurrence; a deleted occurrence's date is remembered so it's never regenerated. Why the
  occurrences are rows rather than computed on read:
  [ADR‑0001](./docs/adr/0001-materialized-occurrences.md).
- **Workflow Status is Completion** — Tasks use To Do, In Progress, or Completed as one canonical
  state. Quick Reopen restores the prior active status, while Checklist Step completion remains
  independent. The lifecycle model is recorded in
  [ADR‑0003](./docs/adr/0003-completion-history-is-current-state.md).
- **[CONTEXT.md](./CONTEXT.md)** is the domain glossary — the words to use for Boards, Tasks,
  Workflow Status and Completion, Labels, and recurrence in issues, comments, and product copy.

## Deployment

magicagenda.app is served by a [Cloudflare Worker](https://workers.cloudflare.com) that holds only
static assets. `cloudflare.config.ts` describes it, and the `Build` check dry-runs its deploy on every
pull request. Cloudflare's Workers Builds builds and deploys `main`, and gives each branch a preview at
`<preview-name>.preview.magicagenda.app`. Previews use the production Supabase project, are on its
sign-in redirect allow-list, and tell search engines not to index them. The `E2E` check tests the
preview of each pull request's head commit. The `VITE_SUPABASE_*`, `VITE_TURNSTILE_SITE_KEY`, and public
`VITE_VAPID_PUBLIC_KEY` variables are set in the Worker's build settings for production and previews. A
path that matches no file gets the app, and `public/_headers` sets security response headers
(Content‑Security‑Policy, HSTS, `X-Frame-Options`, `nosniff`,
`Referrer-Policy`).

The Cloudflare Pages project that served the app before still builds `main`, with the same four variables,
as the fallback until [#870](https://github.com/jwh3times/magic-agenda/issues/870) deletes it.

`npm run workers-builds:deploy` and `npm run workers-builds:preview` are for Cloudflare's Workers
Builds to run, never a workstation: each one type-checks and builds the app before it uploads.

See the [canonical-host runbook](./docs/runbooks/canonical-host.md) for configuring production
alias redirects, preserving preview routing, and verifying the result. The redirects are
configured in Cloudflare; committing the redirect JSON does not activate them.

The database is backed up nightly by the **Backup** workflow — a logical dump (schema, board data,
and accounts) plus the attachments bucket's configuration and object policies, GPG-encrypted on the
runner and kept as a 90-day Actions artifact. Since v1.15.23 the bundle also carries every attached
file, with a checksummed manifest that is verified after the encryption round trip. Supabase's own daily backups
(Pro plan, kept 7 days) complement it: they are the first route for a recent incident, while the
encrypted bundle covers anything older, recovery off the platform, and the attached files. To
restore, follow
[docs/runbooks/restore-from-backup.md](./docs/runbooks/restore-from-backup.md).

Database migrations apply to production automatically: merging a change under `supabase/migrations/` to
`main` triggers the **Deploy Migrations** workflow (`supabase db push --remote --yes`). Supabase configuration does
the same: merging a change to `supabase/config.toml` or `supabase/templates/` triggers **Deploy Auth
Config** (`supabase config push --yes`), so database TLS enforcement, the connection pooler's mode
and sizes, Data API defaults, the auth redirect allow‑list and password policy, and the two auth
email templates all live in the repo rather than the dashboard
([what the file holds for production](./docs/agents/supabase-config.md), and the two production
settings it leaves out).

`main` is **protected** — it's PR‑only (no direct pushes), and a PR must satisfy the
[required checks and merge rules](./AGENTS.md#required-checks-and-releases) before merging.
Because Cloudflare deploys `main`,
**production only ships after a PR closes with all checks green.** See [CONTRIBUTING.md](./CONTRIBUTING.md)
for the workflow.

Every merge to `main` is a release: it creates a GitHub Release tagged `v<major>.<minor>.<build>` and
deploys to production. The build number auto-increments per major/minor line (new lines may start at
`x.y.0`). Release level follows shipped impact: incompatible workflow or contract changes start a
major line, backward-compatible user capabilities start a minor line, and compatible fixes or
internal work stay on the current line. Each PR writes its entries to a `changelog.d/` fragment,
and the `Version` workflow stamps them into that merge's section of the
[changelog](./CHANGELOG.md) when it tags the release, so every release is documented. See [Versioning](./CONTRIBUTING.md#versioning) for details.

## Roadmap

Planned features and fixes are tracked as
[GitHub issues](https://github.com/jwh3times/magic-agenda/issues) — each one carries its own
implementation sketch, and ordering lives on a project board rather than in a file.
[ROADMAP.md](./ROADMAP.md) explains that arrangement and points at the queue. Shipped work lives in
the [changelog](./CHANGELOG.md).

## Contributing

Contributions welcome — see [CONTRIBUTING.md](./CONTRIBUTING.md). By participating you agree to the
[Code of Conduct](./CODE_OF_CONDUCT.md). For help, bug reports, and feature requests, see
[SUPPORT.md](./SUPPORT.md); for vulnerability reports, see [SECURITY.md](./SECURITY.md).

## License

[MIT](./LICENSE) © Jerry Holland. See the [changelog](./CHANGELOG.md) for release history.
