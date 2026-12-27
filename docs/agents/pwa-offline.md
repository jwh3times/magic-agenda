# Installable PWA and offline read

## Install the app

Settings has an "Install the app" section at every width (`src/components/InstallSection.tsx`). What
it shows comes from `installGuidance()` (`src/install/guidance.ts`), a pure decision over injected
facts. In order, the answer is:

1. **The installed app:** a message saying so. This comes first because a Home Screen app's user
   agent has no `Safari/` token, so it also reads as a built-in browser.
2. **Installed from this tab:** where to find it. The tab is still a browser tab, so nothing else
   would tell it apart after the prompt is gone.
3. **The browser has offered its prompt:** an Install button.
4. **iPhone or iPad:** Share → Add to Home Screen steps. Their icons are inline SVG in the component,
   so they work offline and need no CSP source.
5. **Anything else:** written steps.

The last two also tell someone in another app's built-in browser to open the page in their own
browser first.

**`src/lib/platform.ts` decides iOS, standalone display, and built-in browsers for anything that
chooses what to tell someone.** `pushGateway` and install guidance both read `browserPlatform`, so
they can't disagree about whether this is an iPhone outside the installed app. `deviceLabel.ts` has
its own recognition, because it only names a device in a list.

**`beforeinstallprompt` fires once, and Settings is a lazy chunk,** so a listener there would miss
it. `src/install/installPrompt.ts` starts listening when it loads and `main.tsx` imports it before
rendering, which holds the event for later. An event works only once, so it is given up when used. A
dismissal therefore falls back to the written steps until the browser sends another. An accepted
prompt or an `appinstalled` event moves the section to "installed from this tab". Accepting counts
because the install has begun and nothing reports one that fails, so the message allows for a delay.
Neither is stored, so a reload in that tab shows the written steps. `useInstallGuidance()` is the
hook over all of this.

**The capture calls `preventDefault()`, on every route.** That is what stops the browser showing a
banner of its own, so a person gets one suggestion (#568) rather than two. The cost is that signed-out
visitors, who have no install UI, don't get the browser's banner either.

**The Board also suggests installing, on a phone, until dismissed**
(`src/components/InstallBanner.tsx`). It shows at the 760px breakpoint or narrower, on every view, and
not while the Board is read-only, because an offline fallback can have no session behind it. It uses
the same guidance, and `shouldSuggestInstalling()` takes it away in the installed app and once an
install has happened. Where the browser offers its prompt it has the Install button, and otherwise
"See how" opens the Settings section. That link passes the section in router state rather than a
fragment, for the reason `goToSection` gives, and Settings scrubs it on arrival so a reload or a Back
doesn't jump again. The banner sits in the page above the view and isn't a dialog.

Dismissing it writes `ma-install-banner-dismissed` (`src/install/bannerDismissal.ts`), which the
sign-out sweep clears, so it can come back after the next sign-in; that cost was accepted. Installing
from that tab writes the same key, because "installed from this tab" isn't stored and a reload would
otherwise suggest it again. The Settings section still falls back to the written steps there (#591).
The phone visual canaries and the `phone-width board` and `desktop-width board` tests set the key, so
they measure the Board alone; the phone accessibility scans leave the banner showing, so they cover
it.

**The words:** the UI says "Install the app", uses "Add to Home Screen" and "Open as Web App" only as
literal iPhone steps, and never says "PWA". The second is a switch on Safari's Add to Home Screen
sheet, seen on iOS 27.2 (#617). With it on, the installed app opens in its own window; with it off,
the sheet suggests a plain bookmark that opens in Safari, though nobody has tried that. The steps say
to make sure it's on if it's there, because they can't assume every iOS version has it, and its
default wasn't recorded.

**What has been checked where.** Chromium never offers a real prompt under test, so `smoke.spec.ts`
drives the button with a simulated event, which proves its logic and nothing about a real Android
phone. No Android phone has been available. No test can compare the iPhone steps with what the device
shows, because the wording depends on the Safari version and layout, so a person checks them on a
device.

## Web Push

`src/notifications/pushGateway.ts` owns the browser subscription seam. Settings asks for
notification permission only from the explicit “Enable on this device” button, subscribes with the
public `VITE_VAPID_PUBLIC_KEY`, and stores the endpoint plus browser key material in the
Account-owned `push_subscriptions` table. Each browser or installed app is independent; the Account
lead in `user_settings.reminder_lead_minutes` enables or disables delivery across them. A deployment
without the public VAPID value stays usable and says that Push is unconfigured rather than throwing.

**A subscription belongs to the Account that made it, and the browser does not know that.** The
browser keeps one subscription per origin whoever is signed in, so the only tie to an Account is
the `push_subscriptions` row for its endpoint. Three things keep the two aligned, and all three go
through the gateway:

- **Sign-out releases the device.** `AuthProvider.signOut` calls `release(accountId)` before the
  session ends: it deletes the row while there is still a session to delete it with, then retires
  the browser subscription. It is best-effort and capped at two seconds, because sign-out must not
  wait on it (`navigator.serviceWorker.ready` can stay pending). The `SIGNED_OUT` sweep calls
  `release(null)` for every other way out (another tab, account deletion, a revoked session),
  where only the browser half is still possible. A row left behind points at a dead endpoint, and
  `send-reminders` deletes it on the first 404 or 410.
- **`state(accountId)` reports subscribed only when that Account owns a row for the current
  endpoint.** A read that fails falls back to what the browser holds.
- **`subscribe` replaces another Account's subscription instead of adopting it**, and a new
  session runs `reconcile(accountId)` once to retire one it does not own. Saving a second row for
  a shared endpoint would deliver both Accounts' reminders to the device.

**Settings lists every device, so one can be removed from another** (`devices` / `removeDevice`).
Rows have no link to a session, so a password change or a sign-out elsewhere does not revoke a
subscription on a device the owner no longer has; the list is how they do it instead. Revoking on
password change was considered and not done: it silences the owner's own devices too, and a
password change is not the only way a session ends. The list works where this browser cannot
subscribe itself (iOS outside the Home Screen app), and never carries the endpoint, which is a
credential. Each row shows `device_label`, a short "Browser on System" the subscribing browser
derives from its user agent (`src/notifications/deviceLabel.ts`); it is a display hint nothing
authorizes on, and an older unlabelled row falls back to its push service. Removing another device
deletes only its row, by id, under the owner-only policies: that browser keeps its half, which
nothing reaches once the row is gone and which `reconcile` retires the next time the app starts a
session there. Removing a device is not a sign-out: its session survives, and whoever holds it can
enable reminders again. The list waits at most `RELEASE_TIMEOUT_MS` to learn which row is this
device, because `ready` can stay pending, and Settings applies only its newest read, kept with the
Account it was read for. This device has no Remove in the list; the button above removes it with
`unsubscribe`, which retires both halves.

iOS and iPadOS expose standards-based Web Push only to a Home Screen web app. The Notifications
section therefore shows `ios-install-required` before generic feature-detection messaging when it
recognizes an Apple mobile device outside standalone display mode, with a short sentence pointing to
[Install the app](#install-the-app). The actual capability decision remains feature detection;
user-agent recognition controls only that more useful explanation.

`src/sw.ts` handles `push` by always displaying a notification and handles `notificationclick` by
focusing an existing Magic Agenda window or opening one. `src/sw/notifications.ts` is the pure,
tested parser: push bytes are untrusted, text is bounded, and navigation is restricted to a
root-relative path. Keep this alongside the existing cache policy when changing the worker; Push
must not introduce a new cache path for Supabase or notification endpoints.

`supabase/functions/send-reminders` owns server delivery. Its domain planner imports the same
concrete-zone Due Moment implementation as the client, then derives a separate candidate for each
current member of the Task's Board that the Task concerns (below). Inbox Tasks, Completed Tasks, and hidden Series
definitions are excluded. A zero-lead Reminder has one five-minute scheduler interval of grace
because no scheduler can observe it before the Due Moment; `tasks.updated_at` prevents a Task
created, rescheduled, or reopened after that instant from using the grace window to replay a missed
Reminder. Retry targets already created before the Due Moment may continue later, but every claim
rechecks current membership, preference, schedule, and Completion before sending.

The server-only `reminder_deliveries` row is Account × Task × Due Moment. A conditional claim with a
four-minute lease serializes overlapping scheduler runs. `reminder_delivery_targets` snapshots the
Account's enrolled devices on the first attempt, so a later retry sends only to the original device
set and skips devices that already succeeded. Transient failures back off per target; 404/410 marks
the target dead and removes its subscription. **The sender posts only to browser push services**
(`src/notifications/pushEndpoint.ts`: HTTPS on the default port, no credentials, and an FCM,
Mozilla, Apple, or `*.notify.windows.com` host), because the endpoint is whatever the subscribing
client saved. Any other endpoint is never requested: its target is marked dead and its subscription
removed. Settings checks the same rule before saving, so a browser with another push service is
told it is unsupported instead of showing a device that can never ring. The sender exposes only aggregate counts and its logs
must never contain task titles, endpoints, subscription keys, provider response bodies, VAPID
material, or the dedicated cron bearer secret.

The Edge Function requires `VAPID_SUBJECT`, `VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY`, and
`REMINDER_CRON_SECRET` as runtime secrets. It deliberately has gateway JWT verification disabled:
the handler compares the opaque cron bearer secret itself, while ordinary users have neither table
access to delivery state nor execute access to the narrow `reminder_candidate_rows()` service RPC.

**Who a Task reminds (#441).** On a Board with a single current member, `reminder_candidate_rows()`
offers every timed Task to that member, as it always did. On a Board with more than one, it offers
a Task only to its **Assignee** (#440), or, when unassigned, to members who opted in for that
Board. The opt-in is `board_memberships.remind_unassigned`: default off, set by each member on their
own row through a column grant, like Default View, from the Members panel. Without it, a Shared
Board would push every member a reminder for every timed Task. Since #770 the rule lives in
`app_private.task_concerns_member()`, which the [Daily Agenda](#the-daily-agenda-770) shares, so the
two can never disagree. `tests/rls/reminder_targeting.test.ts` covers the single-member, assigned,
opted-in, and not-opted-in cases.

**Each row of that answer is one (Account, Task) pairing, and the sender must not regroup it.**
`store.ts` keys the rows by `pairingKey(accountId, taskId)` and `planReminderCandidates` plans one
candidate per pairing; `recheck()` and the retry resume look the same pair up. Until v1.17.21 the
store split the rows into Accounts, Memberships and Tasks and the planner re-crossed them by Board,
which reminded every member about every qualifying Task and undid the targeting above while the
SQL test stayed green. `supabase/functions/send-reminders/store.test.ts` covers the sender side with
two members holding one Task each.

**The store reads that answer in pages and refuses a partial one (v1.17.22).** PostgREST caps a
response at `max_rows` without an error, and a truncated answer both drops Reminders and makes
`recheck()` suppress claims whose row was cut. `pairings()` follows `loadBoardTasks`: an exact
count, a stable `(account_id, task_id)` order, and count and duplicate checks, throwing rather than
planning from an incomplete answer. A thrown load fails that five-minute run and the next one
retries. `store.test.ts` covers the loop over a page-capping fake, and
`tests/rls/reminder_targeting.test.ts` asks the real PostgREST for the count, order and range the
loop depends on. Like `loadBoardTasks`, separate requests are not a transactional snapshot.

Deploy the function and its tables before adding the `pg_cron` invocation; that staging keeps a
release from scheduling code or credentials that do not exist yet. The constant-time compare and the
bearer-header parse are `supabase/functions/_shared/bearer.ts`, shared with `materialize-series`
below, `sweep-attachments` and `send-daily-agenda`.

The production schedule is named `send-task-reminders` and runs every five minutes. Its
`cron.job.command` contains only the Supabase Vault names `reminder_function_url` and
`reminder_cron_secret`; resolved values must never enter a migration, repository secret, issue,
log, or chat. The URL is the full `/functions/v1/send-reminders` endpoint. Keep the Vault bearer
value identical to the Edge Function's `REMINDER_CRON_SECRET`. A 401 from a manual unauthenticated
POST and an aggregate-only 200 from the Vault-backed invocation are the activation checks.

**`REMINDER_CRON_SECRET` and the `reminder_cron_secret` Vault entry are no longer
`send-reminders`-only.** Since #424 the daily `materialize-series` job (see
[Recurrence](recurrence.md)) is invoked by `pg_cron` with the same secret and the same
`reminder_function_url` entry, its function name swapped in at call time — deliberately, rather than
provisioning a second secret for a job whose worst case is an idempotent, bounded insert. Rotating
`reminder_cron_secret` now rotates every consuming job's credential at once; redeploying only some
functions' `REMINDER_CRON_SECRET` after a rotation leaves the others 401ing every run. The daily
`sweep-attachments` job ([Boards](boards.md)) is a third consumer of the same two entries, and the
five-minute `send-daily-agenda` job ([below](#the-daily-agenda-770)) a fourth.

`src/sw.ts` is **hand-authored, not generated.** `vite-plugin-pwa` runs in `injectManifest` mode
(`vite.config.ts`), which only supplies `self.__WB_MANIFEST` (the precache URL list) — none of
workbox's runtime-caching strategies ship in the built worker; every `fetch` handler in `sw.ts` is
ours. The load-bearing decision is that **navigations are network-first**
(`isNavigation()` in `src/sw/policy.ts`, dispatched from `sw.ts`'s `fetch` listener): a service
worker is the one deployed artifact a merge to `main` cannot reach directly, since it lives on the
user's device and only updates when the browser byte-compares `/sw.js` on a later navigation. If
navigations were cache-first, a bad deploy could make itself permanent for anyone who installed
the worker before the fix shipped — see `docs/runbooks/service-worker-rollback.md`, which exists
specifically because that failure mode has no other way back. Only content-hashed build assets
under `/assets/` and the two Google Fonts hosts are cache-first (`isCacheFirst()`). Navigations,
`/index.html` included, go to the network first and fall back to the cached shell only when the
fetch throws. The worker leaves every other request alone, so the browser fetches it from the
network.

**The public icons keep their names across a redesign, so they must never be cache-first (#799).**
`favicon.svg`, `favicon.ico`, `apple-touch-icon.png`, the manifest icons and `og.png` are not
versioned: the 2026-12 identity replaced their bytes behind the same URLs. The worker does not
intercept them, so the browser fetches them from the network, and `src/sw/policy.test.ts` pins
that. `og.png` is also left out of the precache (`globIgnores` in `vite.config.ts`): only
link-preview crawlers read it, and they never run the worker. An installed app keeps its old icon
until the browser refreshes the manifest's icons; on iOS that takes a reinstall, which is accepted.

**The two blocking `<head>` scripts are never served from the cache.** `/auth-token-bootstrap.js`
and `/appearance.js` (#803; [UI](ui.md#theming-is-an-inline-style-object-model-not-css)) are
same-origin classic scripts outside `/assets/`, so the CSP's `script-src 'self'` covers them and
the worker leaves them to the network. The precache glob picks both up, but nothing answers a
request from that copy, so an installed app opening offline runs without them unless the browser's
own HTTP cache still has them. For Appearance that means the public pages follow the device's
colour scheme and the Appearance control is disabled (`useAppearance()` in
`src/theme/appearance.ts`).

**A `200` does not mean the asset arrived (#861).** The host has no 404 for a missing file: it
answers with the HTML shell and a `200`, cacheable for hours. A script answered that way fails to
load, and a cache-first worker that stored it would serve it on every load. So
`isPageInPlaceOfAsset()` (`src/sw/assets.ts`, unit-tested) checks the content type too, wherever the
worker stores or serves an asset:

- An install that receives a page for an asset fails, so the working version stays and the browser
  tries again later. That is why install does not use `cache.addAll`, which accepts any `200`. It
  also fetches everything before it stores anything, because the active worker is serving from the
  same cache.
- At runtime a page is passed on but never stored, and one an earlier worker stored is dropped.
- `fetchAsset()` asks again with `cache: 'reload'` first, because the browser's own HTTP cache may be
  what answered.

**Every lazy page goes through `lazyPage()` (`src/lib/lazyPage.ts`), never a bare `lazy()`.** A tab
opened before a deploy asks for hashed files that are gone, and an unhandled `lazy()` rejection makes
React remove the whole app. If a lazy page fails before any has opened since the app loaded, the app
reloads itself, at most once per build in that tab, and only after the server answers a `HEAD`
request, because reloading with no connection would lose the app. Once a lazy page has opened it
never reloads by itself, because a save may still be in flight. Whenever it does not reload,
`PageLoadFailed` offers a Reload button, and says to reconnect first if the server did not answer.
The landing page's preview is decoration, so its own `lazy()` handles the failure by keeping the
placeholder. `preview.spec.ts` covers the worker and the landing page, and `smoke.spec.ts` the
signed-in pages.

**The shell a navigation falls back to must not be a redirected response (#284).** Cloudflare Pages
answers `/index.html` with `308 -> /`, so the worker used to store the precached shell as a response
that followed a redirect. A navigation's redirect mode is `manual`, and answering it with a
redirected response is a network error. So until v1.17.38 an installed app could not open offline:
every navigation failed with `net::ERR_FAILED` until an online navigation had replaced the shell.
`servableShell()` (`src/sw/shell.ts`, unit-tested) copies such a response into one a navigation can
use, and the worker stores that copy at install. That install is also what repairs a device
upgrading from an earlier worker: the cache name has not changed, so it overwrites the redirected
entry before the new worker serves anything, which repairs tabs still on the old worker too. An
online navigation's own fetch cannot come back redirected, because its redirect mode is `manual`,
so the cache write in `networkFirst` needs no copy. The worker also copies when serving the shell
offline, as a safety net for any other way a redirected shell could reach the cache. `vite preview`
never shows this, since it does not redirect (Pages does, and so does `npm run worker:serve`), so the
browser-level tests live in `tests/e2e/preview.spec.ts` against the deployed
preview:

- the installed app opens with the network down;
- a redirected shell planted in the cache still opens (the serve-time safety net);
- an online navigation gets a newer shell from the network rather than the cached one, which pins
  network-first.

**`*.supabase.co` is never written to any cache, over any scheme** (`isNeverCached()` — matches
both `https://` REST calls and the `wss://` realtime socket). A cache is a single, unscoped bucket
shared by every profile that has ever used the browser profile; caching an authenticated Supabase
response would leak one user's data to the next person who opens the app on that device. This
predicate is checked before the navigation branch, so it wins even for a Supabase URL that also
looks like a navigation. The rule and its edge cases (a lookalike hostname, `wss://`) are pinned in
`src/sw/policy.test.ts` — `src/sw.ts` itself cannot be unit-tested (no service-worker runtime in
jsdom), so this pure-predicate split is what makes the policy testable at all. Do not weaken or
delete these tests; they are the single most load-bearing check in this subsystem.

`public/_headers` trusts `fonts.googleapis.com`/`fonts.gstatic.com` in the **site-wide**
`connect-src`. That is deliberate and was arrived at the hard way — do not "tighten" it back to a
per-path rule. The asymmetry to understand: the page's own `<link>` to the Google Fonts stylesheet
is governed by `style-src` (always allowed), but the **service worker's** `fetch()` of that same
URL is governed by `connect-src`. Until v1.2.37 this file tried to widen `connect-src` for the
worker alone via a second rule scoped to the `/sw.js` response path. **That does not work, and it
is now confirmed in production, not theorised**: a scoped `_headers` rule does not replace the
site-wide one for that request, so the worker's fetch stayed bound by the narrower directive and
was refused —

```
Failed to load 'https://fonts.googleapis.com/css2?family=…'.
A ServiceWorker passed a promise to FetchEvent.respondWith() that rejected with
'TypeError: NetworkError when attempting to fetch resource.'
```

It only bit **returning** visitors, which is why it survived a preview-deploy smoke test: on a
first visit the worker is not yet controlling the page, so the fonts load normally and land in the
HTTP cache; on the next visit the worker intercepts and is blocked. Because `cacheFirst` had no
network-failure fallback, that rejection reached `respondWith()` and took out the whole stylesheet
for every controlled page — typography silently degraded to system fonts. `cacheFirst` now catches:
it retries the cache with `ignoreSearch` (Google Fonts URLs carry a long `family=` query) and
otherwise returns `Response.error()`, so a refused fetch costs one asset instead of the page. **That
catch is load-bearing — a `throw` there is a page-level outage, not a missing font.**

`script-src` also carries `static.cloudflareinsights.com` for Cloudflare's auto-injected Web
Analytics beacon, with `cloudflareinsights.com` in `connect-src`. As served on 2026-12-24 the
injection is one external script, `beacon.min.js`. The policy allows no inline script, so if
Cloudflare brings back the inline loader that used to come with the beacon, analytics can silently
stop collecting (the app is unaffected). The beacon reads the live `document.location.href` when it
initializes; it does not recover the original navigation URL from Navigation Timing. That makes
enabling analytics safe for emailed `/auth/reset` and `/auth/confirm` links only because the
blocking same-origin `/auth-token-bootstrap.js` is first in `<head>`, captures their `token_hash` in
closure memory, and scrubs the query before the injected end-of-body script can run. A
module script is not equivalent: the browser can run a later tiny deferred script while the module's
dependency graph is still loading. Do not move the scrub into the app module or an effect.

**A blocked inline script in the console is not automatically a hash to add.** Read its text first:

- **The Web Analytics loader:** add the hash from the console message to `script-src`, and to the
  list `scripts/csp-headers.test.ts` pins.
- **Cloudflare's JavaScript-detections loader:** leave it blocked. Its text contains
  `challenge-platform` (it loads `/cdn-cgi/challenge-platform/scripts/jsd/main.js`). It embeds the
  request's ray id and a timestamp, so its hash changes on every response and a copied one never
  matches again. Blocking it is deliberate, and the app, Web Analytics and Turnstile are unaffected.
  It was the only inline script production served on 2026-12-23, so expect one violation per page
  load.
- **Anything else:** find out what injected it before changing the policy. The build emits no inline
  scripts of its own.

Offline read uses four versioned `localStorage` envelopes, all in `src/data/snapshot.ts` and all
keyed to the signed-in user id: a board snapshot **per Board** (`ma-snapshot-board.<boardId>`;
tasks, the hidden recurrence templates, and a `savedAt` timestamp), a directory snapshot (which
Boards this device last saw — and only that; it carried the open Board's id until #331, which
nothing ever read back, the live selection coming from `ma-selected-board` instead), and a settings
snapshot. The calendar feed's Membership token (#277) is deliberately never in any of these: it is
a working read capability, read on demand into component state by `src/board/calendarFeed.ts` and
dropped when its panel closes. One account can hold several board snapshots at once, so the board
key is namespaced rather than singular — that is also what makes purging one Board's snapshot
possible without clearing every cached Board to do it. The fourth envelope is the per-Board Label
snapshot (`ma-snapshot-labels.<boardId>`), namespaced the same way and for the same reason.
`useTasks` treats visible Tasks and hidden Series definitions as independent debounce triggers for
rewriting that Board envelope; watching only the visible `tasks` state leaves a template-only
realtime edit stale offline even though the snapshot persists both collections.
`cachedBoardIds()` enumerates them by a `localStorage` prefix scan for the two callers that cannot
yet name a Board: `hasAnyBoardSnapshot()` (the offline-boot gate in `useOfflineBoardFallback()`,
which `App`'s `/` and `ProtectedRoute` check before a Board is selected or even known, and before
the session read settles, #740; [Auth](auth.md) has why and what a late session does) and
`useBoardDirectory`'s purge of Boards the server no longer returns. `clearSnapshots()`'s sign-out
sweep does its own prefix scan instead. A version, user-id, or
**board-id** mismatch drops the envelope rather than migrating it. The version is **one constant
shared by all four**, so bumping it for a shape change in one drops the other three as well — cheap,
since each is a cache the next successful load rewrites, but it is why a bump shows up as failures
in the settings and route tests too. A board snapshot's own `boardId`
field guards against a hand-edited or collided key rendering one Board's tasks under another Board's
name. **All four are cleared on `SIGNED_OUT`** (`AuthProvider`) — that clearing is the entire
justification for storing task text at rest in `localStorage` in the first place; see the dated
security review in `private/` before changing what gets persisted or when it's cleared. Four smaller
keys are swept beside them from the same block and are the reason to state the rule as _everything_
rather than _the snapshots_: `ma-last-user` (`lib/lastUser.ts`), `ma-selected-board`
(`board/rememberedBoard.ts`, shaped like `lib/viewStorage.ts` and cleared next to it),
`ma-pending-invitation` (`src/invite/pendingInvitation.ts`, cleared by the same `SIGNED_OUT` block),
and `ma-install-banner-dismissed` (`src/install/bannerDismissal.ts`). The second
was the one exception until #298, harmless on its own — a Board id grants nothing and
`resolveSelection` falls back when it names a Board the next account cannot see — which is exactly
why it survived: a rule with a harmless exception is still a rule nobody can rely on. `useTasks`
hydrates from the board snapshot only when a server load fails, and deliberately **skips
`materialize()`** on that path — running recurrence materialization over snapshot state would insert
duplicate instance rows and hit `tasks_recur_instance_uniq` (Postgres 23505) the moment connectivity
returns and the real load reruns. `useSettings` falls back to the settings snapshot on a failed load
too, instead of silently resetting the user's theme to `DEFAULTS`. `useBoardDirectory` purges the
snapshots of Boards the server no longer returns — computed from the server's list via
`purgeableBoardIds()`, never from what is cached locally, so a load that returns nothing purges
everything rather than preserving it — but only under a real session, since a sessionless read
succeeding with `[]` must not be read as "this Account has no Boards" (the same hazard
`canPersistSnapshot` exists to prevent elsewhere).

`tsconfig.worker.json` is one of the four project references in `tsconfig.json` (alongside the app,
node, and test configs): it gives `src/sw.ts`, `src/sw/assets.ts`, `src/sw/policy.ts`,
`src/sw/notifications.ts`, and `src/sw/shell.ts` the WebWorker lib with no DOM, so the worker can't
accidentally reference `window` or `document`. Its `include` is an explicit file list,
not a glob, specifically to keep `src/sw/policy.test.ts` out of this project — that test typechecks
today only by accident, and the first ambient-globals or DOM-typed assertion added to it would
break `tsc -b` from a project it has no business being part of.

## The Daily Agenda (#770)

The [Daily Agenda](../../CONTEXT.md) is an email, not a Reminder: once per local day, at the hour
the Account chose (`user_settings.daily_agenda_hour`, NULL is off), it lists the not-Completed
Tasks that would remind that Account, split into Today and Overdue. It shares no state with the
Reminder ledger or push delivery. **Who a Task concerns is one rule for both:**
`app_private.task_concerns_member()` holds the #441 predicate, and both `reminder_candidate_rows()`
and `daily_agenda_candidate_rows()` call it. The preference trigger refuses a non-null hour without
a concrete IANA Timezone, as it does for Reminders: the sender has no browser to resolve an
Automatic (NULL) Timezone against
([UI](ui.md#dates-are-timezone-aware-through-one-context-week-start-through-one-prop)).
`tests/rls/daily_agenda.test.ts` covers the preference, the candidate rows (including the shared targeting rule and paging), and the ledger's
key, invisibility and cascade on Account deletion.

`supabase/functions/send-daily-agenda` mirrors `send-reminders`: a pure planner (`domain.ts`), a
store, a Resend mailer, and a handler that checks the `REMINDER_CRON_SECRET` bearer. The planner
opens a three-hour window at the chosen hour (forward through a spring-forward gap, via the shared
Due Moment code), and checks yesterday's window as well as today's, since a 23:00 hour's window runs
past local midnight. Overdue is decided at the send instant, so a Task due earlier today is listed
as Overdue. `daily_agenda_candidate_rows()` (`service_role` only) offers an opted-in Account with no
Task as one row with null Task columns, so its empty day is recorded rather than re-planned every
run. Only confirmed addresses are offered.

`daily_agenda_deliveries` is keyed by Account × local date, and that key is what holds the Daily
Agenda to once a day whatever happens to the hour. Each row ends sent, or skipped as `empty`,
`ineligible`, `late` or `failed`. A claim rechecks the Account's rows before sending, releases the
row when the window has moved (an hour changed before anything went), and rewrites the window it
stores. **The insert sets `next_attempt_at` from the sender's clock**: the column default is the
database's `now()`, which runs later than the sender's `nowMs`, and the claim refused its own new
row until the next run. No unit test reaches the store; it was checked against a local stack.

**A settled day stays settled.** A claim takes only a row with neither `sent_at` nor `skipped_at`,
so once a local day's row ends, `empty` included, nothing more goes that day: moving the hour
later or adding Tasks afterwards changes nothing until the next local day. An Account with no
Task to list at its hour gets no email that day, by design.

**When a Daily Agenda doesn't arrive**, read the evidence before the code: one "missing" email
turned out to be an `empty` skip, and only a production read showed it. Read three sources, in
this order, through the read-only route in [Verification](verification.md#reading-production),
selecting statuses, timestamps and counts only:

- `cron.job_run_details`, joined to `cron.job` on `jobid` where `jobname = 'send-daily-agenda'`:
  whether the job ran every five minutes. A `succeeded` row means the `net.http_post` was queued,
  not that the function answered.
- `net._http_response`: the function's answer, by `created` time beside the job's runs.
  `status_code` 200 carries the handler's counts as JSON in `content` (`planned`, `sent`, `empty`,
  `ineligible`, `retried`, `failed`, `late`); a 500 is the sender failing, a 401 the bearer. The
  table is shared with the other `pg_net` jobs, and `pg_net` deletes rows older than its `ttl` (6
  hours by default), so read it the same day.
- `public.daily_agenda_deliveries`, the row for the Account × local day (`local_date`): `sent_at`,
  or `skipped_at` with its `skip_reason`, and `attempt_count` with `last_status_code` for a retried
  or failed day. **No row does not mean never offered.** A run that failed before claiming (the 500
  above, from a missing runtime secret or a failed candidate read) records nothing either, and so
  does a window no run landed in, since `late` marks only rows that exist. Only once the responses
  are clean does no row mean the candidate query left the Account out: no hour, no concrete
  Timezone, or no confirmed address.

Every send carries `Idempotency-Key: daily-agenda/<delivery id>`, which Resend keeps for 24 hours,
longer than the window. Resend answers 409 for a key already used by a request that succeeded, so a
409 is recorded as sent. `429`, `5xx` and no response are retried with backoff (5, 10, 20, 40
minutes, five attempts, never past the window); any other status fails the day. The response body is
never read, and the handler's response and logs carry counts only.

`supabase/functions/daily-agenda-unsubscribe` is public (`verify_jwt = false`). The token,
`_shared/agendaUnsubscribe.ts`, is an HMAC over the Account id under
`DAILY_AGENDA_UNSUBSCRIBE_SECRET`, never expires, and can only clear that Account's hour. Only POST
acts, as the RFC 8058 one-click request a mail app sends. A GET, which mail scanners send on their
own, is redirected with its token to `https://magicagenda.app/unsubscribe` and changes nothing.
Every bad token gets the same 400.

The SPA's public `/unsubscribe` page (`src/pages/UnsubscribePage.tsx`) is where that redirect and
the page link every email carries land. `/auth-token-bootstrap.js` captures its `?token=` into
closure memory and scrubs the address bar before any other script runs, as it does for `/invite`,
and the page never stores the token. Opening it does nothing: only its **Turn off** button POSTs
the token (`src/notifications/dailyAgendaUnsubscribe.ts`), with no session, no API key and no
custom header, so the request needs no CORS preflight. The site-wide `connect-src` already trusts
`*.supabase.co`; `tests/e2e/preview.spec.ts` proves the deployed CSP admits the POST, with the
function's answer stubbed.

`send-daily-agenda` needs `REMINDER_CRON_SECRET`, `RESEND_API_KEY` and
`DAILY_AGENDA_UNSUBSCRIBE_SECRET` as runtime secrets, and refuses to claim anything while the last
two are missing. `daily-agenda-unsubscribe` needs the same `DAILY_AGENDA_UNSUBSCRIBE_SECRET` value,
or every token it is handed fails.

The `send-daily-agenda` `pg_cron` job (`20261209180000`) runs every five minutes with the same two
Vault entries as `materialize-series`; `tests/rls/daily_agenda.test.ts` asserts its schedule and
that its command names only those entries. Settings → Notifications writes `daily_agenda_hour`: a
switch that sets 07:00 when turned on, and an hour picker shown while it is on. Turning it on and
changing the hour need a concrete Timezone; turning it off never does, so an hour left beside an
Automatic Timezone can still be cleared. Settings → Dates, for its part, disables Automatic while
Reminders or the Daily Agenda is on (#773). **The `daily-agenda` flag gates only that control**,
through `useRollout` (`src/access/useRollout.ts`, shared with `board-sharing`): admins always see
it, and everyone does once the flag is on. The sender ignores the flag by design, so an Account
whose hour is set receives the email whatever the flag says. The Members panel's opt-in for
unassigned Tasks is labelled for both Reminders and the Daily Agenda, since the one rule governs
both.
