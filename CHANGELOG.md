# Changelog

All notable changes to this project are documented here. The format is based on
[Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and this project adheres to
[Semantic Versioning](https://semver.org/spec/v2.0.0.html).

Every merge to `main` auto-releases (the `Version` workflow tags `v<major>.<minor>.<build>`), so each
released build gets its own section below — named for the version the merge minted. Branches never
write their entries here: each writes them to `changelog.d/`, and the workflow stamps them into the
section for the version its merge mints. `Unreleased` stays empty.

## [Unreleased]

No unreleased changes.

## [1.20.50] - 2027-01-02

### Changed

- Take the latest shared skills and scripts from `jwh3times/skills` (#895)

## [1.20.49] - 2027-01-02

### Changed

- Turn off the Worker's `workers.dev` address, so production is reachable only at `magicagenda.app` (#868)

### Docs

- Correct the Worker cutover runbook to match the move on 2027-01-02. A deploy does not replace an existing DNS record on the hostname, as 1.20.48 said: it fails until the record is deleted. Pages can go on answering for a domain until it is removed from the project, and the Worker's domains are now in the dashboard's **Domains** tab. The canonical-host runbook now says that `www` points at a placeholder (#868)

## [1.20.48] - 2027-01-02

### Changed

- Serve `magicagenda.app` from the Cloudflare Worker instead of Cloudflare Pages: `cloudflare.config.ts` now lists the apex as the Worker's production domain, so the `Workers Builds: magic-agenda` check is the production deploy. The Pages project still builds `main` as the fallback until #870 deletes it (#868)

### Docs

- Say where production is hosted, and which check is its deploy, in `README.md`, `AGENTS.md`, `CONTRIBUTING.md`, `SECURITY.md`, the agent guides and the runbooks. The Worker cutover runbook now warns that a deploy from Workers Builds replaces an existing DNS record on the hostname without asking, so merging the change that lists the apex is itself the switch (#868)

## [1.20.47] - 2027-01-01

### Changed

- Take the latest shared skills and scripts from `jwh3times/skills` (#890)

## [1.20.46] - 2027-01-01

### Docs

- Correct the canonical-host and Worker cutover runbooks to match the live Cloudflare redirects: the zone rule `Redirect from WWW to root` handles `www`, and the Bulk Redirect list `magic_agenda` handles only `magic-agenda.pages.dev`. Each has its own setup and rollback steps, and the `www` rollback now restores the DNS record before it turns the rule off. `docs/cloudflare/production-redirects.json` keeps only the `pages.dev` item, and `AGENTS.md`, `README.md` and the docs index describe both redirects (#891)

## [1.20.45] - 2027-01-01

### Changed

- Take the latest shared skills and scripts from `jwh3times/skills` (#886)

## [1.20.44] - 2027-01-01

### Changed

- chore(dev-deps): bump `oxlint` from `1.99.0` to `1.100.0` in the npm-minor-and-patch group (#888)

## [1.20.43] - 2026-12-29

### Docs

- Update the restore runbook (`docs/runbooks/restore-from-backup.md`) to repoint `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` in the Cloudflare Worker's Workers Builds variables (production and previews) alongside Cloudflare Pages, with a new build and deploy on each host (#874)

## [1.20.42] - 2026-12-29

### Changed

- Take the latest shared skills and scripts from `jwh3times/skills` (#885)

## [1.20.41] - 2026-12-29

### Changed

- Take the latest shared skills and scripts from `jwh3times/skills` (#882)

## [1.20.40] - 2026-12-29

### Internal

- Ignore the vendored `.agents` and `.claude` skill trees in `.oxlintrc.json` so `reportUnusedDisableDirectives` does not fail `Format` on upstream disable directives inside frozen shared skills

## [1.20.39] - 2026-12-29

### Internal

- Extend `scripts/check-canonical-hosts.mjs` to accept Cloudflare Worker preview URLs (`https://<id>.preview.magicagenda.app`) alongside Pages previews while continuing to reject production hosts, bare preview domains, nested subdomains, and non-HTTPS URLs (#867)
- Add `npm run test:worker-upgrade` (`tests/e2e/worker-upgrade.spec.ts`, `playwright.worker-upgrade.config.ts`), a local Playwright rehearsal on `http://127.0.0.1:41301` that switches one origin in-place from Cloudflare Pages mode to the local Miniflare Worker and verifies service-worker takeover, offline Board hydration, storage persistence, and open-tab recovery (#867)

### Docs

- Add the Pages-to-Worker cutover runbook (`docs/runbooks/worker-cutover.md`) covering rollback capture, temporary Worker route rehearsal, installed-app and Web Analytics verification, apex cutover, `www` DNS decoupling, and disabling `workers.dev`, and update the canonical-host, testing, and local-runs guides (#867)

## [1.20.38] - 2026-12-29

### Changed

- Take the latest shared skills and scripts from `jwh3times/skills` (#881)

## [1.20.37] - 2026-12-28

### Changed

- Take the latest shared skills and scripts from `jwh3times/skills` (#880)

## [1.20.36] - 2026-12-28

### Changed

- Take the latest shared skills and scripts from `jwh3times/skills` (#878)

## [1.20.35] - 2026-12-28

### Changed

- chore(dev-deps): bump the `npm-minor-and-patch` group with 3 updates (#877)

## [1.20.34] - 2026-12-27

### Changed

- Take the latest shared skills and scripts from `jwh3times/skills` (#873)

## [1.20.33] - 2026-12-27

### Internal

- The required `E2E` check runs its deployed-preview tests against the Cloudflare Worker preview built
  from the pull request's head commit, instead of the Cloudflare Pages preview. It fails, naming the
  commit, when that preview is missing, failed or belongs to another commit, and never tests another
  one in its place. The job can now also read pull request comments, where Cloudflare posts the
  address (#866).

### Docs

- The testing and merging guides describe how `E2E` finds the preview, and what to do when it can't
  (#866).

## [1.20.32] - 2026-12-27

### Changed

- Take the latest shared skills and scripts from `jwh3times/skills` (#860)

## [1.20.31] - 2026-12-27

### Internal

- Each branch's Worker preview is served at `<preview-name>.preview.magicagenda.app`. The domain is set
  in `cloudflare.config.ts` for previews only, so it serves no production traffic, and Cloudflare
  creates its DNS record and certificate on the first deploy that carries it. Pages still serves
  magicagenda.app and its own previews (#864).

### Docs

- The README and the release and merging guides say that a merge now also deploys the Worker the app
  is moving to, and that its build variables are set separately from the ones in Pages (#864).

## [1.20.30] - 2026-12-27

### Internal

- The app can now be built and deployed as a Cloudflare Worker, the first step of moving it from
  Cloudflare Pages. `cloudflare.config.ts` describes the Worker, and the `Build` check dry-runs its
  deploy on every pull request, forks included, with no Cloudflare credentials. Pages still serves
  magicagenda.app, and nothing deploys the Worker yet (#863).
- `npm run workers-builds:deploy` and `npm run workers-builds:preview` are the commands Cloudflare's
  Workers Builds will run. Each one type-checks and builds the app before it uploads, and the agent
  guard denies them, and a bare `cf deploy`, on a workstation (#863).
- `npm run worker:serve` serves the build locally as the Worker, with the headers and routing
  Cloudflare applies, so the deployed-preview tests can run before a push (#863).
- The version in the Settings footer resolves on Workers Builds as it does on Pages. A host that does
  not name the branch it builds gets the commit alone (#863).
- `public/_redirects` is gone. Its one rule sent every unknown path to the app, which Pages already
  does for a site with no `404.html`, and which the Worker has its own setting for (#863).

## [1.20.29] - 2026-12-27

### Fixed

- A tab left open while Magic Agenda is updated no longer goes blank when it opens a page whose files
  the update replaced. If no page has opened yet, the app reloads itself once to get the current
  version. Otherwise, or if that does not help, it says the page didn't load and offers a Reload
  button. With no connection it says to reconnect first (#861).
- The installed app no longer keeps an HTML page in place of one of its own script or style files. The
  host answers a missing file with the app's HTML and a success status, and the service worker used to
  store that answer, which could leave the app blank on every load. A device that already holds a bad
  copy replaces it once the new version is installed (#861).
- The landing page stays up when its board preview cannot load, and keeps the preview's placeholder
  (#861).

## [1.20.28] - 2026-12-26

### Changed

- Take the latest shared skills and scripts from `jwh3times/skills` (#859)

## [1.20.27] - 2026-12-25

### Changed

- chore(deps): bump the `npm-minor-and-patch` group across 1 directory with 3 updates (#857)

## [1.20.26] - 2026-12-24

### Changed

- The Content Security Policy no longer allows any inline script. Its `script-src` carried a hash for
  an inline Web Analytics loader that Cloudflare no longer serves, so the hash is gone. Web Analytics
  still loads from its own host, and the notes in `public/_headers` and `docs/agents/pwa-offline.md`
  say what to do if the inline loader comes back (#853).

### Internal

- A test in `scripts/csp-headers.test.ts` pins `script-src` to our own origin, Web Analytics and
  Turnstile, so adding a hash or `'unsafe-inline'`, or dropping a host, fails `npm test` (#853).

## [1.20.25] - 2026-12-24

### Docs

- `SECURITY.md` now says which scripts the Content Security Policy allows: our own origin, Cloudflare
  Web Analytics and Cloudflare Turnstile. It used to name only our own origin. The policy itself is
  unchanged (#851).
- The doc map in `docs/agents/docs.md` names `public/_headers`, so a change to that file now leads to
  both `SECURITY.md` and `docs/agents/pwa-offline.md` (#851).

## [1.20.24] - 2026-12-24

### Docs

- `public/_headers` and `docs/agents/pwa-offline.md` no longer say to copy the hash of any blocked
  inline script into the Content Security Policy. The script blocked in production is Cloudflare's
  JavaScript-detections loader, whose hash changes on every response, so a copied one never matches.
  Both now say how to recognize it and that it stays blocked on purpose, and describe the Web
  Analytics script as Cloudflare serves it today. The policy itself is unchanged (#850).

## [1.20.23] - 2026-12-23

### Changed

- Take the latest shared skills and scripts from `jwh3times/skills` (#849)

## [1.20.22] - 2026-12-23

### Changed

- Take the latest shared skills and scripts from `jwh3times/skills` (#848)

## [1.20.21] - 2026-12-23

### Docs

- The pre-push checks in `docs/agents/open-pr.md` now run `npm run test:scripts` for a branch that
  changes only `.agents/skills/open-pr/settings/agents-md.md`, such as a reinstall of the shared
  skills. One of those suites reads the file, so a break now shows up before the push instead of on
  the pull request (#846).

## [1.20.20] - 2026-12-22

### Docs

- The pre-push checks in `docs/agents/open-pr.md` now run `npm test` for a branch that changes only
  `public/_headers`, `public/auth-token-bootstrap.js`, `public/appearance.js`, a workflow,
  `supabase/config.toml` or `supabase/reviewed-functions.json`. Tests in that suite read those files,
  so a break in one now shows up before the push instead of on the pull request (#844).

## [1.20.19] - 2026-12-22

### Docs

- `docs/agents/open-pr.md` no longer says `npm test` takes about 16 seconds locally. That figure was
  far too low on the maintainer's Windows machine, and the line now makes no timing claim (#841).

## [1.20.18] - 2026-12-22

### Docs

- `docs/agents/merging.md` covers a pull request blocked with every required check green because
  CodeQL never analyzed it: how to tell that from a pending or failed run, a finding, a fork or a
  neutral check, and the empty-commit recovery that worked on #838, which needs the maintainer's
  approval each time (#840).
- `docs/agents/local-runs.md` explains which `bash` the tests that spawn it get on Windows, where
  PowerShell can pick the WSL launcher and fail nearly all of them, how to check, and a standalone
  run to try. The intermittent timeouts are still open in #834 (#840).

## [1.20.17] - 2026-12-22

### Changed

- chore(ci): bump `actions/create-github-app-token` from `3.4.0` to `3.5.0` in the actions-minor-and-patch group (#839)

## [1.20.16] - 2026-12-22

### Changed

- Sign-in, account confirmation, password reset, two-factor verification, Board invitations
  and Daily Agenda unsubscribe now use the same card to keep the layout, logo and Appearance
  control consistent across all six screens (#811).

## [1.20.15] - 2026-12-21

### Changed

- The merge guide now explains how to quote closing keywords in PR descriptions and commit
  messages without accidentally closing an issue (#831).

## [1.20.14] - 2026-12-21

### Fixed

- The Theme and View rename checklist now covers hand-written names in support instructions,
  documentation, marketing copy and tests so a rename can reach them all (#824).

## [1.20.13] - 2026-12-21

### Changed

- Take the latest shared skills and scripts from `jwh3times/skills` (#835)

## [1.20.12] - 2026-12-21

### Changed

- chore(deps): bump the `npm-minor-and-patch` group with 6 updates (#833)

## [1.20.11] - 2026-12-21

### Docs

- The verification guide explains how to show that RLS and E2E tests fail without the fix and
  pass with it, and where to report both results. `/test-prover` skips those suites.

## [1.20.10] - 2026-12-20

### Internal

- The pull request template's comment explains the link line with `Closes #<issue>` and
  `Part of #<issue>` instead of `Closes #123`. `/land` reads closing keywords anywhere in a PR's
  body, comments included, so every PR that kept the comment listed #123, an old merged PR, as a
  reference the merge would close, and stopped to ask before merging (#822).

## [1.20.9] - 2026-12-20

### Internal

- The Appearance test helper's `uninstallAppearance()` puts jsdom's own `window.matchMedia` back
  instead of deleting it, so later tests in the same file no longer run without one, which no
  browser does. A new test checks it (#817).
- The `useMediaQuery` test for a missing `matchMedia` now removes it, so it covers the hook's
  guard: it used to pass only because jsdom's real `matchMedia` answers `false` at 1024px. A
  separate test asserts that desktop default. Test comments no longer say jsdom has no
  `matchMedia` (#817).

## [1.20.8] - 2026-12-20

### Docs

- `docs/agents/ui.md` now says why tests render the desktop layout: jsdom has a `matchMedia` that
  answers against a 1024px viewport, so the 760px phone query is false unless a test stubs it. It
  used to say jsdom has no `matchMedia` (#816).
- The list of components and pages that call `useIsMobile()` in `docs/agents/ui.md`, and the
  matching route in the Doc map (`docs/agents/docs.md`), now name all sixteen callers instead of
  eight (#816).

## [1.20.7] - 2026-12-20

### Docs

- The Doc map in `docs/agents/docs.md` now routes more files to the area guide that describes them,
  so a docs refresh finds the guide without searching (#814): the blocking `<head>` scripts
  (`public/auth-token-bootstrap.js`, `public/appearance.js`) to `pwa-offline.md`, `auth.md` and
  `ui.md`; `src/auth/` to `auth.md`; `tests/e2e/` and `scripts/a11y-baseline.ts` to `testing.md`;
  and `src/lib/useMediaQuery.ts`, the icons and the phone-adapting components to `ui.md`.

## [1.20.6] - 2026-12-20

### Changed

- Take the latest shared skills and scripts from `jwh3times/skills` (#826)

## [1.20.5] - 2026-12-20

### Docs

- `SUPPORT.md` asks bug reporters for the view they were in by the four names the app shows
  (Calendar, Week, Agenda or Kanban), instead of a "day" view that doesn't exist (#808).

## [1.20.4] - 2026-12-20

### Fixed

- **The desktop toolbar no longer cuts off the month and Today in a narrow window (#807).** From
  just above phone width up to about 1,100px, the first row of the desktop toolbar ran past the
  header, so the month or week label was clipped and Today, and sometimes the arrows, were out of
  reach, in every Theme, in Calendar and Week. The row now wraps instead: the date controls move to
  a second line, joined by the View buttons in the narrowest windows. Wider windows look as before.

### Internal

- `smoke.spec.ts` gains a `desktop-width board` block: each Theme at 761px, the narrowest desktop
  width, and each View at 768px, checking that no layer of the Board overflows and that every
  toolbar control is wholly in view. The phone-width checks' `openBoard` and `expectNoOverflow`
  helpers move to module scope so both blocks share them.

## [1.20.3] - 2026-12-20

### Changed

- **The last of the board's text glyphs are icons, and the controls they named have real names
  (#805).** The toolbar's buttons for the previous and next month or week were named only "‹" and
  "›"; on desktop and phones they are now named and titled "Previous" and "Next", and draw
  chevrons. The filter bar's bulk toggle is named "Select" (it was "☑ Select"), and the links back
  from Settings and Admin are named "Board" and "Settings" (they were "← Board" and "← Settings").
  Each now draws an icon beside its name, as do Settings, Assigned to me, Move up and Move down in
  Settings → Labels (which gain tooltips), and the drag preview's destination, which no longer
  starts with "→". The icons are drawn to the brand kit's grid and stroke, in the text colour
  around them, so they match every Theme.

### Fixed

- **On phones, the Inbox header works from the keyboard and says whether the Inbox is open
  (#805).** The header that collapses the docked Inbox under the Week was a click target only;
  it is now a toggle that Enter and Space work, and screen readers hear whether it is expanded.
  Its collapse arrow is an icon.

### Internal

- Ten icons the brand kit lacks (settings, four arrows, three chevrons, person and select) are
  drawn in `src/components/iconPaths.ts` and marked as drawn here. `Icon.test.tsx` gains a second
  glyph scan, failing if ⚙ ‹ › ← ▸ ▾ ↑ ↓ → 👤 or ☑ comes back in the seven components that drew
  them. The drag preview's destination carries a `drag-destination` test id, which the smoke E2E
  now finds it by.

## [1.20.2] - 2026-12-20

### Added

- **A recurring Task's card says it repeats (#804).** Every Occurrence of a Recurring Series now
  carries the brand kit's repeat icon beside its day, in all four Views and every Theme, with
  "Repeats" as a tooltip. Screen readers hear "Repeats" as part of the card. A standalone Task's
  card shows nothing new.

### Changed

- **The View switcher and more of the board's controls use the brand kit's icons (#804).** On
  desktop each View button shows its icon beside its name. On phones the four View buttons show
  only their icons, which leaves the toolbar more room; each is still named Calendar, Week, Agenda
  or Kanban, for screen readers and as a tooltip. The Inbox panel's header, the editor's Send to
  inbox, the toast's Undo, Archive and Unarchive in Settings → History, and Move in the bulk bar
  each gain an icon beside their unchanged name.

### Internal

- One shared screen-reader-only style (`src/theme/visuallyHidden.ts`) replaces the copies in the
  card and the admin daily chart.
- The E2E seed can add a Recurring Series with one Occurrence on the anchor day, and the board
  visual canaries use it, so each Theme's phone Calendar, and the Week and Kanban, show the
  repeat badge.

## [1.20.1] - 2026-12-20

### Docs

- `docs/agents/local-runs.md` notes that a stale install can hide a unit-test failure as well as
  cause one: compare the installed versions with `package-lock.json` and run `npm ci` before
  investigating a test that is red only in CI.

## [1.20.0] - 2026-12-20

### Added

- **Appearance: System, Light or Dark on the pages outside a Board (#803).** The landing page,
  sign-in, password reset, email confirmation, invitations, unsubscribe, the Privacy and Terms
  pages and the two-factor prompt now have an Appearance control in the top-right corner (in the
  header on the landing page). **System**, the default, follows your device's light or dark
  setting and keeps following it if the setting changes. **Light** is warm white with ink text and
  the ink logo; **Dark** is the navy these pages always had. The choice is kept on this device
  only, never in your Account; if the browser blocks storage, the pages follow the device, and a
  choice still holds until you leave. The page is drawn in the right Appearance from the first
  frame, so a remembered choice never flashes the other way.

### Changed

- **Secondary text on the pages outside a Board is a measured muted colour** rather than the main
  text faded, so every hint, caption and subtitle meets contrast in both Appearances. In Dark the
  difference is slight.
- **The security check on sign-in follows the Appearance**, and redraws when you change it.
- **The loading spinner follows the Appearance**, including the one shown while a Board, Settings or
  Admin loads, since that appears before your Account's Theme has loaded. Boards, Settings and Admin
  themselves still follow your Theme and ignore the Appearance.
- **The page shown without JavaScript, and the page before the app draws, follow the device's light
  or dark setting.**

### Internal

- `public/appearance.js`, a blocking same-origin script loaded right after the auth bootstrap,
  stores and resolves the Appearance and marks the document root before first paint; the app reads
  it through `useAppearance`. The CSP is unchanged. Offline the service worker does not serve it,
  so the pages follow the device and the control is disabled.
- The public-page palette gains Light, `mutedText`, the page's `color-scheme` and its lockup.
  `publicPalette.test.ts` now also rejects fixed-opacity faded text and holds `src/index.css`'s
  fills to the palettes, which Vitest now lets through for that one stylesheet.
- The kit has no monitor, sun or moon icon, so the three are drawn here, on its grid.
- E2E: the existing signed-out canaries are pinned to a dark device, with Light visual canaries of
  the landing and login pages and Light a11y scans of both beside them.

## [1.19.26] - 2026-12-19

### Changed

- **The board's controls use the brand kit's icons, not text glyphs (#802).** Search, New task, the
  close buttons (the Task editor, the keyboard shortcuts help, a toast's dismiss, removing a
  checklist step, clearing a time), the completion and checklist ticks, the bulk-select badge, and
  the pin buttons and Pinned filter now draw the kit's search, add, close, done and pin icons.
  They are drawn in the text colour around them, so they match every Theme, and the card's pin
  button takes the card's own ink. The editor's "Inbox" button shows the done icon while the Task
  is in the Inbox.
- Buttons that show only an icon now show their name as a tooltip on hover: Pin or Unpin,
  Complete or Reopen, Close, Dismiss, Check item or Uncheck item, Remove item, and New task on
  phones. Screen readers hear the same names as before. The one exception is the editor's Inbox
  button, which is now announced as "Inbox" (it was "✓ Inbox").

### Internal

- One `Icon` component (`src/components/Icon.tsx`) draws the kit's UI icons inline, from path data
  copied from `design/brand-kit/ui/` into `src/components/iconPaths.ts`: no sprite and no icon
  library. Every icon is hidden from assistive technology, so the control around it carries the
  name. `Icon.test.tsx` fails if the replaced glyphs come back in the six components that used
  them.

## [1.19.25] - 2026-12-19

### Internal

- The pages outside a Board (the landing page, sign-in and the other auth pages, the invitation,
  unsubscribe and two-factor screens, and the legal pages) take every colour from one public-page
  palette, `src/theme/publicPalette.ts`, instead of writing their own. Only a Dark palette exists,
  holding today's colours exactly, so nothing looks different; it is the groundwork for a Light
  Appearance. `publicPalette.test.ts` fails on a colour written straight into any of those pages and
  holds the palette's text to WCAG AA contrast.

## [1.19.24] - 2026-12-19

### Changed

- chore(dev-deps): bump the `npm-minor-and-patch` group with 2 updates (#797)

## [1.19.23] - 2026-12-18

### Docs

- The merging guide now covers a `Version` run that fails at "Create release App token" with
  `401 A JSON web token could not be decoded`: re-running it doesn't help, so the owner sets a new
  release App key in the `release` environment and then re-runs the failed job.

## [1.19.22] - 2026-12-18

### Changed

- Each Theme and View now goes by one name everywhere. Settings and the command palette call the
  Themes Cork, Neon-Brutalist and Aurora-Glass in full, as the landing page does, and typing
  "Brutalist" or "Glass" in the palette finds them. The kanban View is "Kanban" (it was "Board")
  in the View switcher, the palette, the Settings default-view choice and the keyboard shortcuts
  help. Saved Themes and Views are unchanged and load as before.
- On narrow phones the Settings Theme switcher wraps onto a second row instead of breaking a
  Theme's name.
- The landing page's Theme section invites visitors to "Pick your style. Make it yours.", with a
  short example of moving a Task between days.

### Internal

- `src/lib/displayNames.ts` is the one list of Theme and View names; the number keys follow its
  View order. A smoke test checks the Theme switcher at 320px.

## [1.19.21] - 2026-12-18

### Changed

- **The new "Three notes, one spark" mark is everywhere the product names itself (#799).** The
  board toolbar's logo takes the toolbar's own colour in each Theme: cream on Cork, white on
  Neon-Brutalist and pale blue on Aurora-Glass. Desktop shows the full lockup; phones show the
  mark alone, whole, where the old logo was cropped to its tile. The sign-in, password reset,
  email confirmation, invitation, unsubscribe, two-factor and legal pages show the multicolour
  lockup, and the landing header's mark is hidden from screen readers, since the name beside it is
  already text.
- **New favicon, app icons and social image (#799).** The browser tab, the installed app's icons
  (including the maskable icon), the apple-touch icon and the link-preview image are the new dark
  tile with rose, lilac and yellow notes. File names are unchanged, so an installed app picks up
  its new icon when the browser next refreshes the manifest; on iOS that takes a reinstall. Browsers
  without SVG favicons get an ICO fallback. The auth emails show the new icon too, since they load
  the apple-touch icon from the site.

### Internal

- **The brand kit is committed under `design/brand-kit/` (#799):** the SVG masters, PNG exports,
  brand guide, campaign art, fonts with their licence notices, a preview page and a theme
  snapshot, plus a 120 × 120 mark for the Google consent screen. One `MagicAgendaLogo` component
  draws every logo inline, so the old logo image and `scripts/gen-icons.mjs` are gone; the public
  icons are byte copies of the kit's. The social image no longer goes into the service worker's
  install download (it is about 760 KB and only link-preview crawlers read it), and a test pins
  that the worker never serves the public icons from its cache. The deployed-preview checks now
  confirm every icon the page and the manifest name is served as an image.

### Docs

- `CONTEXT.md` defines Theme, View, Kanban and Appearance, the vocabulary spec #798 adopts.

## [1.19.20] - 2026-12-18

### Changed

- chore(dev-deps): bump the `npm-minor-and-patch` group with 2 updates (#796)

## [1.19.19] - 2026-12-16

### Changed

- chore(dev-deps): bump the `npm-minor-and-patch` group with 5 updates (#793)

## [1.19.18] - 2026-12-16

### Internal

- **The deployed-preview checks ignore Cloudflare Web Analytics failures by address, not by
  wording (#794).** Cloudflare now adds its analytics beacon to every preview deployment, and on a
  preview the beacon's report is refused. The checks meant to ignore that, but only recognized it
  when the error's text named the analytics host. Chrome's `Failed to load resource` error names it
  only in the error's location, and one check counted every failed request, so four of the nine
  failed the required `E2E` check on every pull request. A shared helper,
  `scripts/cloudflare-analytics.ts`, now decides by the URL's host (`cloudflareinsights.com` and
  its subdomains) from the error's location, any URL in its text, or the failed request. An address
  that only mentions that host in its path or query is still reported.

## [1.19.17] - 2026-12-15

### Changed

- Take the latest shared skills and scripts from `jwh3times/skills` (#792)

## [1.19.16] - 2026-12-15

### Changed

- Take the latest shared skills and scripts from `jwh3times/skills` (#791)

## [1.19.15] - 2026-12-14

### Changed

- chore(deps): bump the `npm-minor-and-patch` group with 5 updates (#790)

## [1.19.14] - 2026-12-13

### Changed

- Take the latest shared skills and scripts from `jwh3times/skills` (#789)

## [1.19.13] - 2026-12-13

### Changed

- Take the latest shared skills and scripts from `jwh3times/skills` (#788)

## [1.19.12] - 2026-12-11

### Changed

- Take the latest shared skills and scripts from `jwh3times/skills` (#787)

## [1.19.11] - 2026-12-11

### Changed

- Take the latest shared skills and scripts from `jwh3times/skills` (#786)

## [1.19.10] - 2026-12-11

### Changed

- chore(dev-deps): bump the `npm-minor-and-patch` group with 2 updates (#785)

## [1.19.9] - 2026-12-11

### Docs

- **`docs/agents/merging.md` warns that the shared-skills PR is rebuilt while it lands.** The
  `consumers.yml` sync in `jwh3times/skills` rewrites `chore/take-skills` from `main` whenever it
  has something to sync. On #781 it replaced a catch-up within a minute, and the new head carried a
  `test-prover` update the approved head lacked. The guide now says to wait out a running sync
  before catching the PR up, and to diff a moved head against `main` before merging it.

## [1.19.8] - 2026-12-11

### Changed

- Take the latest shared skills and scripts from `jwh3times/skills` (#781)

## [1.19.7] - 2026-12-11

### Docs

- **The agent guides now say where to look when a Daily Agenda email doesn't arrive, and how to
  read production safely (#782).** `docs/agents/pwa-offline.md` names the three sources (the
  `send-daily-agenda` job's runs in `cron.job_run_details`, the handler's counts in
  `net._http_response`, and the day's `daily_agenda_deliveries` row) and why no row is not proof
  the Account was never offered. It also states that a settled day stays settled: after a send or
  a skip, `empty` included, a later hour or new Tasks send nothing more that day.
  `docs/agents/verification.md` gains "Reading production": the read-only
  `npx supabase db query --remote --read-only -f <file>` route, its refusal on
  `service_role`-only functions, and the statuses-timestamps-and-counts rule.
- **`db query --remote` without `--read-only` is now on the Never-run list, and the repository's
  command guard denies it** (`docs/agents/workspace.md`, `docs/agents/guard.md`).
- **`docs/agents/ui.md` states the Timezone rule as it works today**: Automatic stores NULL, the
  preference trigger refuses a Reminder lead time or a Daily Agenda hour without a concrete zone,
  and Settings → Dates disables Automatic while either is on (#773). It replaces wording left over
  from planning.
- **`docs/agents/issue-tracker.md` says that no board value parks an issue**: parking is the
  `deferred` label, a `Gate` means waiting, and `Priority` only ranks.

## [1.19.6] - 2026-12-10

### Changed

- Take the latest shared skills and scripts from `jwh3times/skills` (#780)

## [1.19.5] - 2026-12-10

### Docs

- **The Doc map now routes the client state and sync code and Edge Function changes to the docs
  that describe them (#778).** A change to `useTasks`, `useSettings`, `useSyncedTable`,
  `SettingsProvider`, the offline snapshot, realtime or undo in `src/data/` now points the docs
  refresh at `docs/agents/state-and-sync.md` (and, for the `localStorage` snapshot envelopes, at
  `docs/agents/pwa-offline.md`); `TodayProvider` and `DueClockProvider` point at
  `docs/agents/ui.md`; and a change to an Edge Function's file layout or caller check points at
  `CONTRIBUTING.md`'s "Edge functions" section. Two recent refreshes found those docs only by
  searching their text.

## [1.19.4] - 2026-12-10

### Changed

- Take the latest shared skills and scripts from `jwh3times/skills` (#776)

## [1.19.3] - 2026-12-10

### Fixed

- **Choosing Automatic for your Timezone while Reminders or the Daily Agenda is on no longer
  breaks every settings save that follows (#773).** Reminders and the Daily Agenda are sent by a
  server that has no browser timezone to follow, so the database refuses Automatic while either is
  on. Settings still offered it, showed it as chosen, and kept the old Timezone on the server. Every
  later change in that tab, such as the theme or the week start, was then refused too and lost
  without a word until a reload. Settings → Dates now greys out Automatic while either is on and
  says to turn them off in Notifications first.
- **A settings change the server refuses is now undone and announced, instead of looking saved.**
  The page goes back to the settings the server holds, and a message says the change wasn't saved,
  wherever it was made, the Board's theme switcher included. A change made while offline, or while
  the server can't answer, is still kept on this device as before.

## [1.19.2] - 2026-12-10

### Docs

- **`SECURITY.md` now says which Edge Functions hold the service-role key, and how each checks its
  caller (#771).** It named account deletion as the key's only production use, but all nine Edge
  Functions read it. "Where things live" now lists the four ways a caller is checked: a verified
  user JWT (`delete-board`, `upload-attachment`), the cron bearer secret (`send-reminders`,
  `send-daily-agenda`, `materialize-series`, `sweep-attachments`), a signed unsubscribe token
  (`daily-agenda-unsubscribe`), and a Membership's calendar feed token, which the `service_role`-only
  `ical_feed` command checks (`ical`).
- **`CONTRIBUTING.md` no longer says every Edge Function verifies a JWT through `requireUser()`.**
  Three of the nine do; it now names the kinds of check and points to `SECURITY.md`. The header
  comment of `supabase/functions/_shared/bearer.ts` also names `send-daily-agenda` among the cron
  callers it serves.

## [1.19.1] - 2026-12-09

### Changed

- Take the latest shared skills and scripts from `jwh3times/skills` (#769)

## [1.19.0] - 2026-12-09

### Added

- **The Daily Agenda: a once-a-day email of your Tasks (#770).** In Settings → Notifications, turn
  on **Email me a Daily Agenda**. Once a day, at the hour you pick (07:00 unless you change it), it
  emails your sign-in address that day's open Tasks and anything Overdue; a day with nothing to
  list sends nothing. On a shared Board it
  includes the Tasks assigned to you, and unassigned ones if you opted in. It goes by your Account
  Timezone, so it needs a specific timezone rather than Automatic; Settings says so when that's
  missing. You can always turn it off, whatever the timezone. For now it's switched on for admins
  first, and for everyone once the `daily-agenda` flag is on.
- **An unsubscribe page for the Daily Agenda.** The link at the bottom of each email opens
  `/unsubscribe`, which works without signing in. Opening the page changes nothing, because mail
  scanners open links on their own: only its **Turn off** button turns the email off.

### Changed

- **The Members-panel opt-in now covers both emails.** It reads "Include unassigned tasks on this
  board in my Reminders and Daily Agenda", because the same choice now decides both.
- **The Privacy page describes the Daily Agenda**: what it sends, that Resend handles Task titles,
  Board names and due times for it (never descriptions, checklists, Labels or files), and how to
  turn it off.

### Security

- **The unsubscribe token never reaches analytics or the address bar's history.** As with
  invitation links, a script that runs before anything else on the page takes the token out of the
  address bar and holds it in memory only, so neither the analytics beacon nor a later visit can
  read it.

### Internal

- **A schedule now runs the Daily Agenda sender every five minutes,** using the same stored address
  and secret as the Reminder schedule.
- **`useRollout(flag)` is the one place that decides "admins first, then the flag"**, for Board
  sharing and the Daily Agenda alike.

## [1.18.126] - 2026-12-09

### Security

- **`daily-agenda-unsubscribe` is a public endpoint with no sign-in.** A link in each Daily Agenda
  carries a signed token that can do one thing: turn that Account's Daily Agenda off. Opening the
  link changes nothing, because mail scanners open links on their own; only a POST acts, which is
  what a mail app's one-click unsubscribe sends, and what the confirm page will send once it
  exists. Every bad token gets the same answer, so
  the endpoint can't be used to find out whether an Account exists.

### Internal

- **The Daily Agenda's server side, not yet switched on (#770).** The Daily Agenda will be an email
  you can choose to get once a day, at an hour you pick, listing your open Tasks for that day and
  anything Overdue. This release adds everything behind it, but no one can turn it on yet, and
  nothing sends one. The Settings control, the schedule that runs the sender and the unsubscribe
  page come in a later release.
  - A new `daily_agenda_hour` setting per Account. Like Reminders, it needs a real timezone rather
    than Automatic.
  - Who a Task concerns on a shared Board is now one database rule, shared by Reminders and the
    Daily Agenda, so the two can't disagree. Reminders behave as before.
  - A server-only record of each Account's Daily Agenda per local day, which keeps it to one email a
    day, and a `daily-agenda` feature flag, off.
  - Two Edge Functions: `send-daily-agenda`, which sends through Resend with an idempotency key so a
    retry can't send twice, and `daily-agenda-unsubscribe`.

## [1.18.125] - 2026-12-08

### Changed

- Take the latest shared skills and scripts from `jwh3times/skills` (#768)

## [1.18.124] - 2026-12-08

### Changed

- Take the latest shared skills and scripts from `jwh3times/skills` (#767)

## [1.18.123] - 2026-12-07

### Docs

- **`docs/agents/tooling.md` no longer says a read-only Claude agent gets a read-only Codex
  sandbox.** It said a `tools:` list without a file-writing tool becomes
  `sandbox_mode = "read-only"` in the generated `.codex/agents/` file. The shared `sync-agents.mjs`
  stopped writing that line (jwh3times/skills#145), since Codex runs a subagent in its parent's
  sandbox and ignores the key. Such an agent is now told in its `developer_instructions` that it
  only reads, which is advice, not enforcement.

## [1.18.122] - 2026-12-07

### Changed

- Take the latest shared skills and scripts from `jwh3times/skills` (#763)

## [1.18.121] - 2026-12-07

### Changed

- chore(dev-deps): bump the `npm-minor-and-patch` group with 5 updates (#765)

## [1.18.120] - 2026-12-07

### Changed

- chore(ci): bump `actions/setup-node` from `7.1.0` to `7.2.0` in the actions-minor-and-patch group (#764)

## [1.18.119] - 2026-12-04

### Changed

- chore(deps): bump the `npm-minor-and-patch` group with 2 updates (#762)

## [1.18.118] - 2026-12-03

### Changed

- chore(dev-deps): bump `cross-spawn` from `7.0.6` to `7.1.2` (#761)

## [1.18.117] - 2026-12-03

### Changed

- chore(deps): bump `terser` from `5.49.0` to `5.51.4` (#760)

## [1.18.116] - 2026-12-03

### Internal

- **Local servers use this repository's own host ports.** `npm run dev` now serves on 5473 and
  `vite preview` (local E2E and the CI `E2E` job) on 4473, both with `strictPort`, so a port
  already in use stops the server instead of moving it off the auth redirect allow-list. The
  `localhost` redirect entry in `supabase/config.toml` moves from 5173 to 5473, which also changes
  production's allow-list on merge. The local Supabase stack keeps 54320–54329; Mailpit's SMTP and
  POP3 ports are now set explicitly and the edge-runtime inspector moves from 8083 to 54328.
  `[storage.analytics]` now matches production (enabled, `max_namespaces` 10), so this merge's
  config push leaves Analytics Buckets as they are.
  `docs/agents/local-runs.md` gains a Ports section listing every port and where it is set.

## [1.18.115] - 2026-11-30

### Docs

- **`docs/agents/tooling.md` no longer calls `docs/runbooks/` the only living folder under `docs/`
  (#757).** It called runbooks "the exception" to the archived plans and specs, while
  `docs/README.md` lists four living folders: `agents/`, `runbooks/`, `adr/` and `cloudflare/`. The
  paragraph now says that `docs/research/` is historical too, that several folders are living, and
  that `docs/README.md` says which are which, without repeating that list. It keeps the rule that a
  runbook changes in the same PR as what it describes. In `docs/README.md`, the `agents/` bullet's
  list of process docs now reads as examples ("such as"), since it names only five of them.

## [1.18.114] - 2026-11-30

### Docs

- **The `docs/` folder index now names every folder (#754).** `docs/README.md` described six of
  the eight. `superpowers/` now sits with the historical plans and specs, with the same frozen
  lifecycle. `cloudflare/` is in the living group as the desired production redirect
  configuration, which a merge does not deploy: the canonical-host runbook applies and checks it.
  The Doc map gains a matching entry for `docs/cloudflare/production-redirects.json`.
  `docs/agents/tooling.md` lists `docs/superpowers/` among the archives. The Doc map's ADR entry
  now says that `frozen` applies to the docs refresh, and that ADRs are maintained through
  `domain-modeling`. That stops ADRs from reading as a living folder and a frozen one at once.

## [1.18.113] - 2026-11-30

### Docs

- **The Doc map now marks the private companion's evidence log `amend-only` (#751).** The log of
  external mutations fell under the unmarked catch-all for the companion's other files, so a
  scoped docs refresh read a dated entry that later work had overtaken as drift to reword. It now
  has its own entry: a changed conclusion goes in a dated amendment, a new entry is written at the
  end of a session for each external mutation, and what to do next stays in issues and on the
  board.

## [1.18.112] - 2026-11-30

### Changed

- chore(deps): bump the `npm-minor-and-patch` group across 1 directory with 7 updates (#753)

## [1.18.111] - 2026-11-30

### Changed

- chore(dev-deps): bump `@axe-core/playwright` from `4.14.0` to `4.14.1` in the e2e-toolchain group (#752)

## [1.18.110] - 2026-11-30

### Changed

- Take the latest shared skills and scripts from `jwh3times/skills` (#749)

## [1.18.109] - 2026-11-30

### Docs

- **The Boards guide no longer calls app-sent invitation email deferred (#746).** Its Board
  Invitations paragraph said the app sends no email because #444 was deferred, but #444 was closed
  as not planned on 2026-11-29. It now states that delivery is an Owner-delivered link, with no
  "in v1" qualifier implying a later delivery method, and that app-sent email was considered in
  #444 and closed as not planned.

## [1.18.108] - 2026-11-30

### Security

- **Only workflows on `main` can read the release App's private key.** The key that lets the
  `Version` workflow push its stamp commit past the `main` ruleset was a repository secret, which a
  workflow on any branch could read. It is now a secret of the `release` environment, whose
  deployment-branch policy admits only `main`, and the `Version` job runs in that environment. The
  environment and its policy are set in repository settings. `docs/agents/releases.md` says where
  the key lives.

## [1.18.107] - 2026-11-29

### Fixed

- **A fast drag across crowded days no longer leaves a card's title half hidden.** While a card is
  carried, the list under the pointer scrolls so it can be placed low in a crowded day, and nothing
  scrolled those lists back afterwards. A quick sweep across the Calendar left the day cells it
  crossed slightly scrolled, with a card's title partly out of view. Now every list goes back to
  where it was when the drag ends: all of them when the drag is cancelled, and all but the one the
  card was dropped into, which keeps its scroll so the card stays where it was put. This applies to
  Calendar and Week day cells, the Inbox and Kanban columns alike. (#595)

### Internal

- The E2E seed takes an opt-in `crowd` count that adds Tasks to the anchor day, so its Calendar cell
  scrolls. The default adds none, so the shared rows every scan and canary counts against are
  unchanged.

## [1.18.106] - 2026-11-29

### Docs

- **The merging guide now names the AWS ECR rate-limit signature for a stack-start red.** The
  local Supabase stack pulls its images from `public.ecr.aws`, so a registry rate limit reads
  `error from registry: Rate exceeded` rather than Docker Hub's `toomanyrequests`. That is what
  PR #743's `RLS` red showed before the port 54322 bind failure. `docs/agents/merging.md`'s
  "Reading CI" entry names both signatures, still remedied by `gh run rerun <id> --failed`.

## [1.18.105] - 2026-11-29

### Docs

- **`AGENTS.md` now names Completion History as a caller of the whole-Board Task reader (#738).**
  Its "Whole-Board Task reads" paragraph listed `useTasks.reload()` and the `DataSection` export as
  the users of `src/data/loadBoardTasks.ts`, but `HistorySection`'s Completion History reads through
  it too. The paragraph now names all three, as `docs/agents/state-and-sync.md` already did.

## [1.18.104] - 2026-11-29

### Docs

- **The releases guide now records the two services that still run on the changelog stamp
  commit, and why that is accepted (#680).** `[skip ci]` keeps `CI`, `Version` and the Pages build
  off the `chore(release): v<x.y.z> [skip ci]` commit, but CodeQL default setup and the Supabase
  GitHub integration ignore it. CodeQL's extra scan per release is the price of keeping default
  setup instead of maintaining a `codeql.yml` whose failure to report would block every PR, and the
  Supabase integration has nothing to apply, since the stamp commit changes nothing under
  `supabase/`. The guide also says that the stamp commit normally shows exactly those three checks,
  so any other check there is a sign that `[skip ci]` or a path filter has stopped working.
  `docs/agents/merging.md`'s post-merge step points to the note.

## [1.18.103] - 2026-11-29

### Fixed

- **Opening the app offline after an hour or more away shows your saved Board straight away, not
  after about 25 seconds.** Sign-in tokens last an hour, and on startup the sign-in library first
  tries to refresh an expired one. With no network it retried for about 25 seconds while the app
  showed only a spinner. When the browser reports offline and this device has a saved Board, the
  read-only Board now opens without waiting. If the session turns out to need a two-factor code,
  the code prompt then takes its place. With a network connection but Supabase unreachable, the
  app still waits (#740).

### Internal

- **One offline-fallback check serves both `/` and the other signed-in pages.** Each used to keep
  its own copy of the condition. The fake auth gateway can now hold the startup session read
  open, and `src/auth/offlineBoot.test.tsx` uses that to cover the early Board and the ways a
  late session can end.

## [1.18.102] - 2026-11-29

### Fixed

- **Opening the app while Supabase is unreachable shows your saved Board within a moment, not
  after about 14 seconds.** The Supabase client retried each failed read after 1, 2 and 4 seconds,
  and the app makes two rounds of reads one after the other before the Board can show, so the
  "Offline." Board waited for both rounds of retries. The Board list, Tasks, Labels and settings
  now go straight to their saved copy when a read fails. The app still reloads them when the
  network returns, when the tab regains focus and when the live connection comes back. Export and
  Completion History, which have no saved copy, still retry (#699).

### Internal

- **The snapshot-fallback smoke test is no longer flaky.** It waited about 14 s for the
  "Offline." banner against a 15 s limit, and it timed out on a docs-only PR (#698). It now allows
  5 s, so a snapshot-backed read that loses `SNAPSHOT_READ_RETRY` fails every run.
  `docs/agents/merging.md` lists the signature and its remedy.

## [1.18.101] - 2026-11-28

### Changed

- Take the latest shared skills and scripts from `jwh3times/skills` (#737)

## [1.18.100] - 2026-11-28

### Changed

- Take the latest shared skills and scripts from `jwh3times/skills` (#736)

## [1.18.99] - 2026-11-27

### Changed

- Take the latest shared skills and scripts from `jwh3times/skills` (#734)

## [1.18.98] - 2026-11-27

### Internal

- **The Dependabot guides record what PR #729 confirmed.** The Playbook's oxlint bullet in
  `docs/agents/dependabot.md` said only new or sharper rules turn `Format` red; it now says a bump
  can also loosen a rule and leave a suppression unused, which `reportUnusedDisableDirectives`
  turns into a lint error, fixed by deleting the directive (`oxlint` 1.95.0 and `react/refs` in
  `src/dnd/dndKitNext.prototype.tsx`). `docs/agents/merging.md` said every Dependabot PR catches up
  with `gh pr update-branch <n> --rebase`. Its `Dependabot catch-up` now chooses by who has
  committed to the branch: a branch with only Dependabot's commits still rebases, and one carrying
  a pushed fix takes the plain `gh pr update-branch <n>`, which keeps the fix commit as it was
  tested. "Before merging" now says why Dependabot PRs rebase and points to that rule. (#733)

## [1.18.97] - 2026-11-27

### Changed

- chore(dev-deps): bump `oxlint` from `1.94.0` to `1.95.0` in the npm-minor-and-patch group (#729)

## [1.18.96] - 2026-11-27

### Internal

- **The docs and the `Changelog` job say what the check enforces, and that it doesn't read a
  released section.** `docs/agents/releases.md`, `CONTRIBUTING.md` and the comment above the
  `Changelog` job in `.github/workflows/ci.yml` said the check rejects a branch that edits a
  released section of `CHANGELOG.md`. It compares only the version headings and the bullets under
  `Unreleased`, so a change inside a released section passes. All three now name what it rejects:
  a fragment that doesn't parse, a version section removed, renumbered or added other than a
  backfill, entries added to `Unreleased`, and an edit to or deletion of another merge's fragment.
  They also say only review catches a change to a released section. The job's step is now "Verify
  the changelog fragments and the version sections"; the required check's name is unchanged.
  (#731)

## [1.18.95] - 2026-11-27

### Internal

- **The docs say a branch's entries never go in `CHANGELOG.md`, rather than that a branch never
  edits it.** `AGENTS.md`, `docs/agents/releases.md`, `CONTRIBUTING.md`, `changelog.d/README.md`
  and the policy text at the top of `CHANGELOG.md` said a branch never edits the file, though the
  `Changelog` check accepts emptying `Unreleased`, a change to prose such as the policy text, and a
  backfill section for a version already tagged with none. `releases.md` now names those edits,
  and the Doc map points at it. `docs/agents/merging.md` said a `CHANGELOG.md` conflict means the
  branch edited the file; it now says the branch most likely added entries under `Unreleased` or a
  version section of its own, both of which the check rejects. (#728)

## [1.18.94] - 2026-11-27

### Internal

- **`AGENTS.md` and `docs/agents/tooling.md` send a change's release notes to its changelog
  fragment.** Both said to keep `CHANGELOG.md` aligned with `AGENTS.md` and `README.md`, a rule
  left over from before `stamp-on-tag`. They now say the notes go in the branch's
  `changelog.d/<branch-slug>.md` fragment, which `open-pr` writes, never in `CHANGELOG.md`, and
  link to `docs/agents/releases.md`. (#681)

## [1.18.93] - 2026-11-26

### Internal

- **`docs/agents/local-runs.md` says which runner and environment each script test uses.** It
  said `npm test` runs `scripts/` under the node environment. Vitest's configured default is jsdom,
  and a script test runs under node only when its first line opts in. The canonical scripts'
  `node:test` suites don't run in `npm test` at all: `npm run test:scripts` runs them, from
  `scripts/node-test-suites.ts`. The guide now also warns against globbing them with
  `node --test`, and says the environment header is for a Vitest test that builds a path from
  `import.meta.url`. (#672)

## [1.18.92] - 2026-11-26

### Internal

- **The Doc map puts more documents in scope when the files they depend on change.** Five triggers
  in `docs/agents/docs.md` missed changes that make their document wrong. They now name:
  - for `local-runs.md`: `.prettierignore`, the `format` globs, `supabase/functions/deno.json` and
    `scripts/rls-up.mjs`;
  - for `merging.md`: the Playwright browser channel and the `main` ruleset's merge rules;
  - for `CONTRIBUTING.md`: the commands inside a required check's job;
  - for `SECURITY.md`: branch protection and the ruleset's bypass actors.

  `changelog.d/README.md` gets its own living entry, no longer skipped as a fragment. (#671)

- **`changelog.d/README.md` states the fragment rules the `Changelog` check enforces.** Only `###`
  headings, nothing before the first heading, and no heading without entries. (#671)

## [1.18.91] - 2026-11-26

### Changed

- Take the latest shared skills and scripts from `jwh3times/skills` (#719)

## [1.18.90] - 2026-11-26

### Internal

- **`sync:agents` and its check are described as everything they cover.** `AGENTS.md`'s Commands
  block, `CONTRIBUTING.md`'s Agent configuration section and the fast-check fix in
  `docs/agents/open-pr.md` described the script as regenerating only `.codex/agents` and
  `.claude/skills`. They now also name the shared blocks it writes in `AGENTS.md` and the guard hooks
  it registers in `.claude/settings.json`. The Commands block adds that the check fails when
  `docs/agents/guard.md` doesn't parse. (#723)
- **The PR template's `sync:agents:check` box no longer says when the check matters.** It said
  "only relevant if you touched `.claude/agents/` or `.agents/skills/`", which left out the other
  inputs. It now links to `docs/agents/tooling.md`, which lists them, instead of copying a list
  that would drift. (#723)

## [1.18.89] - 2026-11-26

### Internal

- **Every step of the `Agents` CI job is described where it runs.** The comment above the job
  read as a full account of it but covered three of its six steps, and `check-skills.mjs` was
  described nowhere in the workflow. The header now introduces the job and each step has its own
  comment. The steps themselves are unchanged. (#721)
- **`sync:agents:check` is described as everything it checks.** The `ci.yml` comment and
  `docs/agents/tooling.md` named only the generated trees. They now also name the shared blocks in
  `AGENTS.md`, the guard hooks in `.claude/settings.json` and the parse of
  `docs/agents/guard.md`. (#721)

## [1.18.88] - 2026-11-26

### Docs

- **`CONTRIBUTING.md`'s local checklist now runs everything the `Functions` and `Agents` checks
  run.** It gave only `deno test` for `Functions`, which also runs `deno fmt --check` and
  `deno check */index.ts`, and presented `npm run sync:agents:check` as the whole of `Agents`, which
  runs six steps. A contributor could pass every listed command and still fail either required
  check. The Functions commands now run in a subshell, so a pasted block no longer stays inside
  `supabase/functions` for the lines after it. (#670)
- **The other descriptions of those checks are complete, or say they're partial.**
  `docs/agents/tooling.md`'s account of the `Agents` job names its last step, `check-docs.mjs`;
  `README.md`'s `test:scripts` row and the Agent configuration note in `CONTRIBUTING.md` no longer
  read as the whole check; and the `vite.config.ts` comment gives the in-directory
  `cd supabase/functions && deno test` form. (#670)

## [1.18.87] - 2026-11-26

### Changed

- chore(dev-deps): bump `supabase` from `3.2.0` to `3.3.0` in the npm-minor-and-patch group (#717)

## [1.18.86] - 2026-11-26

### Internal

- **The Settings install-steps arrival test no longer fails about 1 run in 100 with focus on
  `<body>`.** It checked focus the moment `findByRole` found the heading, but the page moves focus
  in an effect that React runs in a later task, so the check sometimes ran first. It now waits for
  focus. `docs/agents/merging.md` lists the failure's signature and remedy among the reds that
  aren't the PR's code. (#706)

## [1.18.85] - 2026-11-25

### Changed

- Take the latest shared skills and scripts from `jwh3times/skills` (#716)

## [1.18.84] - 2026-11-25

### Internal

- **The shared scripts' `node:test` suites are listed in one place, `scripts/node-test-suites.ts`,
  and run with `npm run test:scripts`.** The list used to be kept by hand in four places: CI's
  `Agents` job, the documented fast checks, Vitest's exclude list and `docs/agents/test-proof.md`.
  Nothing checked that they agreed (#705 was one drifting). `Agents` and the fast checks now call
  the script, and `vite.config.ts` excludes the same list, so a new suite left off it fails
  `npm test` with "No test suite found in file" instead of going unrun. (#714)

## [1.18.83] - 2026-11-25

### Docs

- **The documented fast checks now run `scripts/guard.test.mjs`, as CI's `Agents` job does.**
  The `node --test` line in `docs/agents/open-pr.md` listed eight of the nine suites the job runs,
  and Vitest excludes the ninth. A branch that changed `scripts/guard.mjs` could therefore pass
  every documented local check and still fail `Agents`. (#705)
- **`AGENTS.md`'s one-test example names the file the test lives in.** The bare
  `npx vitest run -t "<name>"` form loads all 151 test files to run one test, which takes about
  41 seconds instead of one. (#705)

## [1.18.82] - 2026-11-25

### Changed

- Take the latest shared skills and scripts from `jwh3times/skills` (#712)

## [1.18.81] - 2026-11-24

### Changed

- Take the latest shared skills and scripts from `jwh3times/skills` (#711)

## [1.18.80] - 2026-11-24

### Changed

- chore(deps): bump the `npm-minor-and-patch` group across 1 directory with 5 updates (#709)

## [1.18.79] - 2026-11-24

### Changed

- Record how the `land` skill catches up a Dependabot pull request (`gh pr update-branch --rebase`)
  and which post-merge runs and checks it watches, in `docs/agents/merging.md`

## [1.18.78] - 2026-11-24

### Changed

- chore(dev-deps): bump `@testing-library/jest-dom` from `7.0.1` to `8.0.0` in the testing-library group across 1 directory (#694)

## [1.18.77] - 2026-11-24

### Changed

- chore(ci): bump `actions/create-github-app-token` from `3.3.0` to `3.4.0` in the actions-minor-and-patch group across 1 directory (#693)

## [1.18.76] - 2026-11-24

### Changed

- Take the latest shared skills and scripts from `jwh3times/skills` (#708)

## [1.18.75] - 2026-11-23

### Changed

- Take the latest shared skills and scripts from `jwh3times/skills` (#707)

## [1.18.74] - 2026-11-23

### Docs

- **`docs/agents/test-proof.md` records how the shared `test-prover` skill runs one test on its
  own here**: the single-test commands for the unit suite, the canonical scripts' node tests and
  the Edge Function tests, what a scratch worktree links, and why the RLS and E2E suites are not
  run locally. `docs/agents/issue-tracker.md` describes the board's new `Due` date field, and the
  Doc map and `docs/agents/tooling.md` list the new settings file.

## [1.18.73] - 2026-11-23

### Changed

- Take the latest shared skills and scripts from `jwh3times/skills` (#703)

## [1.18.72] - 2026-11-23

### Changed

- Take the latest shared skills and scripts from `jwh3times/skills` (#702)

## [1.18.71] - 2026-11-23

### Changed

- Take the latest shared skills and scripts from `jwh3times/skills` (#701)

## [1.18.70] - 2026-11-23

### Internal

- The `code-reviewer` agent definition now sets `model: inherit`, so it runs on the model of the
  session that launched it. The Codex mirror is unchanged, because the generator drops `model:`.
  No app behavior changes.

## [1.18.69] - 2026-11-23

### Docs

- **`docs/agents/guard.md` holds this repository's own rules for the shared PreToolUse guard,
  `scripts/guard.mjs`, on top of the ones it applies everywhere.** It denies the Supabase commands
  that reach production outside a deploy workflow (`config push`, `functions deploy`, an
  undocumented `--remote` write, `--yes` or `SUPABASE_YES` against a hosted target) and
  `npx skills update`; asks before `supabase db push --remote` and `supabase functions delete`; and
  protects `.env.local`, `private/`, the E2E storage state, the Supabase CLI link state,
  `node_modules/` and `.superpowers/`. The Doc map in `docs/agents/docs.md` names it and when it
  changes, and `docs/agents/tooling.md` lists it with the other settings files.

## [1.18.68] - 2026-11-23

### Changed

- Take the latest shared skills and scripts from `jwh3times/skills` (#697)

## [1.18.67] - 2026-11-23

### Changed

- Take the latest shared skills and scripts from `jwh3times/skills` (#696)

## [1.18.66] - 2026-11-22

### Changed

- Take the latest shared skills and scripts from `jwh3times/skills` (#692)

## [1.18.65] - 2026-11-22

### Docs

- **The tooling guide and the third-party notices now cover every skill installed from
  `jwh3times/skills`.** Both said there were six and missed `land` and `dependabot`. Both now point
  at the `shared-skills` block in `AGENTS.md` instead of a list of their own.
  `docs/agents/tooling.md` adds `merging.md` and `dependabot.md` to the settings files the shared
  skills read, and describes what `land` and `dependabot` do.

## [1.18.64] - 2026-11-22

### Docs

- **The Doc map no longer lists the `jwh3times/skills` skills by hand.** The list had gone stale
  and missed `land` and `dependabot`; the `.agents/skills/*/**` item in `docs/agents/docs.md` now
  points at the `shared-skills` block in `AGENTS.md`, which the install command keeps current.

## [1.18.63] - 2026-11-22

### Docs

- **`docs/agents/dependabot.md` holds what the shared `/dependabot` skill needs to review a
  Dependabot pull request here.** It records the install to reproduce, where each dependency is
  used, and the facts about this stack a review must not get wrong: the deploy workflows and the
  backup take their Supabase CLI from the `supabase` pin and run only after a merge, so any bump
  of it is reviewed in full; `vite-plugin-pwa` hard-peers Vite 8 at most; and the Edge Functions
  pin their own `@supabase/supabase-js`. It also records the gates and the known fixes for each
  kind of bump that has broken before: Oxlint and `oxlint-tsgolint` rules (#668, #652), jsdom 31's
  CSS serialization (#653), axe-core rules (#546) and Supabase CLI 3.0 (#639). The Doc map lists
  it.

## [1.18.62] - 2026-11-22

### Changed

- Take the latest shared skills and scripts from jwh3times/skills (#688)

## [1.18.61] - 2026-11-21

### Changed

- Take the latest shared skills and scripts from jwh3times/skills (#687)

## [1.18.60] - 2026-11-21

### Changed

- Take the latest shared skills and scripts from jwh3times/skills (#686)

## [1.18.59] - 2026-11-21

### Changed

- Take the latest shared skills and scripts from jwh3times/skills (#685)

## [1.18.58] - 2026-11-21

### Changed

- Take the latest shared skills and scripts from jwh3times/skills (#684)

## [1.18.57] - 2026-11-21

### Changed

- Take the latest shared skills and scripts from jwh3times/skills (#683)

## [1.18.56] - 2026-11-20

### Changed

- chore(dev-deps): bump the npm-minor-and-patch group across 1 directory with 3 updates (#682)

## [1.18.55] - 2026-11-19

### Internal

- **The changelog moves from `per-merge` to `stamp-on-tag`** (ADR 0005). A branch no longer
  predicts the version its merge will mint: `/ship` writes its entries to its own
  `changelog.d/<branch-slug>.md` fragment and never edits `CHANGELOG.md`. After each merge to
  `main`, `Version` runs the new `scripts/stamp-changelog.mjs`, which turns every untagged merge's
  fragments (or, with none, its PR title) into a dated section with its compare link, pushes one
  `chore(release): v<x.y.z> [skip ci]` commit through the release GitHub App the main ruleset lets
  bypass it, tags each merge commit, and creates its GitHub Release from that section. Open PRs now
  merge in any order without renumbering, and Dependabot merges get a section without a backfill.
- **The required `Changelog` check keeps its name** but now verifies the branch's fragments and
  fails when a branch edits a released section, a `## [Unreleased]` entry or a fragment already on
  `main`. Dependabot PRs pass it without the old author exemption.
- **The compare-link footer is repaired**: `[Unreleased]` compared from `v1.18.51`, and `1.18.52`
  to `1.18.54` had no links. The stamp builds each new link from the `[Unreleased]` line, so it
  must be current before the first stamped release.
- The shared `ship`, `docs-updater` and `end-session` skills are reinstalled from
  `jwh3times/skills` with `stamp-on-tag` support, the canonical `check-changelog.mjs` is updated,
  and `skills-lock.json` now records the source commit of every installed skill.

## [1.18.54] - 2026-11-18

### Internal

- **`docs/agents/merging.md` warns that the end of `gh pr checks --watch` doesn't mean CI
  finished.** Run seconds after a PR opened, it returned while `E2E` and `RLS` were still pending.
  The guide now says to re-read the checks, or poll until nothing but `Cloudflare Pages` is pending
  or queued, and to confirm `mergeStateStatus` is `CLEAN` before merging.

## [1.18.53] - 2026-11-18

### Internal

- **Claude Code now asks before running most npm scripts and every package install in this
  repository** (#674). The project allowlist in `.claude/settings.json` drops its `npm run:*` and
  `npm install:*` wildcards. In their place are exact rules for the scripts agents run all the
  time: `lint`, `format:check`, `format`, `build`, `sync:agents:check`, `sync:agents`,
  `check:claude-md` and `lint:agents`, each plain and in its `npm run -s` form, plus `npm ci`.
- Everything else under `npm run` or `npm install` now prompts. That covers `sync:main` (which
  switches both checkouts' branches), `bootstrap:private`, the RLS and E2E scripts, `test:watch`,
  `lint:fix`, `dev`, `preview`, any script added later, a bare `npm install` and installing a
  named package. A form the rules don't name exactly, such as one with extra arguments, may
  prompt too.
- `npm test` and `npx vitest run` stay pre-approved.
- This limits surprise side effects. It doesn't stop an agent running code it can edit, since an
  allowed script still runs whatever is in the working tree.

## [1.18.52] - 2026-11-18

### Internal

- **Claude Code asks permission less often for read-only commands in this repository.** The
  project allowlist in `.claude/settings.json` gains eight rules, chosen from the tool calls in the
  50 most recent agent sessions. They cover reading project-board items and fields
  (`gh project item-list`, `gh project field-list`), `gh run watch`, `nslookup`, the exact
  `npx tsc --noEmit` typecheck, and the Context7 and Cloudflare documentation lookups. Commands that
  change state or could run arbitrary code stay off the list. That includes `git fetch`, whose
  `--upload-pack` option runs any command.

## [1.18.51] - 2026-11-18

### Internal

- **Lessons kept in one machine's agent memory now live in the repository.** Three new area
  guides hold what no script or test enforces. `docs/agents/merging.md` covers reading CI, merging,
  what "complete all follow ups" covers, shipping several PRs at once, and dependency PRs.
  `docs/agents/local-runs.md` covers judging a local lint or test result, formatting, Edge
  Functions, the local stack and the Windows machine's shell traps. `docs/agents/verification.md`
  covers tests that pass for the wrong reason and checking specs, records and claims before
  reporting them. `docs/agents/issue-tracker.md` gains the `gh` and project-board traps that answer
  quietly wrong. `AGENTS.md` states that adding or dropping a column the client writes takes more
  than one release, because `Deploy Migrations` races the Pages build. `AGENTS.md` and the
  docs-updater Doc map list the new guides. Every agent and every machine now reads the same rules.

## [1.18.50] - 2026-11-16

### Internal

- Dependabot: bumped the `npm-minor-and-patch` group (#668), all development dependencies —
  `@testing-library/user-event` 14.6.9 → 14.6.10, `jsdom` 31.0.0 → 31.0.1, `oxlint-tsgolint`
  7.0.2006 → 7.0.2007, `prettier` 3.9.10 → 3.10.1 and `vite` 8.3.7 → 8.3.8. The newer type-aware
  linter flags `screen.getBy*(...) as HTMLInputElement`, so two component tests now pass the
  element type as the query's generic instead. Backfilled by v1.18.51, per the changelog guard's
  Dependabot exemption.

## [1.18.49] - 2026-11-14

### Internal

- **The RLS baseline test and the testing guide call #283 an accepted risk (#665).** #283 was
  closed as not planned on 2026-11-13, but the test that watches it was still named "which is why
  #283 stays open", and its comments and `docs/agents/testing.md` still treated it as a finding
  waiting to close. Both now say why it was accepted (every table here is created as `postgres`, so
  nothing inherits the permissive `supabase_admin` defaults). Both list #283's three reopen
  triggers and say how far anything watches each one. The `42501` assertion watches the first. A
  platform-created table in `public` is caught only in part, by the schema-posture checks, and not
  by the default-privileges baseline. A table created as another role is watched by nothing. The
  SQL, the assertions and the pinned baseline are unchanged.

## [1.18.48] - 2026-11-14

### Internal

- **The docs describe the Supabase Pro plan's two backups (#663).** Production moved to Pro on
  2026-11-13, so the claim that Supabase keeps no backups had become false. `AGENTS.md`, the
  README, the backup guide and the `Backup` workflow now present Supabase's daily backups (7 days,
  on the platform, without the attached files) and the encrypted nightly bundle (90 days,
  off-platform, the only copy of the files) as complementary. The nightly backup is kept. The
  restore runbook opens with which route to take: the managed restore for a database broken within
  the last 7 days, the bundle for anything older, for a lost project, for repairing a few rows, and
  for the files.
- **The 500 MB attachment warning is a budget, not half a quota.** Its value is unchanged. It caps
  the nightly encrypted artifact and the backup job's download time, which Pro's larger storage
  allowance does not move.
- **`config.toml` declares `auth.email.require_current_password = true`**, which production already
  had on, so every `Config` diff loses its second `remote-only` line and the local stack and E2E
  run as production does. Users see no change: the app's only password write is the set-password
  page, and the auth server skips the check for a recovery session and for an Account with no
  password yet. The analytics and vector bucket comments now say both Pro features stay off on
  purpose.

## [1.18.47] - 2026-11-13

### Changed

- **A breached password gets its own message (#276).** With leaked-password protection, the auth
  server refuses a password found in a known data breach with the same error as a short one. The
  app used to answer both by asking for at least 10 characters with mixed case, a number and a
  symbol: advice a breached `Summer2024!`-style password already follows. A breach refusal now
  says the password has appeared in a known data breach and to choose one not used elsewhere, and
  it takes precedence when the server reports other problems with the same password. Length and
  character refusals keep their message. The set-password page (password reset, and the step after
  confirming a new account) is the only place a user meets either.

### Internal

- **Leaked-password protection is a production setting `config.toml` cannot hold.** The project is
  now on Supabase Pro, which includes it, but Supabase CLI 3.x (checked on 3.0.0 and 3.1.0) maps
  no config key to it, so `config push` can neither set nor clear it and `config diff` never shows
  it. `supabase/config.toml` gains a comment saying so, `docs/agents/supabase-config.md` now lists
  two settings undeclared on purpose, and `docs/agents/auth.md` gains a password-policy section.
  The operator turns the setting on after this release deploys.

## [1.18.46] - 2026-11-13

### Internal

- Dependabot: bumped the `npm-minor-and-patch` group (#662), all development dependencies —
  `@testing-library/user-event` 14.6.8 → 14.6.9, `oxlint` 1.92.0 → 1.93.0, the Supabase CLI
  (`supabase`) 3.0.0 → 3.1.0 and `vite` 8.3.6 → 8.3.7. The deploy workflows install the CLI
  version `package.json` names, so v1.18.47 is the first config push through 3.1.0. Backfilled by
  v1.18.47, per the changelog guard's Dependabot exemption.

## [1.18.45] - 2026-11-12

### Internal

- **`/what-next` puts an active handoff first.** When `handoff_map.json` names one for this
  repository, the report leads with it and recommends `/lets-go`, and one whose document has not
  reached this machine is shown as pending. It still changes nothing, and a machine without the
  handoffs config skips the check.

## [1.18.44] - 2026-11-12

### Internal

- **`/what-next` reports what to work on next.** A shared skill from `jwh3times/skills`: it reads the
  open issues, open PRs and the board, and ranks the work by `Priority` and then the board's manual
  order, per the new `Priority order` setting in `docs/agents/issue-tracker.md`. It names one item and
  the command that takes it, and changes nothing on GitHub. The development flow's routing points at
  it when nothing is chosen yet.

## [1.18.43] - 2026-11-12

### Internal

- Dependabot: bumped the development dependency `@vitejs/plugin-react` 6.2.1 → 6.3.0 (#659).
  Backfilled by v1.18.44, per the changelog guard's Dependabot exemption.

## [1.18.42] - 2026-11-11

### Internal

- **Every contributor's coding agent now gets the same MCP servers.** Until now each machine
  configured its own, and Claude Code and Codex had drifted apart. `.mcp.json` (Claude Code) and
  `.codex/config.toml` (Codex, loaded once the project is trusted) commit the shared set: Context7,
  for current library docs. `AGENTS.md` gains an "MCP servers" section with two rules for any
  server, committed or personal: none may return secret values, and none may make a production
  change. `docs/agents/tooling.md` covers the setup, the maintainer-only Cloudflare API server, and
  the servers deliberately left out (1Password, Supabase, git and GitHub servers, personal
  connectors), each with its reason. `CONTRIBUTING.md` points contributors to the two files. No
  visible change.

## [1.18.41] - 2026-11-10

### Internal

- **The installed-skills check reads the lock `skills` CLI 1.8.0 writes (#656).** CLI 1.8.0 writes
  `skills-lock.json` as version 2, whose hashes no longer depend on line endings, and the copy of
  `scripts/check-skills.mjs` here read only version 1. It now reads both (jwh3times/skills#42), so
  the shared skills install with the current CLI instead of a pinned 1.7.4. Both install commands
  re-ran in full with 1.8.0; the lock is now version 2, and no skill's content changed. No visible
  change.

## [1.18.40] - 2026-11-09

### Internal

- Dependabot: bumped the `npm-minor-and-patch` group (#652) — `@supabase/supabase-js` 2.118.0 →
  2.119.0, and the development dependencies `oxlint` 1.90.0 → 1.92.0, `oxlint-tsgolint`
  7.0.2005 → 7.0.2006 and `vite` 8.3.5 → 8.3.6. Backfilled by v1.18.41, per the changelog guard's
  Dependabot exemption.

## [1.18.39] - 2026-11-09

### Internal

- **Five effect-local flags rewritten so oxlint 1.91 can land (#654).** oxlint 1.91's
  `react/immutability` rule rejects code that reassigns an effect- or callback-local `let` from the
  closures it creates, so the required `Format` check failed and blocked the Dependabot group in
  #652. The sites are the accounts-load cancellation in Admin, the Settings section tracker's
  pending animation frame, the realtime channel's `disposed` flag in `useSyncedTable`, and the
  attachment capture in `deleteTask` and `bulkDelete`. Each now mutates a field of a `const`
  object, which behaves the same and lints clean on 1.90 and 1.91 without a suppression comment.
  React's documented `let ignore` cleanup still lints clean on its own. The rule fires only when
  the callback also passes a function prop into another call, so this looks like an over-cautious
  rule rather than a bug at these sites. No visible change.

## [1.18.38] - 2026-11-09

### Internal

- Bumped `jsdom` 30.1.3 → 31.0.0, a development dependency (#653). jsdom 31 serializes a unitless
  zero length as `0px`, as browsers do, so two Admin grid assertions now expect
  `minmax(0px, 1fr)`. Backfilled by v1.18.39.

## [1.18.37] - 2026-11-07

### Internal

- **A drag test that needs a second hover now says so on the CI run (#644).** The tests that cancel
  a drag carry the Inbox card onto today's lane and hover again if the first hover leaves it in the
  Inbox. That kept them steady but hid any hover that did nothing, which is the evidence #586 is
  waiting for. When the retry fires, the run now shows a "Hover retry (#586)" warning naming the
  test, the lane and the attempt count, and nothing from the page. A run where every hover worked
  first time shows no warning. A small CI-only Playwright reporter, `scripts/hover-retry.ts`, prints
  it.

## [1.18.36] - 2026-11-07

### Docs

- **The testing guide no longer implies that a passing visual canary rules out a colour change
  (#643).** Playwright's per-pixel threshold, left at its default of 0.2, lets small deliberate
  colour changes through as well as rendering noise. #624 redrew Corkboard's Settings hints and the
  Settings canary did not change. #579 brightened Aurora's out-of-month day numbers from 2.5:1 to
  4.7:1 and neither Aurora calendar canary changed. The guide now sends colour changes to a numeric
  contrast test or a by-eye before-and-after screenshot comparison. The comments in
  `playwright.config.ts` and `tests/e2e/visual.spec.ts` say the same.

## [1.18.35] - 2026-11-07

### Docs

- **The Supabase config guide now says what Supabase CLI 3.0's `config push` actually sends to
  production (#647).** `[db.pooler]`'s `pool_mode`, `default_pool_size` and `max_client_conn` are
  production's values, and v3 pushes all three, which v2 never did; `enabled` and `port` stay
  local. The guide also explains why production's image transformation setting stays undeclared in
  `config.toml`: push never sends a setting only production has, so every `config diff` shows it as
  the one expected `remote-only` line.
- **A green `Config` check means the diff ran, not that nothing is pending.** The check passes
  whenever `config diff` ran, even when it lists production changes, so the guide, `AGENTS.md`,
  the release guide and `CONTRIBUTING.md` now say to read the diff before merging. The check never
  diffs a Dependabot PR or one that leaves the config paths alone, so a Supabase CLI major bump
  belongs on a branch of your own with a `config.toml` change. The restore runbook and `README.md`
  now list the pooler among the settings that live in the repository.

### Internal

- `supabase/config.toml` comments now say `pool_mode` is production's too and why image
  transformation stays undeclared. A `ci.yml` comment that cited `config.toml` by line number now
  names the `[storage]` section. Both edits are comments only.

## [1.18.34] - 2026-11-06

### Fixed

- **The Admin page's smaller text is easier to read in the Corkboard theme (#642).** The intro
  line, the statistic labels, the 30-day hint, the "Unavailable" note on a refused section, the
  field names in the phone account list, and the charts' running total and axis labels were faded
  to as low as 3.6:1, below the 4.5:1 that text needs. They now use the same muted colour as
  Settings, which reads 4.9:1 to 6.7:1 in Corkboard. The chart's gridlines, and the fade on the
  bars you are not pointing at, are unchanged.

### Internal

- The Admin page and chart render tests now fail if any text is faded with opacity. The page needs
  an admin on a two-factor session, so no accessibility scan reaches it and these tests are its only
  guard. The computed contrast check also holds the muted colour to 4.5:1 on the inset panel the
  phone account list sits on. The UI and testing guides no longer list the Admin page as an
  exception.

## [1.18.33] - 2026-11-06

### Internal

- **The deploy workflows, the nightly backup and the `Config` check run on Supabase CLI 3.0 (#640).**
  The `supabase` devDependency goes from 2.122.0 to 3.0.0, superseding Dependabot's #639. That bump
  alone would have broken the next production deploy, because every workflow installs the CLI
  version `package.json` pins, and v3 changed what the commands do:
  - Bare `db push` and `db dump` now target the **local** stack. Deploy Migrations runs
    `db push --remote --yes`, and Backup dumps with `--remote`.
  - Every unattended change to a hosted project fails without `--yes`. Deploy Functions runs
    `functions deploy --remote=<ref> --yes`.
  - `--project-ref` and `--linked` are deprecated. Every workflow links with `supabase link <ref>`.
  - Every job that loads `supabase/config.toml` sets `SUPABASE_ENV=production`, since v3 lets
    `SUPABASE_*` variables and project env files override the file.
- **The `Config` check previews with the read-only `supabase config diff --exit-code`.** v3 ignores
  answers piped on stdin, so the old preview, which declined `config push` prompts with `yes n`,
  could no longer run. Exit 0 means production matches the file and exit 2 means the printed diff is
  pending. Failures and timeouts are still retried and still turn the check red (#429). The diff
  shows secret fields masked.
- **`supabase/config.toml` uses v3's key names.** `[auth.email]` and `[auth.sms]` `enable_signup`
  are now `enabled`. They set the same two production settings (the email and phone providers), and
  v3's deprecation warnings are gone.
- **`supabase/config.toml` now records production's pooler sizes and SMS confirmation setting.**
  v3's `config push` covers settings v2 never pushed. The first real `config diff` showed that this
  merge would have moved production's pooler from 15 to 20 per pool and from 200 to 100 client
  connections, and turned SMS confirmations off. The file held `supabase init` defaults for these.
  It now holds production's values (15, 200, `true`), so the merge pushes no change. The pooler
  block is disabled for the local stack, so local development is unaffected. One remote-only
  setting, image transformations, stays undeclared. A push leaves undeclared settings as they are.
- **A backup dump of a database with no rows is refused.** If `--remote` were ever dropped, a dump
  of a local stack would hold no rows. The CLI's default INSERT form writes nothing for an empty
  table, so the verify step's table checks refuse it before anything is encrypted or uploaded. A new
  `backup.test.ts` case covers it. A comment that claimed an empty table still writes a COPY
  statement is corrected.
- **Documented commands use the v3 forms**: `AGENTS.md`, `README.md`, `CONTRIBUTING.md`,
  `docs/agents/` and the restore runbook. That includes `gen types --remote`, `db push --remote`,
  and a bare `db reset` for the local stack, since `--local` now only warns. The E2E "No boards
  yet" hint prints the bare `db reset`.

## [1.18.32] - 2026-11-06

### Internal

- **A new `blocked` label marks issues that can't progress, and the board's manual order is now its
  priority order.** A board refresh found every open issue blocked, and the only work anyone could
  start was sitting in board drafts that no label query reaches. Until then, only the board's
  private `Gate` column said what was blocked, and `gh issue list` can't read it.
  - `docs/agents/triage-labels.md` defines `blocked` and says how it differs from `deferred`. It
    sits beside `deferred`, `needs-info` or `ready-for-human`, never beside `ready-for-agent`, and
    it is set and cleared together with the `Gate`. The guide also gives the query for work that can
    be picked up now.
  - `AGENTS.md` and `docs/agents/dev-flow.md` summarise the same rule.
  - `docs/agents/issue-tracker.md` separates dependency order (blocked-by links) from priority order
    (the board's manual order, re-ranked whenever an item is added). It also says work is never
    parked as a board draft.

  Nothing a user sees changed.

## [1.18.31] - 2026-11-06

### Internal

- Bumped the `npm-minor-and-patch` group (#638): `vitest` 5.0.5 → 5.1.0, a development dependency.
  Backfilled by v1.18.32.

## [1.18.30] - 2026-11-06

### Fixed

- **Corkboard's board panels and the search bar's switched-on controls are readable now (#625).**
  Most text on the board in Corkboard and Aurora sits on a translucent panel or control over the
  page, so the accessibility scans couldn't judge it and a failing colour passed them unnoticed.
  Listing that text with its real background found several failures:
  - In Corkboard, the Inbox, the phone Calendar's panel and each Kanban column were a pale brown on
    which cream text read 2.68–4.23:1. The Privacy and Terms links at the Inbox's foot drew dark
    ink on that same brown. All three panels now share one deeper brown, with the cream look kept:
    titles and labels read 5.96:1 on it, and secondary text such as "Drop tasks here" and the
    Inbox hint 4.84:1. The legal links use that secondary colour instead of a faded dark one.
  - The search bar's switched-on Pinned, Assigned to me and Select toggles, and its Clear button,
    drew the theme's accent as text: 3.49:1 in Aurora and 4.46:1 in Corkboard. They now use a
    lighter purple in Aurora (5.74:1) and a darker rust in Corkboard (5.18:1). The border keeps
    the accent.

  TASKS// is unchanged apart from its legal links, which move from a faded near-black to the
  `#767676` its Inbox hint already used (4.54:1). The weekday headers, and every text on these
  panels and the bar, are now held to 4.5:1 by numeric tests in every theme. The ✓ in a checkbox,
  at 3.74–3.87:1, is a state graphic that needs 3:1, so it was left as it is.

## [1.18.29] - 2026-11-05

### Internal

- Bumped the `actions-minor-and-patch` group (#634): `supabase/setup-cli` 3.1.0 → 3.2.0 in the
  backup, CI and three deploy workflows. The Supabase CLI version they install is pinned
  separately and did not change. Backfilled by v1.18.30.

## [1.18.28] - 2026-11-05

### Internal

- Bumped the `npm-minor-and-patch` group (#635): `@vitejs/plugin-react` 6.1.2 → 6.2.1, a
  development dependency. Backfilled by v1.18.30.

## [1.18.27] - 2026-11-05

### Internal

- **The reason given for opening the phone search controls synchronously is now the true one
  (#573).** The code comment on `focusSearch` and the UI area guide said it used `flushSync`
  because iOS Safari raises the keyboard only for a focus made during the tap that asked for it.
  But the phone's Search and filters button only opens the bar; `focusSearch` runs from `/` and
  from the command palette's Search tasks, and only a keyboard opens either. The reason that holds
  is that the search box is not mounted until the bar opens, so the bar has to open before the box
  can take focus. The guide now says which paths reach it, and that a tapped palette row would
  meet iOS Safari's rule but has not been checked on a real iPhone. Triage chose to keep the
  button as a plain toggle, so the keyboard does not cover the filters, and a test now pins it: the
  button opens the bar without focusing search. Nothing a user sees changed.

## [1.18.26] - 2026-11-05

### Internal

- **The backup verification tests now pass on Windows (#571).** They failed 20 of 34 on every
  local run with Git Bash while Linux CI stayed green, so `npm test` was never green on a Windows
  machine. The cause was the test harness, not the backup job: it handed the workflow's verify step
  to bash as a `bash -c` argument, and that argument is rewritten as it crosses a Windows command
  line. Node quotes it one way and Git Bash's runtime reads it back another, so `"\\.` arrived as
  `"\.` and the script was cut off at line 141. The test now writes the step to a file and runs it,
  which is how GitHub Actions runs it too. Real backups were never affected: the job runs on Linux
  and from a file. Its cases also get a 30-second timeout, because under the full suite's load on
  Windows they ran past the 5-second default. No assertion changed.

## [1.18.25] - 2026-11-04

### Internal

- Dependabot: bumped the `npm-minor-and-patch` group (#623) — `@dnd-kit/collision`, `@dnd-kit/dom`,
  `@dnd-kit/helpers` and `@dnd-kit/react` 0.5.1 → 0.5.3, development dependencies. Backfilled by
  v1.18.26, per the changelog guard's Dependabot exemption.

## [1.18.24] - 2026-11-04

### Fixed

- **If your boards fail to load, the app now says so and offers Retry, instead of "No boards yet"
  (#629).** This happened when the request for your Board list failed and the device had no saved
  copy to show, most likely on a first visit from a new device or straight after signing in. The
  page said you had no boards and offered only to create one, which read as data loss and, if
  taken, left a duplicate empty board beside your real ones. It now shows "Couldn’t load your
  board" with Retry, the same screen a failed task or label load already gets. An account that
  really has no boards still sees "No boards yet", and a device with a saved copy still shows it
  read-only as before.

### Internal

- End-to-end global setup also stops at once on that error screen and quotes it, instead of
  waiting out its full minute. "No boards yet" on an account that does have Boards now points at a
  grant or policy, since a failed load no longer produces it.

## [1.18.23] - 2026-11-04

### Internal

- **A local end-to-end run that meets "No boards yet" now stops in seconds and says why (#572).**
  Global setup used to wait a full minute for the toolbar on a page that was never going to show
  it. It now counts the test account's Board memberships. With none, the message names the reset
  and setup commands. With some, it points at #629: the app failed to load a Board list that
  exists, and a reset will not help.
- The suite proved repeatable on one local stack. Three consecutive full runs passed with no reset
  between them, and the test account kept its Board, so the "a run leaves the account with no
  Boards" belief behind #572 did not hold. `docs/agents/testing.md` now gives the local-run steps.

## [1.18.22] - 2026-11-04

### Fixed

- **"Drop tasks here" in an empty Kanban column is readable in the TASKS// theme (#615).** Its grey
  was 2.81:1 on the white column, below the 4.5:1 text needs; it is now the darker grey the empty
  Inbox already uses (4.54:1). This shows on desktop and on a phone when you swipe to an empty
  column.

### Internal

- A computed check holds the placeholder's colour, and the accessibility baseline drops the one
  entry it was holding for this fix, so it now lists only accepted findings.

## [1.18.21] - 2026-11-04

### Fixed

- **Completed cards are easier to read in the Corkboard and TASKS// themes (#613).** A Completed
  card faded as a whole, which took the small labels on its date, time and assignee below the 4.5:1
  contrast text needs on every Corkboard paper colour and four TASKS// ones, and some coloured
  titles with them. In those two themes a Completed card now stays at full strength, and the
  strike-through (and, in Corkboard, the COMPLETED stamp) shows it is done. Aurora keeps its fade.
- **Corkboard's COMPLETED stamp is a deeper brick red (#613).** Its translucent red read only
  2.3–2.8:1 on the paper; the new one is still a little see-through and reads 4.8–6.2:1.

### Internal

- A computed check holds a Completed card's labels and title on every Corkboard and TASKS// paper,
  overdue or not, and the stamp on every Corkboard paper. A new accessibility scan shows a Completed
  card in each theme, through a test-data option that leaves the shared seed unchanged.

## [1.18.20] - 2026-11-04

### Fixed

- **Settings' smaller text is easier to read in the Corkboard theme (#624).** Field labels, hints
  and status lines across Settings, the Members panel, invitations, the calendar feed panel and
  Install the app were faded to below the 4.5:1 contrast text needs: as low as 2.95:1, and 3.6:1
  for most hints. Corkboard now draws them in a darker brown, at 5.3:1. They look the same as
  before in TASKS// and Aurora. The page footer is held to the same minimum.
- **The success message after an export or import is readable in Corkboard and TASKS// (#624).**
  Its green was 1.6:1 in Corkboard and 3.4:1 in TASKS//. Each theme now has its own darker green
  (5.2:1 and 5.4:1); Aurora's is unchanged.
- An archived task in Settings → History now shows its title in the muted colour instead of fading
  the whole row, so its badge and buttons stay at full strength. The offline Label form's "New
  label" text no longer fades with its disabled controls.

### Internal

- Each theme has a muted and a success text colour, and a computed check holds both to 4.5:1 on
  its Settings card. The Settings, Members, invitations and calendar-feed render tests now fail if
  any text is faded with opacity. The testing guide records that this text, like the day numbers,
  is text the accessibility scans can't judge.

## [1.18.19] - 2026-11-04

### Fixed

- **Calendar day numbers are easier to read in the Corkboard and Aurora themes (#579).** Three
  day-number colours were below the 4.5:1 contrast text needs, and the accessibility scans never
  caught them, because axe can't judge text on those themes' see-through day cells and returns it
  as undecided rather than as a failure. Corkboard's today number keeps its rust colour on a cream
  tag instead of a faint rust tint (2.4:1 → 4.7:1). Corkboard's days outside the month are a
  stronger brown (1.7:1 → 4.5:1), and Aurora's are brighter (2.5:1 → 4.7:1); the darker cell
  behind them still sets them apart. This applies to the month grid on desktop and phone, the Week
  view, and the landing page's preview.

### Internal

- A computed check now holds every day number in every theme, in-month, weekend, today and
  outside the month, over each theme's page. The accessibility scan's log reports, for every
  surface, how many text colours axe couldn't decide on and why, and the testing guide says what
  the scans can and can't judge.

## [1.18.18] - 2026-11-03

### Internal

- **Triage keeps a record of rejected requests in `.out-of-scope/`.** Its first two entries are the
  phone Calendar staying on the 1st when the date rolls into a new month (#581), and the install
  prompt stopping the browser's own banner on every route (#590). Each says why the request was
  turned down and what would reopen it, so `/triage` can surface the decision when the same request
  comes back instead of arguing it again. The issue-tracker guide now lists the directory among the
  places lasting reasoning lives, and the docs map marks it frozen for `docs-updater`.

## [1.18.17] - 2026-11-03

### Internal

- Dependabot: bumped the `actions-minor-and-patch` group (#620) — `supabase/setup-cli` 3.0.1 →
  3.1.0 in five workflows. Backfilled by v1.18.18, per the changelog guard's Dependabot exemption.

## [1.18.16] - 2026-11-02

### Internal

- **Agent skills:** `end-session` now closes every session with the same report: what it did, the
  docs it searched and updated, open PRs and security alert counts, and the human steps owed before
  the next session.

## [1.18.15] - 2026-11-02

### Internal

- Dependabot: bumped the `npm-minor-and-patch` group (#609) — `react-router` 8.5.0 → 8.5.1, and
  `@types/node` 26.6.5 → 26.6.6, a development dependency. Backfilled by v1.18.16, per the changelog
  guard's Dependabot exemption.

## [1.18.14] - 2026-11-02

### Fixed

- **The iPhone install steps now mention Safari's Open as Web App switch.** The Add to Home Screen
  sheet on iOS 27.2 has this switch, and the steps went straight to tapping Add without naming it. The
  installed app needs it on to open in its own window, so the step now says to make sure it's on if
  you see it. Older iOS versions don't all have the switch, and the wording allows for that.

## [1.18.13] - 2026-11-02

### Internal

- **The accessibility suite now scans the Week, Agenda and Kanban views at desktop width.** Each is
  scanned in all three themes, Week with its Inbox open, and the bulk action bar is scanned in one.
  Before this, those views were scanned only at phone width, and selection mode wasn't scanned at
  desktop width at all. Breaking each surface's desktop path on purpose failed all 10 new scans and
  none of the older ones. The app does not change.
- **The baseline holds one pending fix again.** The first desktop Kanban scan found that "Drop tasks
  here" in an empty column misses contrast in TASKS//, at 2.81:1 (#615). It's recorded at its current
  count so the suite stays green, and the spec's header marks it as pending.

## [1.18.12] - 2026-11-02

### Fixed

- **Screen readers can now jump to the bulk action bar.** The bar that acts on selected tasks sat
  outside every landmark, so anyone moving through the page by landmark skipped it. It now has one
  of its own, named "Selected tasks", at every screen width. It looks and behaves as before.

## [1.18.11] - 2026-11-02

### Fixed

- **Card chips are easier to read in the Corkboard and TASKS// themes.** The day, time and assignee
  chips faded their text on top of their own tint, which took four of Corkboard's six note colours
  below the 4.5:1 contrast they need, and TASKS//'s blue note when overdue. They now show at full
  strength, and a computed check holds every note colour, overdue or not, because the accessibility
  scans see only the seeded ones. Aurora keeps its softer chips, which have contrast to spare.
  Completed cards still fade as a whole, so their chips and some titles stay below 4.5:1.

## [1.18.10] - 2026-11-02

### Internal

- **The accessibility suite now scans the rest of the phone layout.** At 390×844, the Week, Agenda and
  Kanban views, the task editor, Settings and an active filter are scanned in all three themes, and
  the bulk action bar and both states of Install the app in one. Breaking each phone-only branch on
  purpose failed all 21 new scans and none of the older ones, so these see what the desktop scans
  can't. The app does not change.
- **The baseline now holds pending fixes as well as accepted violations.** The new scans found two
  defects that aren't specific to phones, because no desktop scan opens those surfaces: the Kanban
  card's day chip misses contrast in cork (#607), and the bulk action bar sits outside every landmark
  (#608). Both are recorded at their current counts so the suite stays green, and the spec's header
  says which entries are which. `docs/agents/testing.md` lists what is scanned at phone width and what
  isn't.

## [1.18.9] - 2026-11-01

### Internal

- **`src/assets/logo.svg` is gone.** Nothing used it: the app imports only `logo-dark.svg`, and the
  build output is the same without it. The README's project structure tree now says so.

## [1.18.8] - 2026-11-01

### Internal

- **Agent skills:** `THIRD_PARTY_NOTICES.md` carries the MIT license notice of the installed
  `mattpocock/skills` skills, which install without it.

## [1.18.7] - 2026-11-01

### Internal

- **Agent skills:** every `mattpocock/skills` skill now installs from one snapshot pinned by commit,
  the same in every repository that shares `jwh3times/skills`, and `resolving-merge-conflicts` is
  gone. `scripts/check-skills.mjs` fails CI when an installed skill differs from `skills-lock.json`,
  and the rules local edits carried moved to `AGENTS.md` or `docs/agents/`.

## [1.18.6] - 2026-11-01

### Internal

- **The README's project structure tree lists `src/assets/`,** the one top-level folder it was missing.
- **The docs map now covers the README's tech stack and architecture notes.** A core technology or
  host changing points at the first, and an architecture fact the notes restate changing points at
  the second.

## [1.18.5] - 2026-11-01

### Internal

- **The docs map now sends more changes to the README.** A user-visible feature change points at the
  feature list, and a top-level `src/` folder, a page in `src/pages/` or an Edge Function being added,
  renamed or removed points at the project structure tree. The map only named setup, npm script and
  deployment changes, so nothing asked `docs-updater` to look at either section.

## [1.18.4] - 2026-11-01

### Fixed

- **A card action during a keyboard drag can no longer save a move you then cancel.** A keyboard drag
  leaves the pointer free, and the move you are hovering is already on screen. Clicking Pin or
  Complete on a card in that moment saved it there, and pressing Escape only put the screen back, so
  the card was in the wrong place after a reload. While a card is being carried, Pin, Complete,
  opening a card, adding a Task, "Move all to today" and Undo now wait, with a notice to press space
  to drop or escape to cancel.

  **The click that waits doesn't take effect afterwards:** the card isn't pinned or completed until you
  press the button again once the drag has ended. An Undo offered before the drag is still there.

- **A card behind an open editor can no longer be picked up.** The editor doesn't trap focus, so the
  keyboard could reach a card behind it and carry it, and saving a "this and later" edit could then
  write that unfinished move.

### Internal

- **E2E covers the refusal from the database:** on Week, pressing Pin or Complete during a keyboard
  drag and then Escape leaves the row as it was after a reload, and a drop after pressing one saves
  the move and nothing else. The other refused actions have unit tests.

## [1.18.3] - 2026-11-01

### Added

- **A phone browser now suggests installing the app, on the Board.** At phone width, one banner in the
  page offers the same guidance as Settings: an Install button where the browser offers its prompt,
  otherwise "See how", which opens Settings at the Install the app section. It sits above the Board
  rather than over it, so nothing waits on it. It never appears on desktop, in the installed app or
  on a read-only Board, and it goes away once you accept the browser's prompt. Dismissing it holds
  across reloads on that device. Signing out clears that along with everything else, so it can come
  back after you sign in again.

  **The Install button still hasn't been checked on an Android phone**, because none is available. Its
  logic is tested with a simulated prompt in Chromium, which says nothing about a real device.

### Internal

- **E2E covers the banner at phone width:** appearing, staying dismissed across a reload, leading to
  the steps, and a month that still fits at 390×664. The phone visual canaries and layout tests run
  with it dismissed, so their baselines don't change, while the phone accessibility scans leave it
  showing.

## [1.18.2] - 2026-11-01

### Internal

- **An E2E test that began failing at random on 2026-11-01 is steady again.** "A later drag on the
  same lane" could press somewhere other than the card, so no drag started and the required check
  failed on PRs that had nothing to do with it. The press could land on the cancelled drag's overlay
  on its way back to the Inbox, or miss a title left clipped in a scrolled Calendar cell. Both need
  the two seeded cards in one Calendar row, which depends on the day of the week. The test now waits
  for the overlay to go and scrolls both ends into view first. It lost no drags in 105 runs across
  all seven weekday layouts with the CPU throttled, against 10 of 25 before the change. Whether the
  app should scroll those cells back is a separate open decision.

## [1.18.1] - 2026-10-31

### Internal

- **The development flow and shared-skills text in `AGENTS.md` now come from `jwh3times/skills`:**
  `scripts/sync-agents.mjs` writes them between marked lines, and its check fails when they drift.
  `docs/agents/dev-flow.md` and `docs/agents/triage-labels.md` hold only what this repository adds
  to the shared defaults, and the shared skills are refreshed to match.

## [1.18.0] - 2026-10-31

### Added

- **An "Install the app" section in Settings, at every width.** It tells you how to put Magic Agenda
  on your device, based on what you're using. Where the browser offers its install prompt, there's a
  real Install button. On iPhone and iPad, illustrated steps walk through Share and Add to Home
  Screen. Any other browser gets written steps, and the installed app says you're already using it.
  If you're inside another app's built-in browser, it tells you to open the page in your own browser
  first. The steps are part of the app, so they work offline.

  **The Install button hasn't been checked on an Android phone**, because none is available. Its logic
  is tested with a simulated prompt in Chromium, which says nothing about a real device.

### Changed

- **Reminders on iPhone and iPad point to the new section.** The hint in Notifications is now one
  sentence and a link, rather than its own install instructions.

### Internal

- **One place decides iPhone, installed app and built-in browser.** `src/lib/platform.ts` now holds what
  the push gateway used to detect for itself, so Push availability and install guidance can't disagree.
  Push behaves as before.

## [1.17.61] - 2026-10-31

### Fixed

- **Cancelling a drag now puts the Task back, and can't save the move later.** On Week, Board and the
  desktop Calendar, a card moves as soon as you hover another lane. Cancelling, with Escape for
  example, left it there on screen, and the next drag into that lane saved the cancelled move without
  anyone choosing it. A cancel now takes back only what the drag moved, so an edit from another device
  or anything else that landed during the drag stays, and it writes nothing. A Task saved in the wrong
  place by the old behavior stays where it is, and can be moved back as usual.
- **A drop never offers an Undo that would keep the move.** If another device or another of your
  changes altered the board during a drag, the drop's Undo could "restore" the moved board itself. A
  drop like that now offers no Undo.

### Internal

- **Cancelled drags are covered in a browser.** `smoke.spec.ts` cancels on Calendar, Week and Board and
  with a keyboard, and checks that a later drag into the same lane saves nothing extra.

## [1.17.60] - 2026-10-31

### Changed

- **On the phone Calendar, you can drag a Task onto any day.** Long-press a card in the panel and drag
  it onto a day in the grid. The day under your finger highlights, and the dragged card floats above
  your finger and shows the date, since your finger covers the day. The Task lands at the end of that
  day, its markers update, and the panel stays where it was, so you can move several in a row. Undo
  works as it does for any other move, and moving an Occurrence changes This Occurrence only.
- **The Inbox tab takes drops too.** Dropping a card on it unschedules the Task and clears its Due
  Time, and an Inbox card can be dragged onto a day. Reaching another month still takes the Task
  editor's date field.

### Fixed

- **Swiping over a card now scrolls, in every phone view.** A style on the card stopped the browser
  from scrolling when a swipe started on one, so only the gaps between cards could scroll a list.
  A long-press still starts a drag.

### Internal

- **The phone Calendar's drag is covered by touch.** `smoke.spec.ts` now runs a swipe, a long-press
  drag and a cancelled touch through Chromium's touch input, as well as the mouse paths. Nothing
  automated runs iOS Safari or Android, and Week and Board have no automated touch coverage.

## [1.17.59] - 2026-10-31

### Internal

- **The version, changelog, docs and sync scripts are now the canonical ones from `jwh3times/skills`,**
  and the shared skills are refreshed to match. The `Changelog` rules are unchanged. The `Agents` job
  now runs `node scripts/check-docs.mjs`: local links and anchors must resolve, and the doc map must
  list every document. Five stale links in `CHANGELOG.md` and two dated documents are repaired or
  unlinked for it.

## [1.17.58] - 2026-10-31

### Changed

- **On a phone, the Calendar shows the whole month without panning sideways.** At 760px wide or less,
  all seven weekdays fit the screen. Each day shows up to three markers, then `+N`: a dot in each
  Label's color, a neutral dot for an unlabeled Task, a red diamond first when anything is Overdue,
  and one hollow ring for a day holding only Completed Tasks. Markers follow an active filter.
- **Tapping a day lists its Tasks in a panel below the grid.** Today is selected by default, or the
  1st in another month. A tap holds until the visible month changes, Today always selects today, and
  nothing is saved across reloads. An empty day says so and offers to add a Task, and the add buttons
  are hidden while the app is read-only offline. A long panel scrolls on its own, so the grid keeps
  its size.
- **On the phone Calendar, the Inbox is the panel's second tab**, and both tabs show a count. Week
  keeps its docked Inbox, and the desktop Calendar is unchanged.
- **For now, dragging on the phone Calendar only reorders Tasks within the panel.** To move a Task to
  another day on a phone, use the Task editor until #566 adds dragging between days.

### Internal

- **The phone Calendar has its own coverage.** Pure selectors decide its markers, spoken day names and
  default day. `Board` tests cover its behavior at phone width, and `smoke.spec.ts` checks that the
  month fits, that a long panel scrolls, and that a reorder persists. Visual canaries now cover it in
  all three themes, and the accessibility suite gains a `phone-empty-<theme>` scan.
- **The accessibility suite's `color-contrast` result proves less than it appeared to.** axe could not
  judge any of the 42 phone day numbers in cork or glass, and it passes anything it can't judge. The
  selected day's number now has a numeric contrast test, and #579 tracks the rest. The gap also
  applies to the desktop grid.

## [1.17.57] - 2026-10-31

### Internal

- **The accessibility suite now scans the phone layout.** Every scan ran at the desktop viewport, so
  nothing that renders only at 760px wide or less ever reached axe. The Calendar Board is now scanned
  at 390×844 in all three themes, with the controls shut and open. These scans find only the two
  families already accepted, at the same counts as the desktop Board, and the app does not change.
  Each scan waits for a button only the phone layout has, so a lost viewport fails instead of quietly
  scanning desktop. Phone Week, Agenda and Kanban, the task editor, and Settings are not scanned yet
  (#576).

## [1.17.56] - 2026-10-31

### Added

- **Settings has a Sign out button.** It is in the Profile section at every width, including when the
  app has started offline, and it uses the same path as the toolbar's button, so it still removes
  this device from reminders first.

### Changed

- **On a phone, the board gets about 200px more height.** At 760px wide or less, the header now takes
  two rows, and search, the label and status filters, Pinned, Assigned to me, and Select stay hidden
  until the new **Search and filters** button opens them, in all four views. To make the two rows
  fit, New task shows as `+`, the logo shows only its tile, and Sign out moves to Settings. Desktop
  is unchanged.
- **A filtered board says so on a phone.** The Search and filters button shows a dot while any filter
  is active, even with the controls shut, and screen readers hear "filters active" in its name.
- **The search shortcut and the command palette's Search tasks open the controls** on a phone-width
  screen before focusing the search box, which would otherwise not be there to focus.

### Internal

- **The authenticated Board has phone-width E2E checks.** `smoke.spec.ts` covers all four views at
  390×844 and each theme's header at 360×800, including the longest month name and a two-digit
  overdue count. They measure the Board's own layers, because `.app-root` is `overflow: hidden` and
  clips anything too wide before the document can report it. The `board-calendar-cork-mobile` and
  `settings-cork` visual baselines are refreshed for the new header and button.

## [1.17.55] - 2026-10-30

### Internal

- Dependabot: bumped the `npm-minor-and-patch` group (#559) — `oxlint` 1.89.0 → 1.90.0, a development
  dependency. Backfilled by v1.17.56, per the changelog guard's Dependabot exemption.

## [1.17.54] - 2026-10-30

### Internal

- **The agent settings converge with the other repositories.** The doc map now covers
  `CODE_OF_CONDUCT.md`, `LICENSE` and `SUPPORT.md`; dated research is `amend-only` rather than
  `frozen`; `*.tsbuildinfo` is safe to remove; and the board prose in
  `docs/agents/issue-tracker.md` names `Gate` among the fields no workflow sets, and no longer says
  `/end-session` sets them.

## [1.17.53] - 2026-10-30

### Internal

- **The shared skills are refreshed, and their defaults replace matching settings.** Most
  `docs/agents/` settings that matched a new default in `jwh3times/skills` are gone. Two rules
  change: a security finding awaiting its fix is now a draft repository advisory rather than a
  private issue (an accepted risk still goes in the companion's register), and `/end-session` ends
  by proving both repositories clean and pushed. `/ship` bumps with `--allow-same-version`, so a
  re-run lands on the same version; `/handoff` names `npm run bootstrap:private` for a machine
  without `private/`, and `/lets-go` offers it.

## [1.17.52] - 2026-10-30

### Internal

- **The shared skills are refreshed.** Agents commit in `private/` only after asking, by one
  procedure every repository shares; its checks (a value scan, `PRIVATE` visibility, a plain push
  and a `0 0` ahead/behind count) were this repository's own, so `Companion commit policy` leaves
  `docs/agents/workspace.md`. `/ship` reports an open PR that claims the same version again, and
  `/lets-go` installs from a changed lockfile.

## [1.17.51] - 2026-10-28

### Internal

- **The shared skills are refreshed.** Code spans that broke across a line in the five shared
  skills and their settings now stay on one line. No behavior changes.

## [1.17.50] - 2026-10-28

### Internal

- **The shared skills take their new defaults.** `ship`, `end-session`, `handoff`, `lets-go` and
  `docs-updater` are reinstalled from `jwh3times/skills`, whose settings now carry default values.
  `docs/agents/releases.md` drops its `Release commit message` and `Unreleased placeholder`
  settings: `ship`'s release commit is now the shared default,
  `docs: update docs and changelog for v<version>`, which `docs/agents/dev-flow.md` exempts as
  release prep, and `Unreleased` keeps the placeholder it had, which is now the default.
- `ship`'s fast checks run `npm test` (the required `Test` check) when `src/`, `tests/`, `scripts/`,
  `vite.config.ts` or `package.json` changed. `Build`, `Functions`, `RLS`, `E2E`, `Config` and
  CodeQL stay in CI.
- `scripts/lint-agent-neutrality.mjs` takes the shared copy, which sorts with an explicit
  comparator.

## [1.17.49] - 2026-10-28

### Internal

- **The agent workflow skills install from a shared repository.** `ship`, `end-session`,
  `handoff` and `lets-go` are now the shared versions from `jwh3times/skills`, and the
  `docs-updater` subagent became a `docs-updater` skill from the same place. Their bodies are
  identical in every repository that installs them; what is particular to this one moved into
  settings files under `docs/agents/`: the new `workspace.md`, `docs.md`, `ship.md` and
  `handoffs.md`, plus settings sections in `releases.md`, `issue-tracker.md` and
  `human-follow-up.md`. The release rules, the companion's commit gates, the never-delete list and
  the follow-up records work as before. `docs/agents/tooling.md` gives the reinstall command;
  `npx skills update` is not used.
- The required `Agents` check also runs `npm run lint:agents`, which fails on agent or skill
  wording one tool cannot follow and on links that break once a skill is mirrored, and tests it.
  `scripts/sync-agents.mjs` takes the shared copy, which replaces a mirrored skill directory that an
  installer left as a link.

### Docs

- `docs/agents/dev-flow.md` says `/handoff` is the machine handoff, not the portable-file handoff
  `ask-matt` routes through, and that `ship` follows a PR's link line with its release level and
  the version the merge will mint.

## [1.17.48] - 2026-10-27

### Internal

- Dependabot: bumped the `npm-minor-and-patch` group (#555) — the `supabase` CLI 2.121.0 →
  2.122.0, a development dependency. Backfilled by v1.17.49, per the changelog guard's Dependabot
  exemption.

## [1.17.47] - 2026-10-26

### Docs

- The Matt Pocock skill flow is now the binding development process for agents. Every code change
  starts from a ready issue: a `ready-for-agent` spec, ticket, or `/triage` brief, or a `bug` issue
  worked through `/diagnosing-bugs`. With none, the agent stops before its first edit and names the
  command that gets there. The phase skills stay user-invoked, so the human starts every phase.
  Dependency bumps, docs- and agent-config-only changes, release prep, and an explicit user waiver
  are exempt. `AGENTS.md` states the rule; the new `docs/agents/dev-flow.md` defines what counts as
  code, the readiness check, the routing, and the exemptions.
- Branches are named `<type>/<issue#>-<slug>`, and a PR body opens with `Closes #N` or
  `Part of #N`. The PR template now leads with that line, and `CONTRIBUTING.md` gives the new branch
  shape.

## [1.17.46] - 2026-10-26

### Internal

- Dependabot: bumped the `npm-minor-and-patch` group (#553) — `oxlint-tsgolint` 7.0.2004 →
  7.0.2005 and `vite` 8.3.4 → 8.3.5, both development dependencies. Backfilled by v1.17.47, per the
  changelog guard's Dependabot exemption.

## [1.17.45] - 2026-10-25

### Internal

- Dependabot: bumped the build-time `serialize-javascript` 7.0.7 → 7.1.4 (#552), a transitive
  development dependency changed only in `package-lock.json`. Backfilled by v1.17.47, per the
  changelog guard's Dependabot exemption.

## [1.17.44] - 2026-10-25

### Internal

- Dependabot: bumped the `npm-minor-and-patch` group (#551) — `react-router` 8.4.0 → 8.5.0 and
  `oxlint` 1.88.0 → 1.89.0. Backfilled by v1.17.47, per the changelog guard's Dependabot exemption.

## [1.17.43] - 2026-10-21

### Security

- Moved the build-time `fast-uri` from 3.1.7 to 3.1.9, past
  [GHSA-hrr3-gc8f-f4qj](https://github.com/advisories/GHSA-hrr3-gc8f-f4qj) (host case normalization
  in percent-encoded octets; moderate). It is a development dependency reached only through
  `vite-plugin-pwa` → `workbox-build` → `ajv`, so it never shipped to the browser; production-only
  `npm audit --omit=dev` was already clean, and the built `dist/` (service worker included) is
  byte-identical before and after. `npm audit` now reports no vulnerabilities (#544).

## [1.17.42] - 2026-10-21

### Docs

- The testing guide and `.github/dependabot.yml` no longer say the `E2E` job cannot run on a
  Dependabot PR (#548). It has run there since #368 moved it onto an isolated local stack that
  needs no secrets, and #546 failed it. `@playwright/test` stays pinned and ignored by Dependabot.
  The reason given now is that a bot cannot refresh the baselines a Chromium change invalidates,
  not that the bump would merge unchecked. A Dependabot run uploads no failure traces, because
  GitHub withholds the trace passphrase from that actor.
- The changelog's compare links, which stopped at v1.17.31, now run through v1.17.42.

## [1.17.41] - 2026-10-21

### Internal

- Dependabot: bumped the `e2e-toolchain` group — `@axe-core/playwright` 4.13.0 → 4.14.0 (#546).
  axe-core 4.14 runs `label-content-name-mismatch` (WCAG 2.5.3, Label in Name) by default. It
  flags a card whose visible text goes beyond its title, which is every card since v1.17.39 named
  cards by title alone. The finding is accepted in the a11y baseline, with the reasoning in
  `tests/e2e/a11y.spec.ts`: the title is the card's label and leads its name. The editor scan now
  resets the calendar-cell scroll its click causes. Otherwise a pixel of theme geometry decided
  whether the clicked card counted. Backfilled by this release, per the changelog guard's
  Dependabot exemption.

## [1.17.40] - 2026-10-20

### Internal

- Dependabot: bumped the `npm-minor-and-patch` group (#547) — `@supabase/supabase-js` 2.117.3 →
  2.118.0, `react` and `react-dom` 19.3.0 → 19.3.1, the `@dnd-kit/*` 0.5 prototype packages 0.5.0
  → 0.5.1, `@testing-library/user-event` 14.6.7 → 14.6.8, `jsdom` 30.1.2 → 30.1.3, `oxlint`
  1.87.0 → 1.88.0, `supabase` 2.120.0 → 2.121.0, and `vitest` 5.0.3 → 5.0.5. jsdom now
  serializes a computed `background` as the full shorthand, so two card tests assert
  `backgroundColor` instead. Backfilled by this release, per the changelog guard's Dependabot
  exemption.

## [1.17.39] - 2026-10-16

### Fixed

- **Screen readers announce a card by its title** (#337). A card's name was computed from
  everything inside it, so it was read as "Water the plants UNLABELED Unpin Complete", where
  "Complete" sounds like the task's status. The card is now named by its title. Its details become
  its description: the Label, time or day, assignee, checklist progress, and the description
  where the card shows one. dnd-kit's drag instructions follow them as before.

### Docs

- #337's question is answered, for two of the three browser engines. Measured through AT-SPI, the
  layer Linux screen readers read, Chromium and Firefox both expose each card's Pin and Complete
  buttons as separate focusable controls, so the baselined axe `nested-interactive` finding stays
  accepted. Safari with VoiceOver remains unmeasured.

## [1.17.38] - 2026-10-15

### Fixed

- **The installed app opens offline again** (#284). Cloudflare Pages answers `/index.html` with a
  redirect to `/`, so the service worker precached the app shell as a redirected response, and a
  browser refuses that as the answer to a page load. With the network down, opening the app failed
  with `net::ERR_FAILED` until an online visit had refreshed the shell. Right after installing, that
  meant it never opened offline at all. The worker now stores a copy without the redirect flag when
  it installs, which also replaces the copy on devices that installed an earlier worker, and copies
  again when serving offline as a safety net.

### Tests

- Three browser tests against the deployed preview:
  - the installed app opens with the network down;
  - a redirected shell planted in the cache still opens;
  - an online page load gets a newer shell from the network rather than the cached one, which pins
    the network-first policy.

  This coverage was believed impossible: offline reloads were thought to fail inside Playwright.
  The failure was this bug, and it only appears where Pages redirects.

## [1.17.37] - 2026-10-15

### Fixed

- **Backups no longer carry the storage tables that broke a restore** (#463). The first restore of
  a production backup since attachments shipped found that `data.sql` held `storage.buckets` and
  `storage.objects` rows, because `supabase db dump --data-only` includes the platform's `storage`
  schema. Restoring onto a database built from the migrations failed on the duplicate bucket, and
  the restored object rows made the runbook's check for attachments with no file pass before any
  file was uploaded. The nightly dump now excludes both tables, and the backup's verify step
  refuses any `storage` table in `data.sql`.

### Docs

- The restore runbook records that rehearsal. It is the first full restore of a production bundle
  since Boards and the first of the attachment files, and every check passed once the bucket was
  out of the way. For bundles made before this release, the runbook now says to delete the empty
  bucket before loading the data, and that its attachment check cannot fail for them. The backups
  guide now records that the data dump did include `storage` until this release.

## [1.17.36] - 2026-10-15

### Fixed

- Switching Boards while a change was still saving could put the previous Board's Tasks back on
  screen under the Board you selected, and leave them there (#538). It happened when the save then
  asked for a reload: it came back short because another member had deleted a Task, a Series edit
  conflicted, or a move or Undo failed. That reload loaded the Board the save was for, and nothing
  loaded the selected Board again. New rows are stamped with the selected Board, so saving one of
  those cards as a Recurring Series could have created it there. Such a reload now does nothing
  once you have moved to another Board, and its message is not shown there, including when the
  switch lands while the reload is running.

## [1.17.35] - 2026-10-15

### Fixed

- A drag-and-drop move or an Undo that fails now says why. Both reload the Board after a failure,
  and the reload cleared the error message as it started, so the Board changed back with no
  explanation (#536). The reload now runs first and the message is set after it. If you switched
  Boards while the write was failing, neither runs, so the old Board no longer reloads over the one
  you selected. The other reloads that follow a write still can (#538).
- Settings → Notifications no longer shows an out-of-date push state. A read that answered late
  could turn "Remove this device" back into "Enable on this device" after you enabled it, and after
  signing in as another Account the previous Account's state stayed on screen until the new one
  loaded (#537). Only the newest read is shown, and only for the Account it was read for, as the
  device list already does.

## [1.17.34] - 2026-10-15

### Internal

- Dependabot: bumped the `npm-minor-and-patch` group — `prettier` 3.9.9 → 3.9.10 and
  `oxlint-tsgolint` 7.0.2003 → 7.0.2004 (#529). Backfilled by this release, per the changelog
  guard's Dependabot exemption.

## [1.17.33] - 2026-10-15

### Docs

- The restore runbook now recreates and checks the third `auth.users` trigger,
  `on_auth_user_first_confirmed`. A `schema.sql` restore omitted it silently, which reopened the
  password takeover before email confirmation. The same runbook also names the two remaining
  attachment storage policies, replays migrations through the current attachment policy, and checks
  row-level security on every `public` table rather than six.
- The area guides no longer describe finished work as pending or counts that have grown: bulk delete
  goes through `apply_task_writes`, the client enforces revision compare-and-swap, Board Invitations
  are live, `app_private` exists, there are four `useSyncedTable` adapters and four offline
  snapshot envelopes, and the recurrence unique index is `tasks_recur_instance_uniq`.
- The calendar feed section documents the hourly refresh hint and the 200 response's cache header.
  `README.md` now says tasks are visible to the members of their Board and lists the current
  project structure. `AGENTS.md` points at Web Push in the PWA guide.

## [1.17.32] - 2026-10-15

### Security

- **A device you no longer have can be removed from reminders.** Settings → Notifications now
  lists every browser and installed app that receives your reminders, with when it was added, and
  each one except the device you are on has a Remove button. Before, a device could only be removed
  from itself, so a lost laptop or a browser you could no longer open kept receiving Task titles.
  The list works on a device that cannot receive reminders itself, such as an iPhone outside the
  Home Screen app. Removing a device stops its reminders; it does not sign that device out.

### Changed

- **Devices are named by browser and system**, such as "Firefox on Linux". A device enabled before
  this release is named by its browser's push service until it is enabled again.

## [1.17.31] - 2026-10-14

### Security

- **Reminders are sent only to browser push services.** The reminder sender posted to whatever
  address a device registered, so an account could make it send a request to a host of its own
  choosing. It now posts only over HTTPS to the push services of Chrome and other Chromium
  browsers, Edge, Firefox, and Safari. A registration anywhere else is never contacted and is
  removed.

### Changed

- **Enabling reminders in a browser with an unsupported push service now says so.** The device is
  not saved, rather than appearing subscribed and never receiving anything.

## [1.17.30] - 2026-10-14

### Security

- **A pending Board invitation stops working when the Owner who sent it stops being an Owner.**
  Before, an Owner who was removed, demoted, left, or deleted their account kept every invitation
  they had sent, usable for up to 14 days. That included one addressed to a second account of
  their own. Ending the Ownership now revokes those invitations at once, and the release revokes
  any pending invitation whose sender is already no longer an Owner.

### Changed

- **Members shows who sent each pending invitation** ("invited by Ada", or "invited by you"),
  and the list refreshes when a member is removed or changes role.

### Internal

- New migration `20261014120000_invitations_end_with_ownership.sql`: the trigger
  `board_memberships_revoke_invitations` and the owner-only function
  `revoke_invitations_of_ended_owner()`, added to `supabase/reviewed-functions.json`. New RLS tests
  cover removal, demotion, leaving, account deletion, and changes that must revoke nothing.
- `accept_invitation` now locks the Board before the invitation, the same order as every command
  that ends a membership. The old order could deadlock an acceptance against a removal or an
  account deletion, and Postgres would abort one of them. A new RLS test reproduces the deadlock
  against the old order.
- If the member list fails to load, the pending invitations still load, without issuer names.

## [1.17.29] - 2026-10-14

### Fixed

- **Undo no longer says "Undone" when a deleted Task did not come back.** If the server skipped
  re-inserting the Task, the app showed the notice anyway and the Task was gone on the next load.
  Undo now checks every Task it put back; when one is missing it reloads the Board and says it
  could not restore everything, and restores no attachments.

### Security

- One way to cause that skip was another account taking the deleted Task's id on a Board of its
  own before Undo. Nothing was disclosed, because the taken row stays on the other Board. The
  undo just failed silently, and now it fails visibly. A new RLS test reproduces the server's
  behaviour.

## [1.17.28] - 2026-10-14

### Changed

- **Calendar apps are asked to refresh a Board's feed every hour.** The feed now carries both the
  standard refresh hint and the older one that Outlook and Apple Calendar read. Before, a Task
  added after subscribing could take a long time to appear, because each app chose its own
  interval. It is a request, not a guarantee: Google Calendar keeps its own schedule, which can
  be several hours.

## [1.17.27] - 2026-10-13

### Docs

- `AGENTS.md` now says the "RLS enabled with at least one policy" rule applies to tables in
  `public`, which is what the production posture check has always asserted. A table in
  `app_private` enables RLS and carries no policy on purpose, and the unscoped wording read as if
  that were a defect.

## [1.17.26] - 2026-10-13

### Fixed

- **The Settings footer now shows the version, not only the build.** The label added in v1.17.23
  read `Build` and a commit on the live site, with no version number. It now reads, for example,
  `v1.17.26 · 1a2b3c4`.

### Internal

- Cloudflare Pages builds from a shallow clone that carries no tags, so the resolver had nothing
  to read and, as designed, claimed nothing. A Pages build of `main` now asks the remote for its
  tags and branch tip with `git ls-remote`. Local and PR builds are unchanged and need no network.
- The tag on the commit still wins. Counting on from the highest tag is allowed only when the
  commit is the tip of `main`, so an older commit still waiting for its tag is not given a later
  release's number; it shows its commit alone.
- Not verified until this is live: the result on a real Pages build. It was simulated locally with
  Pages' environment variables against the real remote.

## [1.17.25] - 2026-10-13

### Internal

- `@supabase/supabase-js` bumped from 2.117.2 to 2.117.3, `@types/node` from 26.6.4 to 26.6.5,
  the `supabase` CLI from 2.119.0 to 2.120.0, and `vite` from 8.3.3 to 8.3.4 (#525).

## [1.17.24] - 2026-10-13

### Internal

- `actions/upload-artifact` bumped from 7.0.1 to 7.0.2 and `actions/setup-node` from 7.0.0 to
  7.1.0 in the CI and backup workflows (#524).

## [1.17.23] - 2026-10-13

### Added

- **Settings now shows which release you are running.** The bottom of the Settings page names the
  version and build, for example `v1.17.22 · a37c862`. The app updates often, and an installed copy
  can stay on an older release until it refreshes, so this is how to tell whether a fix has reached
  a particular device.

### Internal

- `scripts/build-info.ts` resolves the version while the bundle is built, since it exists only as
  a tag pushed after the merge: the tag on the commit when there is one, otherwise the
  `next-version.mjs` computation. A branch or preview build, a shallow clone, and a line with no
  tags resolve to no version and show the commit alone.
- The settings visual canary pins the label's text, and its baseline is refreshed for the new
  footer line.
- Not verified until this is live: that the production build's checkout holds the tags. If it does
  not, the footer shows the commit without a version.

## [1.17.22] - 2026-10-11

### Fixed

- **Reminders are no longer dropped once there are many of them.** Every five minutes the sender
  asks the database which tasks to remind whom about, and the answer was read in a single request
  that the server silently cuts off at 1,000 rows. Past that point some reminders would not have
  been sent, and one already in progress could have been held back past its due time. The sender
  now reads the whole answer in pages, and if it cannot get a complete one it sends nothing on that
  run and tries again on the next. Whether production has ever reached that size was not checked.

### Internal

- `SupabaseReminderStore.pairings()` pages `reminder_candidate_rows()` the way `loadBoardTasks`
  pages a Board: an exact count, a stable `(account_id, task_id)` order, and count and duplicate
  checks that throw instead of planning from a partial answer.
- `store.test.ts` covers the loop over a fake that caps each page.
  `tests/rls/reminder_targeting.test.ts` checks that PostgREST honours the exact count, order and
  range on that RPC, which the fake cannot show.
- Not covered: pages are separate requests, not one snapshot. A change between pages that keeps
  the row count the same can still be missed for one run.

## [1.17.21] - 2026-10-11

### Fixed

- **On a shared Board, reminders go only to the people they are meant for.** Since v1.15.15 a task on
  a Board with more than one member reminds its assignee, or, when nobody is assigned, the members
  who opted in for that Board. The part that sends the notifications lost track of who each task
  was for: anyone due at least one reminder on a Board was also reminded about every other task
  due there, including tasks assigned to someone else. Each reminder now goes only to the person
  the task was offered to. Boards with a single member were not affected.
- **Reassigning a task stops the previous assignee's reminder.** A reminder that was about to be
  sent, or was waiting to retry after a delivery failure, still went to the earlier assignee. It
  is now dropped.

### Internal

- `planReminderCandidates` takes `ReminderPairing[]`, one per row of `reminder_candidate_rows()`,
  in place of separate Account, Membership and Task lists. `SupabaseReminderStore` keys the rows by
  (Account, Task) for planning, `recheck()` and the retry resume.
- `store.ts` had no test. `store.test.ts` drives the real store over a fake client.
- Not covered: the candidate RPC is still one unpaginated call, so `max_rows = 1000` truncates a
  larger answer without an error.

## [1.17.20] - 2026-10-09

### Security

- **Signing out now stops reminders on that device.** A browser keeps one notification
  subscription for the site no matter who is signed in, and signing out left it in place. Reminders
  show task titles, so the signed-out account's reminders kept arriving for whoever used that
  browser profile next. Signing out now removes the device from your account and retires the
  browser's subscription. This also happens when you are signed out another way, such as from
  another tab or by deleting your account. **If you want reminders on a device after signing back
  in, enable them again in Settings → Notifications.**

### Fixed

- **"This device is subscribed" now means your account.** Settings used to show a device as
  subscribed whenever the browser held any subscription, including one a different account had
  made. It now checks that the subscription belongs to the account you are signed in to.
- **Enabling reminders no longer shares a device between two accounts.** If the browser still held
  another account's subscription, enabling reminders reused it, and the device then received both
  accounts' reminders. The old subscription is now replaced, and one left over from before this
  release is retired the next time anyone signs in on that browser.

### Internal

- `pushGateway` gains `release()` and `reconcile()`, and `state()` takes the Account.
  `AuthProvider` calls them from `signOut`, the `SIGNED_OUT` sweep, and once per session. The
  release is best-effort and capped at two seconds so it cannot hold up a sign-out.
- Not covered: subscription rows are not linked to a session, so a password change does not revoke
  another device's subscription, and there is no per-Account device list.

## [1.17.19] - 2026-10-09

### Fixed

- **Text in a task can no longer stop the nightly backup.** The backup job checks which tables its
  dump contains before encrypting and uploading it, and it read the dump one line at a time. A
  task description keeps its line breaks in the dump, so a description with a line that looked
  like the start of a table's data was counted as that table. One such line naming a table the
  backup must leave out made the job refuse the whole backup, every night, for as long as the
  task existed. No backup was affected: this was found by reading the check, and no run has failed
  this way.

### Internal

- The verify step's `tables()` scan in `backup.yml` skips string literals and `COPY` payloads,
  asserts `standard_conforming_strings = on`, and refuses a dump that ends inside either. User
  text can no longer stand in for a required table the dump has lost, which was the same flaw in
  the other direction.
- `scripts/backup.test.ts` builds its fixtures in the shape `supabase db dump` writes (a header
  line, then rows), and adds cases for user text shaped like a statement in both `INSERT` and
  `COPY` form.

## [1.17.18] - 2026-10-09

### Security

- **A task can no longer be moved from one Board to another.** If you can edit two Boards, the
  database used to accept a single update that carried a task from one into the other, so a task
  on a private Board could end up on a shared Board where its members could read it. Nothing in
  the app offers that move, but the app could send it by accident (see below). The Board a task
  belongs to is now fixed when the task is created, for every caller.

### Fixed

- **Switching Boards no longer leaves the previous Board's cards on screen.** When the new Board
  was slow to load, failed to load, or was selected while the previous one was still loading, the
  old cards could stay visible, and completing, pinning, or saving one wrote it into the Board
  you had just switched to. The previous Board's cards are now cleared the moment you switch, a
  Board that is still loading can no longer overwrite the one you switched to, and every
  single-task save names the Board the task was loaded from.

### Internal

- `tasks_enforce_board_immutable` refuses a changed `board_id` with `task-board-immutable`.
  `tests/rls/task_board_immutable.test.ts` covers a caller who can edit both Boards, the one the
  update policy cannot stop.
- `useTasks` supersedes an in-flight load when the Board changes instead of dropping the new
  load behind it. A second load of the same Board is still dropped, which is what keeps React
  StrictMode from materializing a Series twice.

## [1.17.17] - 2026-10-09

### Internal

- `@vitejs/plugin-react` bumped from 6.1.1 to 6.1.2, `jsdom` from 30.1.1 to 30.1.2, `oxlint` from
  1.86.0 to 1.87.0, and `vite` from 8.3.2 to 8.3.3 (#518).

## [1.17.16] - 2026-10-09

### Fixed

- **Calendar feed times are now right in Google Calendar when your timezone is set to
  Automatic.** With Automatic, the feed sent each timed task as a bare wall-clock time with no
  timezone attached. Apple Calendar read that as local time, but Google Calendar read it as UTC,
  so a task due at 9:45 AM in New York showed at 5:45 AM. The feed link now carries the timezone
  of the device you copy it on, and the feed uses it to send exact times every calendar app
  agrees on. **If your timezone is Automatic, copy the link again from Settings → Boards →
  Calendar feed and resubscribe**; a link copied before this release keeps the old behaviour. A
  named timezone in Settings → Dates was never affected and still takes priority.

- **Timed tasks now appear as one-hour blocks in the calendar feed.** They were sent with no end
  time, and each calendar app filled the gap its own way: Apple Calendar showed a start and end at
  the same minute, Google Calendar made up an hour, and GNOME Calendar showed no time at all.
  Every app now gets the same thing, the task's due time plus one hour. All-day tasks are
  unchanged.

### Internal

- The `ical` function validates the link's `tz` and falls back to floating time for an unusable
  one, so editing the URL cannot blank a feed's timed events.

## [1.17.15] - 2026-10-08

### Security

- **Signing up no longer asks for a password; you choose it after confirming your email.**
  Previously the password typed at sign-up was stored before the address was proven, and the
  first one ever submitted for an address was the one that stuck. Someone could register another
  person's address with a password of their own, wait for the real owner to confirm, and then
  sign in as them. Now any password stored before an address is confirmed is discarded at the
  moment of confirmation, and the confirmation link takes you to a "choose a password" step
  before your board. Existing accounts and Google sign-in are unaffected.

### Changed

- **Sign-up is email-only**, with a note that the password comes after the confirmation link.
  If you confirm and close the tab before choosing a password, use "Forgot password?" on the
  sign-in page to set one.

### Internal

- New migration `20261008160000_password_chosen_after_confirmation.sql`: the trigger
  `on_auth_user_first_confirmed` on `auth.users`. It spares accounts whose confirmation was
  never emailed, which is how operator-created accounts keep their passwords.
- RLS coverage drives the real auth server: a pre-set password stops working when the owner
  confirms, the owner's new one works, and an operator-created account keeps its own.

## [1.17.14] - 2026-10-08

### Security

- **Files of deleted tasks are now erased, not only hidden.** Since v1.17.13 a deleted task's
  attachments could no longer be read, but the files stayed in storage and still counted toward
  the board's attachment limit. A daily job now deletes them. A file is removed only after it has
  gone unreferenced across two runs, so undoing a delete still brings its attachments back; in
  practice a deleted task's files are gone within two days.

### Internal

- New migration `20261008140000_attachment_orphan_sweep.sql`: the `service_role`-only command
  `collect_attachment_orphans`, its marks table in `app_private`, and a `pg_cron` job at 03:47
  UTC.
- New Edge Function `sweep-attachments`, invoked by that job with the cron bearer secret it shares
  with `send-reminders` and `materialize-series`. Gateway JWT verification is off for it in
  `supabase/config.toml`, as for the other two.

## [1.17.13] - 2026-10-08

### Security

- **Files attached to a deleted task can no longer be read by other board members.** Deleting a
  task removes its attachments from the board but keeps the files briefly so Undo can bring them
  back. Until now those files stayed reachable through the storage API by every current member of
  the board, including someone invited after the task was deleted. A file is now readable only
  while an attachment on the board names it. Undo still restores a deleted task's attachments.
  The files of deleted tasks are still stored until the board is deleted; they are hidden, not yet
  erased.

### Changed

- **Removing an attachment now reports a storage failure.** The file is removed first and the
  attachment second, so a failed removal leaves the attachment in place with an error to retry,
  where before the attachment disappeared and the file could be left behind.

### Internal

- New migration `20261008120000_attachment_objects_require_row.sql`: `attachments_select_member`
  requires a `task_attachments` row for the object's path, a unique index covers `storage_path`,
  and the Undo restore check moves into the definer helper
  `app_private.attachment_object_matches`.
- RLS coverage for a deleted task's file: the Owner and a Viewer invited afterwards can neither
  list, download nor sign it, and restoring the row restores the read.

## [1.17.12] - 2026-10-07

### Internal

- `source-map-js` bumped from 1.2.1 to 1.2.2 (#512).

## [1.17.11] - 2026-10-07

### Internal

- `vite-plugin-pwa` bumped from 1.3.0 to 2.0.0 (#511).

## [1.17.10] - 2026-10-05

### Internal

- Development dependencies bumped (#510): `@types/node` 26.6.4, `pg` 8.23.1, `supabase` CLI
  2.119.0, `vite` 8.3.2, and `vitest` 5.0.3.

## [1.17.9] - 2026-10-03

### Changed

- **A private board now explains a task that is still assigned from when it was shared (#508).**
  Assigning tasks is only offered on a board with more than one member, so once everyone else
  leaves or is removed, the Assignee picker disappears, and until now nothing said why. Opening a
  task that still holds an assignment from the shared days now shows one line in the editor:
  _"Assigned while this board was shared. Share it again from Settings → Boards → Members to see or
  change the assignee."_ Boards that were never shared, and tasks that were never assigned, look
  exactly as before.

## [1.17.8] - 2026-10-03

### Fixed

- **A task's assignee initials no longer linger after a board stops being shared (#506).** If a
  task was assigned to you and everyone else then left or was removed from the board, the card
  kept showing your initials. The task editor had already hidden the Assignee picker, so there was
  no way to clear them. Cards now show assignee initials only on a board with more than one
  member, the same rule as the picker and the "Assigned to me" filter. The assignment itself is
  kept, and shows again if the board is shared again.

## [1.17.7] - 2026-10-03

### Internal

- **The landing page's unit tests no longer race the board preview's loading (#504).** The tests
  waited one second for the lazily loaded preview, which takes about that long to appear in the
  test environment, so one test passed or failed by chance. They now wait up to four seconds. No
  change to the app itself.

## [1.17.6] - 2026-10-03

### Fixed

- **The home page's board preview now has readable day names in the Neon-Brutalist theme (#502).**
  With that theme selected, the day names (FRI, SAT, …) above each column were white on the cream
  background and nearly invisible. They now sit on black bars, as they do on the real board. The
  Cork and Aurora-Glass previews are unchanged.

### Internal

- A unit test checks the Neon-Brutalist preview's day names. The accessibility scan cannot catch
  this, because it skips the decorative preview.

## [1.17.5] - 2026-10-03

### Fixed

- **The home page no longer jumps when the live board preview appears (#499).** The preview loads
  just after the rest of the page, and the space held for it was shorter than the preview itself.
  When it arrived, the theme buttons and the feature list below it moved down by roughly 30–55
  pixels, sometimes just as a visitor reached for them. The space is now held at the preview's full
  height, so nothing moves when it loads, when the page's fonts finish loading, or when a visitor
  switches the preview between themes. The preview is a little taller than before, and its day
  cells fill the extra space. On very narrow phones (about 320 pixels wide) the preview can still
  grow slightly rather than cut off its cards.

### Internal

- A browser test now checks that the preview renders at exactly its reserved height in all three
  themes, at phone and desktop widths, and fails if a future change makes it outgrow that space.
  The landing screenshot baselines are refreshed for the taller preview.

## [1.17.4] - 2026-10-02

### Internal

- **Landing-page browser checks now wait for the live board preview (#498).** The preview loads
  separately, behind a blank placeholder. The landing screenshots, the landing accessibility scan,
  and the deployed-preview console-error check all waited only for the page heading, so they could
  run against the empty placeholder. On #497's first CI run, that failed the mobile landing
  screenshot. They now also wait for the rendered preview. No change to the app itself.
- That investigation also found the placeholder is shorter than the preview it stands in for, so
  the landing page shifts when the preview loads. It is tracked as #499.

## [1.17.3] - 2026-10-02

### Internal

- **Browser tests now run with Board sharing switched on, as production has since 2026-09-29
  (#494).** The isolated E2E stack never enabled the `board-sharing` flag. As a result, every
  signed-in test, accessibility scan, and screenshot comparison checked the app as it was before
  sharing launched: no **Members…** button, and no member list loaded on the board. The E2E setup
  now enables the flag with the runbook's own SQL. No change to the app itself.
- **The Members panel has browser coverage for the first time.** A new test signs in as a Board's
  owner, creates an invitation from Settings → Boards → Members, and has the invitee accept it. It
  then sets and clears the owner-private name for that member (#490), checking the database as
  well as the screen. Before this, every shared-Board screen had unit and database coverage only.
- **The open Members panel is now accessibility-scanned in all three themes,** with a second member
  on the Board so that every per-member control is on screen. It has no violations. The Settings
  scans and the Settings screenshot now wait for the Members button, so they cannot capture the
  page before its feature flags load. The Settings screenshot baseline is refreshed to include the
  button.

## [1.17.2] - 2026-10-02

### Internal

- `oxlint` bumped from 1.85.0 to 1.86.0 (#492). The four `react/purity` errors it introduced were
  fixed beforehand in v1.17.1.

## [1.17.1] - 2026-10-02

### Internal

- **Read the clock outside render so oxlint 1.86 can land (#495).** oxlint 1.86 treats a
  zero-argument `new Date()` as impure under `react/purity`, so four call sites failed the required
  `Format` check and blocked the Dependabot bump in #492. The landing page reads its copyright year
  and the board preview reads its "now" once per mount instead of on every render. Settings →
  History's archive/reopen handler, which only ever ran on a click, is now memoized so the compiler
  can see that. No visible change. The lint policy in `docs/agents/testing.md` records both
  patterns.

## [1.17.0] - 2026-10-02

### Added

- **Owners can give members a private name on a Board (#490, completing #477).** In Settings →
  Boards → Members, a Board's owners now have a **Name…** button on every other member's row. The
  name shows wherever that member appears for the Board's owners: the Members list, the Assignee
  picker, and the initials on task cards. Their own display name and email stay beside it in Members,
  so it is always clear who it is.
- **Only the Board's owners ever see these names.** Editors and Viewers, and the person named, keep
  seeing the person's own display name, and board activity records keep the display name too.
- **A name is remembered if the member leaves and is later re-invited.** It goes when an owner
  clears it, the Board is deleted, or the member deletes their account.

### Changed

- **The Privacy Policy describes these names:** who sees them, and how long they are kept. It is
  dated October 2, 2026.

## [1.16.8] - 2026-10-01

### Added

- **Groundwork for Owner-private member labels (#489, part 1 of 2 for #477).** A Board's Owners will
  be able to give another member a private name on that Board. Only current Owners can set or see
  it, the labelled person always sees their own Display Name, and the label returns if the member
  leaves and is later re-invited. This release adds the database side only. The controls arrive with
  #490, so nothing changes on screen yet.

### Security

- **Labels are written only by a new command, `set_member_label`.** It runs under the Board row
  lock and refuses non-Owners, a member who has left, your own Membership, and labels over 80
  characters.
- Labels live in their own table, keyed by Board and Account, so the memberships table and its
  feed-token protection are unchanged. The table has an Owner-only read policy that excludes labels
  about the reader, no write grant, and no realtime publication. EXECUTE is revoked from every other
  API role (#384).
- **`board_members()` returns a seventh column, `nickname`,** filled only for a current Owner and
  never on their own row, the same rule as `email`.

### Docs

- `docs/agents/boards.md` describes member labels and corrects the `board_members()` column count.

## [1.16.7] - 2026-10-01

### Fixed

- **The task editor's fields have names a screen reader can announce (#486).** The Repeat dropdown
  and the Schedule date field were announced only as "combobox" and "date", because their visible
  headings were not connected to them. Both now carry those headings as their names. Checklist steps
  ("Checklist step 1", …), the new-step field, and the title and description fields have names too,
  where before they had only placeholders that disappear as you type.
- **The editor itself is announced.** Its dialog had no name and is now "Edit task" or "New task".
- **The editor's section headings and hints are readable.** On the Cork and Neon themes they reached
  only 3.37:1 contrast, below the 4.5:1 minimum. They are now 5.2:1. The command palette and the
  repeating-task scope prompt share the colour and get the fix too.

### Internal

- The accessibility E2E suite now opens the task editor and scans it in all three themes. It had
  never been scanned, which is how the problems above shipped. Its baseline holds only the board's
  known card finding behind the modal.

### Docs

- `docs/agents/testing.md` records the editor scans.

## [1.16.6] - 2026-10-01

### Changed

- **Every dropdown follows the theme (#484).** The board's "All labels" and "All statuses" filters,
  the bulk-action "Status…" and "Color…" menus, the task editor's Assignee and Repeat, and the
  dropdowns in Settings used to show the browser's own arrow beside otherwise themed controls. They
  now draw a matching arrow in their own text colour, and the board's filter row is one height. Each
  is still a native dropdown, so keyboards, screen readers, and phone pickers work as before.

### Fixed

- **The task editor's Assignee list is legible on Aurora.** Its open option list was light on the
  dark theme. It is now dark, like the editor's other controls.

### Docs

- `docs/agents/ui.md` describes the shared select chevron and when a select needs a dark colour
  scheme.

## [1.16.5] - 2026-10-01

### Changed

- **The Board switcher matches the toolbar (#483).** The Board dropdown on the main screen used to be
  a plain browser control on every theme. It is now drawn in the toolbar's own colours, with a
  matching arrow and a dark option list that stays legible on every theme. The "+ New board…"
  name field and its Create and Cancel buttons match too.
- **The toolbar's buttons are one size.** Settings, New task, and Sign out sit side by side but were
  three different heights. Every toolbar button, including Today and the arrows, is now the same
  height, Settings is a square, and New task stands out by colour alone.

### Docs

- `docs/agents/ui.md` describes the toolbar's shared control height and its select.

## [1.16.4] - 2026-10-01

### Internal

- Dependabot: bumped `brace-expansion` 5.0.9 → 5.0.12, and the copy nested under `filelist`
  2.1.4 → 2.1.7, in `package-lock.json` (#479). Backfilled by this release, per the changelog
  guard's Dependabot exemption.

## [1.16.3] - 2026-10-01

### Changed

- **Search and sort Admin's account list (#471).** Admin → Accounts has a **Search by email** field
  and a sort menu: Newest first, Oldest first, Signed in most or least recently, Most Tasks, and Most
  Boards. A search waits for typing to pause and starts from the first page, and the page count says
  how many accounts matched. Accounts that never signed in always sort last. The list used to be
  newest first only, with Previous and Next.
- A single account now reads "1 account", not "1 accounts".

### Security

- The search and the sort run in the database. A migration replaces `admin_users` with a version
  taking an optional email search, whose `%` and `_` always match literally, and a sort key from a
  fixed allow-list. Anything else is refused, and no SQL is built from the input. It keeps the same
  admin-on-two-factor gate and the same count-only columns, and revokes EXECUTE from every other API
  role (#384). With only the paging arguments it behaves exactly as before, so an open tab of the
  previous release keeps working.

### Docs

- `docs/agents/boards.md` describes the new parameters.

## [1.16.2] - 2026-10-01

### Changed

- **Admin charts its last 30 days (#468).** The Overview's daily history used to be a table hidden
  behind a collapsed "Last 30 days (UTC)" disclosure. It is now two always-visible column charts,
  **New accounts** and **New Tasks**, side by side on desktop and stacked on a phone, each with its
  30-day total. They are two charts because the counts differ by orders of magnitude. Pointing at a
  day shows its date and count. The exact numbers are still under **Show as table**, and each chart
  gives screen readers a one-sentence summary instead of thirty bars.

### Fixed

- **Chart bars stand out from the card in every theme.** A new per-theme `chartMark` colour clears
  3:1 against its card. Cork's accent reached only 2.5:1, so cork's bars use a darker rust; brutal
  and glass use their accents.

### Docs

- `docs/agents/ui.md` describes the Admin charts and the `chartMark` token.

## [1.16.1] - 2026-10-01

### Changed

- **Name yourself when you accept a Board Invitation (#476).** Someone joining a shared Board used to
  arrive as "Unnamed member" until they found Settings → Profile. If your Account has no name yet,
  the invitation page now offers an optional **Your name** field above **Join**. The name is saved
  before you join, so the Board's members never see you unnamed. If it cannot be saved, you are
  told and not joined, and you can fix it or leave the field blank. A blank field joins exactly as
  before, and an Account that already has a name is shown it instead of being asked again.

### Docs

- `CONTEXT.md`, `README.md`, and `docs/agents/boards.md` say where a Display Name can be set,
  and why the invitation page saves it before accepting.

## [1.16.0] - 2026-10-01

### Added

- **Set your Display Name in Settings → Profile (#475).** Nothing in the app could set a name before,
  so every member of a shared Board, the Owner included, showed as "Unnamed member". A new Profile
  section at the top of Settings has a **Display name** field. Members of Boards shared with you see
  it in the Members list and on Tasks assigned to you, and Owners see it in board activity. A Board
  picks up a new name the next time it loads. The name may be up to 80 characters, and clearing it
  makes you "Unnamed member" again.

### Security

- An Account can change only its own name. The database's own-row policy and its grant on that one
  column were already the boundary; a new RLS test now proves that another Account's name cannot be
  changed, that a profile cannot be re-keyed, and that the 80-character limit holds in the
  database, not only in the form.

### Docs

- `CONTEXT.md` defines **Display Name**, and `docs/agents/boards.md` records where it is written.
  README no longer describes Shared Boards as rolling out behind a flag; the flag has been on for
  everyone since 2026-09-29.

## [1.15.28] - 2026-10-01

### Changed

- **Admin's account list fits a phone (#469).** On a phone, the seven-column account table used to
  scroll sideways inside its card. Each account is now its own entry, with the email as its heading
  followed by Joined, Last sign-in, Two-factor, Role, Boards, and Tasks. Desktop keeps the table,
  and the page controls wrap instead of overflowing.
- **Admin shows account dates in your timezone.** Joined and Last sign-in now show the day in your
  Account Timezone instead of UTC, so a sign-in late in the evening no longer shows as the next day.

## [1.15.27] - 2026-10-01

### Changed

- **Admin explains a missing two-factor session once (#470).** An admin without a qualifying
  two-factor session is refused by both the Overview and the Accounts data, and the same long
  message used to appear in each section. It now appears once, above the sections, with an
  "Open Settings" button, and the refused sections just point to it. A section that fails for any
  other reason still shows its own error, and a refused flag change keeps its own message.

## [1.15.26] - 2026-10-01

### Changed

- **Admin's buttons, fields, and links follow the theme (#467).** The feature-flag checkbox, the
  flag description field and its "Save description" button, the account list's Previous, Next and
  First page buttons, and the "← Settings" link were bare browser defaults. They now use the same
  per-theme controls as Settings (v1.15.24).
- **Admin uses the width of a wide screen.** The page was capped at 820px and now runs up to 1480px
  on desktop, like Settings, so the account table spans its card. On desktop each feature flag sits
  on one row: toggle and name, then the description and Save. Phones stack them, and a long
  description can no longer push Save off the card.

### Internal

- A unit test fails if any Admin control renders without its themed style.

## [1.15.25] - 2026-09-29

### Internal

- Dependabot: bumped the `npm-minor-and-patch` group — `@supabase/supabase-js` 2.117.1 → 2.117.2,
  `@types/node` 26.6.2 → 26.6.3, and the Supabase CLI 2.117.0 → 2.118.0 (#466). Backfilled by this
  release, per the changelog guard's Dependabot exemption.

## [1.15.24] - 2026-09-29

### Changed

- **Settings uses the width of a wide screen (#464).** On desktop, a sticky list of sections sits
  beside the content. It jumps to the section you pick and highlights the one you are reading. The
  page now runs up to 1480px wide instead of a 640px column that left most of a large monitor empty.
  Phones keep the single column.
- **Every Settings button, link, and field follows the theme.** "Enable on this device", "Calendar
  feed…", "Members…", "Rename", "Delete…", and the buttons in Labels, Two-factor, and the Members and
  Calendar feed panels used to render as bare browser defaults. The Admin and "← Board" links were
  plain hyperlinks. They now share one set of per-theme styles: soft paper on cork, a hard black
  edge and offset shadow on Neon, and translucent on Aurora. Text fields, dropdowns, checkboxes, and
  colour pickers match too, with dark native pickers on Aurora. Destructive actions are outlined in
  red, and the confirming click is a filled red button.
- **Text fields show where focus is.** The app's stylesheet removes the browser's focus outline from
  inputs, so a focused Settings field gave no sign of it. Fields now draw a ring in the theme's
  focus colour.

### Fixed

- **Error and destructive text in Settings is readable on every theme.** The one red used
  everywhere, `#b42318`, reached only 3.1:1 contrast on cork's card and 2.7:1 on Aurora's, below
  the 4.5:1 AA minimum. A per-theme `dangerFg` token replaces it, and each value clears 4.5:1.

### Internal

- `src/theme/controls.ts` holds the per-theme control styles, and `src/components/controls.tsx`
  wraps them as `Button`, `LinkButton`, `AnchorButton`, `TextInput`, `Select`, `Checkbox`, and
  `ColorInput`. `useThemeOrDefault()` falls back to cork outside a `ThemeProvider`, so a section
  can still be unit-tested on its own.
- `controls.test.ts` checks WCAG AA contrast for every control in every theme against the card it
  sits on. The E2E accessibility suite now scans Settings in all three themes rather than cork alone.

## [1.15.23] - 2026-09-28

### Added

- **The nightly backup now carries every attached file (#411).** Attachments used to come back from
  a restore as placeholders: the bucket, its policies and the `task_attachments` rows were restored,
  but the files were in no backup. #401 deferred that until Boards became shareable, and that has
  now happened. `scripts/backup-attachments.mjs` downloads every object in the `attachments` bucket
  into `attachments/objects/<storage_path>`, with a `manifest.json` of sizes and SHA-256s. The files
  go inside the same GPG-encrypted bundle, so nothing leaves the runner in plaintext, and the log
  shows counts and byte totals only.
- **`scripts/restore-attachments.mjs` puts the files back** into a rebuilt project at their
  original paths, after `storage.sql`. Uploads are idempotent. The script checks the bundle before
  uploading, then downloads each file back and compares hashes before reporting success. The
  restore runbook has a new step 3.5 and a matching verification query.

### Internal

- **The backup job checks the files, not just the download.**
  - Each download must match the size its object metadata records. A failed or short read is
    retried with backoff and a two-minute bound per attempt, then fails the job if the object still
    exists.
  - After the decrypt round trip, every file is re-hashed against the manifest.
  - Anything that is not a backup defect is counted instead, so it cannot cost the night's database
    backup: an object deleted mid-run, an object name outside `<uuid>/<uuid>/<uuid>` (never written
    to disk), an object with no recorded size, and `task_attachments` rows with no object.
  - It warns on a bucket past 500 MB. Past that size, separate object storage is the plan.
  - The Backup job is bounded at 60 minutes.
- The service key is derived from the existing access token through the Management API. It prefers
  a new-style `secret` key over the legacy `service_role` key and is held in memory only, never printed, so no new
  repository secret is needed.
- `scripts/attachments-backup.test.mjs` (20 tests) covers backup, verification and restore end to
  end against fakes.

## [1.15.22] - 2026-09-28

### Fixed

- **The required `Config` check can no longer hang a PR for six hours (#429).** A stalled
  `supabase config push` preview once held the check for GitHub's six-hour default while branch
  protection blocked the merge. The preview now lives in `scripts/config-preview.sh`:
  - each attempt is cut off after 3 minutes (`timeout --kill-after`), and the job itself has
    `timeout-minutes: 15`;
  - an attempt that fails before reaching any prompt (the rate-limit case) is retried up to three
    times with backoff, as the same non-applying preview (`yes n`, `SUPABASE_YES=false`, text
    output);
  - a timeout always fails the check, even after some prompts were declined, because a hung
    preview did not reach every service.

  No-change and declined-prompt previews are classified exactly as before.

### Internal

- `scripts/config-preview.test.ts` covers each outcome with fake commands. It includes checks that
  the preview answers `n` and that a hang is cut off at the bound.

## [1.15.21] - 2026-09-28

### Internal

- `supabase/setup-cli` bumped to its latest v3 commit in every workflow that installs the CLI (#459).

## [1.15.20] - 2026-09-28

### Internal

- Dependency updates (#460): `@supabase/supabase-js` 2.117.1, `vite` 8.3.1, `vitest` 5.0.2,
  `prettier` 3.9.9, and `oxlint-tsgolint` 7.0.2003.

## [1.15.19] - 2026-09-27

### Changed

- **Shared Boards begin rolling out (#443): administrators first.** The sharing controls are
  Members, invitations, the Assignee, and "Assigned to me". Administrators now see them always, and
  everyone else sees them once the `board-sharing` feature flag is enabled. A flag here is a single
  global switch that cannot target administrators, so the admin-first stage lives in
  `useBoardSharing()` rather than in the flag. The runbook gives the SQL for the second stage.
- **The public descriptions now allow for sharing, and are true either way.**
  - **Noscript and Landing:** they say a board is visible only to its members, instead of "private
    to your account".
  - **Privacy Policy:** explains what sharing stores (invited email addresses, removed 30 days after
    an invitation ends; memberships, assignments, and export records) and what other members of a
    shared Board can see and keep. It also covers what deleting your account does to Boards shared
    with you, and now lists attached files as content.
  - **Terms of Service:** the content licence extends to the members of a Board you share, and you
    are responsible for who you invite.

### Docs

- README gains a Shared Boards entry; AGENTS lists the `/invite` page. The feature-flags runbook
  describes the two-stage rollout, with its rollback.

## [1.15.18] - 2026-09-27

### Changed

- **Series edits, reordering, and bulk changes are all-or-nothing (#434).** A Series-wide edit or
  delete, a drag reorder, rolling overdue Tasks forward, a bulk edit or delete, and Undo each now go
  to the server as one transaction (`apply_task_writes`), so either the whole change lands or none
  of it does. A failure no longer leaves a Series half-edited. The board goes back exactly to how
  it was, and the error is shown.

### Fixed

- **A Task someone else deleted can no longer be brought back by an unrelated write.** Reorders,
  bulk edits, roll-forward, and Series edits used to write with upserts, which silently re-created a
  row another member had just deleted. Existing rows are now written update-only, and new rows never
  overwrite an existing one. When a write comes back short because a Task is gone, the board
  reloads.
- **Two people editing the same Series at once no longer interleave.** The command locks the Series
  definitions a change touches and checks their revisions. The second edit is refused, the board
  reloads to show the first, and a message says why.

### Internal

- **`apply_task_writes` runs as the caller** (`security invoker`), so the Task RLS policies and
  column grants stay the only authority. It is scoped to one Board, and the composite foreign key
  still keeps a Series on a single Board.
- **No upsert remains in `useTasks`.** The planners' per-step `FailureHandling` no longer changes
  anything, because a single transaction has no partial outcome.

## [1.15.17] - 2026-09-27

### Changed

- **Saving a Task you edited no longer silently overwrites someone else's change (#433).** Saving a
  Task, or one Occurrence, from the editor now lands only if nobody changed that Task since the
  editor opened. It is an update, never an insert, so saving can never recreate a Task someone else
  deleted. If the save does not land, nothing is written and the app says why:
  - **Someone else saved first:** the board now shows their version. Keep it, or overwrite it with
    your changes; an overwrite is a fresh save that can itself conflict.
  - **The Task was deleted:** it leaves the board, and no overwrite is offered, because that would
    bring it back.
  - **You no longer have access** to the Board.

  Quick actions (pin, complete, ticking a Step) and edits to a whole Series (#434) work as before.

### Internal

- `tests/rls/membership_realtime.test.ts` checked for leaks by comparing Membership ids, so under
  the full suite a member's own late-replicated signup Membership read as a leak. The captured
  payload was that member's own row. The test now checks the account, which is the actual property.

## [1.15.16] - 2026-09-27

### Changed

- **Every member of a Board can export it (#442).** Export used to be Owner-only, but that rule
  protected nothing: every member already sees everything an export contains, and a Viewer can read,
  screenshot, and subscribe to the calendar feed. Editors and Viewers now get the Export button in
  Settings → Data.

### Added

- **Board Activity Records, starting with exports.** Each export first writes an immutable record
  that only Owners can see, naming who exported and their Display Name at that moment. If the record
  cannot be written, the file is not downloaded. The table (`board_activity_records`) is the general
  one the domain model describes; later slices can add membership and invitation events to it.

### Security

- **The server stamps who exported.** `record_board_export` takes the actor from `auth.uid()`, so a
  client cannot forge it, and only current members can call it.
- **Records are immutable.** No role has a direct INSERT, UPDATE, or DELETE grant, and RLS makes
  them readable by the Board's Owners alone.

## [1.15.15] - 2026-09-27

### Changed

- **On a Board more than one person is on, a Task's reminder now goes to its Assignee (#441).** An
  unassigned Task reminds only the members who opted in for that Board. Before this, every member
  with reminders on would have been pushed for every timed Task. A Board with a single member —
  every Private Board today — is unchanged, so nobody's reminders change when this ships.
- **The opt-in** is a per-Membership preference, `board_memberships.remind_unassigned`, off by
  default. Each member sets it on their own row through a column grant, like Default View, from a
  checkbox in the Members panel ("Also remind me about unassigned tasks on this board"). Once a
  Board is shared, its Owner too gets reminders for unassigned Tasks only if they tick it.

## [1.15.14] - 2026-09-27

### Added

- **Task Assignee (#440), behind the `board-sharing` feature flag.** A Task can be assigned to one
  current member of its Board.
  - **In the app:** the editor gains an Assignee picker, cards show the Assignee's initials, and the
    filter bar gains "Assigned to me". All three appear only when more than one person is on the
    Board, so Private Boards look exactly as before.
  - **Recurring Tasks:** the Assignee is Series Content (ADR-0002 amended), so an Occurrence
    inherits it from its Series.
  - **Import and export:** the file leaves the Assignee out, because an account id means nothing on
    another Board. Imports arrive unassigned, and the v4 format is unchanged.

### Security

- **An Assignee is always a current member of the Task's Board.** A `security definer` trigger
  refuses anyone else (`assignee-not-member`). It must be a definer: the caller can see only their
  own Membership row.
- **Ending a Membership clears that person's assignments on that Board** in the same statement, and
  leaves their assignments on other Boards untouched. That covers removal, leaving, and account
  deletion.
- **Being the Assignee grants nothing**; no policy reads the column.

### Fixed

- **Server-side materialization now carries the Assignee.** `insert_materialized_occurrences`
  lists its columns explicitly, so it is recreated with the Assignee in the list. Without that, the
  daily job would have created unassigned Occurrences of an assigned Series.

## [1.15.13] - 2026-09-27

### Added

- **Board Invitations, end to end, behind the `board-sharing` feature flag (#437).** Nobody sees
  this yet: the flag does not exist until an admin creates it (#443).
  - **Owners:** in Settings → Boards → Members, an Owner enters an email and a role (Editor or
    Viewer). They get a link to send themselves, shown exactly once, and can list and revoke
    pending Invitations. The copy says the link works only for someone signed in with that
    address, for 14 days, once, and that it grants the whole Board, attached files included.
  - **Invitees:** a new `/invite` page. Signed out, it offers only "sign in or create an account"
    and never shows the Board's name. Signed in, it shows who invited you, to which Board and role,
    and what joining shares. Joining takes an explicit click.
  - **Resuming after sign-in:** every sign-in path (password, email confirmation, Google) returns
    to a held invitation, after the recovery and two-factor checks.

### Security

- **The token leaves the address bar before any app code runs.** The invitation token is scrubbed
  by the same blocking `/auth-token-bootstrap.js` that handles emailed auth tokens, still without
  touching storage.
- **The app holds it in `localStorage` for at most 24 hours.** It has to survive the confirmation
  email opening a new tab, and it is not a bearer credential: the server requires the invited,
  verified email. It is cleared on join, decline, a refusal that can never succeed, "Not now", and
  sign-out.
- **An invitation never establishes a session.** The redemption paths are unchanged.

### Internal

- **New E2E test:** `tests/e2e/invitation.spec.ts` opens a link signed out, checks the scrub, signs
  in through the real login page, resumes, and joins.
- **A second E2E account:** `scripts/e2e-local-setup.ts` now provisions an invitee as well.
- **Sign-up is not driven.** The isolated stack uses production's SMTP settings with a dummy key, so
  a UI sign-up fails at its confirmation email; the confirmation → `/` → invitation step is
  unit-tested instead.

## [1.15.12] - 2026-09-27

### Added

- **Board Invitations, in the database only (#436).** There is no UI yet (#437), so nothing is
  visible. The new `board_invitations` table and its commands work like this:
  - An Owner creates an Invitation for an email address, offering Editor or Viewer, and receives a
    link token exactly once. Owners can also revoke an Invitation.
  - The invitee can preview, accept, or decline by token.
  - Pending Invitations expire after 14 days. A daily job marks them expired and removes the
    email address 30 days after any final state; the row remains as the record.

### Security

- **An invitation link is not a bearer credential.** Previewing, accepting, and declining each
  re-read the caller's email from `auth.users`, and refuse unless it is verified and equal to the
  invited address. The preview requires sign-in, so a Board's name never reaches a signed-out
  visitor holding a link.
- **The token is stored only as its SHA-256 hash.** It is 32 random bytes, and nothing can read it
  back.
- **Abuse limits hold before the first Invitation exists.** These are checked under the Board row
  lock:
  - at most 20 pending Invitations per Board;
  - at most 50 Invitations created per Account in any rolling 24 hours;
  - no second pending Invitation for the same email;
  - no Invitation for someone already on the Board.

  The per-Board cap's race test was checked against a mutation that removes the lock.

- **Only a Board's Owners can read its Invitations.** No role has a direct write grant. All nine
  functions are registered in `supabase/reviewed-functions.json`.

### Internal

- `tests/rls/membership_realtime.test.ts` (#439) is steadier under the full RLS suite. Both
  subscriptions are now proven live before anything is asserted. Realtime fans DELETE events out to
  every subscriber, and other test files' cleanup produces them in parallel, so the test now checks
  DELETEs separately instead of reading them as leaks.

## [1.15.11] - 2026-09-27

### Added

- **Removal from a Board now reaches a tab that is already open (#439).** `board_memberships` joins
  the Realtime publication. When an Owner ends someone's Membership, that person's app hears it
  within a second, drops the Board and its offline copy, and says "You no longer have access to
  “Board”". The notice deliberately does not say whether you were removed or the Board was
  deleted. A 5-minute check on a visible tab covers a connection that died silently, and the
  existing refocus/reconnect checks now share the Realtime machinery.

### Fixed

- **Returning to the tab no longer flashes the whole Board to a spinner.** The directory's
  refocus check set its `loading` flag, and `BoardPage` replaces the Board with a full-page spinner
  while that flag is set. Every refocus therefore unmounted the Board, and any open task editor,
  for a moment. Background checks now leave `loading` alone.

### Security

- Realtime applies `board_memberships`' own-rows SELECT policy to every change it delivers, so each
  member receives only their own row, never a co-member's with its calendar-feed token.
  `tests/rls/membership_realtime.test.ts` checks both halves against the real Realtime service. It
  proves the co-member's subscription is live before asserting they hear nothing. DELETE events
  fan out to every subscriber regardless, so the app ignores them for Memberships it does not
  hold; the primary key is a random uuid, as the publication rules require.

## [1.15.10] - 2026-09-26

### Added

- **Membership administration for Shared Boards (#438), behind the `board-sharing` feature flag.**
  Three commands: an Owner changes a member's role (`change_member_role`) or removes them
  (`remove_member`), and any member leaves (`leave_board`). Memberships are ended, never deleted.
  An ended member immediately loses the Board, its Tasks, Labels, attachments, member list, and
  calendar feed. Settings → Boards gains a "Members…" panel listing everyone on a Board, with role
  selects and Remove for Owners and Leave for everyone. The flag does not exist yet, so nothing is
  visible until an admin creates it (#443).
- Board outcomes gain `not-owner` and `member-ended` (the member targeted has already left).

### Security

- **A Board always keeps at least one current Owner, including under concurrency.** Every command
  locks the Board row before reading its Memberships, so two Owners demoting each other or leaving
  at the same moment cannot both succeed. The race is tested, and the test was checked to fail with
  the lock removed. The sole member of a Private Board cannot leave it; deleting it is the way out.
  An unknown Membership id is refused exactly like one the caller cannot see, so ids cannot be
  probed. All three are `authenticated`-only with no account parameter, and are registered in
  `supabase/reviewed-functions.json`.

## [1.15.9] - 2026-09-26

### Fixed

- **Deleting a Board and deleting an account no longer depend on table privileges the server does
  not have (#447).** Both Edge Functions read `board_memberships`, and `delete-board` also deleted
  from `boards`, through a service-role client. Those tables grant `service_role` no data
  privilege, and DELETE on `boards` had been revoked from it explicitly, so on a database without
  legacy default privileges both requests failed with a generic error before doing anything.
  Whether production was affected was never confirmed; the fix makes the question moot. The
  functions now call three narrow commands executable by `service_role` alone:
  `is_current_board_owner`, `delete_board_as_owner` (which rechecks Ownership under the Board row
  lock after the attachment sweep), and `account_deletion_plan`.
- **A refused account deletion can no longer destroy attachments.** `delete-account` swept the
  files of the Boards it expected to delete before the database decided whether the deletion could
  proceed. The database refuses when the account is the only Owner of a Board other people are
  still on, and that refusal would have left the account and its Boards in place with their files
  gone. It now checks first and answers with a specific message — make someone else an Owner or
  delete that Board — instead of "Could not delete your account".

### Internal

- `tests/rls/deletion_commands.test.ts` calls the commands as `service_role`, checks
  `account_deletion_plan` against the real deletion trigger, pins that the Board tables still grant
  `service_role` no data privilege, and fails if any Edge Function reads a Board table directly.

## [1.15.8] - 2026-09-26

### Added

- **A co-member read path for Shared Boards (#435).** The new `board_members(p_board_id)` RPC
  lists a Board's current members — Display Name, role, and joined time — to every current member,
  and adds email addresses only when the caller is an Owner. Ended Memberships are never listed,
  and a caller with no current Membership gets an empty answer that does not reveal whether the
  Board exists. Nothing in the app calls it yet; it is the read that member administration,
  invitations, and the Assignee picker build on (#279). The client seam is
  `src/board/boardMembers.ts`.

### Security

- Both base tables stay own-rows only: the list is served by a `security definer` function that
  names its six columns, so no member can read another member's calendar-feed token, and emails
  never leave `auth.users` for a non-Owner. `anon` and `service_role` cannot execute it, and the
  function is registered in `supabase/reviewed-functions.json`, so the production grant check
  asserts that after deploy.

## [1.15.7] - 2026-09-26

### Fixed

- **A Task edit from another device is no longer dropped if it lands within five seconds of your
  own save to the same Task (#432).** Realtime used to ignore every event for a row this client had
  just written, for the whole five-second window, so the other device's change stayed invisible
  until a reload or reconnect. Each Task write now records the `revision` the server stamped on
  it, and only echoes up to that revision are ignored; anything newer is applied. An echo that arrives
  before the save's own response is held until the save finishes, and a held edit survives a
  failed save's rollback. Settings and Labels have no revision and keep the old behaviour. This is
  the first write-path slice for shared Boards (#279).

### Internal

- Every Task write now returns rows so the own-write registry can settle: `id, revision` where
  nothing reconciles, whole rows otherwise. A non-status save reads its returned row for the
  revision only and never replaces the optimistic row with it. `useOwnWrites` gains
  `settleWrites` / `abandonWrites`, and `useSyncedTable` takes `screenEcho` in place of
  `isOwnWrite`.

## [1.15.6] - 2026-09-25

### Internal

- **The agent-sync script is now the shared cross-repository `scripts/sync-agents.mjs`.** It
  replaces `scripts/sync-codex.mjs` and keeps the same two mirrors (`.claude/agents` →
  `.codex/agents`, `.agents/skills` → `.claude/skills`). The npm scripts are renamed
  `codex:sync` / `codex:check` → `sync:agents` / `sync:agents:check`. Every generated file
  was regenerated: Codex agent TOML now uses a one-line banner and a `'''` literal string for the
  instructions, and each generated `SKILL.md` banner names the new command. Non-`SKILL.md` skill
  files are copied as raw bytes rather than rejected when they are not UTF-8.
- The `CLAUDE.md` → `@AGENTS.md` import assertion, which the old script carried, is now its own
  `scripts/check-claude-md.mjs` (`npm run check:claude-md`). The required `Agents` check runs
  the shared script's `node:test` suite, `sync:agents:check`, and that check; Vitest no longer
  collects `scripts/sync-agents.test.mjs`.

## [1.15.5] - 2026-09-25

### Internal

- Dependabot: bumped the `npm-minor-and-patch` group — jsdom 30.1.0 → 30.1.1 and Oxlint
  1.83.0 → 1.85.0 (#430). Backfilled by this release, per the changelog guard's Dependabot
  exemption.

## [1.15.4] - 2026-09-24

### Fixed

- **Attachments now have enforceable per-Board storage quotas (#400).** A Board may hold up to
  100 MiB and 1,000 attachment objects. Uploads go through one authenticated server command that
  detects the real file type, reserves quota under a Board-scoped lock, writes the object, and
  returns its authoritative record. Concurrent uploads cannot both claim the last capacity, and
  orphaned Storage objects still count toward the limit.
- Direct browser uploads are closed. Authenticated clients retain membership-scoped reads and
  deletes, while Undo may restore an attachment row only when its existing object's size and MIME
  match exactly.

## [1.15.3] - 2026-09-24

### Fixed

- **Opening a Board no longer shows an error when another writer materializes the same recurring
  Occurrence first (#426).** The client now treats the unique-index race with the daily job or
  another tab as a signal to reload the complete Board. It replaces the failed optimistic batch
  with the winning rows, so the rest of that batch is not left only in memory or delayed until the
  next visit.

## [1.15.2] - 2026-09-23

### Fixed

- **A recurring Series keeps its future Occurrences even when nobody opens the Board (#424).** The
  app used to extend each Series' rolling 90-day horizon only when someone opened the Board, so a
  Board left alone for three months ran out of upcoming Occurrences. A daily server job now does the
  same work. It uses the **same planner** as the app rather than a second copy, so the two can never
  disagree about which Occurrences should exist. Excluded Dates stay excluded, and an Occurrence
  you moved to another day still counts as covering its original date. This is also the first
  build dependency of Shared Boards (#279), where a Viewer cannot extend the horizon.

### Internal

- `materialize-series` Edge Function, run daily at 03:17 UTC by `pg_cron` with the reminder cron's
  Vault URL and bearer secret. Its planner "today" is UTC tomorrow, so its floor is UTC today and it
  never creates an Occurrence older than the client itself would.
- Two `service_role`-only `security invoker` commands:
  - `series_materialization_state` returns the state as one jsonb value, so PostgREST's row cap
    cannot truncate it.
  - `insert_materialized_occurrences` inserts with an untargeted `on conflict do nothing`, so it
    can race a client's own insert without failing. It only admits Occurrences of a current
    definition on the same Board.
- The planner's import graph now uses explicit `.ts` specifiers so Deno can load it unchanged
  (`tsconfig.test.json` gains `allowImportingTsExtensions`), and the constant-time cron bearer check
  moved to `_shared/bearer.ts` for both cron functions.
- Verified locally end to end against a real stack: the first run inserted 92 Occurrences
  (UTC today to today+91), and a second run inserted none.

## [1.15.1] - 2026-09-23

### Internal

- **Every Edge Function is now type-checked by CI the moment it exists (#420).** The `Functions`
  job ran `deno check` against a hand-kept list of entry points, so a new function was checked only
  by whatever a test happened to import until someone remembered to add it. `delete-board` joined
  a release late (#399), and `ical` only made it in time because the handoff called the list out.
  The job now runs `deno check */index.ts` from `supabase/functions`: every function directory has
  an `index.ts`, and `_shared/` has none, so it is excluded without a rule. Verified before
  merging: a probe function with a type error passed the old list and fails the glob.

## [1.15.0] - 2026-09-22

### Added

- **Subscribe to a Board from your calendar app (#277).** Settings → Boards now has a **Calendar
  feed…** button on every Board, for every role (Viewers included, since reading the Board is what
  a Viewer can do). It opens your own feed link for that Board, with **Copy link**, a **Subscribe**
  link that hands the feed to Google Calendar, Apple Calendar, or Outlook as a live subscription
  (`webcal://`), and **Rotate link…**. The calendar shows the Board's scheduled Tasks: untimed ones
  as all-day events, timed ones at their Due Time. Inbox and archived Tasks are left out.
- **The link is a password, and the panel says so beside it.** Anyone with it can see the Board's
  scheduled Tasks without signing in, calendar apps store it unprotected, and rotating it is the only
  way to cut off a copy you have shared. Rotation asks first, because it breaks every calendar
  already subscribed, your own included. Leaving a Board revokes your link to it automatically.

### Security

- The feed token is read only when you open its panel and is held only while the panel is open. It
  is never written to the offline snapshot of your Boards, so a shared or stolen device's
  `localStorage` does not carry a working read credential for any Board. Only one Board's panel is
  open at a time, so at most one link is on screen.

## [1.14.22] - 2026-09-22

### Internal

- **The iCal feed's token, its two commands, and its endpoint, shipped dark (#277).** Nothing in the
  app shows a feed URL yet; the per-Board rotate-link UI is the next release. What landed is the
  half with the security surface:
  - `board_memberships.ical_token`: one capability per person per Board, drawn at random for every
    existing Membership by the migration, and unique.
  - `ical_feed(token)`: a `security definer` only `service_role` may execute. It resolves the token
    to a Membership with `ended_at is null` and returns that Board's scheduled, unarchived Tasks.
    Completed Tasks stay, as in the calendar view; Inbox Tasks and hidden Series definitions do
    not. An unknown token and a revoked one both return NULL, so nothing downstream can tell them
    apart. `service_role` still holds no grant on the Board tables: this definer is the endpoint's
    whole reach.
  - `rotate_ical_token(board_id)`: a member draws a fresh token for their own Membership. The
    server generates it, so a client cannot choose a weak one, and it takes no account parameter.
  - The `ical` Edge Function serves `text/calendar` with no JWT (`verify_jwt = false`), because a
    calendar client cannot sign in and the URL is the credential. It answers only GET and HEAD, and
    every refusal is the same uncached 404. A malformed token never reaches the database. A
    successful response is cached privately for five minutes, and the token is never written to a
    log.
- **An Account on the Automatic timezone keeps its timed Tasks in the feed.** With no zone to
  resolve through, the serializer used to drop them. They are now emitted as RFC 5545 floating
  time: that wall-clock time in whatever zone the calendar is viewed in, which is what Automatic
  means in the app.
- The RLS suite pins each refusal beside a success, so a command that refused everything would
  still fail it. It also includes a tripwire for shared Boards (#279): `board_memberships` must stay
  readable only through its own-rows policy, because a co-member SELECT clause would hand every
  member every other member's feed token. That token would outlive the reader's own removal.

## [1.14.21] - 2026-09-22

### Internal

- **The iCal feed's serializer, with nothing attached to it yet (#277).**
  `supabase/functions/_shared/ics.ts` turns Occurrences into an RFC 5545 calendar. It is pure — no
  network, no Supabase, no clock of its own — so the whole mapping is tested under the existing
  `Functions` job with no stack running. Nothing is served yet: there is no endpoint, no token, and
  no schema change, which is deliberate, since this is the half of the feature with no security
  surface.
- **Board scoping was the decision that unblocked it, and it moved.** The feed is one subscription
  per person per Board, with the token on `board_memberships` rather than `user_settings` as the
  issue first proposed — Board-scoped data with an Account-scoped key is the trap `docs/agents/boards.md`
  warns about, and it would not have survived shared Boards. Ending a Membership now revokes that
  person's feed for free, rather than needing a rotation that would kick every member out.
- Timed Tasks are emitted as UTC instants through the shared `dueMomentAtZone`, so the file carries
  no `VTIMEZONE` block — a large surface to get subtly wrong across every past and future DST rule.
  All-day Tasks get an exclusive `DTEND` on the following day, computed through `Date.UTC` so a year
  end does not produce `20261232`. Text values are escaped per §3.3.11 and lines folded at 75
  **octets**, not characters, which is what keeps a title with an emoji from arriving with a
  replacement character in it.

## [1.14.20] - 2026-09-22

### Changed

- **Export now says that attachments are not included, and how many you have (#398).** A Board
  export has never carried attachments, and nothing said so — an export/import round-trip dropped
  them silently, which is worst for anyone treating the file as a backup, because the omission is
  invisible at exactly the moment it matters. The Data section now states the exclusion
  unconditionally, and when the Board has attachments it names the number beside the Export button:
  "This Board has 3 attachments, which the file will not contain." A generic disclaimer is easy to
  read past; a count is not.
- **The number appears before you export, not after.** It is read when the Board is selected rather
  than when Export is clicked, because a warning that arrives with the downloaded file warns about
  something already done.
- **Attachments are still not restorable from a file, and that is unchanged and deliberate.** Doing
  so needs a new format version and a decision about bytes versus metadata, weighed against the
  unenforced storage quota in #400. What this release fixes is the word _silently_.

### Internal

- The count is a head request with an exact count rather than a read whose rows are counted.
  PostgREST caps a response at `max_rows` and still returns success, so a row length is a floor
  rather than a total — the same trap `loadBoardTasks` pages around. Asking the server to count
  removes the possibility instead of guarding against it.
- A failed or absent count shows no number at all rather than a wrong one, and the count is stored
  with the Board it was read for, so switching Boards cannot briefly show the previous Board's
  total under the new Board's name.

## [1.14.19] - 2026-09-22

### Internal

- Dependabot: bumped `@types/node` 26.6.1 → 26.6.2 in the `npm-minor-and-patch` group (#417).
  Backfilled by this release, per the changelog guard's Dependabot exemption.

## [1.14.18] - 2026-09-22

### Docs

- **The triage vocabulary gains a sixth label, `deferred` (#414).** A decided-but-not-now issue
  matched no label query at all: `wontfix` is wrong because the work is expected, `needs-triage` is
  wrong because it has been triaged, and `ready-for-agent` actively promises a queue reader a
  resolution the issue does not contain. The 2026-09-20 label audit made that mistake on two issues,
  after which three consecutive sessions each rediscovered it before doing any work. The state is now
  visible to `gh issue list --label deferred`, which "carry no label and rely on the board" never was.
- **`deferred` replaces `ready-for-agent` or `ready-for-human`, never joins them** — both of those
  mean "someone can pick this up now", which is the claim being withdrawn. The board's `Gate` field and
  a real dependency edge remain where the reason and the unblocking condition live; the label only
  makes the state findable.
- **The private companion's name and remote URL are recorded as not secret; only its contents are.**
  The rule said otherwise while two files in this repository named it — a historical plan and, more
  awkwardly, `scripts/sync-main.mjs`, whose usage example is the natural thing to write. A private
  repository answers 404 without access, so the name discloses nothing an outsider can use, and a rule
  contradicted by the files it governs protects nothing while teaching readers to discount it. Closes a
  documentation finding from the 2026-09-04 security review.

## [1.14.17] - 2026-09-22

### Docs

- **The two-factor lockout runbook's identity check is now decided policy rather than a proposal.**
  Section 0 — what support must confirm before removing someone's second factor — shipped with a
  blockquote saying it awaited sign-off, because it was the one part of the runbook established by
  judgement rather than by rehearsal. It is now signed off as written: the request must come from, or
  be confirmed by a reply to, the address on file; that address is looked up rather than accepted
  from the requester; and anything inconsistent earns a delay.
- **What the bar accepts is written down beside it.** Removal on this evidence stacks on top of
  password reset, so **control of an account's mailbox is control of the account** — which is the
  case two-factor otherwise exists to survive. That is accepted deliberately, because no account here
  carries a phone number, a billing relationship, or any second channel to verify against, and a bar
  that cannot be met pushes recoveries outside the runbook instead of stopping them. A stricter
  option that was considered and declined is recorded too, so it is reopened as a decision rather
  than rediscovered as an oversight.
- **Each removal is now logged.** A new step 5 records the date, the account, and which address the
  request arrived from, in the private companion rather than here, since it names accounts.
  `auth.mfa_factors` keeps no history, so after the delete nothing says a factor ever existed — the
  log is the only thing that makes a second request on the same account look different from the
  first.
- The auth area guide now carries the mailbox consequence, so it is visible to anyone reasoning about
  what enrolling actually protects rather than only to whoever opens the runbook.

## [1.14.16] - 2026-09-21

### Internal

- Dependabot: bumped the `npm-minor-and-patch` group — React Router 8.3.1 → 8.4.0, Node types
  26.5.1 → 26.6.1, jsdom 30.0.1 → 30.1.0, `oxlint-tsgolint` 7.0.2001 → 7.0.2002, and Prettier
  3.9.6 → 3.9.8 (#413). Backfilled by this release, per the changelog guard's Dependabot exemption.

## [1.14.15] - 2026-09-20

### Internal

- **The nightly backup now captures the attachments bucket and its access rules (#401).** Two
  things the attachments feature added were in no backup at all: the bucket's own configuration —
  that it is private, its 10 MiB limit, the file types it accepts — and the four policies that
  decide who may read or write a file. A restore rebuilt the attachment records while the bucket
  came back either missing or with no rules attached, and **nothing failed**, which is the worst
  outcome: the feature ends up unprotected or quietly broken rather than obviously absent. The
  bundle now carries a third file, `storage.sql`, and the job refuses to upload a backup whose
  bucket line is missing, whose policies number fewer than four, or which would restore the bucket
  as public.
- **The files themselves are still in no backup, and a restore loses every attached file.** That is
  a deliberate, recorded decision rather than an oversight — tracked as #411 — because backing up
  user-uploaded bytes is unbounded in size, costs egress on the free tier, and must keep the
  encrypt-before-upload shape every artifact here requires. The restore runbook now tells whoever
  is running it to say so out loud, since "all data restored" would be false for anyone who had
  attachments.

## [1.14.14] - 2026-09-20

### Internal

- **Production's RLS and index posture is now verified on every migration deploy (#397).** Until
  now exactly one check in this repository could see the production database — the function-grants
  check added after seven functions drifted there while every required check stayed green. Three
  other properties were asserted only against a freshly built local database, which is a weaker
  claim than it looks: production carries legacy settings a fresh one does not. A new step in
  `Deploy Migrations` now reads production directly, read-only, and fails if row-level security is
  off on any table or has no policy behind it, if any policy applies to `PUBLIC` or re-evaluates
  `auth.uid()` for every row, or if any foreign key lacks a covering index. Nothing about production
  changed; this reports on it.
- **The local test suite runs the same queries and the same comparisons**
  (`tests/rls/production_posture.test.ts` imports them from the script). A production check whose
  query asks a subtly different question from the local one is the quieter half of the problem it
  exists to solve, and sharing the text removes it. It also means the required `RLS` check proves
  the SQL is valid before it is ever pointed at production — which caught a real defect while this
  was being written.

## [1.14.13] - 2026-09-20

### Internal

- **The Content-Security-Policy is now asserted, at the source and on the served header (#407).**
  Attachment thumbnails render only because `img-src` in `public/_headers` trusts the Supabase
  host, and nothing checked it: the unit suite runs under jsdom, which enforces no CSP at all, and
  the deployed-preview probes made no `img-src` assertion. A later change narrowing the policy would
  have refused every thumbnail in production with all nine required checks green — and would not
  have looked like a failure, because a refused image degrades to the same placeholder a PDF
  attachment shows. `scripts/csp-headers.test.ts` now asserts the directives features depend on,
  naming the feature rather than the directive, and `tests/e2e/preview.spec.ts` asserts the same one
  on the header Cloudflare actually served — which additionally covers the file being renamed, not
  copied into the build, or overridden elsewhere. Nothing about the policy itself changed; it was
  already correct and verified on production.

## [1.14.12] - 2026-09-20

### Fixed

- **Undoing a task deletion now brings its attachments back (#404).** Deleting a task removed its
  attachment records along with it, and Undo restored only the task — so the task reappeared with
  an empty Attachments section, while the files themselves sat in storage with nothing pointing at
  them. Undo now restores the attachments too, and because deleting a task deliberately leaves its
  files alone, they are the same files: thumbnails and downloads work exactly as they did before
  the delete. Deleting is unchanged in speed — the task still disappears the moment you click, and
  an attachment record that cannot be read costs the undo its attachments rather than costing you
  the delete.
- The uploader and upload time on a restored attachment become whoever clicked Undo, and now, for
  the same reason a restored task is re-authored: to the database it is a new record.

## [1.14.11] - 2026-09-20

### Internal

- `AGENTS.md` and the canonical-host runbook both sent a reader to #299 for the redirects'
  activation status. That issue closed on 2026-09-09, when the two account-level redirects were
  applied and `scripts/check-canonical-hosts.mjs` passed all 20 live checks — so the pointer
  had outlived its answer and, in `AGENTS.md`, read as though activation were still pending. Both
  now state that the redirects are live and name the verifier as the way to confirm, since it is
  the only thing that reports what the edge is actually doing.

## [1.14.10] - 2026-09-19

### Added

- **Tasks can carry attachments (#278).** Open a task and use the new Attachments section to add
  PNG, JPEG, GIF, WebP, or PDF files up to 10 MB each. Images show a thumbnail; everything opens in
  a new tab. Anyone who can see the board can see its attachments, and anyone who can edit it can
  add or remove them.
- Files are private. Each view is granted through a link that expires after an hour, so an
  attachment cannot be reached by URL alone.

### Internal

- The content security policy now allows images from the Supabase project host. Thumbnails are
  fetched through signed storage URLs on that host, and an `<img>` is governed by `img-src` alone —
  which had not been widened. Without this every thumbnail would have been refused in production
  while passing every test, since jsdom enforces no CSP.

### Notes

- Attachments can only be added to a task that has been saved at least once, because a file has to
  belong to something. A new task says so rather than offering a control that cannot work yet.
- Deleting a task removes its attachments from the task, but the stored files are cleaned up later
  rather than immediately — deleting them straight away would make an undoable delete
  irreversible. Deleting the board or the account removes them for good, in order.
- Attachments are not included in an export, and undoing a task deletion does not bring them back.
  Both are tracked (#398, #404).

## [1.14.9] - 2026-09-18

### Changed

- **Deleting a board now deletes its attachments too, in the right order (#399).** Board deletion
  became a server-side command rather than a direct delete, because a board's files have to go
  before the board record does — once the board is gone, nothing can prove you were allowed to
  delete its files, and they would sit there unreachable forever. If the file cleanup fails the
  board is left intact so you can simply try again, rather than half-deleted.
- **Deleting your account clears its files as well.** Same ordering, applied to the boards that
  account deletion removes. This keeps the promise on the Privacy page accurate now that tasks can
  carry attachments.

### Internal

- `boards` no longer grants `DELETE` to any API role, so the command is the only path and the
  ordering cannot be bypassed. This restores the symmetry with `create_board`: creation is a
  command because a board and its owner membership must appear together, deletion because they must
  disappear together.
- The board-deletion tests say which mechanism refuses them. With the grant withdrawn, the
  non-owner cases are refused before any policy is consulted, so they would have stayed green with
  the policy deleted — the grant and the policy are now pinned separately.

## [1.14.8] - 2026-09-18

### Internal

- **Groundwork for Task attachments (#278), with nothing user-visible yet.** Adds a private
  `attachments` storage bucket, the object policies that decide who may read or write a file, and a
  `task_attachments` table. Files are addressed by Board and Task, and access follows Board
  membership exactly as Tasks do: any current member can read, only Owners and Editors can change
  anything, and a former member loses both at once. The upload UI arrives separately.
- Attachment attribution is recorded by the database rather than accepted from the client, matching
  how Task authorship already works.
- The security baseline now also watches the storage schema, not just `public` — these are the
  first policies this project has outside `public`, and the existing checks could not see them.

## [1.14.7] - 2026-09-18

### Changed

- **Settings reads and writes do less work per row (#385).** The three `user_settings` security
  policies — the oldest in the schema — evaluated the signed-in account once for every row they
  examined. They now evaluate it once per statement, and name the signed-in role explicitly instead
  of being checked for signed-out visitors too. Who can read or write a settings row is unchanged:
  still your own row and no one else's.
- **Deleting an account or a Task no longer scans the whole Task table to find what to update
  (#385).** Four foreign keys had no covering index, so each deletion fell back to a full scan —
  twice over for an account deletion. All four are indexed now.

### Internal

- With `user_settings` retargeted, no security policy in the database applies to the public role any
  more, so the baseline that tracked the exceptions asserts the stronger property directly: a policy
  that forgets to name its roles now fails a test rather than being added to a list.
- The advisor's `unused_index` results are deliberately not acted on. Production has 7 accounts,
  which is too little traffic to read as evidence that an index is dead.

## [1.14.6] - 2026-09-18

### Internal

- **Fixed a flaky unit test (#393).** `useTasks`' "a successful load writes a snapshot" asserted on
  the debounced offline-snapshot write with testing-library's default 1000 ms `waitFor`, and lost
  that race under CI load — it failed once on `main` at 1088 ms. It now waits 2000 ms, matching the
  three other snapshot assertions in the same file. No application behaviour changed; the test's
  timing assumption was the only thing wrong.

## [1.14.5] - 2026-09-18

### Docs

- Backfills the `## [1.14.4]` section below. No application code changed in this release.

## [1.14.4] - 2026-09-18

### Internal

- Dev-dependency bump: `vitest` 5.0.0 → 5.0.1. No application code changed. Recorded here after the
  fact — the automated dependency merge that minted this version carried no changelog section of
  its own.

## [1.14.3] - 2026-09-18

### Security

- **The last database function without a fixed `search_path` now has one (#390).** `set_updated_at()`
  — the trigger that stamps `updated_at` on nine tables — ran with a mutable `search_path`, which the
  Supabase security advisor reports. Nothing was exploitable: the function is `security invoker`, so
  it borrows no privilege, and since #384 no API role can execute it at all. The value of closing it
  is future-tense — a mutable `search_path` is what would turn a later edit to that body into a
  hijack surface — and it means every function in `public` and `app_private` now carries the same
  hardening, so a new one that omits it stands out instead of joining a list of exceptions.

## [1.14.2] - 2026-09-18

### Internal

- Dev-dependency bumps: `oxlint` 1.82 → 1.83 and `@testing-library/dom` 10.4.1 → 10.4.2. No
  application code changed. Recorded here after the fact — the automated dependency merge that
  minted this version carried no changelog section of its own.

## [1.14.1] - 2026-09-17

### Security

- **Production's function permissions now match the reviewed baseline (#384).** Seven database
  functions could be executed by the public API roles in production but not on a local stack, so
  the required check that asserts this posture could not see it. Nothing was exploitable — the one
  client-callable function refuses a signed-out caller, and the rest are trigger functions
  PostgreSQL will not call directly — but a future function would have inherited the same grant.
  The migration also stops new functions inheriting it, and retires the last function executable by
  `PUBLIC`.

### Internal

- The expectation moved to `supabase/reviewed-functions.json`, shared by two checks that see
  different databases: the local `RLS` job and `scripts/verify-function-grants.mjs`, which
  `Deploy Migrations` now runs against production after every push. A new function migration must
  revoke from `anon` and `service_role` explicitly, not only from `public`; `AGENTS.md` and the
  testing guide record the rule and the measured reason for it.

## [1.14.0] - 2026-09-17

### Added

- **Undo for board-safe actions (#271).** Completing or reopening a card, deleting a task or a
  single recurring occurrence, dragging, rolling overdue tasks forward, and every bulk change now
  show a toast naming what happened ("Completed “Pay rent”", "Moved 3 tasks to Inbox") with an
  **Undo** button for six seconds.
  - Undo restores exactly the tasks that action changed. Deleted tasks return with their original
    identity, and a recurring series the delete retired comes back before its occurrences.
  - It is last-write-wins: the notice after undoing says your earlier version replaced any change
    made to those tasks on another device since.
  - Any later change on this device, or switching Boards, retires the pending undo, so undo never
    reverts a newer edit or writes into the wrong Board.
  - Series-wide edits and deletes and task-editor saves are not undoable.

### Changed

- Bulk actions announce their result through the undo toast.

### Internal

- `src/data/undo.ts` (`captureUndo`, `planUndo`) records the prior version of only the rows an
  action wrote. `useTasks` guards offers with a write generation and the Board, and stamps the
  drag origin so a cancelled drag's origin is never reused. Known limits, documented in the area
  guides: undoing a Reopen gets a fresh completion time from the lifecycle trigger, and an undone
  delete is re-authored by whoever clicked Undo.

## [1.13.0] - 2026-09-17

### Added

- **Bulk multi-select (#270).** Ctrl-click (⌘-click on a Mac) a card, or turn on **☑ Select** beside
  the search bar, to select several cards. While selecting, a click or Enter toggles a card instead
  of opening it, and dragging is paused. An action bar (a bottom sheet on phones) moves the
  selection to a date or the Inbox, sets its Workflow Status or Note Color, or deletes it after an
  inline confirmation. **Done**, or Escape, leaves selection mode; the command palette offers
  **Select tasks** too.
  - Moving to the Inbox clears Due Time, as a drag does. Moved cards keep their relative order at
    the end of the destination day or column.
  - Deleting recurring Occurrences records them as skipped in one write per Series, so none of them
    reappears. A bounded Series left with nothing to produce is retired, as a single delete already
    retires it.
  - Only cards currently shown can be selected, so a search or filter never lets a hidden card into
    a bulk action. Messages count only the cards a change actually altered, and nothing is announced
    unless the write succeeded.

### Internal

- Pure planners `planBulkUpdate` (`src/data/bulk.ts`) and `planBulkDelete` (`src/data/series.ts`),
  with `useTasks.bulkUpdate` / `bulkDelete` sending one batched request per selection. The area
  guides for recurrence, drag-and-drop, and client state describe the new rules.

## [1.12.16] - 2026-09-17

### Docs

- `docs/agents/testing.md` no longer says `app_private` is unbuilt. The schema has existed since
  account administration added `is_admin()`, and the admin dashboard (v1.12.15) added
  `require_admin_session()` beside it.

## [1.12.15] - 2026-09-16

### Added

- **Admin dashboard at `/admin` (#274).** Administrators get an **Admin** link in Settings that
  opens aggregate statistics (Accounts, recent sign-ins, two-factor adoption, Boards, Tasks,
  completed Tasks, recurring series, and a 30-day UTC series of new Accounts and Tasks), a paged
  account list (email, sign-up and last sign-in dates, two-factor status, role, and owned Board and
  Task counts), and toggles for existing feature flags. **It never shows Task content**: the
  database functions behind it return only counts, dates, and account identity.

### Security

- The new `admin_stats()` and `admin_users(page_limit, page_offset)` functions are the boundary,
  not the route. They refuse unless the caller holds a live admin role on a two-factor (`aal2`)
  session **and** the verified factor existed before that session began, so a stolen password-only
  session cannot enrol its own factor and step itself up. The runbook now requires a verified
  factor before the admin role is granted. Administration still grants no access to any Board.

### Internal

- `tests/rls/admin_dashboard.test.ts` enrols real TOTP factors against the local stack and proves
  every refusal path (`42501`), exact count changes, the returned column set, paging bounds, and
  immediate role revocation. The function-posture baseline records the two RPCs and their private
  helper.

## [1.12.14] - 2026-09-16

### Changed

- `/handoff` and `/lets-go` now work without the Proton Drive desktop client. On a machine with
  only the `proton-drive` CLI (Fedora), `HANDOFFS_DIR` is a local mirror that both skills pull from
  and push to `/my-files/Documents/Handoffs` at the points where the map or a document is read or
  written. `handoff-map.mjs` is unchanged.

## [1.12.13] - 2026-09-15

### Internal

- `/lets-go` agent skill: resumes this repository's active handoff from Proton Drive, verifies it
  against the checkout, and marks it consumed in `handoff_map.json`.
- `/handoff` now alerts on any work not merged to `main`, writes the handoff document to Proton
  Drive instead of the OS temp directory, and records it in `handoff_map.json`. It then runs
  `end-session`. The skill is no longer vendored from `mattpocock/skills`.

## [1.12.12] - 2026-09-15

### Changed

- Promoted the thirteen visual regression canaries into the required `E2E` merge gate after the
  five-PR stability bar was met at #371. Screenshot mismatches now block merging while the
  diagnostic steps still publish PNG-only refresh artifacts
  ([#358](https://github.com/jwh3times/magic-agenda/issues/358)).

## [1.12.11] - 2026-09-15

### Added

- Activated the production Reminder sender on a five-minute Supabase Cron schedule. Its function
  URL and dedicated bearer credential are resolved from Supabase Vault at invocation time and never
  embedded in migration history or Cron metadata
  ([#267](https://github.com/jwh3times/magic-agenda/issues/267)).

## [1.12.10] - 2026-09-15

### Added

- Added the authenticated Reminder sender, shared client/server Due Moment calculation, durable
  per-device delivery outcomes, concurrency-safe claims, bounded retries, and automatic retirement
  of dead push subscriptions. The function and schema deploy dormant so production credentials and
  the scheduler can be activated safely in the following release
  ([#267](https://github.com/jwh3times/magic-agenda/issues/267)).

## [1.12.9] - 2026-09-15

### Added

- Added Settings controls for an Account reminder lead and independent browser/device enrollment,
  including permission-denied, unsupported-browser, unconfigured-deployment, Automatic Timezone,
  and iOS Home Screen guidance. The service worker now displays bounded Reminder payloads and opens
  Magic Agenda when a notification is selected ([#267](https://github.com/jwh3times/magic-agenda/issues/267)).

## [1.12.8] - 2026-09-15

### Added

- Added the owner-scoped push-subscription store, server-only Reminder delivery ledger, and the
  disabled-by-default Account reminder preference. Enabling a lead now requires a concrete IANA
  Timezone, preparing the database safely before the reminder client and sender deploy
  ([#267](https://github.com/jwh3times/magic-agenda/issues/267)).

## [1.12.7] - 2026-09-15

### Fixed

- Cleared legacy Due Times from Inbox Tasks and added a validated database constraint so imports,
  older callers, and direct Data API writes cannot recreate an Inbox Task with a Due Time
  ([#369](https://github.com/jwh3times/magic-agenda/issues/369)).

## [1.12.6] - 2026-09-15

### Changed

- Made Overdue follow each Account's exact Due Moments, including Due Time, local-midnight, and
  daylight-saving boundaries, with live refresh when the next boundary passes. Sending a Task to
  Inbox now clears its Due Time in the editor and drag-and-drop, imports reject the invalid pair,
  and persistence plus offline-snapshot reads normalize older data
  ([#369](https://github.com/jwh3times/magic-agenda/issues/369)).

## [1.12.5] - 2026-09-14

### Changed

- Defined Magic Agenda's date commitment model: Scheduled Day remains the single calendar placement
  and deadline day, Due Time refines its deadline, Overdue and Reminders use each Account's
  Timezone, and Inbox Tasks have neither a Due Moment nor a Reminder
  ([#166](https://github.com/jwh3times/magic-agenda/issues/166)).

## [1.12.4] - 2026-09-14

### Security

- Password sign-in, email signup, and password-reset requests now require a Cloudflare Turnstile challenge, with
  single-use tokens verified by Supabase Auth server-side. The widget clears expired or attempted
  tokens, the deployed Content Security Policy admits only Cloudflare's challenge host, and CI plus
  deployment configuration keep the public site key separate from the secret verification key
  ([#294](https://github.com/jwh3times/magic-agenda/issues/294)).
- Browser CI now keeps authenticated fixtures in an ephemeral local Supabase stack while retaining
  deployed-preview probes for Cloudflare Pages headers, CSP, and service-worker behavior.

## [1.12.3] - 2026-09-14

### Security

- Emailed password-reset and signup-confirmation tokens are now captured in memory and removed from
  the address bar before the app's first render. This keeps a future Cloudflare Web Analytics beacon
  from reading the live token URL, also cleans the URL while authentication is loading or an existing
  session refuses redemption, and prevents the captured token from replaying during later in-app
  navigation ([#295](https://github.com/jwh3times/magic-agenda/issues/295)). A real-browser check
  injects a same-origin probe where Cloudflare would add its beacon and verifies that it sees the
  scrubbed URL.

## [1.12.2] - 2026-09-14

### Changed

- Routine dependency updates: React and React DOM 19.3, Vite 8.3, and matching Node/React type
  packages ([#357](https://github.com/jwh3times/magic-agenda/pull/357)).

## [1.12.1] - 2026-09-13

### Internal

- The two landing-page visual regression canaries now pin the browser clock, like every other
  canary. The landing preview dates its cards from today, and so does the footer year, so these
  screenshots matched only until the week moved past their baselines and then reported a false
  change on every PR ([#365](https://github.com/jwh3times/magic-agenda/issues/365)). Their
  baselines are regenerated at the pinned date, and `docs/agents/testing.md` records the rule.

## [1.12.0] - 2026-09-13

### Added

- **A command palette with quick-add.** Press Ctrl+K (⌘K on a Mac) and type something like
  "groceries tomorrow": the task is added straight onto tomorrow and a message says where it went.
  The palette also switches views and themes, jumps to today, starts a new task, opens search, and
  lists the shortcuts. Quick-add understands today, tomorrow, weekday names, "Mar 4" or "4 March",
  and numeric dates, which follow your browser's date format (so "3/4" is March 4 in the US and 3
  April in the UK). It only reads a date at the end of what you type, and never guesses: if it can't
  read the date, the whole text becomes the title and the task goes to the Inbox.
- **Keyboard shortcuts on the board.** `n` starts a new task, `t` goes to today, `1`–`4` switch
  between Calendar, Week, Agenda and Board, `/` jumps to search, and `?` lists every shortcut. They
  never fire while you're typing in a field or have a task open.
- **Settings → Keyboard shortcuts** turns the single-letter shortcuts off for your account on every
  device — useful if they clash with a screen reader or voice control. Ctrl+K keeps working either
  way.

## [1.11.8] - 2026-09-13

### Internal

- **The database now has a place to store whether single-letter keyboard shortcuts are on** (#269).
  The next release adds keyboard shortcuts and a command palette, along with a setting to turn the
  single-letter shortcuts off — which matters for people using a screen reader or voice control,
  where those keys can clash. That setting is stored with the account so it follows you to every
  device. This release only adds the storage, switched on for every account, because the app has to
  be able to save the setting before it can offer the switch; nothing visible changes yet.

## [1.11.7] - 2026-09-13

### Internal

- **Screenshot tests now check that the selected card's outline is actually visible** (#359). The
  outline a keyboard user sees when tabbing between cards could not be tested automatically before,
  because the tool behind the regular test suite cannot tell when a card was reached by keyboard. Three new
  screenshot tests — one per theme — press Tab until a card is selected, confirm the outline is drawn
  and that nothing on the page hides any part of it but the bottom edge, and compare the result with
  a saved image. Checking only that the outline was set up correctly would not have been enough:
  that alone passed in every theme while the outline was completely hidden, which is how the fix in
  1.11.6 was found.

## [1.11.6] - 2026-09-13

### Fixed

- **Keyboard users can now see which card is selected in the calendar** (#361). Pressing Tab moves
  between cards and is meant to outline the selected one, but in the calendar — the default view —
  that outline was drawn just outside the card, where the day cell cut it off completely, in all
  three themes. It is now drawn just inside the card's edge, where it stays visible. A selected card
  also straightens out of its tilt while it is selected, because a tilted card's corners stick out
  of the day cell and would still hide part of the outline. Clicking a card with the mouse changes
  nothing.

## [1.11.5] - 2026-09-13

### Internal

- **Screenshot tests now watch the look of all three themes** (#280). Ten screenshots — the landing
  page on desktop and phone, the calendar in Cork, Neon and Aurora, the week and board views, the
  task editor, the settings page, and the calendar on a phone — are compared on every pull request
  against saved reference images. The themes are drawn entirely in code rather than a stylesheet,
  so these are the only automatic check that a colour or styling change has not broken one of them.
  A difference is flagged on the pull request with the new images attached, but does not block a
  merge yet.
- **The test board is now identical on every run.** Each note's tilt is worked out from its internal
  id, and the test setup used to create fresh ids each time, so notes tilted differently from run to
  run and two could swap places. The setup now uses fixed ids — which also means a screenshot can
  catch a change as small as one note, rather than overlooking it.
- The test tooling version is now pinned and kept out of automatic updates, because upgrading it
  changes how pages render and would invalidate every saved reference image at once.

## [1.11.4] - 2026-09-13

### Docs

- **The record of which task settings belong to a repeating series versus a single occurrence
  can no longer fall behind the app** (#347). That decision record listed its settings one by one,
  and had already missed two rounds of additions — the weekday and repeat-count options, and the
  completion and archive fields. It now describes what each group covers (a series owns its
  schedule, including which days it repeats on and how it ends; an occurrence owns what's been done
  to it, including completion and archive) and points to the code's own complete list, which refuses
  to build if a new setting isn't assigned to a group. The decision itself is unchanged. A related
  note no longer assumes every repeating task ends on a date, since one can also end after a set
  number of times.

## [1.11.3] - 2026-09-13

### Internal

- **A repeating task's weekday and count settings can no longer leak onto one of its occurrences**
  (#345). The code that decides whether a task is a plain task, a repeating series, or one
  occurrence of a series now clears those two settings whenever it produces an occurrence. Nothing
  reaches that point with them set today, but a future path that did would have produced a save the
  database refuses. The repeat interval and a series' excluded dates are deliberately left as they
  are, because occurrences already saved may legitimately carry them, and clearing them would
  quietly rewrite those tasks the next time they were saved. No behavior changed.

## [1.11.2] - 2026-09-12

### Docs

- **The lint policy no longer points at an Oxlint version the repository has moved past** (#349).
  `docs/agents/testing.md` said to revisit two React rules, `react/config` and `react/gating`, "on
  the next Oxlint upgrade" — and that upgrade had already happened, to 1.82, without anyone
  noticing. Checking 1.82 shows it still does not provide either rule, so there is nothing to turn
  on. The note now says so, and ties the reminder to the rules actually appearing rather than to
  any upgrade, since a version-based reminder comes due on every automated dependency bump whether
  or not anything changed. It also names the one-line check that answers the question.

## [1.11.1] - 2026-09-12

### Internal

- **Tests now pin how Archive interacts with repeating tasks, sync, and offline use** (#351). In
  1.11.0 these held only because of where archived tasks are hidden — at the board's views, while
  the data layer keeps them — and nothing would have caught a change that moved that filter.
  Archived occurrences are now checked never to be recreated, never to add an excluded date, and
  still to count when a repeating task is shortened, so ending a series cannot delete one along
  with it. Archived tasks are also checked to survive loading, a change arriving from another
  device, and the offline copy of the board. Filtering archived tasks out of the data layer now
  fails these tests. No behavior changed.

## [1.11.0] - 2026-09-12

### Added

- **Completed tasks can be archived.** Archiving clears a finished task off every board view — calendar,
  week, agenda, and kanban — and out of search, without deleting it. Only a completed task can be
  archived. Unarchiving puts it back on the board still completed, with its completion date
  unchanged. Archiving never touches a repeating task's future occurrences and never counts as
  deleting the occurrence, so an archived one is not recreated.
- **Settings → History lists what's been done on the selected board**, grouped by the week each task
  was completed, newest first, with each task marked Completed or Archived. From there an Owner or
  Editor can Archive, Unarchive, or Reopen; a Viewer sees the list read-only. Reopening an archived
  task also unarchives it and returns it to the status it had before it was completed.
- **A completion streak and eight weeks of throughput.** The streak counts consecutive days with at
  least one completion, and doesn't reset just because nothing is finished yet today — it only
  breaks after a whole day with nothing completed. Throughput shows how many tasks were completed
  in each of the last eight weeks, including quiet ones. Each occurrence of a repeating task counts
  on its own, checklist steps never count, and archived tasks still count.
- History is current state rather than a log: reopening or deleting a task removes it from History
  and from the numbers, and completing it again counts it only in the week of the new completion.
  Days and weeks follow your own timezone and week start, so two members of a shared board can see
  the same completion in different weeks.

## [1.10.1] - 2026-09-12

### Docs

- **`AGENTS.md` was 2,013 lines and is now 272.** It had grown into the whole architecture manual,
  so every session paid for every subsystem, and the rules that apply to every change sat among the
  ones that apply to a single file. The detail moved into fourteen area guides under
  `docs/agents/` — auth, boards and membership, labels and the file format, client state and
  realtime sync, recurrence, completion, drag-and-drop, UI, PWA and offline read, testing and lint
  policy, Supabase config, agent tooling, backups, and the release rules. Each guide is now the
  canonical account of its area rather than a summary of one.
- **What stayed in `AGENTS.md` is what bears on every change**: the commands, the release and
  required-check rules in brief, the RLS-is-the-only-authorization-boundary summary, the private
  companion's rules, the app/DB boundary conventions, the schema-change rules, and a pointer list
  naming which guide covers what.
- **Nothing was deleted.** Every sentence is either still in `AGENTS.md` or in the guide that now
  owns it. The only rewrites are headings promoted one level, relative links repointed from their
  new directory, and the handful of "see below" references that now name the file they mean.
- The repository-specific issue-tracker notes — the board's fields, the two gaps in its automation,
  and the state-in-GitHub / reasoning-in-files rule — moved into `docs/agents/issue-tracker.md`
  beside the tracker conventions they qualify.
- `CONTRIBUTING.md`, `SECURITY.md`, `docs/README.md`, and the `docs-updater` and `code-reviewer`
  subagents were updated to match, so every cross-link still resolves and the agent that maintains these documents
  knows an area's detail belongs in its guide rather than back in `AGENTS.md`.

Documentation only — no code, schema, or behaviour changes.

## [1.10.0] - 2026-09-12

### Added

- **A weekly repeat can pick its days.** "Every week on Monday, Wednesday and Friday" is now one
  task instead of three, and it works with an interval too — every other week on Tuesday and
  Thursday. The task's own start day is always one of them and its button is shown switched on and
  locked, because the first occurrence of a repeating task _is_ the task you created: a repeat that
  skipped its own start day would leave that date permanently empty.
- **A repeat can end after a number of times instead of on a date.** "Repeat 10 times" no longer
  needs you to work out which date that lands on. The editor offers Never, On a date, or After a
  count as a single choice, so the two ways of ending can't quietly disagree.
- Deleting one occurrence of a counted repeat leaves the rest alone rather than pushing the end
  out — ask for ten and delete one, and nine remain. Shortening a counted repeat converts it to an
  end date, so what you see afterwards is the end the trim actually created.

### Changed

- **Exported files are now version 4, and older files still import.** A file written before this
  release imports exactly as it did, with both new settings taking the meaning they always had: no
  chosen weekdays means "the day it starts on", and no count means "does not end after a number of
  times". The version went up rather than quietly adding fields to version 3 — a file from this
  release opened by an older copy of the app is refused outright instead of imported with its
  weekdays silently dropped, which would have produced a task that looked right and repeated wrongly.
- An import now refuses a file whose repeat settings the database would reject, before writing
  anything, rather than failing part-way through with some tasks already saved.
- The offline copy of a board is rebuilt on the next load after updating. Repeating tasks gained
  two fields that an older cached copy cannot supply, so the stale copy is discarded rather than
  loaded with them missing.

## [1.9.6] - 2026-09-11

### Internal

- **Two Recurrence Rule columns land a release ahead of the feature that uses them.** Repeating
  tasks can currently say daily, weekly, or monthly, with an interval and an optional end date.
  Specific weekdays (Mon/Wed/Fri) and "end after N repeats" need somewhere to live first, so the
  database gains a weekday set and a repeat count, plus the constraints that keep both honest.
  Nothing in the app reads or writes them yet and nothing visible changes.
- **The split is not tidiness — it is the only order that works.** Database migrations and the site
  build are deployed by two workflows that race on every merge, so a version of the app that named
  a column the database did not yet have would be refused on every save for however long the race
  took to settle. The columns go first, with defaults chosen so the version running today keeps
  writing valid rows across the whole window.
- The constraints refuse the shapes a careless write would produce: a weekday set on a task that
  does not repeat weekly, a repeat count on one that does not repeat at all, a count larger than
  the number of occurrences the app will ever generate for it.

## [1.9.5] - 2026-09-11

### Docs

- **Two canonical agent documents gave opposite instructions and now agree.** One forbade anything
  from the maintainer's private companion repository — content, remote URL, commit hash — from
  reaching this repository, an issue, a pull request, a log, or a chat transcript. The other, the
  session-closing skill, required an agent to display the staged private diff in full and report
  the commit hash afterwards. Which rule an agent followed depended on which document it weighed
  more heavily, which is the definition of an instruction that gets followed inconsistently.
- The companion's own operating policy is authoritative and already settled this, so the public
  documents were the ones out of step. Both now say the same thing: the staged diff is **inspected**
  rather than printed, and the commit hash reported after a push is a deliberate, named exception
  because it is what lets the maintainer confirm the push landed.
- The approval gate is unchanged in substance. The maintainer still cannot approve a push they have
  not seen — they now read the diff locally rather than in a transcript.

## [1.9.4] - 2026-09-11

### Docs

- **There is now a procedure behind "contact support".** Two-factor shipped in 1.9.0 against a
  provider that issues no backup codes, so a user who loses their authenticator cannot recover
  alone and both the sign-in gate and the settings page tell them to ask for help. Nothing
  documented what happens next, which left the person answering that request working it out under
  time pressure with someone already locked out of their account. The new runbook was rehearsed end
  to end rather than reasoned about.
- Two of its findings would not have been guessed. Removing the factor must go through the auth
  provider's admin API rather than deleting the row directly — both work, but the direct delete
  strands a record the admin path cleans up. And removing it does **not** release a user who is
  already sitting on the code prompt: their session keeps its own copy of the answer until they
  sign out or it refreshes, so telling them to sign in again is part of the fix rather than an
  afterthought.
- The runbook is explicit about the one step it could not establish by rehearsal — how to confirm
  the requester really is the account holder, which is a policy judgement rather than a measurable
  fact, and is the step most likely to be skipped in a hurry.

## [1.9.3] - 2026-09-11

### Internal

- **A Supabase CLI update is no longer born failing.** CI installs the CLI in five workflows, and
  each one used to repeat the version as a literal copied from `package.json`. The test that keeps
  those in step then failed every automated CLI bump on arrival, and stayed failing until someone
  edited five files by hand — which the bot that opened the update cannot do, so a dependency
  update nobody had time to nurse could sit indefinitely. Each workflow now reads the version out
  of `package.json` when it runs.
- The test that guarded the old duplication now asserts the wiring instead, checking that the step
  producing the version exists as well as the input consuming it: an expression naming a step that
  does not exist resolves to an empty string, which the install action would quietly read as
  "latest". Its check that the pinned dependency is an exact version rather than a range became
  load-bearing in the process, because that value is now passed through verbatim.
- Pinned action references are untouched and remain full commit SHAs; only the version input
  changed.

## [1.9.2] - 2026-09-11

### Internal

- Dependency updates: `@supabase/supabase-js` 2.116.0, `@types/node` 26.5.0, `oxlint` 1.82.0, and
  the Supabase CLI 2.117.0. The CLI bump also required the five `supabase/setup-cli` version inputs
  in the workflows to be realigned by hand — the toil that [1.9.3] removes.

## [1.9.1] - 2026-09-11

### Fixed

- **Keyboard users can open a task.** Pressing Enter on a focused card now opens the editor, which
  is what clicking it has always done. Before this the editor was unreachable without a pointer:
  the drag sensor claimed both Space and Enter, so a card's only tab stop had no key left for its
  own action, and someone working from the keyboard could reorder the whole board without ever
  opening a single task.
- Enter aimed at a card's pin or completion button now does only that button's job. Those controls
  sit inside the focusable card, so one keystroke would otherwise have fired two actions — the
  button's, and the editor on top of it.

### Changed

- **Keyboard drag starts on Space only; Enter no longer picks a card up.** Space was always the
  documented key — the instructions read out to screen-reader users have only ever said "press the
  space bar" — so what went away is an alias nobody was told about, and the app now behaves the way
  it describes itself. Enter still _drops_ a card that is already in flight, where there is no
  editor to open and nothing to collide with.
- Screen-reader instructions for the board now describe opening a task as well as moving one. The
  previous text covered only dragging, which left the editor undiscoverable to anyone relying on it.
- A focused card draws a focus ring in each theme's own colour, and only for keyboard focus — a
  mouse click does not light it.

### Internal

- The focus ring is a new per-theme token rather than a reuse of the accent colour: it sits on a
  card, so the note papers are the only backgrounds it has to stay visible against, and the glass
  accent on a dark card is the one pairing that disappears. Accessibility tooling does not evaluate
  focus indicators, so a new theme's value is a deliberate choice rather than a number a check
  provides.
- Tests polyfill `scrollIntoView`, which jsdom does not implement and the keyboard drag sensor
  calls as soon as a drag begins.

## [1.9.0] - 2026-09-11

### Added

- Two-factor authentication. A new **Two-factor authentication** section on Settings enrolls an
  authenticator app: scan the QR code or type the key in by hand, confirm with a six-digit code,
  and every later sign-in asks for one. Enrolled apps are listed and can be removed behind a
  confirmation. Production has permitted TOTP enrollment since the `[auth.mfa.totp]` block was
  written and nothing in the app could reach it, so this closes a live gap rather than adding a
  capability — no configuration change was needed.
- A step-up prompt at sign-in for accounts with an authenticator enrolled. It renders in place of
  the board rather than at a URL of its own, so there is no address that steps around it, and it
  offers Sign out — with no backup codes to fall back on, that is the only way off the screen the
  app can offer. When more than one app is enrolled they are named, because a code is only valid
  for the app that generated it.

### Security

- The step-up gate covers the board as well as Settings. The board is served at `/`, which does
  not pass through `ProtectedRoute`, so gating only there would have guarded the settings page
  while leaving every task one password away — protection in appearance only.
- An assurance-level read that fails leaves the session ungated rather than blocking it. Two-factor
  is not the authorization boundary here — the database's row-level policies key on the account id
  and grant identical rows either way — while Supabase issues no backup codes, so a user held
  behind a prompt they cannot see would have no route back into their own account.
- Abandoning an enrollment removes the factor it created. Starting enrollment writes a real,
  unverified factor immediately; it grants nothing, but it occupies one of the account's ten slots,
  so cancelling without removing it would eventually refuse every further enrollment with nothing
  on screen explaining why. Unfinished factors are listed for the same reason — one left behind by
  a closed tab has to be visible to be removable.

### Internal

- `src/auth/mfa.ts` holds the app's own two-factor vocabulary and every decision taken over it as
  pure functions, so the step-up rule, factor naming and QR encoding are testable without a GoTrue
  client, a JWT or a network.
- The auth seam gains five methods, keeping `supabase.auth.mfa.*` out of the pages; both of its
  invariants hold for all five, including a fourth failure vocabulary entry set for wrong codes,
  expired challenges, the factor limit and name conflicts.
- Verification issues and spends its challenge in a single call, so no component holds a challenge
  id racing its own expiry.

## [1.8.68] - 2026-09-10

### Internal

- Drop `DirectorySnapshot.selectedBoardId`, which was written on every directory save and read
  nowhere. The open Board has always been remembered per-device in `ma-selected-board` and resolved
  by `resolveSelection`, so the selection was stored twice and only one copy was ever consulted.
  Inert, but it sat inside a versioned envelope beside `boards`, which _is_ read, with nothing to
  tell a later reader the two apart.
- Bump the shared snapshot version to 8. A version 7 envelope would hydrate perfectly well without
  the removed field, so this buys nothing at runtime; the constant is shared by all three envelopes
  and a shape change that skips it leaves the version no longer describing the shape. Cached board,
  Label and settings snapshots are dropped once, and the next successful load rewrites them.

### Docs

- Correct two claims the directory snapshot's own docstring made about itself, not one. It does not
  record which Board was open, and it never supplied the purge's list of ids to compare against —
  `purgeableBoardIds` takes those from `cachedBoardIds()`'s key-prefix scan. `AGENTS.md` repeated
  the first of the two.

## [1.8.67] - 2026-09-10

### Internal

- Pin the default privileges future objects in `public` inherit, so the one part of the
  authorization boundary no migration can reach is at least watched. A second test asserts that
  altering `supabase_admin`'s defaults still fails with `42501`, which is what will announce the
  day #283 becomes closable.

### Docs

- Correct the claim that CI builds a database whose default privileges are already restrictive. It
  does not: a fresh stack carries the same permissive defaults, so
  `20260729190000_revoke_permissive_default_privileges.sql` is load-bearing there too. Also record
  two residuals wider than #283's summary — platform-created functions in `public` are
  `EXECUTE`-able by `anon`, and `postgres`-created sequences grant `UPDATE`, which is enough for
  `nextval()`.

## [1.8.66] - 2026-09-09

### Security

- Turn off the Supabase S3 protocol, which nothing uses and which was reachable only with access
  keys that were never created. This is the one change here that reaches production, confirmed
  against the CLI's own pending diff rather than assumed (#300).

### Docs

- Record two things `supabase config push` does that are easy to get backwards: `[storage] enabled
= false` does not disable Storage on the hosted project — it stops the CLI managing Storage at
  all, so the section is skipped and its remote settings go unchecked — and `[storage.vector]` is
  not part of the remote storage config for this project, so setting it is local consistency only.

## [1.8.65] - 2026-09-09

### Security

- Start the local RLS stack with the same dummy secrets CI uses. `config.toml` wires
  `RESEND_API_KEY` to `smtp.resend.com`, so a maintainer whose shell held the real key was
  starting a local GoTrue that could send real email from a test stack (#296).

### Internal

- Keep the local and CI stacks in step with a test that parses the workflow and compares them,
  rather than a note asking someone to remember.

## [1.8.64] - 2026-09-09

### Removed

- Remove the unused `hello` Edge Function. It was a JWT-verified endpoint that echoed the caller's
  email and had no consumer anywhere in the app (#292).

### Docs

- Correct the `delete-account` docstring: an account's content now goes with it through
  `handle_account_deletion` and the Board cascade, not the `tasks.user_id` foreign key it named,
  which stopped being the mechanism at the authorization cutover.
- Record that `supabase functions deploy` never prunes, so retiring an Edge Function takes a
  deletion against the project as well as the merge.

## [1.8.63] - 2026-09-09

### Docs

- Correct the restore runbook's `handle_new_user` citations, which pointed at the `init.sql`
  version of the function rather than the current one, and name the five Labels the signup trigger
  seeds onto the phantom Board a non-replica-mode load would create (#306).

## [1.8.62] - 2026-09-09

### Security

- Clear the remembered Board on sign-out. A Board id grants nothing on its own, but sweeping every
  key on sign-out is the justification for keeping anything at rest at all, and this one was the
  exception (#298).

## [1.8.61] - 2026-09-09

### Changed

- The database, not the client, now owns Completion and Archive. Completing a Task remembers the
  status it left, stamps the Completion, and preserves that instant through ordinary edits;
  Reopening clears Completion and Archive; and Archive records only its first transition. A client
  from before v1.8.58 that knows only the Workflow Status can no longer leave a Task in a
  contradictory state (#241).
- Importing a Completed Task from a v1 or v2 backup now dates its Completion to the import. Those
  formats never recorded an instant, and a Completed Task must have one.

### Fixed

- Backfill Tasks left without Completion history by the compatibility window: an already-Completed
  Task takes its last-updated time as the closest surviving record, and an active Task loses any
  stray Completion or Archive value. A backfilled Task reopens to To Do, its earlier status being
  unrecoverable.

### Internal

- Enforce the lifecycle with named constraints as well as the trigger, so a restore -- which loads
  with triggers disabled -- still cannot introduce a contradictory row.
- Assert the two `tasks` triggers survive the nightly dump; a backup missing them verifies clean
  and restores into a database that silently stops normalizing writes and stamping attribution.

## [1.8.60] - 2026-09-09

### Internal

- Add Account administration and feature-flag foundations: SQL-only admin assignment,
  authenticated flag reads, and live-role authorization for flag writes without granting access
  to other Accounts' Board content (#273).
- Add session-scoped `useRole()` and `useFlags()` hooks that clear access hints on sign-out,
  account changes, offline transitions, and failed reads. No feature is enabled by this change.
- Cover role isolation, immediate revocation, private helper access, and hook lifecycle behavior;
  document role seeding and flag consumption in an administration runbook.

## [1.8.59] - 2026-09-09

### Security

- Require TLS for production database and pooler connections, and document a verified TLS
  connection check for restores (#301).
- Force text output in the Supabase config preview so the CLI reads declined prompts instead of
  accepting defaults in machine-readable mode.

## [1.8.58] - 2026-09-08

### Internal

- Upgrade Playwright from 1.62.1 to 1.63.0 (#321).

## [1.8.57] - 2026-09-07

### Internal

- Upgrade Vitest to 5 and register jest-dom matchers explicitly with matching Vitest declarations,
  preserving typed synchronous and asynchronous DOM assertions without Jest global types (#318).

## [1.8.56] - 2026-09-07

### Internal

- Update Supabase JS, Testing Library user-event, Node and React DOM types, and Oxlint through
  the grouped minor and patch dependency update (#319).

## [1.8.55] - 2026-09-07

### Docs

- Require agent-completed work with remaining human actions to create or update a labeled private
  follow-up issue, verify private board placement, and publish cross-linked step-by-step wiki
  instructions. Apply the shared workflow through docs-updater, end-session, ship, wizard, and
  general agent guidance, including explicit reporting when publication is blocked.

## [1.8.54] - 2026-09-06

### Docs

- Prepare canonical-host redirect configuration, an operator runbook, and a read-only live checker
  for production aliases and preview isolation (#299). Activation requires separate Cloudflare
  account permissions; this release does not enable the redirects.

## [1.8.53] - 2026-09-06

### Security

- Bound Task titles to 500 characters, descriptions to 20,000 characters, checklists to 200 items
  and 64 KiB of JSON text, and recurrence intervals to 1–366. Enforce these limits in the database
  and explain invalid drafts in the editor, with Unicode-aware input limits and repair paths for
  older cached content (#290).

## [1.8.52] - 2026-09-06

### Security

- Stamp Task authorship, last-editor attribution, and revision in the database, and restrict
  authenticated client writes to content fields. Editors can no longer forge attribution or
  timestamps; ordinary saves and upserts remain compatible, and account deletion still clears
  attribution without deleting another Owner’s Board content (#291).

## [1.8.51] - 2026-09-06

### Docs

- Consolidate the nine required CI checks in AGENTS.md and link the contribution, security, and
  project guides to that list. Correct CONTRIBUTING’s RLS requirement, authored skill paths, and
  agent-configuration link so contributors edit the source trees and run the right checks (#305).

## [1.8.50] - 2026-09-06

### Security

- Pin workflow actions to full commit SHAs and production/config-preview Supabase CLI installs
  to the same exact version used locally and in RLS tests. Add regression checks for moving action
  references and CLI-version drift so upstream changes reach production through reviewed PRs (#293).

## [1.8.49] - 2026-09-06

### Docs

- Update the Privacy Policy to disclose analytics, authentication email delivery, external fonts,
  offline browser snapshots, and encrypted backup storage. Explain in-app account deletion and
  the 90-day backup retention period, and align Labels and Board access terminology (#303).

## [1.8.48] - 2026-09-06

### Internal

- Update the code-reviewer instructions to enforce Board Membership authorization, restricted
  grants, privileged-function hardening, and the current completion and recurrence identities.
  Regenerate the Codex reviewer from the authored prompt so both agents apply the same rules
  (#304).

## [1.8.47] - 2026-09-06

### Docs

- Correct the security policy to describe Board Membership authorization, self-scoped account data,
  and restricted client writes. Link the live branch ruleset and document privileged account
  deletion, encrypted backups, production-connected previews, and public accepted-risk rationale
  for vulnerability reporters (#302).

## [1.8.46] - 2026-09-06

### Security

- Exclude sessions, refresh tokens, MFA challenges/claims, one-time tokens, and PKCE flow state
  from nightly database backups while preserving accounts, OAuth links, and enrolled MFA factors.
  Backup verification refuses excluded tables and missing account links before upload (#289).
- Document fresh sign-in after restoring a new backup, and retain the handling guidance for
  older encrypted bundles that still contain session state.

## [1.8.45] - 2026-09-06

### Security

- Send Strict-Transport-Security on Pages responses for one year, including subdomains, so browsers
  retain HTTPS after a secure visit. Include the preload directive without submitting the domain
  to browser preload lists (#288).

## [1.8.44] - 2026-09-05

### Fixed

- Load and export all Tasks on Boards exceeding the API's 1,000-row response cap. Both paths now
  share ordered pagination with completeness checks and discard partial results on failure.
- Block Recurring Series plans after a failed or incomplete reload, protecting Occurrences that
  could otherwise be deleted by a cascade based on an incomplete Board (#287).

## [1.8.43] - 2026-09-04

### Internal

- Recorded what the project board's automation does and does not do, after enabling auto-add for
  the public repository. A new public issue is added and gets a status automatically, but no
  workflow sets Phase, Priority, or Size, and a private-repository issue is never auto-added —
  auto-add is per-repository and the plan allows one workflow. Both gaps fail silently, so the
  session-closeout skill now names them as explicit steps.

## [1.8.42] - 2026-09-04

### Changed

- Planned work is now tracked entirely as GitHub issues rather than as a checklist in
  `ROADMAP.md`. Every unbuilt item is an open issue carrying its own implementation sketch, with
  phase, priority, and size as project-board fields and ordering expressed as native blocked-by
  dependency edges. `ROADMAP.md` is now a pointer explaining that arrangement.

### Internal

- Recorded the rule that produced the change in `AGENTS.md`: state belongs in GitHub, which has a
  closed state and a dependency graph, while durable reasoning stays in files. The previous
  arrangement kept a second copy of issue state in Markdown, and the copy drifted — an item stayed
  marked in progress after both of its sub-items had shipped, and the build-order table needed a
  hand edit on every merge.
- Documented `docs/research/` in the `docs/` index, which previously classified every directory
  except that one as living or historical.
- Retargeted the agent instructions that maintained the old arrangement, so the next session does
  not rebuild it. The `end-session` skill told sessions to keep a shipped-list and a next-work
  ordering in the private index — the two sections this change removes — and now says not to, with
  the reason. It also adds newly filed issues to the project board, since an issue that is filed
  but not on the board is the same drift one surface over. The `docs-updater` subagent and `ship`
  skill no longer treat `ROADMAP.md` as a backlog to prune.

## [1.8.41] - 2026-09-03

### Changed

- Complete now remembers whether a Task was To Do or In Progress, and quick Reopen restores that
  active Workflow Status while clearing Completion and Archive state. Explicit editor and Board
  moves remain authoritative, ordinary edits preserve Completed At, and Checklist Steps stay
  independent from Task Completion (#240).
- Board exports now use v3 to preserve current Completion and Archive lifecycle state. Existing v1
  and v2 files remain importable without inventing historical completion timestamps (#240).

### Internal

- Made Workflow Status the sole app-domain source of Task Completion, with frozen database and
  pre-v3 file tokens translated at their boundaries, versioned offline snapshots, and authoritative
  post-write row reconciliation ahead of server lifecycle enforcement (#240).

## [1.8.40] - 2026-09-03

### Internal

- Added nullable `completed_at`, `reopen_status`, and `archived_at` Task storage as the deploy-safe
  persistence foundation for Completion and Archive, while preserving every existing client payload
  and Board Membership permission (#239).

## [1.8.39] - 2026-09-02

### Internal

- Tests can now replace and restore the shared `localStorage` polyfill when exercising quota and
  storage-hostile-browser paths, instead of failing with an irreversible-property error (#252).

## [1.8.38] - 2026-09-02

### Fixed

- Saved Boards remain readable and read-only after any Board Directory, Task, or Label refresh
  failure, while the banner now distinguishes connectivity, authentication, and other request
  failures instead of describing every failure as offline. Authentication and server error details
  remain visible for recovery and diagnosis (#250).
- The saved-Board banner now follows the active theme and includes the saved date when a snapshot
  is from an earlier day in the Account's configured timezone, avoiding a misleading time-only
  freshness claim (#251).

## [1.8.37] - 2026-09-02

### Internal

- Dependabot: bumped Browserslist 4.28.4 → 4.28.8 and refreshed its transitive browser-data
  packages (#261).

## [1.8.36] - 2026-09-02

### Internal

- Dependabot: bumped `fast-uri` 3.1.5 → 3.1.7 (#262).

## [1.8.35] - 2026-09-02

### Added

- Added `npm run sync:main` to return the public checkout and installed private companion to
  `main` and fast-forward both from `origin/main`, while refusing dirty or divergent repositories
  and keeping private repository metadata out of its output.

## [1.8.34] - 2026-09-02

### Fixed

- Offline Board snapshots now refresh when a hidden Recurring Series definition changes without
  changing a visible Task, so an offline boot no longer restores stale Series content or recurrence
  rules after a template-only local or realtime update (#249).

## [1.8.33] - 2026-09-02

### Docs

- Added a source-linked evaluation of the public repository, issue backlog, and next-work order.
  It records portability as complete, prioritizes the offline correctness issues, and identifies
  the dependency order for the Completion/Archive work and the human modeling gate before
  reminders.

## [1.8.32] - 2026-09-01

### Internal

- Dependabot: bumped React Router 8.3.0 → 8.3.1, Testing Library React 16.3.2 → 16.3.3,
  Node types 26.3.0 → 26.4.0, Vite's React plugin 6.1.0 → 6.1.1, and the pinned Supabase CLI
  2.115.0 → 2.116.0 (#256).

## [1.8.31] - 2026-09-01

### Security

- Supabase's automatic Data API grants are now disabled explicitly, so a CLI default change cannot
  expose newly created tables, sequences, or functions. The function-security baseline also pins
  every non-owner `EXECUTE` grantee, catching inherited grants that an explicit-ACL boolean could
  not distinguish.

## [1.8.30] - 2026-08-30

### Fixed

- E2E setup now distinguishes successful sign-in from a slow cold Board load, allows the Board a
  60-second readiness window, and captures an encrypted-upload-eligible trace and screenshot when
  either phase fails. Intermittent setup timeouts no longer fail without diagnostic artifacts.

### Security

- The database-restore runbook now requires deleting the decrypted backup archive and every
  extracted SQL file after use, and the E2E failure-trace decryption hint carries the same cleanup
  warning. Credential-bearing plaintext no longer gets left behind by the documented procedures.

## [1.8.29] - 2026-08-28

### Internal

- Dependabot: bumped `@supabase/supabase-js` 2.112.3 → 2.112.4, `@types/node` 26.2.0 → 26.3.0,
  and Oxlint 1.79.0 → 1.80.0 (#248).

## [1.8.28] - 2026-08-27

### Docs

- **Maintainer records now travel between machines.** The git-ignored `private/` directory —
  security reviews, accepted risks, recovery metadata — is a separately versioned private
  companion repository rather than a single local copy, and 1Password is the credential
  authority: the maintainer runs the app with `op run` against reference-only templates instead
  of a plaintext `.env.local`. `AGENTS.md` and `.gitignore` describe the arrangement, and the new
  `docs/runbooks/maintainer-workstation-recovery.md` is the public half of bringing a fresh
  computer back to a working checkout. Nothing here changes application behaviour, and
  contributors without the companion keep using `.env.example`.

### Internal

- **`npm run bootstrap:private`** (`scripts/bootstrap-private.mjs`) installs the private
  companion into `private/`: it resolves the clone URL through the 1Password CLI, refuses a URL
  carrying an embedded credential, requires GitHub to report the repository `PRIVATE` before
  cloning, never overwrites a non-empty directory that is not a Git worktree, and — run again
  later — fast-forwards or reports the ahead/behind state. Its URL validation is unit-tested.
- **The `end-session` skill treats `private/` as a repository.** It detects `private/.git` rather
  than the directory, fetches and reports ahead/behind, refuses divergence and force-pushes, and
  carries one narrowly gated exception to its "never push" rule: the companion's own `main`, after
  a staged-diff review, a secret scan, a fresh `PRIVATE` visibility check, and explicit approval.
  The public application repository is still never pushed by it.
- The private-companion plan's checkpoint records the 2026-08-27 clean-machine rehearsal, which
  recovered 1Password, both repositories, local development, Supabase link state, E2E
  authentication, and backup decryption on a fresh Linux workstation.

## [1.8.27] - 2026-08-27

### Internal

- Dependabot: bumped `@types/react-dom` 19.2.4 → 19.2.5 (#245).

## [1.8.26] - 2026-08-25

### Internal

- Dependabot: bumped `@testing-library/user-event` 14.6.5 → 14.6.6 (#244).

## [1.8.25] - 2026-08-24

### Internal

- Dependabot group bump (#238): `vite` 8.2.1 → 8.2.2, `vitest` 4.1.10 → 4.1.11, `oxlint` 1.78 →
  1.79, `@vitejs/plugin-react` 6.0.5 → 6.1.0, and the pinned `supabase` CLI 2.114.0 → 2.115.0.
  Carried alongside: Oxlint's React Compiler rules migrated to the 1.79 category rules, and the
  RLS schema baseline updated for the new CLI.

## [1.8.24] - 2026-08-24

### Docs

- **Defined the completion domain model before implementation** (#167). Workflow Status is the
  single source of Completion; Reopening restores the prior active status; Completed At describes
  only the current Completion; Archive is durable Completed-Task state; and Completion History is
  current state rather than an event ledger. Checklist Step completion remains independent. The
  ADR and roadmap also split implementation into #239–#242 so database, app-domain, stale-client,
  export-format, and UI changes can ship in a compatible order. This release changes documentation
  and planning only, not application behavior.

## [1.8.23] - 2026-08-22

### Fixed

- **Renaming a Label now reaches the tasks already assigned to it when returning from Settings**
  (#235). Label names saved on blur or Enter, but leaving Settings while the name field was still
  focused could unmount the field before mobile Safari delivered blur. The unsaved draft vanished,
  so the assigned task cards kept showing the old name. A dirty rename is now flushed as the row is
  torn down, while a rename already sent by blur is not duplicated and Escape still discards it.
  A Label deleted while its name field was still being edited is left deleted, rather than the
  pending rename putting it back on screen.

- **A refused label rename now says so next to the label, instead of at the bottom of the page**
  (#237). Renaming a label to a name another one already uses, or one that is too long, was
  refused correctly — but the explanation appeared below the whole label list and the "New label"
  form, which on a phone is off the bottom of the screen. The field kept showing the name that had
  just been rejected, so the edit looked accepted until a reload put the old name back. That is the
  same "it won't persist my edit" the report above describes, reached without ever leaving the
  page. Each label now explains its own refusal, right under its controls.

## [1.8.22] - 2026-08-21

### Fixed

- **Deleting the last occurrence of a repeat that has already been cut short no longer leaves an
  invisible leftover behind** (#231). Two ordinary steps reached it: cut a repeating task short
  with "This and all future", then delete the single occurrence that remains. The repeat itself was
  kept — it is hidden from the board, so nothing looked wrong — even though it now owned nothing
  and could never produce another occurrence again. It stayed in the account and was written into
  every backup. The repeat is now removed along with its last occurrence.

  This is the same leftover [1.8.20](#1820---2026-08-21) fixed, reached by a path that fix did not
  cover, and the test for it has to be a different one. "Owns no occurrences" is not enough on its
  own: deleting the only occurrence of a repeat that is still running is perfectly normal, and the
  next one is created as usual. A repeat is only removed when it has an end date and every day it
  would ever land on has already been deleted — so a repeat with no end date, or with days still to
  come, is always left alone.

  Repeats already left behind in existing accounts are still left as they are, unchanged from
  1.8.20. Both fixes stop new ones appearing rather than sweeping up old ones.

## [1.8.21] - 2026-08-21

### Changed

- **The repeating-task prompt now says when "This and all future" will remove later occurrences**
  (#229). Turning off Repeat on a repeating task and choosing that option ends the repeat: every
  later occurrence is deleted, and at the repeat's first occurrence the whole thing goes. The
  prompt still described that as applying an edit, and styled the button as the ordinary, safe
  choice. The card being edited survives either way, so everything that disappeared was off-screen
  and nothing said so afterwards. Clearing Repeat now gets explicit copy: the task will stop
  repeating, and later occurrences will be removed.

  Every other repeating save is unchanged — the wording only differs when the repeat is actually
  being turned off. Shortening a repeat by moving its end date earlier also removes occurrences and
  is deliberately left as it was, rather than adding a warning to every save.

## [1.8.20] - 2026-08-21

### Fixed

- **Trimming a repeating task no longer leaves an invisible definition behind that can never
  produce anything** (#228). Both ways of cutting a repeat short — deleting from an occurrence
  onward, and turning off Repeat with "This and all future" — decided whether any repeat survived
  the cut by asking whether the cut landed on the repeat's own starting day. That is a different
  question from whether any occurrence is left before it: occurrences deleted one at a time are
  remembered so they are never regenerated, so a repeat whose earlier occurrences had each been
  deleted individually could be trimmed down to a rule that yields nothing, while the old test
  still reported a survivor. What was left was a hidden row that produced no occurrences, owned
  none, and could never do either again — invisible on the board, but written into every export
  and faithfully restored on import. Both paths now count the surviving occurrences instead, and
  delete the definition when there are none.

  This also fixes a second, less obvious source of the same rows: since occurrences are only
  created from today forward, a long-running repeat whose earliest occurrences were never created
  has nothing surviving before a present-day cut either — and the old test counted that as a
  survivor too.

  Definitions already orphaned this way are left as they are: nothing reads them, and sweeping
  them was judged not worth the cost. Deleting the _last_ remaining occurrence of an
  already-shortened repeat is a separate path to the same shape and is not covered here (#231).

## [1.8.19] - 2026-08-21

### Internal

- The `ship` skill now checks whether another open pull request already claims the version the
  current one is about to write, and says so up front (#223). Two branches cut from the same commit
  compute the same next version by design — nothing reserves it — so whichever merges second used
  to fail the required changelog check for naming a version that had already shipped, and conflict
  on the changelog besides. Both go green before either merges, so that failure always arrived
  after review, which is the worst moment to meet it. The clash still has to be resolved by hand;
  what changed is that it is reported before the work rather than discovered from a red check.

### Docs

- `AGENTS.md`'s release section records the same property, since it explains how the next version
  is computed but not what happens when two pull requests compute it at once.

## [1.8.18] - 2026-08-21

### Fixed

- **Turning off Repeat on a repeating task and choosing "This and all future" now does what it
  says** (#220). It used to leave the repeat's hidden definition behind carrying "does not
  repeat" — a row that produced no further occurrences, was no longer recognised as a repeat at
  all, and still had every existing occurrence pointing at it; the card being edited disappeared
  from the board with it. Removing the repeat now ends it at that occurrence: the occurrence
  becomes an ordinary task keeping whatever else was saved with it, earlier occurrences are left
  as they are, and later ones are removed. Turning off Repeat on the very first occurrence ends
  the whole repeat.

### Internal

- The operation is its own planner (`planEndSeriesAt`) rather than an edit that happens to clear
  the rule, and the shape that caused the bug is now unrepresentable: the hidden definitions a
  board holds are typed as definitions, so writing a rule-less one is a compile error rather than
  a silent write. Two orderings inside the planner are load-bearing and documented as such — the
  detached row is written before the definition is deleted (the database cascade would otherwise
  take the row being kept), and the trimming delete is scoped strictly after the cut so it cannot
  reach that row even if the detach has not landed.
- Nine existing tests built "all future" drafts with no repeat rule on them, which the editor
  never produces; they passed only because the old code never read that field. They now go through
  a helper that mirrors what opening a task actually builds.
- Removing the repeat is distinguished from the editor simply having no repeat to show: the two
  look identical on the saved draft, and treating the second as the first would let an ordinary
  rename delete rows. The stored task, which is what seeds the Repeat control, settles it.
- The offline cache version moved to 6, so each device drops its cached board, settings, and board
  list once and rebuilds them on the next successful load. The cache is asserted rather than
  validated when read, and a device that hit this bug can have cached exactly the shape the code
  now rules out.

### Docs

- `CONTEXT.md` records the inverse of "a task becomes a repeat when a rule is added": what ending
  a repeat means, and what "This and all future" does when the rule is removed.

## [1.8.17] - 2026-08-21

### Internal

- Dependency maintenance (#226): bumped the `npm-minor-and-patch` group — `@testing-library/user-event`
  14.6.4 to 14.6.5 and `@types/pg` 8.21.0 to 8.23.1. Both are dev-only; no shipped behavior changed.

## [1.8.16] - 2026-08-21

### Internal

- The `end-session` skill no longer lists `supabase/.temp/` as safe to delete (#224). That
  directory is the Supabase CLI's link state, not scratch — deleting it unlinks the project, and
  every `--linked` command then fails until someone re-runs `npx supabase link`, which needs the
  database password. Only `supabase/.temp/pgdelta/` (a regenerable schema-diff cache) stays on the
  safe list; the rest of the directory, with `supabase/.branches/`, moves to the never-delete table
  with the reason stated. `*.tsbuildinfo` is also demoted from "safe to delete" to "leave alone" —
  removing it buys ~nothing and makes the next `tsc -b` a full rebuild.

## [1.8.15] - 2026-08-20

### Internal

- Added an `end-session` agent skill, the bookend to `ship`: it closes out a work session by moving
  what was learned into the places that survive it — GitHub issues, `private/`, and memory — and
  clearing scratch out of the checkout. It never pushes, merges, or edits `AGENTS.md`, `README.md`,
  `ROADMAP.md`, or `CHANGELOG.md`, since those belong to the PR that changed the code.
- Two of its rules exist because the failure they prevent is silent: a dated `private/` review is
  amended rather than rewritten, so it stays evidence of the state it reviewed; and the workspace
  pass carries an explicit never-delete list, because `.env.local`, `private/`, and
  `tests/e2e/.auth/` are git-ignored yet each is the only copy of what it holds.

### Docs

- `AGENTS.md` records the new skill alongside `ship` in "Agents and docs automation".

## [1.8.14] - 2026-08-20

### Changed

- A task is now modelled as one of three distinct shapes — a standalone task, a repeating task's
  definition, or one occurrence of it — instead of a single shape that could describe combinations
  the app does not have (#205). Nothing changes on screen; the point is that impossible states stop
  being expressible, and two were being built by test fixtures before this landed.

### Fixed

- A repeating occurrence stored without the date it represents could previously be created without
  anything refusing it, and would have escaped the rule that stops the same occurrence being
  materialized twice — the uniqueness index does not constrain rows with a missing date. The
  database now rejects them (`tasks_occurrence_has_date`), and any such row is read as an ordinary
  task rather than a broken occurrence.

### Internal

- `asTask()` is the single place a stored row, an imported file, or a test fixture becomes one of
  the three shapes. The task editor's working value is now its own type, `TaskDraft`: it carries an
  occurrence's parent _and_ its series' repeat rule at once, which no saved task does.

## [1.8.13] - 2026-08-20

### Fixed

- **Editing a repeating task's checklist and choosing "This and all future" now actually changes
  something** (#214). It used to update the repeat's hidden definition and no visible card at all —
  not the later ones, and not even the card being edited. The new steps only appeared on occurrences
  created weeks later, so the edit looked like it had done nothing. Every occurrence from the edited
  one onward now gets the new steps.
- Ticked-off steps survive that edit. A step that is renamed or moved keeps its tick, a step that is
  removed takes its tick with it, and a new step arrives unticked — worked out per occurrence, so
  two cards with different progress each keep their own.

### Changed

- Occurrences of a repeating task now share step identity with their definition, which is what makes
  the above possible. Restoring a backup preserves that too.

### Internal

- `src/data/checklistSteps.ts` holds the reconciliation, per
  `docs/adr/0002-series-occurrence-field-ownership.md`. It matches on step identity first and falls
  back to exact step text for occurrences created before identity was stable, so their progress is
  recovered rather than reset — which is what avoids a jsonb migration over user checklists.

## [1.8.12] - 2026-08-20

### Fixed

- **Making a pinned task repeat no longer pins every occurrence of it forever** (#215). Pinning a
  task and then setting it to repeat made every future occurrence arrive pinned — permanently, with
  no way to turn it off: unpinning a card only ever affected that one card. New occurrences are now
  created unpinned. The card you pinned keeps its pin, as it keeps the rest of your work on it.

### Internal

- `20260820120000_clear_series_definition_pins.sql` clears the now-meaningless pin stored on
  existing repeating-task definitions. The behaviour fix does not depend on it — the new code never
  reads that value — but leaving a field set that nothing reads is how the original confusion
  started. Occurrences are untouched.

## [1.8.11] - 2026-08-20

### Fixed

- **Rescheduling a single repeat no longer asks a question it then ignored** (#213). Changing a
  repeating task's date or dragging it into a different position asked whether you meant this one or
  all future ones — and choosing "This and all future" silently threw the change away, leaving the
  card where it was. Placement belongs to one occurrence, so it now just saves.
- **Changes to one occurrence are no longer lost when saved alongside a change to the whole
  series** (#213). Pinning a card and renaming it in the same save, then choosing "This and all
  future", applied the rename and dropped the pin.

### Changed

- The two lists deciding which fields belong to a repeating series and which to a single occurrence
  are now derived from one table (`src/data/fieldOwnership.ts`), per
  `docs/adr/0002-series-occurrence-field-ownership.md`. A field added to a task without an owner is
  a compile error rather than a silent gap — which is what the three bugs above had in common.

### Internal

- `excludedDates` is recorded as a recurrence-rule field that an edit may never carry, guarding a
  latent trap: an occurrence's own excluded-date list is always empty, so copying it onto the series
  would have erased every deleted occurrence's exclusion and brought them all back.

## [1.8.10] - 2026-08-20

Documentation only — no behavior changes.

### Docs

- **Resolved how a Recurring Series and its Occurrences divide ownership of a Task's fields**
  (#168). `CONTEXT.md` gains Series Content, Occurrence State, Occurrence Placement, Checklist,
  Step Completion, and precise definitions of the two editing scopes, **This Occurrence** and
  **This and All Future**. `docs/adr/0002-series-occurrence-field-ownership.md` records the
  decision: every field is owned by exactly one of the Recurrence Rule, Series Content, Occurrence
  State, or Occurrence Placement, so the two scope lists in the code become complements of one
  partition rather than two independently maintained sets.
- Documented four places where the shipped code does not yet match that model, each measured
  rather than reasoned about — an all-future checklist edit reaching no visible Occurrence, a
  discarded date change, a Series pin frozen at promotion, and a per-occurrence edit dropped when
  saved alongside a series edit. Tracked as #213, #214, and #215.

## [1.8.9] - 2026-08-20

### Fixed

- **Making an old task repeat no longer floods the board with past occurrences** (#210). Setting
  Repeat on a task scheduled in the past materialized every occurrence back to that date — roughly
  455 cards for a task dated a year ago — and a task older than that hit an internal ceiling of
  1000 and was silently cut short with no message. Occurrences are now created from today forward
  only. The anchor still sets the rhythm, so a rule like "every 3 days from July 1st" lands on the
  same dates it always did; only how far back they are created has changed. The backfill repeated
  on every refresh of the 90-day horizon, not just the first time, so this affected existing
  repeating tasks with old start dates too.

## [1.8.8] - 2026-08-20

Two bug fixes in the same path: making an existing task repeat.

### Fixed

- **Making a task repeat no longer discards the work already done on it** (#206). Setting Repeat on
  a task that was in **Doing**, had checklist items ticked, or sat in a particular position came
  back as an untouched **To do** card at the end of its day, with every checklist item unticked.
  Only the pin survived, there was no warning, and it could not be undone.
- **Making an unscheduled task repeat no longer makes it disappear** (#209). Setting Repeat on an
  Inbox task removed the card from the board and the Inbox and produced no occurrences at all — a
  task that looked deleted, with no error. Save is now disabled until a day is picked; the warning
  under the Repeat field has always said one was needed, but nothing enforced it.

### Changed

- Adding a Recurrence Rule now converts the task into the series' **first Occurrence** and creates
  a separate hidden definition, rather than turning the task itself into the definition and
  generating a replacement card. The visible difference is that the card in front of you is the
  same card afterwards — same progress, same position.

### Internal

- The promotion is a `series.ts` plan (`planPromoteToSeries`) reached through `resolveSave`'s new
  `promote-to-series` op, so it now sits with every other series decision instead of being a branch
  inside `useTasks.updateTask`. It had no test of any kind before this.
- The template and its first Occurrence are written in one batch: a definition with no Occurrence
  is invisible and an Occurrence with no definition is orphaned, so a partial write of the two is
  worse than neither.
- The realtime reducer needed no change — it already handles the new shape — but its comment
  claiming to mirror the old `updateTask` branch did, since that branch is now only what an older
  build on another device does.

## [1.8.7] - 2026-08-19

Internal rename with no user-visible behaviour change. The export file format is deliberately
unchanged — files exported by any previous release still import, and files exported by this one are
readable by the previous release.

### Changed

- Renamed the two recurrence fields on the app-domain `Task` to the vocabulary settled in `v1.8.6`
  (#204): `recurOriginDay` is now `occurrenceDate` and `recurSkip` is now `excludedDates`, with
  `recurrence.ts`'s `instanceOrigin()` becoming `occurrenceDateOf()`. The database columns
  (`recur_origin_day`, `recur_skip`) are untouched — `mappers.ts` already exists to absorb exactly
  this kind of app/DB naming difference, and renaming columns would have pulled in the
  two-release client/migration deploy race for no correctness benefit.
- `template` and `instance` stay as implementation words, as `v1.8.6` recorded. Only the two fields
  that were never implementation words moved.

### Fixed

- **The export file format was silently coupled to the app's type names.** `serializeExport`
  stringified `Task[]` straight to disk and the validator checked those same field names, so any
  rename of a `Task` field would have invalidated every previously exported file — files this app
  hands to users and cannot migrate. `exportImport.ts` now has an explicit on-disk `ExportTask`
  type, frozen at the v1/v2 names and translated at the seam the same way `mappers.ts` translates
  at the database boundary. Two tests pin it: one asserts the serializer still writes
  `recurSkip`/`recurOriginDay`, the other imports a hand-written pre-rename v2 file. This was a
  latent hazard independent of the rename — it just had to be paid before the first rename landed.

### Internal

- Bumped the `localStorage` snapshot envelope to v5. A v4 board snapshot hydrates tasks with both
  renamed fields `undefined`, and `excludedDates` is spread when an Occurrence is deleted, so an
  un-dropped v4 envelope would throw there rather than merely look stale. Unlike the export format,
  a snapshot is the device's own cache and the next successful load rewrites it — so the offline
  cache is dropped once, on the first load after this deploys.
- The deletion-plan discriminants `origin-after` / `origin-from` became `occurrence-after` /
  `occurrence-from`, and the surrounding prose in `series.ts`, `recurrence.ts`, `AGENTS.md`, and
  `ROADMAP.md` now uses Occurrence Date and Scheduled Day where it said origin and day.

## [1.8.6] - 2026-08-19

Documentation only — no code, schema, or behaviour changes.

### Docs

- Settled the recurrence vocabulary in `CONTEXT.md` (#165). `Task` had been carrying three
  different concepts — a standalone task, a hidden recurring definition, and a materialized
  occurrence — distinguished only by combinations of `recurFreq` / `recurParentId` /
  `recurOriginDay`, while prose alternated between **template**, **instance**, **occurrence**,
  **series**, and **repeating task** for them.
- The glossary now names **Recurring Series**, **Recurrence Rule**, **Occurrence**, **Occurrence
  Date**, and **Excluded Date**, plus the **Scheduled Day** / **Inbox** pair the recurrence terms
  need in order to state the distinction that matters: an Occurrence is identified within its
  Series by its immutable Occurrence Date, never by the day its card currently sits on.
- **`template` and `instance` are recorded as implementation-only words**, not terms to eliminate.
  `AGENTS.md`'s recurrence section says so and points at the glossary, so the code that already
  speaks them keeps doing so while issues, commit messages, and product copy do not.
- Three questions the issue raised were already answered by the code rather than open, and the
  glossary records the answers rather than re-deciding them: identity survives a drag because
  `instanceKey` mirrors `tasks_recur_instance_uniq`; deleting a moved occurrence excludes its
  origin date, not where it was dragged to; and an occurrence whose series is gone is a standalone
  task — which is what migration `20260813210200` already did to the legacy rows, deliberately
  detaching rather than deleting them.
- Added `docs/adr/0001-materialized-occurrences.md`, the first ADR in this repo, recording why
  occurrences are real rows instead of computed from the rule on read: every occurrence is
  independently completable, pinnable, reschedulable, and reorderable, and a computed view has
  nowhere to put that state. Its consequences section is the part worth keeping — the finite
  90-day horizon, the need to remember deletions, and rule changes having to rewrite rows all
  follow from that one choice.
- Filed the follow-ups the session surfaced rather than acting on them here, since the issue's
  non-goal was refactoring recurrence: field renames to match the glossary (#204), the
  `Task`-conflates-three-shapes type question (#205), and a behaviour finding — adding recurrence
  to an existing task silently discards its status and checklist progress (#206).

## [1.8.5] - 2026-08-19

Documentation only — no code, schema, or behaviour changes.

### Docs

- Rehearsed a database restore against the current schema and fixed what it exposed (#202). This was
  the first rehearsal since Boards, Labels, the Board lifecycle, realtime Labels, and the
  compatibility retirement shipped; the previous full pass predates all of them.
- **The restore verification had no Label checks at all.** Labels shipped after the last rehearsal
  and `docs/runbooks/restore-from-backup.md` was never extended. Demonstrated rather than reasoned:
  deleting every `labels` row from an otherwise healthy restore left three tasks holding dangling
  `label_id` values, and **every check in the verification section still reported clean** —
  byte-identical to the healthy run. That is exactly the failure the section exists to catch, and
  what its own warning about disabled foreign-key triggers describes. Added a `labels` count, a
  Task→Label orphan check, and the two containment checks one level up (Label→Board,
  Membership→Board), each confirmed against the corrupted database before restoring it.
- Replaced the exact policy total with a **per-table breakdown**. That number was hard-coded three
  times (12, 17, 18) and went stale on the next schema change every time, and CI cannot catch it
  because the backup workflow asserts only a floor. What a restore needs to know is that no table
  came back with zero policies, which is the shape a partial restore takes.
- Everything else in the verification passed, which confirms the corrections made in `v1.8.0`,
  `v1.8.2`, and `v1.8.4` hold up under an actual run rather than only under review.
- Still unexercised, and unverified outside CI since 2026-07-27: GPG decryption of a real bundle and
  the artifact download path. `BACKUP_GPG_PASSPHRASE` is write-only in GitHub and was not available
  to this pass — recorded in the rehearsal log rather than glossed over.

## [1.8.4] - 2026-08-19

Internal only — nothing about the app looks or behaves differently. This completes the retirement
of the Category compatibility layer.

### Removed

- Dropped four columns nothing has read or written for a release: `tasks.user_id`, `tasks.category`,
  `tasks.label_assignment_explicit`, and `user_settings.default_view` (#197). **This is
  irreversible** — the columns and their contents are gone. Nothing user-facing was in them: tasks,
  labels, and settings are untouched, and every value still displayed lives elsewhere.
- A browser tab open since before `v1.8.3` deployed will get `400 PGRST204` on its next write until
  reloaded. That is the same class of break as the window closure in `v1.8.2`, and the reason this
  waited a release rather than landing with the client change that made it possible.

### Internal

- Retiring the layer took three releases and each boundary was forced by a different race, both
  about writes only: `v1.8.2` dropped the Category bridge and relaxed `tasks.user_id` to nullable,
  `v1.8.3` stopped the client writing it, and this drops the columns. Only `user_id` needed all
  three — it was `NOT NULL` with no default, while the other two have defaults and could leave the
  client payload in one step.
- Two things the drop took with it, checked against a local stack rather than assumed:
  - `tasks_user_day_idx` and `tasks_user_status_idx` went with the column. That is safe **only**
    because `tasks_board_day_idx` and `tasks_board_status_idx` already cover the same shapes on
    `board_id`. Those two were the board's hot-path indexes when the board was an account-wide task
    list, so dropping them without checking would have turned every board load into a sequential
    scan.
  - `tasks_user_id_fkey ... ON DELETE CASCADE` was what deleted an Account's Tasks when its
    `auth.users` row went away. That guarantee now rests entirely on `handle_account_deletion`
    dropping Private Boards, with `tasks.board_id`'s own cascade doing the rest — the same outcome
    through a different mechanism, and untested on **both** sides of the move. `boards.test.ts` now
    covers it, mutation-checked by disabling the Board drop.
- `tests/rls/compatibility_window.test.ts` is deleted, as its own docstring instructed: it asserted
  that the _old_ client payload shape still writes, which is exactly what stops being true here.

### Docs

- `restore-from-backup.md`'s post-restore orphan check queried `tasks.user_id`, which now names a
  dropped column — during a real restore it would have failed with
  `column "user_id" does not exist` rather than merely reporting the wrong thing. Replaced with a
  note covering the case it leaves behind: a bundle taken before this migration still carries
  `user_id` in its `data.sql`, so restoring it against a schema built from the current migrations
  fails loudly, and the fix is to load that bundle's own `schema.sql` instead.

## [1.8.3] - 2026-08-19

Internal only — nothing about the app looks or behaves differently.

### Changed

- The app no longer writes `tasks.user_id`. `board_id` is the only ownership column it sends, which
  it has effectively been since the v1.2.78 authorization cutover; attribution lives in `author_id`
  and `last_editor_id`. `taskToRow` and `prepareImport` lose their user-id parameter (#199).

### Internal

- This is **step 2 of 3** in retiring the compatibility layer, and each boundary is forced by a
  different race — both about writes only, since reads were never affected.
  1. `v1.8.2` relaxed `tasks.user_id` to nullable.
  2. This release stops the client sending it. It could not be folded into the previous one:
     `Deploy Migrations` and the Cloudflare Pages build race on every merge, so a client that
     stopped sending a `NOT NULL` column could reach users before the migration relaxed it. E2E
     demonstrated exactly that on `v1.8.2`'s own pull request — the preview build ran against
     production, where the constraint was still in force, and could not create a task at all.
  3. #197 drops the column. It cannot be folded into this one either: the mirror race applies, and
     a drop landing before the new client deploys leaves the still-deployed client sending a column
     that no longer exists, which PostgREST answers with `400 PGRST204`.
- Only `user_id` needed all three steps. `category` and `label_assignment_explicit` have column
  defaults, so omitting them is valid on both sides of a migration and they came out in `v1.8.2`.
- `tests/e2e/fixtures/seedBoard.ts` deliberately still sends `user_id`: it runs against production,
  where the column exists until #197 drops it.

### Docs

- Corrected the `AGENTS.md` passage describing this work, which still set out a two-release split.
  The edit adding the middle step had silently failed to apply on the previous branch — a plain
  string replace against text prettier had since reflowed, with no assertion that it matched.
- Corrected three places (`AGENTS.md`, `ROADMAP.md`, `restore-from-backup.md`) that credited `v1.8.2`
  with stopping the client writing `user_id`. It only made the column nullable; the write stopped
  here. The distinction is easy to lose and load-bearing — it is the whole reason this is a separate
  release.

## [1.8.2] - 2026-08-19

Internal only — nothing about the app looks or behaves differently.

### Removed

- The Category compatibility layer that let pre-Label clients keep working through the Label
  migration. Its deploy window was declared closed on 2026-08-19: `v1.6.0` had already narrowed what
  it protected, because dropping the Board-inference trigger left such a client unable to create a
  task at all. The `tasks_sync_legacy_category_label` trigger and `labels.legacy_category` are gone,
  and the app no longer writes `tasks.category` or `tasks.label_assignment_explicit` (#180).
  `tasks.user_id` becomes nullable here but is still written for one release longer — see below.
- `user_settings.default_view` is no longer read or written. Default View is a Membership
  Preference and now has exactly one home, `board_memberships.default_view`; the second copy existed
  so the client deployed during the Board cutover kept reading a value it understood, and both were
  written on every change. Behaviour is unchanged — every Membership carries the column NOT NULL, so
  the account-level fallback never actually fired.

### Internal

- **This is Release A of two, and the split is measured rather than argued.** Dropping a column any
  live client still _sends_ is a hard failure: PostgREST answers
  `400 PGRST204 — Could not find the 'x' column of 'tasks' in the schema cache`. Migrations and the
  Cloudflare Pages build land at different moments, and a long-open tab runs the old client
  indefinitely, so one release that both stopped writing a column and dropped it would break task
  creation for anyone who had not reloaded. Reads were never affected — `select('*')` simply returns
  fewer columns. Release B drops the four columns themselves (#197).
- `tests/rls/compatibility_window.test.ts` asserts the premise directly: both the old and the new
  client payload shapes write successfully against this schema. Without it the split buys nothing.
- `tasks.user_id` is relaxed to nullable, the only one of the four needing a schema change — it was
  `NOT NULL` with no default, so no client could simply stop sending it. It has not been an
  authorization input since the v1.2.78 cutover; attribution lives in `author_id`/`last_editor_id`.
- **The client keeps sending `user_id` for one more release** (#199), because of a second race distinct
  from the one above: `Deploy Migrations` and the Cloudflare Pages build race on every merge, so a
  client that stopped sending a `NOT NULL` column could reach users before the migration relaxed it.
  E2E demonstrated this rather than predicting it — the preview build ran against production, where
  the constraint was still in force, and could not create a task at all. `category` and
  `label_assignment_explicit` were exempt: both have column defaults, so omitting them is valid on
  either side of the migration.
- Dropping the bridge trigger and dropping `label_assignment_explicit` from the client payload had
  to be **atomic**. Omitting that flag makes it default to `false`, which is exactly the signal the
  bridge read as "a stale client omitted `label_id`" — with the trigger still in place, every new
  Unlabeled Task would have been assigned the Work Label from `category`'s `'work'` default.
- `handle_new_user` and `create_board` both seeded the five starter Labels _with_ the alias, so
  dropping that column without rewriting them fails **every signup** — the function runs inside the
  signup transaction. Caught by the local RLS suite as `Database error creating new user`.

### Docs

- `restore-from-backup.md`'s orphaned-task check would have reported a **false failure** on every
  correct restore from here: `tasks.user_id` is nullable now and new rows leave it NULL, so its
  `left join … where u.id is null` flagged all of them. It now ignores NULL, matching the `board_id`
  check beside it. A living runbook that cries wolf during an incident is worse than one that is
  merely out of date.
- Corrected `AGENTS.md`'s architecture summary, which still described `tasks` as scoping to
  `auth.uid() = user_id`. That was left behind by the v1.2.78 authorization cutover and contradicted
  by the same file's own Board-ownership section — `tasks` scopes through Membership, and `user_id`
  is not an authorization input anywhere.

## [1.8.1] - 2026-08-18

### Fixed

- Label changes now reach your other open tabs and devices immediately. Previously a second surface
  that stayed open and focused kept its own copy of the Label list until it was backgrounded or the
  network blipped — and the failure that caused was worse than a stale name. Tasks _are_ live, so
  deleting a Label correctly re-rendered that surface's cards as Unlabeled while its task editor
  went on offering the deleted Label; picking it then failed the save. The board looked trustworthy
  while the vocabulary under it was not (#188).

### Internal

- `labels` joins `tasks` and `user_settings` in the `supabase_realtime` publication. Both standing
  rules on that publication still hold and the migration argues each rather than asserting it:
  `labels.id` is an opaque uuid, so the entire content of a cross-tenant DELETE broadcast is "some
  label somewhere was deleted, and when" — the same activity metadata `tasks` already emits, and the
  structural uuid-key test covers the new table automatically. RLS stays enabled and no policy is
  touched.
- `useLabels` is now a third `useSyncedTable` adapter beside `useTasks` and `useSettings`, filtered
  on `board_id` for the same reason `tasks` is. `src/labels/labelRealtime.ts` holds the payload
  normalizer and a pure reducer mirroring `src/data/realtime.ts`; INSERT and UPDATE collapse into
  one idempotent upsert, and the result is re-sorted by `(position, id)` because a remote reorder
  arrives as several independent updates and nothing makes `(board_id, position)` unique.
- Removed `useLabels`' own `visibilitychange`/`online` catch-up listener. `useSyncedTable` registers
  one, so keeping both meant every wake and reconnect issued two identical loads — visible only as a
  reload count in a test.

### Docs

- The post-restore RLS spot-check in `docs/runbooks/restore-from-backup.md` omitted `labels`.
  Publishing the table is what makes that worth fixing now: losing RLS on a published table
  escalates its DELETE fan-out from primary keys to full deleted rows sent to every subscriber, so
  it is exactly the row a restore must not quietly get wrong.

## [1.8.0] - 2026-08-18

### Added

- Board Owners can rename a Board from **Settings → Boards**. The name becomes an editable field in
  place, commits when you leave it or press Enter, and Escape abandons the edit. Names are trimmed,
  and an empty one is refused with an explanation rather than silently kept. Editors and Viewers see
  the name with no rename control, and the database enforces Owner-only regardless (#190).
- This completes the Board lifecycle — create, switch, rename, delete.

### Internal

- Rename is a column-scoped `grant update (name)` plus an Owner-only UPDATE policy. Both halves are
  load-bearing: RLS cannot express "only this column changed" because a policy cannot see the old
  row, so the grant is what keeps `id`, `created_at`, and `updated_at` out of reach while the policy
  decides whose rows are in scope. `tests/rls/board_rename.test.ts` asserts a PATCH carrying any
  other column is refused with `403`, including one that also carries a legitimate name.
- `boards_update_owner`'s `with check` is **redundant today** and the migration says so rather than
  implying otherwise — `name` appears in neither predicate. It exists because that is a property of
  the grant, not the policy: a later `grant update (id)` would make it the only thing stopping a
  Board being renumbered out of its Owner's reach.
- Adds a `boards_name_trimmed` constraint matching the Labels precedent, so `"Work"` and `"Work "`
  cannot be two names that render identically. No backfill needed — every existing name is
  `'My Board'` or came through `create_board`, which already trims.
- Rename is optimistic, unlike creation and deletion. Those change _which_ Boards exist, so an
  unconfirmed result would render an entry no query can find; a name is one field of a row already
  there. The rollback restores the previous list rather than the previous name, so a concurrent
  change to another Board is not clobbered by this one failing.

### Docs

- Corrected two policy counts this release moves to 18, including the Step 4 verification in
  `docs/runbooks/restore-from-backup.md` — a living runbook read during an actual restore, where a
  stale count makes a correct restore look broken.

## [1.7.0] - 2026-08-18

### Added

- Board Owners can delete a Board from **Settings → Boards**, which also lists the Boards you belong
  to and marks the one you have open. Deletion is behind a confirmation that asks you to type the
  Board's **name** — not a generic "delete" — because an Account has several Boards and a generic
  confirmation reads identically for the one you meant and the one above it in the list. The
  confirmation states plainly what goes: every task and label in that Board, permanently, with no
  undo. Editors and Viewers see the Board listed with no delete control, and the database enforces
  Owner-only regardless (#192).
- A zero-Board screen. Deleting your last Board is allowed — an Account with none is a legitimate
  state, not an error — and you now get a screen that says so and offers to create one, rather than
  something that looks like an empty board.

### Internal

- Deletion is a plain DELETE with an Owner-only policy, deliberately unlike creation, which is an
  RPC. Creation has to write a Board and its Owner Membership together and no client-writable
  Membership INSERT can be made non-escalating; deletion writes one row and the contents follow
  through foreign keys that already exist, so a definer function would add privilege for nothing.
- The cascade is the whole risk and no policy states it: `tasks`, `labels`, and `board_memberships`
  are each `on delete cascade`, and referential actions are **not** subject to RLS — they run as the
  referencing table's owner — so `boards_delete_owner` is the only thing standing in front of all of
  it. `tests/rls/board_deletion.test.ts` asserts the cascade really reaches every child table and
  that the blast radius stops at the Board deleted, and was mutation-checked by widening the policy
  to any current member.
- The zero-Board branch in `BoardPage` is load-bearing rather than defensive: `useTasks` given no
  Board loads nothing and reports no error, which would otherwise render as a board with no tasks.
  `NoBoards` is ordinary page content with its own `<main>` and `<h1>`, not a fixed full-viewport
  overlay like `ErrorScreen` and `Spinner` — axe treats those as open modals, so the landmark and
  heading rules pass for free against them.

### Fixed

- The E2E seed fixture inserted tasks without a `board_id`, so it became a pre-cutover client the
  moment `v1.6.0` dropped `tasks_infer_board_id` and began failing closed like any other. It now
  resolves the account's Board and names it on every write. Note the failure could not have appeared
  on `v1.6.0`'s own PR: E2E runs against the production database, and migrations apply only on merge,
  so a schema change is first exercised by the _next_ PR.

## [1.6.0] - 2026-08-18

### Added

- You can now create more than one Board and switch between them. The switcher sits in the toolbar
  beside the view switcher, and creating a Board is a "+ New board…" entry inside it rather than a
  separate control. A new Board arrives with the same five starter Labels as the one signup creates,
  so it is usable immediately. Switching changes tasks, Labels, and Default View together — Default
  View is a per-Board preference, so each Board remembers how you like to look at it (#191).

### Removed

- The temporary compatibility trigger that guessed which Board a task belonged to when the client
  did not say. It was correct only while an Account had exactly one Board; with a second now
  possible it would have filed a task into an arbitrary one, silently. A client old enough not to
  send a Board is now refused instead — the intended outcome, and the reason this had to ship in the
  same release as Board creation rather than after it. Current clients are unaffected; they have
  sent the Board with every task since `v1.2.75`. A tab left open since before then must be reloaded
  before it can add tasks again.

### Internal

- Board creation is `public.create_board`, a `security definer` RPC, not a pair of client inserts. A
  Board and its Owner Membership have to appear together — a Board with no Membership is unreachable
  by every policy in the schema — and there is no non-escalating way to let a client write the
  Membership itself, so `board_memberships` still has no INSERT policy at all and the function takes
  no account parameter.
- The function lives in `public` rather than `app_private`, because `[api] schemas` exposes only
  `public` and `graphql_public` and PostgREST refuses an unlisted schema with `PGRST106` even for
  `service_role` — an `app_private` RPC would be uncallable by construction. `app_private` remains
  unbuilt; the first co-member predicate is still what introduces it. The rule in
  `tests/rls/baseline.test.ts` was amended to distinguish a policy helper (which belongs in
  `app_private`) from a client-invoked RPC (which cannot live there), since as written it would have
  flagged a correct function as a mistake.
- `BoardDirectoryContext` moved to its own hook-only module, mirroring `labelDirectoryContext`, so
  an optional consumer no longer imports the provider module that several page tests mock wholesale.

### Fixed

- The nightly backup verification asserted that the schema dump defines `tasks_infer_board_id`,
  which this release drops — it would have failed every run from tonight. It now asserts
  `create_board`, checked against a real `supabase db dump` rather than against a close relative of
  the command the workflow runs.

## [1.5.0] - 2026-08-18

### Added

- Board Owners can manage their board's Label vocabulary from **Settings → Labels**: create,
  rename, recolor, reorder, and delete definitions. Deleting a Label asks first and states the
  consequence plainly — tasks using it become Unlabeled, and the tasks themselves are kept, which
  the database enforces through the Label foreign key's column-list `on delete set null`. The five
  seeded Labels are ordinary definitions here with no special status. Editors and Viewers see the
  vocabulary read-only; Owner-only policies and column grants remain the actual boundary, now
  covered by role-refusal tests with positive controls (#179).

### Internal

- Label management decisions live in a new pure `src/labels/labelIntent.ts` — name and colour
  validation, reorder maths, and the translation of a PostgREST failure into the same app-owned
  refusal vocabulary the client check produces, keyed on SQLSTATE and constraint names rather than
  message prose. `useLabels` keeps only state, Supabase, and rollback.
- Prettier now formats Markdown (`**/*.md`). `.agents/skills/` is excluded as vendored content the
  skills installer expects byte-for-byte, and `private/` as git-ignored local-only files. Because
  `.claude/agents/*.md` is both formatted and the source for `.codex/agents/*.toml`,
  `npm run format` must now run before `npm run codex:sync`.

### Docs

- Recorded the Labels realtime deferral as an open decision rather than a settled one, tracked as
  [#188](https://github.com/jwh3times/magic-agenda/issues/188). Its original justification was a
  conjunction — no UI mutated definitions, **and** publishing would widen the DELETE fan-out for no
  freshness benefit — and this release expired both halves. `AGENTS.md` now names the edge it
  leaves open: `tasks` is published and `labels` is not, so a second focused surface re-renders
  cards as Unlabeled correctly while its editor still offers the deleted definition, and the save
  is then rejected by `tasks_label_same_board`.

## [1.4.3] - 2026-08-17

### Internal

- Bumped the E2E toolchain dev dependency `@axe-core/playwright` (#184). Backfilled: Dependabot
  merges release a build but are exempt from the changelog check, so this section was added by the
  next human PR.

## [1.4.2] - 2026-08-17

### Fixed

- Card meta text — the Label name row, checklist progress counter, and description preview — now
  holds WCAG AA contrast (4.5:1) on every theme and Note Color. The opacity fade that softens this
  text blended the ink toward the paper below the threshold on all six cork papers and on brutal's
  blue paper; the fade is now capped per theme (cork floors at 0.9, brutal renders at full
  strength, glass keeps its soft fade over the dark backdrop). Exposed by axe-core 4.13.0, which
  resolves alpha-blended text colors (#186).

## [1.4.1] - 2026-08-17

### Internal

- Bumped dev dependencies: `@testing-library/user-event` 14.6.3 → 14.6.4 and the `supabase` CLI
  2.113.0 → 2.114.0 (Dependabot).

## [1.4.0] - 2026-08-17

### Added

- Added Label-aware v2 Board backups containing Label definitions and nullable assignments. Import
  requires an explicit destination choice for every referenced source Label — an existing Label or
  Unlabeled — without creating definitions or matching them automatically by name.

### Changed

- Category-shaped v1 files remain importable through the same mapping flow, with their Account
  Preferences deliberately ignored. Imports retain fresh ids, template-first insertion, additive
  semantics, and resumable batches; Owner-only export and Editor/Owner import now follow the Board
  capability model.

## [1.3.0] - 2026-08-16

### Added

- Replaced the fixed Category task experience with optional Board Labels. New Tasks start
  Unlabeled; cards and drag previews show the current Label name/color; the editor assigns one
  existing Label; filters support every Label plus Unlabeled; and recurrence carries Label edits
  through the same series-scope rules as other shared content.
- Added a Board-scoped Label Directory with per-Board offline snapshots and focus/online catch-up.
  Viewer, Editor, and Owner assignment affordances follow the Board capability model, and an
  offline Label snapshot makes the board read-only alongside task snapshots.

### Changed

- App-domain Tasks now use nullable `labelId`; normal writes explicitly distinguish Unlabeled from
  omitted legacy fields. Snapshot v4 drops old Category-shaped task caches. Export v1 remains
  operational through a contained compatibility adapter until the Label-aware v2 work in #178.

## [1.2.80] - 2026-08-16

### Internal

- Added Board-owned Label definitions and an optional `tasks.label_id`. Existing Boards receive the
  five Category values as ordinary seeded Labels, existing Tasks are backfilled to those Labels,
  and new-account setup seeds the same definitions. Labels are intentionally not exposed in the UI
  until the next application-layer release.
- Label access follows Board Membership: current members may read definitions, while only Owners may
  create, rename, recolor, reorder, or delete them. A composite foreign key prevents cross-Board
  assignment, and deleting a Label clears only the Task's Label so its Board containment remains
  intact.
- Added a temporary deploy-window bridge that maps writes from the currently deployed
  Category-based client without overriding explicit Label or Unlabeled assignments from the next
  client. Behavioural RLS and constraint coverage pins signup seeding, grants, backfill, stale-client
  writes, renames, deletion, and cross-Board rejection.

## [1.2.79] - 2026-08-14

### Internal

- Updated `@supabase/supabase-js` from 2.112.2 to 2.112.3, including its Auth, Functions,
  PostgREST, Realtime, and Storage packages.

## [1.2.78] - 2026-08-14

### Fixed

- The nightly backup job would have failed outright on its next run, producing **no backup**. The
  function assertion added in v1.2.76 was written as a literal `grep "FUNCTION public.<name>"` and
  verified against raw `pg_dump`, which writes identifiers unquoted — but the job runs
  `supabase db dump`, which writes `"public"."handle_new_user"`, so the check could never match. The
  last successful run predated that change, so no backup was lost. Quotes are now normalised the way
  the neighbouring table check already did, and the verify step additionally asserts the dump carries
  at least twelve policies — a bundle that restored tables and functions but no policies would come
  back default-deny on every table, which fails closed but looks identical to total data loss.

### Internal

- **Task access is now governed by Board membership rather than row ownership.** `tasks.board_id` is
  NOT NULL, and the four policies compare it against the caller's current Memberships; `user_id` is
  no longer an authorization input anywhere and survives only until it is dropped. This is a change
  of reason, not of result — every task was already backfilled with a Board and every account has
  exactly one, so the new predicate selects precisely the rows the old one did. Reading is open to
  any current member, including Viewers; writing requires owner or editor.
- A Recurring Series can no longer span Boards, enforced by a composite foreign key rather than a
  policy — so it holds even for a caller who can legitimately edit both. Occurrence uniqueness moved
  to `(board_id, recur_parent_id, recur_origin_day)`.
- The realtime filter is now part of each adapter's spec instead of being hardcoded to `user_id`:
  tasks subscribe by `board_id`, settings by `user_id`. The Board Directory revalidates membership
  when the tab wakes or the network returns, because nothing pushes "your access ended" — the server
  simply stops returning the Board, and a filtered channel goes quiet rather than announcing it.
- Deliberately **not** in this release: the command layer, UPSERT elimination, and revision-aware
  echo suppression. Those are concurrency semantics that only bite once two people write to the same
  Board, and bundling a write-path rewrite into the release that changes who may reach a task would
  make it far harder to review or bisect. Revision-aware echo suppression in particular cannot work
  before the write path stamps and returns a revision.

## [1.2.77] - 2026-08-14

### Internal

- The app layer now knows which Board it is looking at. A Board Directory loads the account's
  memberships, remembers the selection, and publishes it session-wide; `useTasks` takes a board id
  and filters its load by it; writes send `board_id` alongside `user_id`; and the last unfiltered
  task query (export) is scoped too. **Nothing user-visible changes** — every account has exactly one
  Board, so the selection resolves to it and the board renders identically. RLS is untouched:
  containment is still data integrity, not access control.
- Offline snapshots are keyed per Board rather than one per account, with a separate directory
  envelope recording which Boards this device last saw. Snapshots of Boards the server no longer
  returns are purged on the next successful load — the client-side half of revocation, since access
  ending is silent and nothing else would notice. The purge takes the ids to _remove_, computed from
  the server's list, so a load returning nothing correctly purges everything; it runs only under a
  real session, because a sessionless read succeeds against RLS with no rows and treating that as
  "you are in no Boards" would wipe the cache on exactly the offline path it exists to serve.
  Sign-out sweeps every Board key by prefix, including ones the session never opened.
- The stored snapshot envelope version moved 2 → 3. Older envelopes are dropped rather than
  migrated, which costs nothing in practice: reaching this code at all requires a network
  navigation, and that same load rewrites them.
- Default View is now read from the Membership — it describes how one account experiences one
  Board — written through the column-level grant added with the Board schema. Both copies are
  written until `user_settings.default_view` is dropped, since writing one is how they diverge.
- Fixed a test-infrastructure bug worth recording: the `useTasks` Supabase mock returned a bare
  Promise from `select()`, so adding `.eq('board_id', …)` made the load resolve as an _empty board_
  rather than an error — the loudest possible failure reported in the quietest possible way. The
  mock is now both awaitable and chainable.

## [1.2.76] - 2026-08-13

### Internal

- Added the Board ownership foundation: `account_profiles`, `boards`, and `board_memberships`, plus
  `board_id`, `author_id`, `last_editor_id`, `author_kind`, and `revision` on `tasks`. Every account
  is backfilled with one board and an owner membership, every task is routed through it, and
  `default_view` is copied from `user_settings` onto the membership. **Additive only — no behaviour
  changes.** `tasks` policies still compare `user_id` to `auth.uid()`, so board containment is data
  integrity rather than access control; a test asserts that state deliberately so the authorization
  cutover is a visible change rather than a silent one.
- Hardened the signup trigger, which now seeds settings, profile, board, and owner membership in one
  transaction: `search_path` is empty rather than `public` (so no unqualified name in its body can
  be shadowed), and EXECUTE is revoked from `PUBLIC`.
- Added an account-deletion trigger, which the new check constraint made mandatory rather than
  optional. `board_memberships.account_id` is `on delete set null` and the table requires a null
  `account_id` to sit on an ended row, so deleting an `auth.users` row otherwise failed with
  `Database error deleting user` for every account. The trigger ends memberships and drops private
  boards first, reads `old.id` rather than `auth.uid()` because deletion runs administratively, and
  carries the sole-owner-of-a-shared-board refusal that must already be correct on the day the first
  board is shared.
- Added a temporary trigger routing board-less task inserts to the account's single board, so the
  currently-deployed client keeps working. **Dropping it is the stale-client fail-closed mechanism**
  and belongs to the release that enables board creation; until then it is only correct because
  every account has exactly one board.
- Extended the nightly backup verification to assert the three board tables are in the data dump and
  that the schema dump defines the lifecycle functions. Both guard the same failure: a bundle that
  verifies clean and restores into a database where no task belongs to a reachable board, because
  `data.sql` disables triggers and foreign keys during load.
- No `app_private` schema yet, deliberately. Measured on a local stack: only the co-member predicate
  needs a security-definer helper (it recurses on its own table), a policy calling into a private
  schema requires the calling role to hold `USAGE` and `EXECUTE` or the query dies outright, and
  what actually keeps a schema off the Data API is `[api] schemas`, not schema `USAGE`.

## [1.2.75] - 2026-08-13

### Internal

- Added the security harness that the board-ownership work will be built against, ahead of any
  schema change. Four new database assertions: every realtime-published table is keyed on uuid only
  (the machine-checkable half of the publication rule — DELETE fan-out caps its payload at the
  primary key, so a `text` PK there would broadcast a meaningful value to every subscriber, and a
  published table with no PK stops delivering deletes at all), plus three strict-equality baselines
  recording today's posture: every function in `public` with its definer flag, `search_path`, and
  ACL; every schema reachable by the Data API roles, which is what will notice if the planned
  `app_private` schema is ever granted `USAGE`; and every policy that applies to `PUBLIC` because it
  names no role. Each baseline was verified to fail against a deliberately violated schema, not
  merely to pass against the current one.
- The three baselines record known weaknesses rather than a clean bill of health: `handle_new_user`
  is `security definer` with `search_path=public` rather than an empty path, both functions are
  EXECUTE-able by `PUBLIC` through PostgreSQL's default, and all seven legacy policies target
  `PUBLIC`. All are behaviourally safe today for reasons stated in the file, and each stops being
  safe at a known point in the board work. Nothing about production behaviour changed.
- Added `src/board/`: pure `BoardRole` → capability mapping and the Board command failure
  vocabulary (`last-owner`, `stale-revision`, `membership-ended`, `board-deleted`, `unknown`),
  modelled on the `authOutcome` seam. An unrecognized role grants nothing rather than defaulting to
  the least-privileged known role, since an unknown role means the client is older than the schema
  and any default invents an authority level nobody granted. These are UI affordances, explicitly
  not an authorization boundary — RLS remains the only one.

## [1.2.74] - 2026-08-13

### Internal

- Corrected the custom-labels roadmap item (4.2) to be board-scoped from its first migration —
  `labels.board_id`, never `labels.user_id`. The previous account-owned schema reads as the cheaper
  start and is not: boards force per-board labels, so it would be built, backfilled, and migrated
  again, with a window where a label's owner and its tasks' owner are separate columns that must
  agree — the same two-ownership-models trap that v1.2.73 removed from 6.2, one table over. The
  dependency between the two items is also inverted and narrowed: labels need only the
  `boards`/`board_memberships` foundation, not the whole boards epic, and are interleaved with it
  rather than sequenced before it. Noted the priority consequence explicitly: 4.2 is P2 and can no
  longer start before P3 work begins.

## [1.2.73] - 2026-08-13

### Internal

- Split the shared-boards roadmap epic into "multiple private boards" (6.2) and "shared /
  collaborative boards" (6.4), and replaced its data model. The previous entry proposed
  `tasks.board_id` with `NULL = personal board`; that preserves two task-ownership models
  indefinitely, so every reader, policy, realtime filter, snapshot, and export path would have to
  handle both forever. Containment is now a NOT NULL `board_id` with a backfilled board per account,
  and `board_memberships.role` ships from the first migration rather than being retrofitted under
  live policies. The split also moves the feature-flag dependency (5.4) off the private-boards work,
  which needs no gating, and onto sharing, which is the first change that reaches another person.

## [1.2.72] - 2026-08-12

### Internal

- Added compile-checked and interactive prototypes for dnd-kit's successor 0.5 API, preserving the
  existing pure reorder seam across desktop calendar and kanban moves, empty lanes, multi-hop drags,
  optimistic self-target drops, and filter-disabled dragging. The successor packages are pinned as
  development-only dependencies; the production adapter remains unchanged pending real-device iOS
  and Android long-press/scroll verification. (#156)
- Moved the Playwright E2E project and its authentication setup from the repeatedly crashing legacy
  Chromium headless shell to Playwright's regular Chromium build and new headless mode, while
  preserving the zero-retry CI policy.

### Docs

- Recorded the legacy-to-successor API map, browser verification evidence, compatibility gaps, and
  the exit criteria for a future production migration.

## [1.2.71] - 2026-08-12

### Internal

- **Dependency update:** `@testing-library/jest-dom` 7.0.0 → 7.0.1, completing the routine
  development-dependency update batch tracked in #155. No application behavior changed.

## [1.2.70] - 2026-08-12

### Fixed

- Patched the build-only `brace-expansion` dependency from 5.0.7 to 5.0.9 and its nested copy from
  2.1.2 to 2.1.4, resolving the reported denial-of-service advisories. No application dependency or
  source code changed. Closes #154.

## [1.2.69] - 2026-08-12

### Internal

- **Dependency update:** `pg` 8.22.0 → 8.23.0 (including `pg-protocol` 1.15.0 → 1.16.0).
  No application behavior changed. (#159)

## [1.2.68] - 2026-08-12

### Fixed

- Week view now uses the same themed scrollable grid as Calendar view, restoring the intended thin
  theme-matched scrollbar when its seven-day desktop layout overflows.

### Internal

- Removed unreachable drag-highlight branches and unused toolbar regions from the chrome styling
  interface, and added direct mobile layout coverage for Calendar, Week, and Board views. The
  responsive view modules remain separate because each concentrates a tested mobile layout fork.
  Closes #139.

## [1.2.67] - 2026-08-12

### Internal

- Replaced `Board`'s task-operation prop surface with a `TaskBoardContext` seam backed by
  `useTasks` in production and an in-memory adapter in component tests. `Board` now has four
  account-setting/navigation props, while card and add actions are consumed through an internal
  `BoardActionContext` instead of a handler bag relayed through every view. The raw React task
  setter is now private behind the narrower `previewReorder(next)` drag command. No application
  behavior changed. Closes #137.

## [1.2.66] - 2026-08-11

### Internal

- **Dependency updates:** `@types/pg` 8.20.4 → 8.21.0 and Supabase CLI 2.112.0 → 2.113.0.
  No application behavior changed. (#157)

## [1.2.65] - 2026-08-10

### Internal

- **Dependency updates:** `@types/node` 26.1.2 → 26.2.0 and Supabase CLI 2.111.0 → 2.112.0.
  No application behavior changed. (#153)

## [1.2.64] - 2026-08-10

### Internal

- Upgraded the project compiler from TypeScript 6.0.3 to the stable TypeScript 7.0.2 native
  compiler. The existing project-reference graph and compiler options remain compatible without
  source or configuration changes.

## [1.2.63] - 2026-08-10

### Internal

- Replaced ESLint completely with Oxlint and enabled `oxlint-tsgolint`'s TypeScript 7-powered
  type-aware rules. Oxlint now owns core, TypeScript, Hooks, React Refresh, and React Compiler
  diagnostics; the migration also fixed the newly exposed promise and unsafe-value findings,
  removed the TypeScript 7 Dependabot hold, added `lint:fix`, and kept Prettier unchanged.

## [1.2.62] - 2026-08-10

### Internal

- **Dependency updates:** `@supabase/supabase-js` 2.112.0 → 2.112.2, `@types/pg` 8.20.3 →
  8.20.4, and Vite 8.2.0 → 8.2.1. No application behavior changed. (#148)

## [1.2.61] - 2026-08-09

### Internal

- The ship workflow now evaluates every branch as a major, minor, or standard build release before
  computing the changelog version. It classifies the shipped compatibility and user impact rather
  than diff size, chooses the highest level in a mixed change, and requires confirmation before a
  new major or minor release line updates package metadata.

## [1.2.60] - 2026-08-09

### Internal

- **Deleting a task now passes only an id across the seam.** `TaskEditor`'s `onDelete` takes
  `(id, scope?)`, `Board` forwards it, and `useTasks.deleteTask` resolves the row from its own
  state. An unknown id is a no-op — which is what an already-deleted-elsewhere row looks like.
  Closes #132.
- That issue asked whether deleting should act on the edited draft or on the stored task, since the
  editor passed a whole `Task` and the two differ. Neither was chosen: both answers left the same
  hazard, because `onDelete(task: Task)` promised far more than the delete path uses — it reads only
  `id`, `recurParentId`, `recurOriginDay` and `day` — so any field read from it later would silently
  start depending on unsaved edits, with nothing failing. Narrowing the interface removes the
  question rather than answering it.
- It is also more correct than either option was: `initial` is not the stored row, because
  `Board.openTask` merges the template's `recurFreq`/`recurInterval`/`recurUntil` onto an instance
  before handing it to the editor.

**No behaviour changes**, user-visible or otherwise. The original bug was inert: of the four fields
the delete path reads, only `day` is editable in the modal, and it is reached only through
`instanceOrigin`'s `recurOriginDay ?? day` fallback — which `20260630130000_recur_origin_day.sql`
backfilled for every instance that had a day. This is a latent-hazard fix.

## [1.2.59] - 2026-08-09

### Fixed

- **A "this occurrence or all future?" prompt dismissed by going offline came back when the
  connection recovered.** The prompt was gated on `scopePrompt && !readOnly`, which hid it without
  clearing it, so reconnecting re-opened a prompt the user never re-triggered — in the middle of
  whatever they were doing next. The existing test only checked that it disappeared, so the return
  trip went unnoticed.

### Internal

- **The task editor's decisions are now a pure module.** `src/data/editIntent.ts` owns `cleanDraft`,
  `changedTaskKeys`, `onlyPerOccurrenceChanged`, `PER_OCCURRENCE_FIELDS`, and the two decisions the
  Save and Delete buttons make (`intendSave` / `intendDelete`). `series.ts` decides _which
  occurrences_ an operation touches; this decides _whether the editor may proceed at all_ and
  _whether it has to ask first_. Closes #138.
- Those functions were private to a 739-line `TaskEditor.tsx`, so all eight of its tests reached
  them by rendering the modal and clicking through with `userEvent` — and the fail-safe property
  documented on `changedTaskKeys` (drifting checklist key order must over-show the prompt, never
  suppress it) was asserted by nothing, because there was no way to call the function. It now has
  20 direct tests. Suite: 511 → 532.
- Two facts that were part of the editor's real interface but not its declared one now live in
  types: `onSave`'s scope is **definite** for a recurring instance (it used to be `undefined` on the
  per-occurrence-only path, and `Board` had to know that meant "this occurrence"), and `onDelete`
  receives `initial` rather than the edited draft.
- That second one — modal edits being discarded on delete — is **unchanged**. It is #132, which is
  still undecided; `intendDelete` now owns the decision with the tradeoff written down, and a test
  pins the current answer, so resolving it means changing one function and one test instead of
  hunting two call sites.
- `ScopePrompt` is its own component, and `editorChrome.ts` holds the palette and control styles it
  shares with the editor. It could not be extracted before: it read `panelBg`, `fg`, `border`,
  `sub`, `fieldBg` and `btn` straight out of the editor's closure. `TaskEditor.tsx`: 739 → 629 lines.

Aside from the prompt fix above, no user-visible behaviour changes.

## [1.2.58] - 2026-08-09

### Internal

- **The recurring-series model now lives in one module.** `src/data/series.ts` owns occurrence
  identity (`instanceKey`), instance construction (`makeInstance`, `pendingInstances`), scope
  resolution (`resolveSave` / `resolveDelete`), and a pure **plan** for each series operation — the
  next board, the next templates, the rows to upsert, the deletions to run, and the ids to mark as
  this client's own writes. `useTasks.runPlan` is the only effectful part left, and
  `src/data/recurrence.ts` becomes the pure date core underneath. Closes #135.
- The three scope operations were a 207-line block inside `useTasks` that **no test reached** —
  `deleteSeriesFuture`, the branchiest function in the data layer, had none at all — while the
  cheap date arithmetic in `recurrence.ts` had 22 tests. The decisions now have 30, covering
  skip-by-origin rather than by a dragged card's day, the whole-series delete branch resisting a
  card dragged before the anchor, and per-occurrence progress (`pinned` / `status` / `done`)
  surviving an all-future edit. Suite: 481 → 511 tests.
- `instanceKey` had been defined identically in `useTasks.ts` and `realtime.ts`, each with a comment
  claiming to mirror the `(recur_parent_id, recur_origin_day)` unique index. One definition now.
- `pendingInstances` takes the board as a **required** argument. It replaced a default that read a
  ref whose own docstring called it unsafe — `setTasks` writes that ref inside a deferred React
  updater, so passing it straight after a load makes every occurrence look missing and re-inserts
  rows that already exist (`23505`). Three of the four call sites took that default, untested.
- `FailureHandling` deliberately carries two independent fields (`abort` and `recover`), because the
  existing behaviour answered them independently: a failed content upsert aborts the trim that
  follows it, while a failed `recurSkip` write must _not_ stop the occurrence being deleted.
- `Board` loses three props and no longer encodes any recurrence rule — including stripping the rule
  fields on the this-occurrence save path, which had been enforced by a comment. `useTasks` exposes
  `saveTask(orig, draft, isNew, scope)` and `deleteTask(task, scope)` in place of the five members
  the editor used to need, and `RecurScope` moved to the data layer that acts on it.
- Template rows in the delete plans are now written by the same upsert batch as everything else,
  where they had been a lone `.update().eq()`. `updateSeries` already upserted its template, so this
  makes one path out of two rather than introducing a new one.

No user-visible behaviour changes.

## [1.2.57] - 2026-08-09

### Fixed

- **Settings stopped syncing across devices after a dropped connection, and never recovered.**
  `useSettings` subscribed to realtime but had no reconnect path at all — its entire subscription
  tail was `.subscribe()`, with no status callback, no backoff, and no `visibilitychange`/`online`
  catch-up. A settings channel that errored (typically after a phone slept) stayed dead for the
  rest of the session while the board kept syncing happily, so theme, default-view, week-start and
  timezone changes made on another device silently stopped arriving, with nothing on screen to say
  so. The board hook had all of this; the docs described the two as symmetric. Closes #130.
- A signed-out visitor no longer fires a `tasks` select. `useTasks.reload` had no `userId` guard
  (the settings side has had one since it was hoisted above `<Routes>`), so the public landing page
  issued a query that RLS answered with an empty array.

### Internal

- **Realtime sync is now one module rather than two divergent copies.**
  `src/data/useSyncedTable.ts` owns the per-user `postgres_changes` channel, echo suppression for
  this client's own writes, reconnect with capped exponential backoff, and tab/network catch-up.
  `useTasks` and `useSettings` are its two adapters. Closes #134.
- Echo suppression had diverged into two schemes with two TTLs — a per-id `Map` at a named 5000 ms
  in one hook, a single timestamp against a bare `3000` in the other. There is now one registry
  (`useOwnWrites`) with one TTL.
- The `userId`-reads / `hasSession`-writes rule is now `canPersistSnapshot()` in
  `src/data/snapshot.ts`, with a docstring explaining why each of its five clauses is load-bearing.
  It previously had two implementations and three prose copies, one of which passed the rule as a
  positional boolean argument named `persistSnapshot`.
- Newly testable, and previously unreachable in _either_ copy because both test mocks fired
  `'SUBSCRIBED'` unconditionally: the backoff curve and its 30 s cap, reconnect after
  `CHANNEL_ERROR`/`TIMED_OUT`/`CLOSED`, backoff reset after a successful resubscribe, a backoff
  timer firing after unmount, `visibilitychange` catch-up, and own-write TTL **expiry** — the old
  suppression test only proved the inside-TTL case, so a registry that never expired would have
  passed. Suite: 461 → 481 tests.

## [1.2.56] - 2026-08-09

### Internal

- **Every drag-and-drop decision now lives in a pure module.** `src/dnd/resolveDrop.ts` holds
  `modeForView`, `containerOf`, `isBelowOver`, `insertionIndex`, and a `resolveDrop` session
  reducer that accumulates the touched lanes and `didMove`; it imports nothing from
  `@dnd-kit/core`. `src/dnd/useBoardDnd.ts` is reduced to sensors, event mapping, and React state,
  and `src/dnd/reorder.ts` keeps only the splice math. The seam had been drawn at "pure vs impure"
  rather than "hard vs easy", so the thoroughly-tested half was the trivial half. Closes #136.
- Removed `findContainer` and `reindex` from `src/dnd/reorder.ts`. Neither had a production call
  site, and between them they carried 7 of that file's 17 tests. `findContainer` also _disagreed_
  with the shipped inline copy in the wiring: it returned `undefined` for an id matching no task,
  where the real rule returns the id itself — which is the only reason dropping onto an empty lane
  works, since dnd-kit registers an empty lane as a droppable whose id is the lane.
- Newly covered, none of it previously tested: the empty-lane container fallback, the
  unmeasured-rect "insert above" default, all three `insertionIndex` branches, the within-lane
  reorder that settles on drop, multi-hop touched-lane accumulation across three lanes, `agenda`
  mapping to `'day'`, and `didMove` surviving an event that resolves to no move. Suite: 444 → 461
  tests.
- Documented in `AGENTS.md` why `useBoardDnd` must receive the **unfiltered** board: passing
  `visibleTasks` would hand contiguous `0..n-1` indices to the visible tasks in a touched lane
  while hidden ones kept theirs, colliding orders rather than merely narrowing the drag.

No user-visible behaviour changes; the `BoardDnd` interface is untouched and `Board.tsx` is
unchanged.

## [1.2.55] - 2026-08-09

### Changed

- **The auth pages no longer call `supabase.auth` — `src/auth/authGateway.ts` is now the only
  module that may.** Seven of the ten call sites lived in `Login`, `ResetPassword`, and
  `AuthConfirm`, which is why the refuse-to-redeem guard had three encodings, the error policy
  four, and the redirect rule five. Every `AuthGateway` method resolves an outcome and never
  rejects, and no GoTrue error type crosses the seam: `src/auth/authOutcome.ts` maps stable
  `error_code`s to an `AuthFailureReason` union this app owns, keeping the vendor's own text only
  for codes it doesn't recognize. Closes #133.
- **Sign-in, sign-up, and reset failures now render this app's copy instead of raw GoTrue strings**
  ("Invalid login credentials" → "That email and password don't match an account."). The
  bad-credentials message deliberately does not distinguish email from password, so the form can't
  be used to enumerate accounts.
- `AuthProvider` takes the gateway as an injectable prop and exposes the auth actions on its
  context; its value object and action identities are now memoized rather than rebuilt each render.
- The password policy (minimum length and the rule sentence) moved to `src/auth/passwordPolicy.ts`.
  It was duplicated across `Login` and `ResetPassword`, the second carrying a comment noting it was
  a copy of the first.

### Fixed

- **A password-reset or signup-confirmation link that couldn't reach the server left the page on a
  spinner forever.** Neither `verifyOtp` call site had a `.catch`, so a rejected fetch was an
  unhandled rejection — and because the single-use token is scrubbed from the URL before
  redemption, a reload couldn't recover either. Both pages now distinguish "couldn't reach the
  server — your link hasn't been used" from "invalid or expired", which are very different
  instructions for the user. Closes #131.
- `ResetPassword` told a signed-in visitor arriving with **no link at all** that "this reset link
  wasn't used". The refusal copy now splits on whether a link was actually present.
- `?token_hash=` (empty value) counted as a token in one branch and as no token in another, so the
  page could refuse a link it simultaneously reported as missing.
- A failed `getSession()` used to leave `AuthProvider` loading forever, stranding the whole app on
  a spinner; it now degrades to signed-out.

### Internal

- Auth page tests render the **real** `AuthProvider` with `fakeAuthGateway()` (the second adapter
  at the seam) instead of hand-built `vi.mock` factories shaped like each page's call list —
  `Login.test.tsx` had been stubbing 3 of the auth context's 6 members while its siblings stubbed
  6, with nothing to catch the drift.
- `verifyOtpContract.test.ts` moved from `src/lib/` to `src/auth/`, beside the `redeemToken` method
  whose ordering contract it pins, and now imports `GoTrueClient` from `@supabase/supabase-js`
  rather than the undeclared transitive `@supabase/auth-js`.
- Suite grows from 406 to 444 tests, including a pure decision table for the session-fixation guard
  and a gateway suite asserting that no action rejects.

## [1.2.54] - 2026-08-08

### Docs

- Added `docs/agents/` (`issue-tracker.md`, `triage-labels.md`, `domain.md`) plus an `## Agent
skills` section in `AGENTS.md`, configuring where third-party Claude Code skills such as
  `triage`, `to-tickets`, and `to-spec` read and write: GitHub Issues on this repo via the `gh`
  CLI, the default five-role triage label vocabulary, and a single-context `CONTEXT.md`/`docs/adr/`
  layout for domain docs (neither exists yet — created lazily by `/domain-modeling`). No app
  behavior, commands, or architecture changed.

## [1.2.53] - 2026-08-07

### Changed

- **Skills now sync `.agents/skills/` → `.claude/skills/`, the opposite direction from before.**
  A skills-sync installer had started writing real skill files straight into `.agents/skills/<n>/`
  and symlinking `.claude/skills/<n>` back to them, which broke two ways at once: the sync script's
  directory walker reports a symlinked directory as `isSymbolicLink()`, not `isDirectory()`, so it
  silently treated each linked skill as a single file and crashed reading it as one (`EISDIR`); and
  `git config core.symlinks` is `false` on a stock Windows checkout, so `git add` on a symlinked
  skill walks through it and stages the target's file contents under the link's path, duplicating
  every byte instead of recording a link. `.agents/skills/` is now the authored tree (where the
  installer already writes) and `.claude/skills/` is generated from it — matching how subagents
  already work in the other direction (`.claude/agents/` authored, `.codex/agents/` generated). The
  previously-symlinked `ship` skill's authored copy moved to `.agents/skills/ship/` accordingly.
- `scripts/sync-codex.mjs`'s directory walker now throws immediately on any symlink it finds, in
  either generated tree, instead of reproducing either failure mode above.
- A generated `SKILL.md`'s "do not edit" banner moved from a line of prose after the frontmatter to
  a YAML comment on line 2 of the frontmatter itself (line 1 stays `---`), and
  `scripts/sync-codex.mjs`'s minimal frontmatter parser now tolerates `#` comment lines to match.

### Internal

- `.prettierignore` now lists `.codex/` and `.claude/skills/` as generated trees, alongside the
  existing `.claude/ is authored` note in AGENTS.md.

## [1.2.52] - 2026-08-07

### Internal

- **Dev-dependency bumps** (Dependabot, `npm-minor-and-patch` group): `@testing-library/user-event`
  14.6.1 → 14.6.3, `typescript-eslint` 8.65.0 → 8.66.0. No runtime dependencies changed. (#126)

## [1.2.51] - 2026-08-06

### Internal

- **Dependency bumps** (Dependabot, `npm-minor-and-patch` group): `@supabase/supabase-js` 2.111.0 →
  2.112.0 (runtime), `globals` 17.8.0 → 17.9.0 (dev). (#125)

## [1.2.50] - 2026-08-04

### Internal

- **Dev-dependency bump (transitive):** `fast-uri` 3.1.4 → 3.1.5, pulled in via `ajv`. No direct
  dependency changed. (Dependabot, #124)

## [1.2.49] - 2026-08-04

### Internal

- **Dev-dependency bump:** `@playwright/test` 1.62.0 → 1.62.1 (Dependabot, `e2e-toolchain` group).
  (#122)

## [1.2.48] - 2026-08-04

### Internal

- **Dependency bumps** (Dependabot, `npm-minor-and-patch` group): `supabase` CLI 2.110.0 → 2.111.0,
  `@types/pg` 8.20.0 → 8.20.3, `@types/react` 19.2.17 → 19.2.18, `@types/react-dom` 19.2.3 →
  19.2.4, `@vitejs/plugin-react` 6.0.4 → 6.0.5, `vite` 8.1.5 → 8.2.0 — all dev tooling. No runtime
  dependencies changed. (#123)

## [1.2.47] - 2026-07-31

### Fixed

- **Accessibility: every text colour in the app now meets the WCAG AA contrast standard.** This
  clears all 16 remaining `color-contrast` findings from the a11y baseline, in two passes. First,
  three imperceptible near-miss nudges: the brand purple darkens slightly (`#7c5cff` → `#7452ff`,
  fixing the landing call-to-action, the sign-in button, and the Aurora view switcher), Corkboard's
  secondary toolbar text gets a touch more opacity, and the inbox Privacy/Terms links a touch more
  ink. Second, the genuinely-failing colours: Neon's accent red darkens (`#FF4D2E` → `#CD4128`) so
  its white button text reads, its today number becomes a brighter red on the yellow cell, its
  out-of-month day numbers switch from faint brown to a readable neutral (they were at barely half
  the required contrast), blue task cards darken so their white ink reads, and the inbox hint text
  darkens. Aurora's today number becomes a lighter purple that reads against the dark cell. Every
  new value was computed against the WCAG formula with margin, not eyeballed.

### Changed

- Today's day number gets its own theme token (`numTodayFg`) instead of reusing the accent: the
  accent doubles as a button background under white text, and the two roles pull in opposite
  contrast directions (Neon needs a brighter red for the number than the button; Aurora needs a
  lighter purple).
- The nine `nested-interactive` findings (the drag wrapper's `role="button"` around each card's pin
  and done buttons) are recorded as an **accepted violation**: the two remedies were evaluated and
  declined for now, and the reasoning lives in the `tests/e2e/a11y.spec.ts` header. The a11y
  baseline now holds only those three entries.

## [1.2.46] - 2026-07-30

### Fixed

- **The sign-in, password-reset and confirm-email pages no longer overflow sideways on a phone.**
  The wordmark was pinned to a fixed height with no way to shrink, so it was wider than its own card
  at every screen size and pushed the page 59px past a 390px viewport. The logo is now fluid; it
  renders about 10% smaller on a desktop, where it had been overflowing its card.

### Changed

- `color-contrast` findings now log the colours behind them (`#8a8a8a on #f4e4c1 — 2.9:1`), so a
  failure says which colours to fix rather than only where. The a11y baseline format is unchanged.
- `npm test` now checks that every surface the a11y suite claims to scan has a real test behind it.
- `tests/e2e/smoke.spec.ts` now asserts that no public route overflows horizontally at phone width.

## [1.2.45] - 2026-07-30

### Fixed

- **Accessibility: every page now has landmarks and a level-one heading.** The board exposes
  `banner` / `search` / `main` / `complementary`, the two filter selects and the search box have
  accessible names, and the login, settings and legal pages have a `main` landmark. This clears 177
  of the 202 violations the a11y baseline recorded.
- The settings page was never actually being scanned for accessibility — the check raced the page
  load and measured the loading spinner, which axe treats as an open modal and therefore exempts
  from the page-level rules.

### Changed

- The a11y baseline records per-surface, per-rule counts instead of CSS selector paths, so it is no
  longer invalidated by unrelated UI changes (810 lines to 42). Counts are asserted by strict
  equality: a count that falls means the baseline is stale and the lower number should be committed.
- `@axe-core/playwright` and `@playwright/test` are isolated in their own Dependabot group.

## [1.2.44] - 2026-07-30

### Security

- **The end-to-end test debugging files are now encrypted before they are uploaded.** When one of
  those browser tests fails, it saves a recording of the run to help diagnose it. That recording
  turned out to include the login token for the dedicated test account, written out in full — and
  because this repository is public, anything the build uploads can be downloaded by anyone. The
  exposure was small (the token stops working after an hour, and it only ever had access to that one
  throwaway test account, never to anyone's real data), but a working credential should not be
  sitting in a world-readable file at all. The recording is now scrambled with a password before it
  leaves the build, the same way the nightly database backups have been since v1.2.25. If that
  password is missing the recording is **discarded rather than uploaded**, so the failure mode is
  losing a debugging aid instead of leaking a credential.

## [1.2.43] - 2026-07-29

### Internal

- Every pull request now loads the real deployed site in a browser and checks that it still works.
  Until now the automated tests all ran against mocks, which meant a whole class of problem was
  invisible: anything that only breaks on the real hosting. That is not hypothetical — the bug that
  silently replaced the site's fonts with system defaults shipped **twice**, because it cannot be
  reproduced locally and only affects people on their _second_ visit. The new checks catch it, along
  with sign-in, creating a task and having it survive a reload, and the board still rendering from
  its saved copy when the server cannot be reached.
- Added an accessibility check to the same run. It scans six screens — the landing page, sign-in,
  settings, and the board in all three themes — and records the 202 issues that exist today so it
  can flag anything **new**. Fixing the existing ones is deliberately separate work; this stops the
  count growing in the meantime.

## [1.2.42] - 2026-07-29

### Security

- Closed a latent hole in how new database tables get exposed. The database was still carrying a
  rule, inherited from an older Supabase default, that automatically granted read **and write**
  access on every newly created table to both signed-out visitors and any signed-in account. No
  existing data was ever exposed — every current table is protected by row-level security — but
  any table added in future would have arrived wide open, with nothing preventing a leak except
  remembering to switch that protection on. New tables are now unreachable until access is
  granted deliberately, which fails loudly instead of silently.
- Added a test that creates a real table and checks what access it lands with, so the protection
  above cannot quietly regress.

## [1.2.41] - 2026-07-29

### Docs

- Corrected three claims left over from the RLS test work. The grants migration said production's
  privileges had been confirmed, when only a local stack was ever inspected — and cited
  `pg_default_acl`, which is a template consulted when a table is created and grants an existing
  table nothing. Whether production still carries permissive default-ACL entries from before the
  Data API change is now recorded as an open question in the roadmap, because the CI job cannot
  answer it: that job always builds a fresh database, whose defaults are already restrictive.
- The roadmap said the `RLS` job had never run. It ran on the previous release and passed, so the
  remaining step is promoting it to a required check.

## [1.2.40] - 2026-07-29

### Internal

- Row-Level Security — the only thing isolating one account's tasks and settings from another's —
  now has automated tests. They run against a real local Postgres, covering cross-user isolation,
  forged ownership on insert and update, anonymous access, and four schema-wide checks that fail
  if any future table ships without RLS, without a policy, or without its Data API grants.
- Data API grants are now explicit in a migration. Supabase is retiring the compatibility setting
  that auto-exposed new tables on 2026-10-30; without this, any table added after that date would
  have been unreachable by the app despite correct RLS policies.

## [1.2.39] - 2026-07-29

### Internal

- **`jsdom` (dev) 29.1.1 → 30.0.1.** (#103)

## [1.2.38] - 2026-07-29

### Internal

- **`@supabase/supabase-js` 2.110.8 → 2.111.0.** (#110)

## [1.2.37] - 2026-07-28

### Fixed

- Returning visitors were being served the site in fallback system fonts. The service worker's
  request for the Google Fonts stylesheet was blocked by a too-narrow `connect-src`, and because
  the worker's cache-first path had no failure fallback, the whole stylesheet failed for every
  page it controlled. First-time visitors never saw it — the worker only takes over from the
  second visit onward, which is why it survived a preview-deploy check.
- The service worker now degrades instead of breaking when it cannot fetch a cacheable asset: it
  retries the cache ignoring the query string, then gives up on that one asset rather than failing
  the page.
- Cloudflare Web Analytics now actually collects. Its injected beacon had been blocked by
  `script-src` since it was enabled, so it had never reported anything.

## [1.2.36] - 2026-07-28

### Added

- Settings → Dates: choose which day your week starts on (Sunday, Monday, or Saturday) and set your
  timezone. The timezone decides which day counts as "today" for the board's today highlight,
  overdue badges, and roll-forward; "Automatic" follows whatever browser you are on.
- Exported backups now include the week start and timezone alongside the theme and default view, so
  a downloaded file is a complete record of your settings. Import is unchanged — it still restores
  tasks and repeating series only.

### Fixed

- A board left open across midnight now rolls over to the new day on its own instead of keeping
  yesterday highlighted until a reload.
- The week view's weekday labels are derived from each cell's real date, so they stay correct when
  the week does not start on Sunday.

## [1.2.35] - 2026-07-27

### Fixed

- **Firefox rendered a bulky, unthemed platform scrollbar inside day cells, the inbox, and kanban
  columns.** The app's only scrollbar styling was the `::-webkit-scrollbar` block in `index.css`,
  which is a webkit/blink pseudo-element that Firefox ignores outright — so every scrollable
  surface fell back to the OS default, light and heavy against a dark board and matching no theme.

  Scrollbars are now themed the same way as everything else: `scrollbars(conf)` in
  `theme/chrome.ts` sets the **standard** `scrollbar-width: thin` and a per-theme
  `scrollbar-color`, and is spread into every container that can overflow — the month grid, a day
  cell's note list, the inbox list, a kanban column, and the two mobile-only scrollers in
  `WeekView`/`CalendarView`. Standard properties are expressible in an inline style object, so this
  fits the existing inline-style theming rather than working around it, and the new `scrollThumb`
  token gives each theme its own thumb (warm ink on cork, flat near-black on brutal, cool light on
  glass) instead of one shared grey.

  The `::-webkit-scrollbar` rules stay as a fallback for engines without standard support (Safari
  < 18.2, Chrome < 121). Where both are understood the standard properties win, so on a current
  browser the thumb is now theme-coloured rather than the old fixed grey, and one pixel wider.

  Worth recording, since it was the reported suspicion: the scrollbars **appearing** is not new and
  was not caused by the public landing page. `overflow: auto` on a day cell's note list dates to the
  original calendar-view commit, and the landing-page change touched no board sizing file — its only
  `TaskCard` edit swaps a `<button>` for a `<span>` when no handler is passed, which the real board
  never does. Two cards exceeding a fixed-height month cell has always scrolled; only the styling
  was broken.

## [1.2.34] - 2026-07-27

### Added

- **Installable, offline-readable PWA.** The app now has a web manifest (name, standalone display,
  a maskable icon) and a hand-authored service worker, so it can be added to a phone's Home Screen
  and still shows your board with no network. `vite-plugin-pwa` runs in `injectManifest` mode —
  workbox ships nothing at runtime; every caching rule in `src/sw.ts` is code we wrote and can
  reason about. **Navigations are network-first, always**: a service worker is the one deployed
  artifact a merge to `main` can't reach directly, and cache-first navigation would let a bad
  deploy make itself permanent on any device that had already installed the worker. Only
  content-hashed build assets and the two Google Fonts hosts are cache-first. `*.supabase.co` is
  never written to any cache, over `https` or `wss` — a cache is a bucket shared by every profile
  on the device, and caching an authenticated response would leak one user's data to the next
  (`src/sw/policy.ts`, unit-tested in `src/sw/policy.test.ts`, since `src/sw.ts` itself can't run
  under jsdom).

  Offline read is a last-known snapshot, not a live sync: `src/data/snapshot.ts` keeps two
  versioned `localStorage` envelopes (board — tasks, hidden recurrence templates, `savedAt`; and
  settings), each keyed to the signed-in user id and cleared on sign-out. `useTasks` writes the
  board snapshot after every successful server load and, on a **failed** load, hydrates from it
  read-only — deliberately skipping recurrence `materialize()`, since replaying it against
  snapshot data would insert duplicate instances and hit `tasks_recur_instance_uniq` (Postgres 23505) the moment the real load succeeds. `useSettings` falls back to its own snapshot on a
  failed load rather than silently resetting the theme to defaults. While hydrated from a
  snapshot, the board is read-only (an offline banner; drag, add, and per-card done/pin are all
  disabled) via a small `OfflineContext`. A new-version toast (`UpdatePrompt`) offers a waiting
  worker without ever auto-reloading a tab out from under someone.

  Rollback path if a bad worker ever ships: `docs/runbooks/service-worker-rollback.md`.

### Fixed

Several defects surfaced during implementation, all found by writing tests or by review before
merge — worth recording because they show what "offline read" actually required, beyond the
service worker itself:

- **The offline fallback was wired to `ProtectedRoute`, which never guards the board.**
  `ProtectedRoute` wraps only `/settings`; the board lives at `/` behind `HomeRoute`, which makes
  its own `session ? <BoardPage/> : <Landing/>` decision and never consulted the offline branch at
  all. The feature was inert at the one route it exists for until `HomeRoute` got the same
  `!online && !passwordRecovery && hasBoardSnapshot(...)` branch, in the same relative order as its
  existing password-recovery guard — the two guards must stay mirrored or this regresses silently
  again.
- **`BoardPage` and `SettingsPage` both re-derived their own gate from `session`/`user`,** which is
  `null` on exactly the offline-boot path `ProtectedRoute`/`HomeRoute` now admit. `BoardPage` spun
  on its loading spinner forever instead of showing the hydrated snapshot; `SettingsPage`'s `!user`
  check did the same. Both now gate on a resolved `userId` (the session id, else
  `readLastUserId()`) — the id the data layer already keys off — instead of re-answering "are we
  signed in" a second time.
- **A stale `ma-last-user` widens what a signed-out visitor's landing-page mount does.**
  `SettingsProvider` sits above the router so `/` and `/settings` share one settings fetch and
  channel; its no-op guard on an empty `userId` only covers a visitor who never signed in on this
  device. Someone whose session vanished without a `SIGNED_OUT` event (the exact case this feature
  exists for) still has a remembered id, so returning online while still signed out now fires a
  `user_settings` query and opens a realtime channel from the public landing page. Not a leak — RLS
  scopes both to rows the caller owns, and an unauthenticated request returns nothing — but a real,
  deliberate behavior change from what the code comment used to claim, corrected and pinned by
  tests.
- **The `SIGNED_OUT` snapshot/last-user clearing — the privacy justification for storing task text
  at rest — had no test.** It works, but nothing would have caught a future refactor dropping it.
  Extended `AuthProvider.test.tsx` to assert both snapshot envelopes and `ma-last-user` are gone
  after sign-out.
- **`ProtectedRoute`'s offline branch didn't check `passwordRecovery`.** A lingering recovery flag
  from an interrupted flow could in principle ride the offline branch straight to the board,
  bypassing the "set a new password first" guard. Closed with the same `!passwordRecovery` check
  `HomeRoute` needed anyway.
- **The precache manifest can list `index.html` and `/index.html` as two different strings.**
  `vite-plugin-pwa`'s injected manifest emits root-relative URLs with no leading slash; deduping the
  precache list on the raw strings missed that `"index.html"` and the worker's own `SHELL` constant
  (`"/index.html"`) resolve to the same request, and `cache.addAll` throws `duplicate requests` on a
  batch containing two entries that resolve identically — failing `install` on every load. Fixed by
  resolving every entry to an absolute URL before deduping.

### Docs

- New living runbook: `docs/runbooks/service-worker-rollback.md` — how to recognize a stuck
  worker, the kill-switch worker that clears every cache and unregisters itself, how to ship it, how
  to confirm recovery, and the honest limit (a tab that never revisits keeps the old worker forever).
- `AGENTS.md` gained an Architecture subsection on the PWA/offline subsystem: the worker is
  authored, not generated; why navigations are network-first; the never-cache-Supabase rule and
  where its test lives; the `/sw.js` CSP scope; the two snapshot envelopes and sign-out clearing;
  and `tsconfig.worker.json` as a third project-reference sibling.
- `README.md` now mentions installability and offline read in the feature list.
- ROADMAP.md: item 3.1 (installable PWA + offline read) has shipped — removed from the Phase 3 list
  and the build-order table, recorded in the header paragraph alongside 5.1/5.2/5.3 and 5.7. Item
  3.2 (reminders) now depends on 4.1 only.
- Flagged for the next dated review in `private/`, not fixed here: storing task text at rest in
  `localStorage` (mitigated by clearing it on sign-out) is a new position for this app and belongs
  in the accepted-risk record, argued, rather than only inside this PR.

## [1.2.33] - 2026-07-27

### Docs

- **Audited `ROADMAP.md` against the code and corrected three sketches that had drifted from the
  repo they describe.** Every remaining item is genuinely unbuilt — that part held — but the
  implementation notes had aged badly in ways that would have misled whoever picked them up:
  - **6.1 (iCal feed)** planned to add "a new `Functions Test` CI job". That job already exists:
    `ci.yml` runs `deno test` from inside `supabase/functions`, and it is already required.
  - **5.6 (custom auth domain)** read "blocked on the Supabase plan decision". The decision was
    priced on 2026-07-26 — Pro at $25/mo plus a $10/mo per-project add-on — and went the other
    way: the nightly encrypted `pg_dump` shipped in v1.2.25 bought back Pro's strongest benefit
    for nothing. It is deferred **by** decision, not awaiting one.
  - **4.1 (week-start & timezone)** claimed "dates are effectively UTC today". They are
    browser-local: `lib/dates.ts` builds every `YYYY-MM-DD` from `getFullYear`/`getMonth`/
    `getDate` and `parseDay` returns a local `Date`, so a single-device user is already correct.
    What is actually missing is a _stored_ timezone, which is what the server-side reminder
    sender in 3.2 needs — an Edge Function has no browser to ask.

- **Two real gaps were tracked nowhere and are now roadmap items.**
  - **4.8, two-factor (TOTP) enrollment UI.** `supabase/config.toml` has `enroll_enabled` and
    `verify_enabled` true in production while nothing in `src/` calls `supabase.auth.mfa.*` — a
    capability live on the server that the app cannot reach. Needs no config change.
  - **5.8, leaked-password protection (HIBP).** The one open finding from the security reviews,
    previously visible only in the git-ignored `private/` directory, so the public roadmap implied
    it did not exist.

- **`AGENTS.md` had drifted the same way.** It described three board views where `ViewName` has
  four (calendar, week, agenda, kanban), omitted the `Landing` page shipped in v1.2.28, and still
  said `BoardPage` wires `useSettings(userId)` — v1.2.32 moved that to a `SettingsProvider` above
  `<Routes>`, with `useTasks` deliberately left un-hoisted so `BoardPage` stays lazy and keeps
  dnd-kit out of the entry chunk.

## [1.2.32] - 2026-07-27

### Changed

- **Settings load once per session instead of once per route.** `useSettings` was called
  independently by `BoardPage` (`/`) and `SettingsPage` (`/settings`). Those routes are mutually
  exclusive, so every navigation between them unmounted the hook: settings were refetched, the
  realtime channel was torn down and rebuilt, and — because both pages gate on `loading` with a
  full-page spinner — each trip to settings flashed one. A `SettingsProvider` mounted above
  `<Routes>` now owns that state, so there is one fetch and one channel per session and no spinner
  on the way to settings.

  Returning to the board still shows `Loading your board…`. `useTasks` is deliberately **not**
  hoisted alongside it: `BoardPage` is lazy-loaded precisely to keep dnd-kit and the board data
  layer out of the entry chunk, and lifting `useTasks` up would pull them back in.

  Because the provider sits above the router, it also mounts for signed-out visitors — so
  `useSettings` now no-ops on an empty `userId`. Without that guard every visitor to the public
  landing page would have fired a `user_settings` query for `user_id = ''`. A test pins it, along
  with the single-fetch/single-channel behaviour and the "used outside the provider" error.

  Measured cost: the settings hook moves out of the two lazy page chunks and into the entry chunk,
  which grows 465.7 → 467.3 kB (+0.5 kB gzip). `BoardPage` is unchanged at 90.6 kB.

### Docs

- The public-landing-page spec still read "Approved, not yet implemented" four versions after it
  shipped. It now records v1.2.28 and the v1.2.29 follow-ups.

## [1.2.31] - 2026-07-27

### Fixed

- **The restore runbook was wrong in six places, found by rehearsing it for the first time.** The
  nightly backup itself has been verified since v1.2.27, but the restore had only ever been read. It
  was executed end to end twice against backup run `30265510548` — into a local `supabase start` stack
  and into a throwaway hosted project. Both reached counts matching production with every integrity
  check clean, but not before the file failed in ways that would each have cost time during an outage:

  - **The documented connection host cannot be reached.** `db.<ref>.supabase.co` is IPv6-only —
    Supabase publishes no `A` record for it — so step 3 died on its first command with `could not
translate host name`. The runbook now connects through the Session pooler
    (`postgres.<ref>@aws-0-<region>.pooler…:5432`) and explains why it must be the session pooler and
    not the transaction one: replica mode is a session setting and the load is one transaction.
  - **Restoring `schema.sql` silently omits `on_auth_user_created`.** That trigger sits on
    `auth.users` and the bundle's schema dump is `public`-only, so the primary documented path built a
    database that passed every check the runbook listed while giving **new signups no `user_settings`
    row**. Existing users would have looked fine; only later registrations would break. Confirmed by
    probe insert on real infrastructure, and the fix is now spelled out with the DDL.
  - **Verification never checked that RLS survived.** RLS is the only authorization boundary in this
    app, so a restore that dropped it would be a security incident that the row counts and both orphan
    queries reported as clean. Step 4 now asserts `relrowsecurity`, the policy count, and the trigger.
  - **The circular foreign key was mis-stated as a restore hazard.** It is not one: the CLI emits a
    single multi-row `INSERT` per table, and foreign keys are `AFTER … FOR EACH ROW` triggers queued to
    end of statement, so row order within it cannot matter. Verified by forcing a recurrence template
    onto the statement's final line at 5,064 rows with replica mode off — it restored cleanly. The
    other stated reason, the `on_auth_user_created` settings-row collision, **is** real and was
    reproduced.
  - **`data.sql` sets and resets replica mode itself** — line 1 and a closing `RESET ALL` — which makes
    the runbook's `-c "SET …"` redundant. It is kept for visibility, now labelled as such, with a
    warning never to strip line 1.
  - **The privilege fallback was incomplete.** Because that `SET` lives inside `data.sql`, a refusal
    aborts the load from within the file, so the advice to drop the trigger and retry would not work
    without also stripping line 1. The privilege itself is fine — `postgres` reports `usesuper = f`
    and the `SET` still succeeds — now verified rather than asserted parenthetically.

  Three further notes went in: the prerequisites do not hold on Windows as written (`gpg` ships with
  Git for Windows and is missing from PowerShell's `PATH`; `psql` need not be installed at all, since a
  `postgres:17` container works and is how this was rehearsed), the `orphan_recur_parents` check is
  **vacuous** on current data because production holds no recurrence rows, and the passphrase in the
  maintainer's password manager does open the bundle — something previously proven only inside CI.

### Docs

- `AGENTS.md` gave the `tasks.recur_parent_id` self-reference as a reason restores need triggers
  disabled. It is not one, and that paragraph now carries the three corrections the rehearsal produced,
  including the `schema.sql` trigger gap and the IPv6-only host.

## [1.2.30] - 2026-07-27

### Fixed

- **`/robots.txt` served robots directives followed by an entire HTML document.** There was no
  `robots.txt` in `public/`, and `_redirects` rewrites every unmatched path to `index.html` with a
  200 — so Cloudflare's managed Content Signals block was prepended to the SPA shell and the two
  were served as one file. Crawlers ignore unparseable lines, so the directives still applied
  (`User-agent: * / Allow: /` — Googlebot was never blocked), but the response was not a valid
  robots.txt. A real file now exists, and it disallows the `/auth/` token-redemption routes, which
  have nothing worth indexing.

  Found while investigating why Google's OAuth branding verification kept failing. It was **not**
  the cause — Googlebot is allowed and the home page serves its full content, name, and purpose to
  a crawler — but a `/robots.txt` that returns markup is a defect regardless of what prompted the
  look. The same catch-all means any unmatched path returns 200 with the SPA shell rather than a
  404; that is deliberate for client-side routes, but worth knowing when adding files crawlers
  fetch by convention.

## [1.2.29] - 2026-07-27

### Fixed

- **The landing page was invisible to anything that doesn't run JavaScript.** This app is a
  client-rendered SPA, so the served `<body>` is an empty `<div id="root">` — every word of v1.2.28's
  landing page arrives only after the bundle executes. A crawler that doesn't evaluate JS therefore
  saw a blank page, which is indistinguishable from the two failures the landing page was built to
  fix ("your home page is behind a login page" and "does not explain the purpose of your app").
  `index.html` now ships a `<noscript>` block carrying the app name, the purpose, and links to sign
  in, Privacy, and Terms. No visual change for real users; the built HTML now contains the app name
  and the purpose sentence as static text.

- **The app name appeared nowhere on the page as text.** Google also rejected the site because the
  OAuth consent screen's app name didn't match the home page's. It couldn't have: the header logo is
  an `<img>`, so "Magic Agenda" existed only as an `alt` attribute and a footer copyright line — and
  the wordmark inside that SVG renders lowercase "magic agenda" where the DOM can't read it at all.
  The header now shows the icon mark beside **Magic Agenda** as real text, matching the configured
  app name exactly, and the hero sentence names the app so the name and the purpose are stated
  together. A test pins it.

### Docs

- The landing-page spec's follow-up predicted that any remaining verification failure would be
  domain ownership rather than page content. That was wrong, and the entry now says so along with
  what the real gaps were — including the escalation if content is still the problem next time
  (pre-render the route at build time, rather than adding more meta tags).

## [1.2.28] - 2026-07-27

### Added

- **`magicagenda.app` has a front door.** Signed out, `/` was a login wall — which is exactly why
  Google's OAuth branding verification fails: the home page didn't explain what the app is. It now
  renders a landing page with the headline, what the product does, the feature list, and links to
  Privacy and Terms. Signed in, `/` still renders your board, so no URL moved and no bookmark broke.
  (ROADMAP 5.1.)

  **The hero shows a live board, not a screenshot.** It renders the real `TaskCard` against the real
  theme tokens using the mock board already in the repo — genuine rotation, pins, DONE stamps,
  per-theme shadows — with a Cork / Neon-Brutalist / Aurora-Glass toggle beneath it. Nothing to
  capture, commit at 2×, or re-take when the UI changes; it cannot drift from the product because it
  _is_ the product rendering. The toggle is local to the page and never writes to your saved theme.

- **Privacy and Terms are reachable from the board itself** (ROADMAP 5.3), in the inbox foot. The
  roadmap suggested the mobile toolbar overflow, but no overflow menu exists and the phone toolbar
  is already three stacked rows; the inbox renders in every view and costs no board space.

### Changed

- **The Google sign-in button uses Google's actual mark** (ROADMAP 5.2) — the official multi-colour
  "G" as an inline SVG, replacing a blue letter, per their branding guidelines. Inline because the
  CSP allows no external asset hosts.
- **A task card with no `onToggleDone` renders its checkbox as a status indicator, not a button.**
  It was always a `<button>` with an optional-chained handler, so decorative cards shipped a
  focusable control that did nothing — reachable by keyboard and announced as a button. Found by the
  landing preview's accessibility test.

### Internal

- Per-route `<title>`/description via a small `useDocumentTitle` hook — no new dependency; the static
  og/twitter tags in `index.html` stay as the sitewide default.
- The preview is lazy-loaded inside the landing page. Importing it eagerly grew the entry chunk
  459.7 → 491.7 kB, because the card and theme modules hoist into the chunk every visitor pays for;
  splitting it holds the entry at 465.5 kB (+1.9 kB gzip over baseline) and moves ~27 kB behind
  first paint, where `BoardPage` now shares it — that chunk shrank 100.1 → 90.6 kB.

## [1.2.27] - 2026-07-27

### Fixed

- **The documented restore had two ways to fail, both found by reading a successful backup's log.**
  The first green run printed the tables it captured, which showed `data.sql` already contained the
  `auth` schema — `supabase db dump --data-only` includes Supabase-managed schemas, even though the
  _schema_ dump excludes them. The separate `--schema auth` dump added in v1.2.25 was therefore a
  strict subset of `data.sql` (16 KB inside 19 KB), and the runbook's "load `auth.sql`, then
  `data.sql`" would have inserted `auth.users` twice and aborted on a duplicate key — during an
  outage, halfway through a restore.

  Worse, and independent of that: restoring `auth.users` fires `on_auth_user_created`, which seeds a
  **default** `public.user_settings` row; the dump's `COPY` of that user's real settings row then
  collides with it. The trigger's own `on conflict do nothing` guards the trigger's insert, not the
  restore's, and whether it bites at all depends on table order in the dump — the kind of fault that
  passes a rehearsal and fails in production.

  The backup now takes one data dump instead of two, asserts that single file holds **both**
  `public.tasks` and `auth.users` (so a change in that CLI behaviour fails loudly rather than
  silently backing up half a system), and the runbook loads it once under
  `session_replication_role = replica`, which suppresses the self-referencing recurrence foreign key
  and the settings-seeding trigger together. Existing v1.2.25–v1.2.26 bundles remain restorable —
  ignore their redundant `auth.sql`, which the runbook now says explicitly.

## [1.2.26] - 2026-07-27

### Fixed

- **The backup job's own verification rejected a perfectly good dump.** The first real run of the
  v1.2.25 workflow failed with "data.sql contains no public.tasks". The dumps were fine — the
  Supabase CLI quotes identifiers, so the file says `COPY "public"."tasks"`, and the check used
  `grep 'public.tasks'`, where `.` matches exactly one character and cannot span `"."`. The check
  now normalises `COPY "public"."tasks"` / `INSERT INTO public.tasks` to a bare `public.tasks`
  before comparing, and prints the captured table names on both success and failure so the next
  surprise is diagnosable from the log. Those names are filtered to identifier-shaped strings and
  matched only at line start, because `COPY` payload rows are user data and this log is public.

### Security

- **The restore procedure would have failed on the recurrence foreign key.** `pg_dump` warns on
  every run that `tasks` has a circular foreign-key constraint — that is `recur_parent_id`
  referencing `tasks(id)`, the hidden-template link. The consequence lands on restore, not on
  dump: a `--data-only` load inserts rows in file order, so a recurring instance can arrive before
  its template and abort the load on a foreign-key violation. The runbook now loads board data with
  `session_replication_role = replica` inside a single transaction, explains the warning so it is
  not "fixed" by changing what gets dumped, and adds a post-restore check for instances whose
  template did not come back — the exact corruption that disabling FK triggers would otherwise
  hide. Found by running the backup for real rather than by reading it.

## [1.2.25] - 2026-07-26

### Added

- **Nightly encrypted database backups.** The Supabase free tier has **no automated backups at
  all** — until now a dropped table or a bad migration would have lost every user's data with no
  restore path (the app's export/import is per-user and manual, so it was never one). A new
  `Backup` workflow dumps the schema, the `public` data, and the `auth` data each night at 09:00
  UTC, and on demand via **Run workflow**. All three matter: `supabase db dump` excludes
  Supabase-managed schemas by default, so without an explicit `auth` dump every restored task would
  point at a user id that no longer exists.

  **The bundle is GPG-encrypted on the runner before upload**, because this repository is public
  and GitHub Actions artifacts on public repos can be downloaded by anyone — an unencrypted dump
  would publish every user's email address, password hash, and task content. That needs one new
  repository secret, `BACKUP_GPG_PASSPHRASE`; if it is lost, the backups are permanently unreadable.

  The job refuses to run without that passphrase (an unset secret is an empty string, and `gpg`
  would otherwise cheerfully encrypt with nothing), asserts each dump actually contains
  `CREATE TABLE` / `public.tasks` / `auth.users` rather than trusting exit codes, greps the
  encrypted output for plaintext, and decrypts its own bundle to prove it opens. A backup job that
  goes green while storing nothing is the failure mode worth engineering against.

- **`docs/runbooks/restore-from-backup.md`** — the restore procedure, including the ordering trap
  (`auth.sql` before `data.sql`, or foreign keys fail), what to do differently for partial data loss
  versus a lost project, what a restored database does _not_ carry (auth config, OAuth client), and
  a standing instruction to rehearse it against a throwaway project. `docs/` now distinguishes its
  historical `plans/` and `specs/` from `runbooks/`, which is living documentation.

## [1.2.24] - 2026-07-26

### Security

- **Closed out the redirect allow-list finding by recording the decision, not by changing it**
  (2026-06-30 review, Finding 3; re-affirmed 2026-07-26). `https://*.magic-agenda.pages.dev/**`
  matches every per-PR Cloudflare preview deploy, which has read as an open item across two
  reviews. It stays: the namespace belongs to this project alone and Cloudflare builds no previews
  for fork PRs, so only someone who can already deploy here could exploit it — while dropping it
  would break Google sign-in on preview deploys. `supabase/config.toml` now carries that reasoning
  next to the list, along with the cases that must stay absent (no bare-host or scheme wildcard, no
  wildcard over a domain we don't control). Comment-only: the pushed config is byte-identical.

### Docs

- **`AGENTS.md` now tells agents that `private/` exists.** The security reviews are git-ignored and
  local to the maintainer's checkout, so an agent had no way to learn that the redirect wildcard,
  tokens in `localStorage`, and the realtime DELETE fan-out are _argued, accepted_ risks rather than
  bugs to fix — and reviews that live nowhere discoverable get re-litigated or silently undone.

## [1.2.23] - 2026-07-26

### Internal

- **Dev-dependency bumps** (Dependabot, `npm-minor-and-patch` group): `eslint` 10.6.0 → 10.8.0,
  `globals` 17.7.0 → 17.8.0, `typescript-eslint` 8.63.0 → 8.65.0. No runtime dependencies changed.
  Note that `typescript-eslint` 8.65.0 still peer-requires `typescript <6.1.0`, so the TypeScript 7
  hold added in v1.2.22 stays necessary.

## [1.2.22] - 2026-07-26

### Changed

- **The two auth emails are branded.** Confirm-signup and reset-password were still the four-line
  stock fragments (`<h2>` + a bare link). They now match the auth screen the link actually opens —
  dark navy panel, violet action button, app mark and wordmark — built table-first with inline
  styles so Outlook and Gmail render them, and declaring `color-scheme: dark` so dark-mode clients
  don't re-invert an already-dark email. Both gain a paste-this-link fallback, an explicit
  "expires in 1 hour, single use" note (matching `otp_expiry = 3600`), and a "you can safely ignore
  this" line; the confirmation copy now says you'll be signed straight in, which has been true since
  v1.2.19. **The action URLs are byte-for-byte unchanged** — still
  `{{ .RedirectTo }}?token_hash={{ .TokenHash }}&type=…`, the form `verifyOtp` redeems — so the
  auth flows themselves are untouched. Completes ROADMAP 5.7.

### Docs

- **Corrected the required-checks list everywhere it was stale.** `Config` became a required check
  when v1.2.20 landed, but `AGENTS.md` still said it was "not yet required", and `README.md`,
  `CONTRIBUTING.md`, and `SECURITY.md` each listed a different, shorter subset. All four now name
  the same seven — `Format`, `Test`, `Build`, `Functions`, `Agents`, `Changelog`, `Config` — plus
  CodeQL. `CONTRIBUTING.md` also records that `Config` has **no** local equivalent on purpose: the
  Supabase CLI has no `--dry-run`, so running it locally would apply to production.
- **README no longer points contributors at the auth dashboard.** Setting up your own project still
  does, but production auth config has been code since v1.2.20 — the deployment section now covers
  `Deploy Auth Config` alongside `Deploy Migrations`.
- The config-as-code design spec's status header said "Approved, not yet implemented"; it shipped as
  v1.2.20 and v1.2.21. The PR template now lists the changelog entry and `npm run codex:check`,
  both of which gate merges.

### Security

- **Recorded the realtime DELETE stream as a cross-tenant disclosure boundary** (2026-07-25 review,
  Finding 2 — Low, accepted). The migration's comment described it only as a client-correctness
  quirk. It now states that DELETE events are fanned out to every subscriber with no owner check
  (Postgres cannot check access to an already-deleted row), that payloads are capped at primary
  keys — for `user_settings` that key _is_ the auth user id — and records the two standing rules
  that keep it Low: never put a secret or semantically meaningful value in the primary key of a
  published table, and never disable RLS on one. `AGENTS.md` carries the same rules. Comment-only;
  no schema change, and `db push` treats the already-applied migration as a no-op.

### Internal

- **Held TypeScript at 6.x in Dependabot.** The `lint-and-typescript` group PR for TypeScript 7 had
  been failing since 2026-07-09: `typescript-eslint` peer-requires `typescript <6.1.0`, and its
  latest release (8.65.0) still does, so `npm ci` fails `ERESOLVE` and grouping cannot help —
  there is no compatible `typescript-eslint` to group with. An `ignore` entry for `typescript >=7`
  stops the daily red PR; it comes out once typescript-eslint's peer range admits TS 7.

## [1.2.21] - 2026-07-26

### Internal

- **Auth email templates are now code.** The two templates the app sends — confirm-signup and
  reset-password — live in `supabase/templates/` with their subjects in `config.toml`, deployed
  by the `Deploy Auth Config` workflow on merge. The dashboard is no longer the source of truth
  for them; future changes (including ROADMAP 5.7's branded restyling) are ordinary PR work
  against the HTML files, previewed by the `Config` CI job like any other auth-config change.
  Content matches what the dashboard served byte-for-byte, so this merge changes no user-visible
  email. This completes the second and final follow-up from the 2026-07-25 PKCE auth spec.

## [1.2.20] - 2026-07-26

### Internal

- **`supabase/config.toml` now describes production, and auth config deploys as code.** The file
  had been the stock `supabase init` template since day one — running `supabase config push`
  would have broken production auth outright (localhost site URL, weak password policy, email
  confirmations off, no Google OAuth block, no SMTP block, TOTP MFA off). Every `[auth]` value
  now matches the live dashboard (verified by inventory), secrets are referenced via `env()`
  (two new repo secrets: `RESEND_API_KEY`, `GOOGLE_OAUTH_CLIENT_SECRET` — never committed), and
  two pieces of automation keep it true: a `Deploy Auth Config` workflow applies the file with
  `supabase config push --yes` on merges to `main` touching `supabase/config.toml` or
  `supabase/templates/**`, and a new `Config` CI job previews the pending push on every PR via a
  `yes n |` decline stream — chosen because the CLI's confirmation prompts default to **yes** on
  EOF, so a closed-stdin "preview" would actually apply to production. `deploy-migrations.yml`
  and `deploy-functions.yml` carry the new env vars so the `env()` references cannot break them.
  This merge itself is designed to be a **no-op push** (the file equals production), proving the
  pipeline safely; the email templates move into the repo in a follow-up PR.

### Docs

- The 2026-07-25 PKCE auth spec's status now records it shipped as v1.2.19; new design spec and
  implementation plan for config-as-code added under `docs/specs/` and `docs/plans/`.

## [1.2.19] - 2026-07-25

### Security

- **Closed a session-fixation vector: URL fragment tokens are no longer adopted as sessions.**
  (2026-07-25 security review, Finding 1 — Medium.) The Supabase client previously ran the
  implicit auth flow, so any URL on the origin carrying `#access_token=…` — including one an
  attacker minted for their own account — silently replaced the visitor's session. The client
  now uses PKCE (`flowType: 'pkce'`) with implicit URL detection disabled outright
  (`detectSessionInUrl: () => false`, the function form — the actual control, since `flowType`
  alone does not gate fragment adoption). A regression test pins the config; a vendor-contract
  test pins the `verifyOtp` event behavior the new flows rely on. Neither redemption page will
  act while a session already exists, so a crafted emailed-token link can no longer replace a
  signed-in user's session either.

### Changed

- **Email links are now redeemed explicitly instead of via URL parsing.** Password-reset links
  carry `?token_hash=` and are redeemed on `/auth/reset` (the form appears after redemption;
  reloading mid-reset no longer risks a dead end). Signup-confirmation links land on the new
  `/auth/confirm` page and **sign the user straight in** — the old "confirm, then come back and
  sign in" round trip is gone, and the signup notice copy no longer says "then sign in".
  Google OAuth is unchanged. **Cutover note:** links emailed before this release stop signing
  users in; old reset links show "invalid or expired" (request a new one), and old confirmation
  links still confirm the account server-side but land signed out.

## [1.2.18] - 2026-07-25

### Security

- **Upgraded React Router to v8 to clear a high-severity advisory.**
  [GHSA-qwww-vcr4-c8h2](https://github.com/advisories/GHSA-qwww-vcr4-c8h2) (RSC-mode CSRF bypass)
  affects `react-router` `>= 7.12.0, < 8.3.0`; the app was on 7.18.1. Magic Agenda is a
  client-only SPA with no RSC, no server, and no router actions, so the vulnerable code path was
  never reachable in production — but the dependency is now on a patched version regardless, and
  `npm audit --omit=dev` reports no vulnerabilities.

### Changed

- **`react-router-dom` replaced by `react-router` 8.3.0.** Dependabot could not make this bump on
  its own: `react-router-dom` pins `react-router` to its own exact version, and the
  `react-router-dom` re-export package was **removed** in v8 — so no in-range update existed and
  its daily security-update run had been failing. The 13 import sites now pull from the
  consolidated `react-router` package. Nothing else changed: the app uses `BrowserRouter` in
  library mode rather than `RouterProvider`, so v8's new `react-router/dom` entry point is not
  needed here. React 19.2.8 and Node 26 already satisfy v8's `>=19.2.7` and `>=22.22.0` floors.

### Internal

- **Dependabot config comment** no longer lists `react-router-dom` as an example of a package
  whose majors open as individual PRs.

## [1.2.17] - 2026-07-24

### Internal

- **Codex's agent config is now generated from Claude's, not hand-copied.** `.claude/` is the single
  source of truth: `scripts/sync-codex.mjs` converts
  `.claude/agents/<name>.md` into `.codex/agents/<name>.toml` and copies `.claude/skills/<name>/` to
  `.agents/skills/<name>/`, which is where Codex actually looks for each. Both generated trees are
  committed, so a Codex session picks up the same `docs-updater`, `code-reviewer`, and `ship`
  definitions without running anything. Run it with `npm run codex:sync`.
- **`Agents` CI check** runs `npm run codex:check` and fails on any generated file that is missing,
  hand-edited, or left over from a deleted source. It also asserts `CLAUDE.md` still contains its
  `@AGENTS.md` import, so the two guides cannot fork into separate copies again.
- **Fixed the drift already in the Codex copies.** They had been written by substituting `AGENTS.md`
  for `CLAUDE.md` throughout, which produced self-contradictions such as "edit `AGENTS.md`, never add
  content to `AGENTS.md`". Skill prose is now copied byte-for-byte — references to `CLAUDE.md` are
  correct as written for both tools, because it really is just an import. Claude-only frontmatter is
  translated rather than dropped in silence: an agent granted no file-writing tools becomes
  `sandbox_mode = "read-only"`, and `model:` is recorded in a comment as having no Codex equivalent.

### Docs

- **AGENTS.md and CONTRIBUTING.md** document the generated-config pipeline, the rule against editing
  `.codex/` or `.agents/` by hand, and the new `Agents` check in both required-check lists.

## [1.2.16] - 2026-07-22

### Internal

- **`@supabase/supabase-js` 2.110.7 → 2.110.8, `react` and `react-dom` 19.2.7 → 19.2.8,
  `@vitejs/plugin-react` (dev) 6.0.3 → 6.0.4.** (#89)

## [1.2.15] - 2026-07-21

### Internal

- **`prettier` (dev) 3.9.5 → 3.9.6.** (#88)

## [1.2.14] - 2026-07-21

### Internal

- **`@testing-library/jest-dom` (dev) 6.9.1 → 7.0.0.** (#87)

## [1.2.13] - 2026-07-17

### Internal

- **`@supabase/supabase-js` 2.110.6 → 2.110.7.** (#86)

## [1.2.12] - 2026-07-16

### Internal

- **The changelog now names the version each merge mints.** Every merge to `main` auto-releases, so
  each entry is recorded against the build it shipped in rather than accumulating under
  `[Unreleased]`. A new [`scripts/next-version.mjs`](./scripts/next-version.mjs) is the single source
  of truth for that number — the `Version` workflow, the `Changelog` CI guard, and the `ship` agent
  skill all call it. Builds `v1.2.1`–`v1.2.11` are backfilled below from their release tags.
- **`Changelog` CI guard**, now a required status check, runs
  [`scripts/check-changelog.mjs`](./scripts/check-changelog.mjs) to enforce two invariants: the PR
  names the version its merge will mint, and every already-released build has an entry. Dependabot
  PRs are exempt from the first — a bot can't write a meaningful entry — which is exactly what the
  second one covers: a bot merge ships undocumented and takes a build number with it, and the guard
  then fails the next human PR until that gap is backfilled.
- **`ship` agent skill** (`.claude/skills/ship/`) takes a finished branch to an open PR: it refreshes
  the docs, backfills any undocumented released builds, writes the changelog entry for the version the
  merge will mint, runs the fast checks (`format:check`, `lint`, `tsc -b`), and opens or updates the
  PR. It replaces the previous Claude docs-freshness `Stop` hook.

### Docs

- **CONTRIBUTING and AGENTS** now document the named-version changelog model and the `Changelog`
  guard, replacing the previous `[Unreleased]`-cut release step.

## [1.2.11] - 2026-07-16

### Internal

- **`vite` (dev) 8.1.4 → 8.1.5.** (#85)

## [1.2.10] - 2026-07-15

### Internal

- **Dependabot config gains `npm` and `github-actions` PR labels.** (#83)

## [1.2.9] - 2026-07-15

### Internal

- **`actions/setup-node` (GitHub Actions) 6 → 7.** (#81)

## [1.2.8] - 2026-07-15

### Internal

- **`@supabase/supabase-js` 2.110.5 → 2.110.6.** (#82)

## [1.2.7] - 2026-07-15

### Internal

- **Dependabot now runs on a daily schedule (05:00).** (#80)

## [1.2.6] - 2026-07-15

### Internal

- **`@supabase/supabase-js` 2.110.4 → 2.110.5.** (#79)

## [1.2.5] - 2026-07-14

### Internal

- **`@supabase/supabase-js` 2.110.2 → 2.110.4.** (#78)

## [1.2.4] - 2026-07-13

### Internal

- **`supabase/setup-cli` (GitHub Actions) 2 → 3.** (#77)

## [1.2.3] - 2026-07-10

### Internal

- **Prettier 3.9.4 → 3.9.5.** (#76)

## [1.2.2] - 2026-07-09

### Internal

- **Line endings normalized via `.gitattributes`** — every text file is enforced LF in both the
  repository and the working tree (`* text=auto eol=lf`; binaries marked). Ends the local
  `npm run format:check` false-failures on Windows checkouts, where `core.autocrlf` produced CRLF
  working trees that Prettier (default `endOfLine: "lf"`) flagged even though CI passed. (#75)

## [1.2.1] - 2026-07-09

### Docs

- **Docs audit & consolidation** — `AGENTS.md` is now the canonical agent guide (`CLAUDE.md` just
  imports it); the documented required checks match the actual ruleset (`Format` / `Test` / `Build` /
  `Functions` + CodeQL); CONTRIBUTING gains the changelog-cut release step and the `release/*`
  branch-name warning; the completed implementation plans under `docs/` are marked as historical
  records. (#74)

## [1.2.0] - 2026-07-09

### Added

- **Export & import** — download the whole board (tasks, repeating series, settings) as JSON
  from Settings → Data, and import a previous export additively: fresh ids, series links
  preserved, nothing overwritten.
- **Overdue tasks** — unfinished tasks from past days get a red accent, the Today button shows
  their count, and the Agenda pins an Overdue group to the top with one-click "Move all to
  today" (recurring occurrences keep their identity and never regenerate on the old day).
- **Pinned notes** — pin important tasks from the editor or the 📌 button on any card. Cork's
  classic red pin now appears only on pinned notes; brutal gets a corner flash; glass a violet
  glow. A "📌 Pinned" quick filter shows pinned tasks only — manual drag order is never
  re-sorted by pinning.
- **Due times** — tasks can carry an optional time of day: set or clear it in the editor's
  Schedule row, see it as a chip on cards, and the Agenda sorts timed tasks first within each
  day (calendar cells keep manual drag order). Recurring series pass their time to every
  occurrence.
- **Realtime multi-device sync** — edits, drags, and deletions now appear live on every
  signed-in device via Supabase realtime (`postgres_changes` under RLS). A pure reducer
  (`src/data/realtime.ts`) applies remote changes — deduping recurring instances by
  occurrence, keeping templates off the board — while echoes of the device's own writes
  are suppressed. The board also refetches on reconnect, on coming back online, and when
  the tab becomes visible again (fixes stale boards on phones). Theme and default-view
  changes propagate live too.
- **Delete account** — a Danger-zone section on `/settings` permanently deletes the account
  and all data (typed confirmation required). Deletion runs in a JWT-verified `delete-account`
  edge function; Postgres cascades remove the user's tasks and settings.
- **Password reset** — a "Forgot password?" flow on the login page emails a recovery link
  (never revealing whether an account exists); the link lands on a new `/auth/reset` page
  that sets the new password. A recovery session can't reach the board until the password
  is changed.
- **Settings page** — a `/settings` route (gear button in the toolbar) with theme and
  default-view controls and Privacy/Terms links; built as a section registry that account,
  data, and preference features will extend.
- **Mobile‑responsive layout** — the board now adapts to phone‑width screens: the toolbar stacks into
  compact rows, Week view becomes a vertical day list, the month Calendar pans sideways at a readable
  width, Kanban columns swipe horizontally with snap points, and the Inbox docks full‑width below the
  board as a collapsible panel. The task editor opens as a bottom sheet and form fields use 16px text
  on phones so iOS Safari no longer zooms on focus. Layout branches on a new `useIsMobile()`
  matchMedia hook (`src/lib/useMediaQuery.ts`), since the inline‑style theming can't use CSS media
  queries. The shell also sizes with `100dvh` so the collapsing mobile URL bar no longer cuts off the
  bottom of the board.
- **Touch drag‑and‑drop** — dragging now works on touch screens: a long‑press (250ms) picks up a card
  while a plain swipe scrolls the board. Previously cards set `touch-action: none` and the pointer
  sensor treated any 6px touch movement as a drag, which made touch scrolling impossible.

### Changed

- **Theme lives in Settings; the default view is stable** — the cork/brutal/glass switcher moved
  out of the toolbar into Settings → Appearance (theme still syncs live across devices).
  Switching view tabs no longer changes your saved default view — the default is set only in
  Settings and is the view you land on when you open the app; the view you pick during a session
  is remembered for that tab (across refreshes) and resets on a new tab or sign-out.

### Fixed

- **Recurring‑occurrence drag no longer resurrects a copy** — moving a recurring instance to a
  different day used to re‑create a duplicate on its original day after reload (and delete/edit
  "all future" on a moved occurrence trimmed the series at the wrong boundary). Instances now record
  an immutable `recur_origin_day`; materialization, the delete skip‑list, series edit/delete scope,
  and the `tasks_recur_instance_uniq` index all key off the origin occurrence instead of the movable
  `day`. Existing instances are backfilled to `recur_origin_day = day`; any instance already moved,
  inboxed, or deleted‑while‑moved before this release has an unrecoverable origin and may regenerate
  a duplicate one final time.

### Security

- **Security response headers** — `public/_headers` (served by Cloudflare Pages) adds a
  Content‑Security‑Policy, `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, `Referrer-Policy`,
  and a minimal `Permissions-Policy`. (#33)
- **Per‑user recurrence index** — `tasks_recur_instance_uniq` is now scoped by `user_id`
  (`(user_id, recur_parent_id, day)`), closing a theoretical cross‑tenant existence leak. (#33)

### Internal

- **Release versioning** — the `Version` workflow now creates standard three-part SemVer releases
  (`v<major>.<minor>.<build>`) on every merge to `main`, auto-incrementing the build per major/minor
  line while allowing a new line to start at `x.y.0`.
- **Edge Function scaffolding** — `supabase/functions/` with a shared JWT-verification helper
  (`requireUser`), CORS handling, a `hello` template function, Deno tests in a new CI `Functions`
  job, and a `Deploy Functions` workflow that ships functions to production on merge to `main`.
- **Auto‑deploy migrations** — a `Deploy Migrations` GitHub Actions workflow applies Supabase migrations
  to production on merge to `main` (changes under `supabase/migrations/**`) via `supabase db push`. (#34)
- **Repo health** — added `CODEOWNERS` and a `FUNDING.yml` sponsor button. (#32)

## [1.1.1] - 2026-06-30

Maintenance release — dev‑toolchain upgrades and documentation. No user‑facing feature or behavior
changes.

### Internal

- **Vite 6 → 8, Vitest 3 → 4, `@vitejs/plugin-react` 4 → 6** — combined major dev‑toolchain upgrade.
  The three move in lockstep (plugin‑react 6 requires Vite `^8`; Vitest 4 spans the gap), so they were
  bumped atomically to avoid an unsatisfiable peer range in CI. Vite 8 is Rolldown‑powered and
  plugin‑react now drives React Refresh via Oxc. (#27)
- **`@supabase/supabase-js` 2.108 → 2.110** plus a follow‑up **Vite 8.1.0 → 8.1.1** patch. (#30)
- **Prettier 3.9.3 → 3.9.4.** (#23)
- **Dependabot** now runs on an explicit schedule (time/timezone) with PR labels, and a `vite`‑ecosystem
  group keeps the interdependent major bumps landing together. (#29, #27)

### Docs

- **Added [ROADMAP.md](./ROADMAP.md)** and normalized formatting across the project docs. (#28)

## [1.1.0] - 2026-06-29

Maintenance release — dependency and toolchain modernization. No user‑facing feature or behavior
changes; the app already ran cleanly on the new versions.

### Internal

- **React 18 → 19** — `react`, `react-dom`, and their `@types` upgraded together (one atomic bump, since
  the pair must move in lockstep); no source changes required (the app was already on `createRoot`). (#21)
- **TypeScript 5.9 → 6.0.** (#9)
- **ESLint 9 → 10** — `eslint`, `@eslint/js`, and `eslint-plugin-react-hooks` bumped atomically. (#20)
- **`@dnd-kit/sortable` 8 → 10.** (#11)
- **Test/lint tooling** — `jsdom` 25 → 29 (#10) and `globals` 15 → 17 (#6), plus a grouped batch of
  minor/patch updates. (#18)
- **CI on Node 26** with an `engines` field (`node >=26`) now declared; `actions/checkout` 4 → 7 and
  `actions/setup-node` 4 → 6. (#19, #2, #1)

## [1.0.1] - 2026-06-29

### Added

- **Legal pages** — Privacy Policy and Terms of Service, linked from the app. (#14)
- **Branding** — wordmark/logo, social (Open Graph / Twitter) meta tags, and app icons/favicons. (#15)

### Fixed

- **Theme and default‑view preferences now persist.** Changing the theme or default view updated local
  state but never reached the database: the Supabase `user_settings` upsert was built but never executed
  (a query builder only issues its request when awaited / `.then`‑ed), so the preference reset to Cork /
  Calendar on every reload. The write now fires and logs failures.
- **Larger logo** in the toolbar and on the login screen. (#16)

### Internal

- CI split into separate **Format / Test / Build** jobs; added Dependabot and a `CLAUDE.md` contributor
  guide.

## [1.0.0] - 2026-06-29

Initial public release — [magicagenda.app](https://magicagenda.app).

### Added

- **Accounts** — email/password and Google (OAuth) sign‑in via Supabase Auth, with route gating.
- **Per‑user data** — Postgres with Row‑Level Security; each user sees only their own tasks. A signup
  trigger seeds a `user_settings` row.
- **Views** — Calendar (month grid), Week, Agenda, and Kanban; the default view is persisted.
- **Themes** — Cork, Neon‑Brutalist, and Aurora‑Glass; the selected theme is persisted.
- **Drag‑and‑drop** — reorder within and move across days/weeks/columns/inbox (dnd‑kit), with a drag
  ghost and a 6px click‑vs‑drag threshold.
- **Task editor** — title, description, colour, category, checklist, status, and schedule.
- **Search & filter** — live client‑side filtering by text, category, and status.
- **Recurring tasks** — daily/weekly/monthly with interval and end date, materialized over a rolling
  90‑day horizon, with this‑occurrence / all‑future edit and delete and a deleted‑occurrence skip‑list.
- **Optimistic CRUD** with rollback and error toasts on sync failures.
- **Deployment** — Cloudflare Pages, auto‑deploying from GitHub `main`, on the custom domain
  `magicagenda.app` with SPA deep‑link fallback.

### Known limitations

- Dragging a recurring occurrence to a different day may cause a copy to reappear on its original day
  after reload (instances don't yet record their origin date).
- The Google consent screen shows the `…supabase.co` callback host on the free Supabase tier.

[Unreleased]: https://github.com/jwh3times/magic-agenda/compare/v1.20.50...HEAD
[1.20.50]: https://github.com/jwh3times/magic-agenda/compare/v1.20.49...v1.20.50
[1.20.49]: https://github.com/jwh3times/magic-agenda/compare/v1.20.48...v1.20.49
[1.20.48]: https://github.com/jwh3times/magic-agenda/compare/v1.20.47...v1.20.48
[1.20.47]: https://github.com/jwh3times/magic-agenda/compare/v1.20.46...v1.20.47
[1.20.46]: https://github.com/jwh3times/magic-agenda/compare/v1.20.45...v1.20.46
[1.20.45]: https://github.com/jwh3times/magic-agenda/compare/v1.20.44...v1.20.45
[1.20.44]: https://github.com/jwh3times/magic-agenda/compare/v1.20.43...v1.20.44
[1.20.43]: https://github.com/jwh3times/magic-agenda/compare/v1.20.42...v1.20.43
[1.20.42]: https://github.com/jwh3times/magic-agenda/compare/v1.20.41...v1.20.42
[1.20.41]: https://github.com/jwh3times/magic-agenda/compare/v1.20.40...v1.20.41
[1.20.40]: https://github.com/jwh3times/magic-agenda/compare/v1.20.39...v1.20.40
[1.20.39]: https://github.com/jwh3times/magic-agenda/compare/v1.20.38...v1.20.39
[1.20.38]: https://github.com/jwh3times/magic-agenda/compare/v1.20.37...v1.20.38
[1.20.37]: https://github.com/jwh3times/magic-agenda/compare/v1.20.36...v1.20.37
[1.20.36]: https://github.com/jwh3times/magic-agenda/compare/v1.20.35...v1.20.36
[1.20.35]: https://github.com/jwh3times/magic-agenda/compare/v1.20.34...v1.20.35
[1.20.34]: https://github.com/jwh3times/magic-agenda/compare/v1.20.33...v1.20.34
[1.20.33]: https://github.com/jwh3times/magic-agenda/compare/v1.20.32...v1.20.33
[1.20.32]: https://github.com/jwh3times/magic-agenda/compare/v1.20.31...v1.20.32
[1.20.31]: https://github.com/jwh3times/magic-agenda/compare/v1.20.30...v1.20.31
[1.20.30]: https://github.com/jwh3times/magic-agenda/compare/v1.20.29...v1.20.30
[1.20.29]: https://github.com/jwh3times/magic-agenda/compare/v1.20.28...v1.20.29
[1.20.28]: https://github.com/jwh3times/magic-agenda/compare/v1.20.27...v1.20.28
[1.20.27]: https://github.com/jwh3times/magic-agenda/compare/v1.20.26...v1.20.27
[1.20.26]: https://github.com/jwh3times/magic-agenda/compare/v1.20.25...v1.20.26
[1.20.25]: https://github.com/jwh3times/magic-agenda/compare/v1.20.24...v1.20.25
[1.20.24]: https://github.com/jwh3times/magic-agenda/compare/v1.20.23...v1.20.24
[1.20.23]: https://github.com/jwh3times/magic-agenda/compare/v1.20.22...v1.20.23
[1.20.22]: https://github.com/jwh3times/magic-agenda/compare/v1.20.21...v1.20.22
[1.20.21]: https://github.com/jwh3times/magic-agenda/compare/v1.20.20...v1.20.21
[1.20.20]: https://github.com/jwh3times/magic-agenda/compare/v1.20.19...v1.20.20
[1.20.19]: https://github.com/jwh3times/magic-agenda/compare/v1.20.18...v1.20.19
[1.20.18]: https://github.com/jwh3times/magic-agenda/compare/v1.20.17...v1.20.18
[1.20.17]: https://github.com/jwh3times/magic-agenda/compare/v1.20.16...v1.20.17
[1.20.16]: https://github.com/jwh3times/magic-agenda/compare/v1.20.15...v1.20.16
[1.20.15]: https://github.com/jwh3times/magic-agenda/compare/v1.20.14...v1.20.15
[1.20.14]: https://github.com/jwh3times/magic-agenda/compare/v1.20.13...v1.20.14
[1.20.13]: https://github.com/jwh3times/magic-agenda/compare/v1.20.12...v1.20.13
[1.20.12]: https://github.com/jwh3times/magic-agenda/compare/v1.20.11...v1.20.12
[1.20.11]: https://github.com/jwh3times/magic-agenda/compare/v1.20.10...v1.20.11
[1.20.10]: https://github.com/jwh3times/magic-agenda/compare/v1.20.9...v1.20.10
[1.20.9]: https://github.com/jwh3times/magic-agenda/compare/v1.20.8...v1.20.9
[1.20.8]: https://github.com/jwh3times/magic-agenda/compare/v1.20.7...v1.20.8
[1.20.7]: https://github.com/jwh3times/magic-agenda/compare/v1.20.6...v1.20.7
[1.20.6]: https://github.com/jwh3times/magic-agenda/compare/v1.20.5...v1.20.6
[1.20.5]: https://github.com/jwh3times/magic-agenda/compare/v1.20.4...v1.20.5
[1.20.4]: https://github.com/jwh3times/magic-agenda/compare/v1.20.3...v1.20.4
[1.20.3]: https://github.com/jwh3times/magic-agenda/compare/v1.20.2...v1.20.3
[1.20.2]: https://github.com/jwh3times/magic-agenda/compare/v1.20.1...v1.20.2
[1.20.1]: https://github.com/jwh3times/magic-agenda/compare/v1.20.0...v1.20.1
[1.20.0]: https://github.com/jwh3times/magic-agenda/compare/v1.19.26...v1.20.0
[1.19.26]: https://github.com/jwh3times/magic-agenda/compare/v1.19.25...v1.19.26
[1.19.25]: https://github.com/jwh3times/magic-agenda/compare/v1.19.24...v1.19.25
[1.19.24]: https://github.com/jwh3times/magic-agenda/compare/v1.19.23...v1.19.24
[1.19.23]: https://github.com/jwh3times/magic-agenda/compare/v1.19.22...v1.19.23
[1.19.22]: https://github.com/jwh3times/magic-agenda/compare/v1.19.21...v1.19.22
[1.19.21]: https://github.com/jwh3times/magic-agenda/compare/v1.19.20...v1.19.21
[1.19.20]: https://github.com/jwh3times/magic-agenda/compare/v1.19.19...v1.19.20
[1.19.19]: https://github.com/jwh3times/magic-agenda/compare/v1.19.18...v1.19.19
[1.19.18]: https://github.com/jwh3times/magic-agenda/compare/v1.19.17...v1.19.18
[1.19.17]: https://github.com/jwh3times/magic-agenda/compare/v1.19.16...v1.19.17
[1.19.16]: https://github.com/jwh3times/magic-agenda/compare/v1.19.15...v1.19.16
[1.19.15]: https://github.com/jwh3times/magic-agenda/compare/v1.19.14...v1.19.15
[1.19.14]: https://github.com/jwh3times/magic-agenda/compare/v1.19.13...v1.19.14
[1.19.13]: https://github.com/jwh3times/magic-agenda/compare/v1.19.12...v1.19.13
[1.19.12]: https://github.com/jwh3times/magic-agenda/compare/v1.19.11...v1.19.12
[1.19.11]: https://github.com/jwh3times/magic-agenda/compare/v1.19.10...v1.19.11
[1.19.10]: https://github.com/jwh3times/magic-agenda/compare/v1.19.9...v1.19.10
[1.19.9]: https://github.com/jwh3times/magic-agenda/compare/v1.19.8...v1.19.9
[1.19.8]: https://github.com/jwh3times/magic-agenda/compare/v1.19.7...v1.19.8
[1.19.7]: https://github.com/jwh3times/magic-agenda/compare/v1.19.6...v1.19.7
[1.19.6]: https://github.com/jwh3times/magic-agenda/compare/v1.19.5...v1.19.6
[1.19.5]: https://github.com/jwh3times/magic-agenda/compare/v1.19.4...v1.19.5
[1.19.4]: https://github.com/jwh3times/magic-agenda/compare/v1.19.3...v1.19.4
[1.19.3]: https://github.com/jwh3times/magic-agenda/compare/v1.19.2...v1.19.3
[1.19.2]: https://github.com/jwh3times/magic-agenda/compare/v1.19.1...v1.19.2
[1.19.1]: https://github.com/jwh3times/magic-agenda/compare/v1.19.0...v1.19.1
[1.19.0]: https://github.com/jwh3times/magic-agenda/compare/v1.18.126...v1.19.0
[1.18.126]: https://github.com/jwh3times/magic-agenda/compare/v1.18.125...v1.18.126
[1.18.125]: https://github.com/jwh3times/magic-agenda/compare/v1.18.124...v1.18.125
[1.18.124]: https://github.com/jwh3times/magic-agenda/compare/v1.18.123...v1.18.124
[1.18.123]: https://github.com/jwh3times/magic-agenda/compare/v1.18.122...v1.18.123
[1.18.122]: https://github.com/jwh3times/magic-agenda/compare/v1.18.121...v1.18.122
[1.18.121]: https://github.com/jwh3times/magic-agenda/compare/v1.18.120...v1.18.121
[1.18.120]: https://github.com/jwh3times/magic-agenda/compare/v1.18.119...v1.18.120
[1.18.119]: https://github.com/jwh3times/magic-agenda/compare/v1.18.118...v1.18.119
[1.18.118]: https://github.com/jwh3times/magic-agenda/compare/v1.18.117...v1.18.118
[1.18.117]: https://github.com/jwh3times/magic-agenda/compare/v1.18.116...v1.18.117
[1.18.116]: https://github.com/jwh3times/magic-agenda/compare/v1.18.115...v1.18.116
[1.18.115]: https://github.com/jwh3times/magic-agenda/compare/v1.18.114...v1.18.115
[1.18.114]: https://github.com/jwh3times/magic-agenda/compare/v1.18.113...v1.18.114
[1.18.113]: https://github.com/jwh3times/magic-agenda/compare/v1.18.112...v1.18.113
[1.18.112]: https://github.com/jwh3times/magic-agenda/compare/v1.18.111...v1.18.112
[1.18.111]: https://github.com/jwh3times/magic-agenda/compare/v1.18.110...v1.18.111
[1.18.110]: https://github.com/jwh3times/magic-agenda/compare/v1.18.109...v1.18.110
[1.18.109]: https://github.com/jwh3times/magic-agenda/compare/v1.18.108...v1.18.109
[1.18.108]: https://github.com/jwh3times/magic-agenda/compare/v1.18.107...v1.18.108
[1.18.107]: https://github.com/jwh3times/magic-agenda/compare/v1.18.106...v1.18.107
[1.18.106]: https://github.com/jwh3times/magic-agenda/compare/v1.18.105...v1.18.106
[1.18.105]: https://github.com/jwh3times/magic-agenda/compare/v1.18.104...v1.18.105
[1.18.104]: https://github.com/jwh3times/magic-agenda/compare/v1.18.103...v1.18.104
[1.18.103]: https://github.com/jwh3times/magic-agenda/compare/v1.18.102...v1.18.103
[1.18.102]: https://github.com/jwh3times/magic-agenda/compare/v1.18.101...v1.18.102
[1.18.101]: https://github.com/jwh3times/magic-agenda/compare/v1.18.100...v1.18.101
[1.18.100]: https://github.com/jwh3times/magic-agenda/compare/v1.18.99...v1.18.100
[1.18.99]: https://github.com/jwh3times/magic-agenda/compare/v1.18.98...v1.18.99
[1.18.98]: https://github.com/jwh3times/magic-agenda/compare/v1.18.97...v1.18.98
[1.18.97]: https://github.com/jwh3times/magic-agenda/compare/v1.18.96...v1.18.97
[1.18.96]: https://github.com/jwh3times/magic-agenda/compare/v1.18.95...v1.18.96
[1.18.95]: https://github.com/jwh3times/magic-agenda/compare/v1.18.94...v1.18.95
[1.18.94]: https://github.com/jwh3times/magic-agenda/compare/v1.18.93...v1.18.94
[1.18.93]: https://github.com/jwh3times/magic-agenda/compare/v1.18.92...v1.18.93
[1.18.92]: https://github.com/jwh3times/magic-agenda/compare/v1.18.91...v1.18.92
[1.18.91]: https://github.com/jwh3times/magic-agenda/compare/v1.18.90...v1.18.91
[1.18.90]: https://github.com/jwh3times/magic-agenda/compare/v1.18.89...v1.18.90
[1.18.89]: https://github.com/jwh3times/magic-agenda/compare/v1.18.88...v1.18.89
[1.18.88]: https://github.com/jwh3times/magic-agenda/compare/v1.18.87...v1.18.88
[1.18.87]: https://github.com/jwh3times/magic-agenda/compare/v1.18.86...v1.18.87
[1.18.86]: https://github.com/jwh3times/magic-agenda/compare/v1.18.85...v1.18.86
[1.18.85]: https://github.com/jwh3times/magic-agenda/compare/v1.18.84...v1.18.85
[1.18.84]: https://github.com/jwh3times/magic-agenda/compare/v1.18.83...v1.18.84
[1.18.83]: https://github.com/jwh3times/magic-agenda/compare/v1.18.82...v1.18.83
[1.18.82]: https://github.com/jwh3times/magic-agenda/compare/v1.18.81...v1.18.82
[1.18.81]: https://github.com/jwh3times/magic-agenda/compare/v1.18.80...v1.18.81
[1.18.80]: https://github.com/jwh3times/magic-agenda/compare/v1.18.79...v1.18.80
[1.18.79]: https://github.com/jwh3times/magic-agenda/compare/v1.18.78...v1.18.79
[1.18.78]: https://github.com/jwh3times/magic-agenda/compare/v1.18.77...v1.18.78
[1.18.77]: https://github.com/jwh3times/magic-agenda/compare/v1.18.76...v1.18.77
[1.18.76]: https://github.com/jwh3times/magic-agenda/compare/v1.18.75...v1.18.76
[1.18.75]: https://github.com/jwh3times/magic-agenda/compare/v1.18.74...v1.18.75
[1.18.74]: https://github.com/jwh3times/magic-agenda/compare/v1.18.73...v1.18.74
[1.18.73]: https://github.com/jwh3times/magic-agenda/compare/v1.18.72...v1.18.73
[1.18.72]: https://github.com/jwh3times/magic-agenda/compare/v1.18.71...v1.18.72
[1.18.71]: https://github.com/jwh3times/magic-agenda/compare/v1.18.70...v1.18.71
[1.18.70]: https://github.com/jwh3times/magic-agenda/compare/v1.18.69...v1.18.70
[1.18.69]: https://github.com/jwh3times/magic-agenda/compare/v1.18.68...v1.18.69
[1.18.68]: https://github.com/jwh3times/magic-agenda/compare/v1.18.67...v1.18.68
[1.18.67]: https://github.com/jwh3times/magic-agenda/compare/v1.18.66...v1.18.67
[1.18.66]: https://github.com/jwh3times/magic-agenda/compare/v1.18.65...v1.18.66
[1.18.65]: https://github.com/jwh3times/magic-agenda/compare/v1.18.64...v1.18.65
[1.18.64]: https://github.com/jwh3times/magic-agenda/compare/v1.18.63...v1.18.64
[1.18.63]: https://github.com/jwh3times/magic-agenda/compare/v1.18.62...v1.18.63
[1.18.62]: https://github.com/jwh3times/magic-agenda/compare/v1.18.61...v1.18.62
[1.18.61]: https://github.com/jwh3times/magic-agenda/compare/v1.18.60...v1.18.61
[1.18.60]: https://github.com/jwh3times/magic-agenda/compare/v1.18.59...v1.18.60
[1.18.59]: https://github.com/jwh3times/magic-agenda/compare/v1.18.58...v1.18.59
[1.18.58]: https://github.com/jwh3times/magic-agenda/compare/v1.18.57...v1.18.58
[1.18.57]: https://github.com/jwh3times/magic-agenda/compare/v1.18.56...v1.18.57
[1.18.56]: https://github.com/jwh3times/magic-agenda/compare/v1.18.55...v1.18.56
[1.18.55]: https://github.com/jwh3times/magic-agenda/compare/v1.18.54...v1.18.55
[1.18.54]: https://github.com/jwh3times/magic-agenda/compare/v1.18.53...v1.18.54
[1.18.53]: https://github.com/jwh3times/magic-agenda/compare/v1.18.52...v1.18.53
[1.18.52]: https://github.com/jwh3times/magic-agenda/compare/v1.18.51...v1.18.52
[1.18.51]: https://github.com/jwh3times/magic-agenda/compare/v1.18.50...v1.18.51
[1.18.50]: https://github.com/jwh3times/magic-agenda/compare/v1.18.49...v1.18.50
[1.18.49]: https://github.com/jwh3times/magic-agenda/compare/v1.18.48...v1.18.49
[1.18.48]: https://github.com/jwh3times/magic-agenda/compare/v1.18.47...v1.18.48
[1.18.47]: https://github.com/jwh3times/magic-agenda/compare/v1.18.46...v1.18.47
[1.18.46]: https://github.com/jwh3times/magic-agenda/compare/v1.18.45...v1.18.46
[1.18.45]: https://github.com/jwh3times/magic-agenda/compare/v1.18.44...v1.18.45
[1.18.44]: https://github.com/jwh3times/magic-agenda/compare/v1.18.43...v1.18.44
[1.18.43]: https://github.com/jwh3times/magic-agenda/compare/v1.18.42...v1.18.43
[1.18.42]: https://github.com/jwh3times/magic-agenda/compare/v1.18.41...v1.18.42
[1.18.41]: https://github.com/jwh3times/magic-agenda/compare/v1.18.40...v1.18.41
[1.18.40]: https://github.com/jwh3times/magic-agenda/compare/v1.18.39...v1.18.40
[1.18.39]: https://github.com/jwh3times/magic-agenda/compare/v1.18.38...v1.18.39
[1.18.38]: https://github.com/jwh3times/magic-agenda/compare/v1.18.37...v1.18.38
[1.18.37]: https://github.com/jwh3times/magic-agenda/compare/v1.18.36...v1.18.37
[1.18.36]: https://github.com/jwh3times/magic-agenda/compare/v1.18.35...v1.18.36
[1.18.35]: https://github.com/jwh3times/magic-agenda/compare/v1.18.34...v1.18.35
[1.18.34]: https://github.com/jwh3times/magic-agenda/compare/v1.18.33...v1.18.34
[1.18.33]: https://github.com/jwh3times/magic-agenda/compare/v1.18.32...v1.18.33
[1.18.32]: https://github.com/jwh3times/magic-agenda/compare/v1.18.31...v1.18.32
[1.18.31]: https://github.com/jwh3times/magic-agenda/compare/v1.18.30...v1.18.31
[1.18.30]: https://github.com/jwh3times/magic-agenda/compare/v1.18.29...v1.18.30
[1.18.29]: https://github.com/jwh3times/magic-agenda/compare/v1.18.28...v1.18.29
[1.18.28]: https://github.com/jwh3times/magic-agenda/compare/v1.18.27...v1.18.28
[1.18.27]: https://github.com/jwh3times/magic-agenda/compare/v1.18.26...v1.18.27
[1.18.26]: https://github.com/jwh3times/magic-agenda/compare/v1.18.25...v1.18.26
[1.18.25]: https://github.com/jwh3times/magic-agenda/compare/v1.18.24...v1.18.25
[1.18.24]: https://github.com/jwh3times/magic-agenda/compare/v1.18.23...v1.18.24
[1.18.23]: https://github.com/jwh3times/magic-agenda/compare/v1.18.22...v1.18.23
[1.18.22]: https://github.com/jwh3times/magic-agenda/compare/v1.18.21...v1.18.22
[1.18.21]: https://github.com/jwh3times/magic-agenda/compare/v1.18.20...v1.18.21
[1.18.20]: https://github.com/jwh3times/magic-agenda/compare/v1.18.19...v1.18.20
[1.18.19]: https://github.com/jwh3times/magic-agenda/compare/v1.18.18...v1.18.19
[1.18.18]: https://github.com/jwh3times/magic-agenda/compare/v1.18.17...v1.18.18
[1.18.17]: https://github.com/jwh3times/magic-agenda/compare/v1.18.16...v1.18.17
[1.18.16]: https://github.com/jwh3times/magic-agenda/compare/v1.18.15...v1.18.16
[1.18.15]: https://github.com/jwh3times/magic-agenda/compare/v1.18.14...v1.18.15
[1.18.14]: https://github.com/jwh3times/magic-agenda/compare/v1.18.13...v1.18.14
[1.18.13]: https://github.com/jwh3times/magic-agenda/compare/v1.18.12...v1.18.13
[1.18.12]: https://github.com/jwh3times/magic-agenda/compare/v1.18.11...v1.18.12
[1.18.11]: https://github.com/jwh3times/magic-agenda/compare/v1.18.10...v1.18.11
[1.18.10]: https://github.com/jwh3times/magic-agenda/compare/v1.18.9...v1.18.10
[1.18.9]: https://github.com/jwh3times/magic-agenda/compare/v1.18.8...v1.18.9
[1.18.8]: https://github.com/jwh3times/magic-agenda/compare/v1.18.7...v1.18.8
[1.18.7]: https://github.com/jwh3times/magic-agenda/compare/v1.18.6...v1.18.7
[1.18.6]: https://github.com/jwh3times/magic-agenda/compare/v1.18.5...v1.18.6
[1.18.5]: https://github.com/jwh3times/magic-agenda/compare/v1.18.4...v1.18.5
[1.18.4]: https://github.com/jwh3times/magic-agenda/compare/v1.18.3...v1.18.4
[1.18.3]: https://github.com/jwh3times/magic-agenda/compare/v1.18.2...v1.18.3
[1.18.2]: https://github.com/jwh3times/magic-agenda/compare/v1.18.1...v1.18.2
[1.18.1]: https://github.com/jwh3times/magic-agenda/compare/v1.18.0...v1.18.1
[1.18.0]: https://github.com/jwh3times/magic-agenda/compare/v1.17.61...v1.18.0
[1.17.61]: https://github.com/jwh3times/magic-agenda/compare/v1.17.60...v1.17.61
[1.17.60]: https://github.com/jwh3times/magic-agenda/compare/v1.17.59...v1.17.60
[1.17.59]: https://github.com/jwh3times/magic-agenda/compare/v1.17.58...v1.17.59
[1.17.58]: https://github.com/jwh3times/magic-agenda/compare/v1.17.57...v1.17.58
[1.17.57]: https://github.com/jwh3times/magic-agenda/compare/v1.17.56...v1.17.57
[1.17.56]: https://github.com/jwh3times/magic-agenda/compare/v1.17.55...v1.17.56
[1.17.55]: https://github.com/jwh3times/magic-agenda/compare/v1.17.54...v1.17.55
[1.17.54]: https://github.com/jwh3times/magic-agenda/compare/v1.17.53...v1.17.54
[1.17.53]: https://github.com/jwh3times/magic-agenda/compare/v1.17.52...v1.17.53
[1.17.52]: https://github.com/jwh3times/magic-agenda/compare/v1.17.51...v1.17.52
[1.17.51]: https://github.com/jwh3times/magic-agenda/compare/v1.17.50...v1.17.51
[1.17.50]: https://github.com/jwh3times/magic-agenda/compare/v1.17.49...v1.17.50
[1.17.49]: https://github.com/jwh3times/magic-agenda/compare/v1.17.48...v1.17.49
[1.17.48]: https://github.com/jwh3times/magic-agenda/compare/v1.17.47...v1.17.48
[1.17.47]: https://github.com/jwh3times/magic-agenda/compare/v1.17.46...v1.17.47
[1.17.46]: https://github.com/jwh3times/magic-agenda/compare/v1.17.45...v1.17.46
[1.17.45]: https://github.com/jwh3times/magic-agenda/compare/v1.17.44...v1.17.45
[1.17.44]: https://github.com/jwh3times/magic-agenda/compare/v1.17.43...v1.17.44
[1.17.43]: https://github.com/jwh3times/magic-agenda/compare/v1.17.42...v1.17.43
[1.17.42]: https://github.com/jwh3times/magic-agenda/compare/v1.17.41...v1.17.42
[1.17.41]: https://github.com/jwh3times/magic-agenda/compare/v1.17.40...v1.17.41
[1.17.40]: https://github.com/jwh3times/magic-agenda/compare/v1.17.39...v1.17.40
[1.17.39]: https://github.com/jwh3times/magic-agenda/compare/v1.17.38...v1.17.39
[1.17.38]: https://github.com/jwh3times/magic-agenda/compare/v1.17.37...v1.17.38
[1.17.37]: https://github.com/jwh3times/magic-agenda/compare/v1.17.36...v1.17.37
[1.17.36]: https://github.com/jwh3times/magic-agenda/compare/v1.17.35...v1.17.36
[1.17.35]: https://github.com/jwh3times/magic-agenda/compare/v1.17.34...v1.17.35
[1.17.34]: https://github.com/jwh3times/magic-agenda/compare/v1.17.33...v1.17.34
[1.17.33]: https://github.com/jwh3times/magic-agenda/compare/v1.17.32...v1.17.33
[1.17.32]: https://github.com/jwh3times/magic-agenda/compare/v1.17.31...v1.17.32
[1.17.31]: https://github.com/jwh3times/magic-agenda/compare/v1.17.30...v1.17.31
[1.17.30]: https://github.com/jwh3times/magic-agenda/compare/v1.17.29...v1.17.30
[1.17.29]: https://github.com/jwh3times/magic-agenda/compare/v1.17.28...v1.17.29
[1.17.28]: https://github.com/jwh3times/magic-agenda/compare/v1.17.27...v1.17.28
[1.17.27]: https://github.com/jwh3times/magic-agenda/compare/v1.17.26...v1.17.27
[1.17.26]: https://github.com/jwh3times/magic-agenda/compare/v1.17.25...v1.17.26
[1.17.25]: https://github.com/jwh3times/magic-agenda/compare/v1.17.24...v1.17.25
[1.17.24]: https://github.com/jwh3times/magic-agenda/compare/v1.17.23...v1.17.24
[1.17.23]: https://github.com/jwh3times/magic-agenda/compare/v1.17.22...v1.17.23
[1.17.22]: https://github.com/jwh3times/magic-agenda/compare/v1.17.21...v1.17.22
[1.17.21]: https://github.com/jwh3times/magic-agenda/compare/v1.17.20...v1.17.21
[1.17.20]: https://github.com/jwh3times/magic-agenda/compare/v1.17.19...v1.17.20
[1.17.19]: https://github.com/jwh3times/magic-agenda/compare/v1.17.18...v1.17.19
[1.17.18]: https://github.com/jwh3times/magic-agenda/compare/v1.17.17...v1.17.18
[1.17.17]: https://github.com/jwh3times/magic-agenda/compare/v1.17.16...v1.17.17
[1.17.16]: https://github.com/jwh3times/magic-agenda/compare/v1.17.15...v1.17.16
[1.17.15]: https://github.com/jwh3times/magic-agenda/compare/v1.17.14...v1.17.15
[1.17.14]: https://github.com/jwh3times/magic-agenda/compare/v1.17.13...v1.17.14
[1.17.13]: https://github.com/jwh3times/magic-agenda/compare/v1.17.12...v1.17.13
[1.17.12]: https://github.com/jwh3times/magic-agenda/compare/v1.17.11...v1.17.12
[1.17.11]: https://github.com/jwh3times/magic-agenda/compare/v1.17.10...v1.17.11
[1.17.10]: https://github.com/jwh3times/magic-agenda/compare/v1.17.9...v1.17.10
[1.17.9]: https://github.com/jwh3times/magic-agenda/compare/v1.17.8...v1.17.9
[1.17.8]: https://github.com/jwh3times/magic-agenda/compare/v1.17.7...v1.17.8
[1.17.7]: https://github.com/jwh3times/magic-agenda/compare/v1.17.6...v1.17.7
[1.17.6]: https://github.com/jwh3times/magic-agenda/compare/v1.17.5...v1.17.6
[1.17.5]: https://github.com/jwh3times/magic-agenda/compare/v1.17.4...v1.17.5
[1.17.4]: https://github.com/jwh3times/magic-agenda/compare/v1.17.3...v1.17.4
[1.17.3]: https://github.com/jwh3times/magic-agenda/compare/v1.17.2...v1.17.3
[1.17.2]: https://github.com/jwh3times/magic-agenda/compare/v1.17.1...v1.17.2
[1.17.1]: https://github.com/jwh3times/magic-agenda/compare/v1.17.0...v1.17.1
[1.17.0]: https://github.com/jwh3times/magic-agenda/compare/v1.16.8...v1.17.0
[1.16.8]: https://github.com/jwh3times/magic-agenda/compare/v1.16.7...v1.16.8
[1.16.7]: https://github.com/jwh3times/magic-agenda/compare/v1.16.6...v1.16.7
[1.16.6]: https://github.com/jwh3times/magic-agenda/compare/v1.16.5...v1.16.6
[1.16.5]: https://github.com/jwh3times/magic-agenda/compare/v1.16.4...v1.16.5
[1.16.4]: https://github.com/jwh3times/magic-agenda/compare/v1.16.3...v1.16.4
[1.16.3]: https://github.com/jwh3times/magic-agenda/compare/v1.16.2...v1.16.3
[1.16.2]: https://github.com/jwh3times/magic-agenda/compare/v1.16.1...v1.16.2
[1.16.1]: https://github.com/jwh3times/magic-agenda/compare/v1.16.0...v1.16.1
[1.16.0]: https://github.com/jwh3times/magic-agenda/compare/v1.15.28...v1.16.0
[1.15.28]: https://github.com/jwh3times/magic-agenda/compare/v1.15.27...v1.15.28
[1.15.27]: https://github.com/jwh3times/magic-agenda/compare/v1.15.26...v1.15.27
[1.15.26]: https://github.com/jwh3times/magic-agenda/compare/v1.15.25...v1.15.26
[1.15.25]: https://github.com/jwh3times/magic-agenda/compare/v1.15.24...v1.15.25
[1.15.24]: https://github.com/jwh3times/magic-agenda/compare/v1.15.23...v1.15.24
[1.15.23]: https://github.com/jwh3times/magic-agenda/compare/v1.15.22...v1.15.23
[1.15.22]: https://github.com/jwh3times/magic-agenda/compare/v1.15.21...v1.15.22
[1.15.21]: https://github.com/jwh3times/magic-agenda/compare/v1.15.20...v1.15.21
[1.15.20]: https://github.com/jwh3times/magic-agenda/compare/v1.15.19...v1.15.20
[1.15.19]: https://github.com/jwh3times/magic-agenda/compare/v1.15.18...v1.15.19
[1.15.18]: https://github.com/jwh3times/magic-agenda/compare/v1.15.17...v1.15.18
[1.15.17]: https://github.com/jwh3times/magic-agenda/compare/v1.15.16...v1.15.17
[1.15.16]: https://github.com/jwh3times/magic-agenda/compare/v1.15.15...v1.15.16
[1.15.15]: https://github.com/jwh3times/magic-agenda/compare/v1.15.14...v1.15.15
[1.15.14]: https://github.com/jwh3times/magic-agenda/compare/v1.15.13...v1.15.14
[1.15.13]: https://github.com/jwh3times/magic-agenda/compare/v1.15.12...v1.15.13
[1.15.12]: https://github.com/jwh3times/magic-agenda/compare/v1.15.11...v1.15.12
[1.15.11]: https://github.com/jwh3times/magic-agenda/compare/v1.15.10...v1.15.11
[1.15.10]: https://github.com/jwh3times/magic-agenda/compare/v1.15.9...v1.15.10
[1.15.9]: https://github.com/jwh3times/magic-agenda/compare/v1.15.8...v1.15.9
[1.15.8]: https://github.com/jwh3times/magic-agenda/compare/v1.15.7...v1.15.8
[1.15.7]: https://github.com/jwh3times/magic-agenda/compare/v1.15.6...v1.15.7
[1.15.6]: https://github.com/jwh3times/magic-agenda/compare/v1.15.5...v1.15.6
[1.15.5]: https://github.com/jwh3times/magic-agenda/compare/v1.15.4...v1.15.5
[1.15.4]: https://github.com/jwh3times/magic-agenda/compare/v1.15.3...v1.15.4
[1.15.3]: https://github.com/jwh3times/magic-agenda/compare/v1.15.2...v1.15.3
[1.15.2]: https://github.com/jwh3times/magic-agenda/compare/v1.15.1...v1.15.2
[1.15.1]: https://github.com/jwh3times/magic-agenda/compare/v1.15.0...v1.15.1
[1.15.0]: https://github.com/jwh3times/magic-agenda/compare/v1.14.22...v1.15.0
[1.14.22]: https://github.com/jwh3times/magic-agenda/compare/v1.14.21...v1.14.22
[1.14.21]: https://github.com/jwh3times/magic-agenda/compare/v1.14.20...v1.14.21
[1.14.20]: https://github.com/jwh3times/magic-agenda/compare/v1.14.19...v1.14.20
[1.14.19]: https://github.com/jwh3times/magic-agenda/compare/v1.14.18...v1.14.19
[1.14.18]: https://github.com/jwh3times/magic-agenda/compare/v1.14.17...v1.14.18
[1.14.17]: https://github.com/jwh3times/magic-agenda/compare/v1.14.16...v1.14.17
[1.14.16]: https://github.com/jwh3times/magic-agenda/compare/v1.14.15...v1.14.16
[1.14.15]: https://github.com/jwh3times/magic-agenda/compare/v1.14.14...v1.14.15
[1.14.14]: https://github.com/jwh3times/magic-agenda/compare/v1.14.13...v1.14.14
[1.14.13]: https://github.com/jwh3times/magic-agenda/compare/v1.14.12...v1.14.13
[1.14.12]: https://github.com/jwh3times/magic-agenda/compare/v1.14.11...v1.14.12
[1.14.11]: https://github.com/jwh3times/magic-agenda/compare/v1.14.10...v1.14.11
[1.14.10]: https://github.com/jwh3times/magic-agenda/compare/v1.14.9...v1.14.10
[1.14.9]: https://github.com/jwh3times/magic-agenda/compare/v1.14.8...v1.14.9
[1.14.8]: https://github.com/jwh3times/magic-agenda/compare/v1.14.7...v1.14.8
[1.14.7]: https://github.com/jwh3times/magic-agenda/compare/v1.14.6...v1.14.7
[1.14.6]: https://github.com/jwh3times/magic-agenda/compare/v1.14.5...v1.14.6
[1.14.5]: https://github.com/jwh3times/magic-agenda/compare/v1.14.4...v1.14.5
[1.14.4]: https://github.com/jwh3times/magic-agenda/compare/v1.14.3...v1.14.4
[1.14.3]: https://github.com/jwh3times/magic-agenda/compare/v1.14.2...v1.14.3
[1.14.2]: https://github.com/jwh3times/magic-agenda/compare/v1.14.1...v1.14.2
[1.14.1]: https://github.com/jwh3times/magic-agenda/compare/v1.14.0...v1.14.1
[1.14.0]: https://github.com/jwh3times/magic-agenda/compare/v1.13.0...v1.14.0
[1.13.0]: https://github.com/jwh3times/magic-agenda/compare/v1.12.16...v1.13.0
[1.12.16]: https://github.com/jwh3times/magic-agenda/compare/v1.12.15...v1.12.16
[1.12.15]: https://github.com/jwh3times/magic-agenda/compare/v1.12.14...v1.12.15
[1.12.14]: https://github.com/jwh3times/magic-agenda/compare/v1.12.13...v1.12.14
[1.12.13]: https://github.com/jwh3times/magic-agenda/compare/v1.12.12...v1.12.13
[1.12.12]: https://github.com/jwh3times/magic-agenda/compare/v1.12.11...v1.12.12
[1.12.11]: https://github.com/jwh3times/magic-agenda/compare/v1.12.10...v1.12.11
[1.12.10]: https://github.com/jwh3times/magic-agenda/compare/v1.12.9...v1.12.10
[1.12.9]: https://github.com/jwh3times/magic-agenda/compare/v1.12.8...v1.12.9
[1.12.8]: https://github.com/jwh3times/magic-agenda/compare/v1.12.7...v1.12.8
[1.12.7]: https://github.com/jwh3times/magic-agenda/compare/v1.12.6...v1.12.7
[1.12.6]: https://github.com/jwh3times/magic-agenda/compare/v1.12.5...v1.12.6
[1.12.5]: https://github.com/jwh3times/magic-agenda/compare/v1.12.4...v1.12.5
[1.12.4]: https://github.com/jwh3times/magic-agenda/compare/v1.12.3...v1.12.4
[1.12.3]: https://github.com/jwh3times/magic-agenda/compare/v1.12.2...v1.12.3
[1.12.2]: https://github.com/jwh3times/magic-agenda/compare/v1.12.1...v1.12.2
[1.12.1]: https://github.com/jwh3times/magic-agenda/compare/v1.12.0...v1.12.1
[1.12.0]: https://github.com/jwh3times/magic-agenda/compare/v1.11.8...v1.12.0
[1.11.8]: https://github.com/jwh3times/magic-agenda/compare/v1.11.7...v1.11.8
[1.11.7]: https://github.com/jwh3times/magic-agenda/compare/v1.11.6...v1.11.7
[1.11.6]: https://github.com/jwh3times/magic-agenda/compare/v1.11.5...v1.11.6
[1.11.5]: https://github.com/jwh3times/magic-agenda/compare/v1.11.4...v1.11.5
[1.11.4]: https://github.com/jwh3times/magic-agenda/compare/v1.11.3...v1.11.4
[1.11.3]: https://github.com/jwh3times/magic-agenda/compare/v1.11.2...v1.11.3
[1.11.2]: https://github.com/jwh3times/magic-agenda/compare/v1.11.1...v1.11.2
[1.11.1]: https://github.com/jwh3times/magic-agenda/compare/v1.11.0...v1.11.1
[1.11.0]: https://github.com/jwh3times/magic-agenda/compare/v1.10.1...v1.11.0
[1.10.1]: https://github.com/jwh3times/magic-agenda/compare/v1.10.0...v1.10.1
[1.10.0]: https://github.com/jwh3times/magic-agenda/compare/v1.9.6...v1.10.0
[1.9.6]: https://github.com/jwh3times/magic-agenda/compare/v1.9.5...v1.9.6
[1.9.5]: https://github.com/jwh3times/magic-agenda/compare/v1.9.4...v1.9.5
[1.9.4]: https://github.com/jwh3times/magic-agenda/compare/v1.9.3...v1.9.4
[1.9.3]: https://github.com/jwh3times/magic-agenda/compare/v1.9.2...v1.9.3
[1.9.2]: https://github.com/jwh3times/magic-agenda/compare/v1.9.1...v1.9.2
[1.9.1]: https://github.com/jwh3times/magic-agenda/compare/v1.9.0...v1.9.1
[1.9.0]: https://github.com/jwh3times/magic-agenda/compare/v1.8.68...v1.9.0
[1.8.68]: https://github.com/jwh3times/magic-agenda/compare/v1.8.67...v1.8.68
[1.8.67]: https://github.com/jwh3times/magic-agenda/compare/v1.8.66...v1.8.67
[1.8.66]: https://github.com/jwh3times/magic-agenda/compare/v1.8.65...v1.8.66
[1.8.65]: https://github.com/jwh3times/magic-agenda/compare/v1.8.64...v1.8.65
[1.8.64]: https://github.com/jwh3times/magic-agenda/compare/v1.8.63...v1.8.64
[1.8.63]: https://github.com/jwh3times/magic-agenda/compare/v1.8.62...v1.8.63
[1.8.62]: https://github.com/jwh3times/magic-agenda/compare/v1.8.61...v1.8.62
[1.8.61]: https://github.com/jwh3times/magic-agenda/compare/v1.8.60...v1.8.61
[1.8.60]: https://github.com/jwh3times/magic-agenda/compare/v1.8.59...v1.8.60
[1.8.59]: https://github.com/jwh3times/magic-agenda/compare/v1.8.58...v1.8.59
[1.8.58]: https://github.com/jwh3times/magic-agenda/compare/v1.8.57...v1.8.58
[1.8.57]: https://github.com/jwh3times/magic-agenda/compare/v1.8.56...v1.8.57
[1.8.56]: https://github.com/jwh3times/magic-agenda/compare/v1.8.55...v1.8.56
[1.8.55]: https://github.com/jwh3times/magic-agenda/compare/v1.8.54...v1.8.55
[1.8.54]: https://github.com/jwh3times/magic-agenda/compare/v1.8.53...v1.8.54
[1.8.53]: https://github.com/jwh3times/magic-agenda/compare/v1.8.52...v1.8.53
[1.8.52]: https://github.com/jwh3times/magic-agenda/compare/v1.8.51...v1.8.52
[1.8.51]: https://github.com/jwh3times/magic-agenda/compare/v1.8.50...v1.8.51
[1.8.50]: https://github.com/jwh3times/magic-agenda/compare/v1.8.49...v1.8.50
[1.8.49]: https://github.com/jwh3times/magic-agenda/compare/v1.8.48...v1.8.49
[1.8.48]: https://github.com/jwh3times/magic-agenda/compare/v1.8.47...v1.8.48
[1.8.47]: https://github.com/jwh3times/magic-agenda/compare/v1.8.46...v1.8.47
[1.8.46]: https://github.com/jwh3times/magic-agenda/compare/v1.8.45...v1.8.46
[1.8.45]: https://github.com/jwh3times/magic-agenda/compare/v1.8.44...v1.8.45
[1.8.44]: https://github.com/jwh3times/magic-agenda/compare/v1.8.43...v1.8.44
[1.8.43]: https://github.com/jwh3times/magic-agenda/compare/v1.8.42...v1.8.43
[1.8.42]: https://github.com/jwh3times/magic-agenda/compare/v1.8.41...v1.8.42
[1.8.41]: https://github.com/jwh3times/magic-agenda/compare/v1.8.40...v1.8.41
[1.8.40]: https://github.com/jwh3times/magic-agenda/compare/v1.8.39...v1.8.40
[1.8.39]: https://github.com/jwh3times/magic-agenda/compare/v1.8.38...v1.8.39
[1.8.38]: https://github.com/jwh3times/magic-agenda/compare/v1.8.37...v1.8.38
[1.8.37]: https://github.com/jwh3times/magic-agenda/compare/v1.8.36...v1.8.37
[1.8.36]: https://github.com/jwh3times/magic-agenda/compare/v1.8.35...v1.8.36
[1.8.35]: https://github.com/jwh3times/magic-agenda/compare/v1.8.34...v1.8.35
[1.8.34]: https://github.com/jwh3times/magic-agenda/compare/v1.8.33...v1.8.34
[1.8.33]: https://github.com/jwh3times/magic-agenda/compare/v1.8.32...v1.8.33
[1.8.32]: https://github.com/jwh3times/magic-agenda/compare/v1.8.31...v1.8.32
[1.8.31]: https://github.com/jwh3times/magic-agenda/compare/v1.8.30...v1.8.31
[1.8.30]: https://github.com/jwh3times/magic-agenda/compare/v1.8.29...v1.8.30
[1.8.29]: https://github.com/jwh3times/magic-agenda/compare/v1.8.28...v1.8.29
[1.8.28]: https://github.com/jwh3times/magic-agenda/compare/v1.8.27...v1.8.28
[1.8.27]: https://github.com/jwh3times/magic-agenda/compare/v1.8.26...v1.8.27
[1.8.26]: https://github.com/jwh3times/magic-agenda/compare/v1.8.25...v1.8.26
[1.8.25]: https://github.com/jwh3times/magic-agenda/compare/v1.8.24...v1.8.25
[1.8.24]: https://github.com/jwh3times/magic-agenda/compare/v1.8.23...v1.8.24
[1.8.23]: https://github.com/jwh3times/magic-agenda/compare/v1.8.22...v1.8.23
[1.8.22]: https://github.com/jwh3times/magic-agenda/compare/v1.8.21...v1.8.22
[1.8.21]: https://github.com/jwh3times/magic-agenda/compare/v1.8.20...v1.8.21
[1.8.20]: https://github.com/jwh3times/magic-agenda/compare/v1.8.19...v1.8.20
[1.8.19]: https://github.com/jwh3times/magic-agenda/compare/v1.8.18...v1.8.19
[1.8.18]: https://github.com/jwh3times/magic-agenda/compare/v1.8.17...v1.8.18
[1.8.17]: https://github.com/jwh3times/magic-agenda/compare/v1.8.16...v1.8.17
[1.8.16]: https://github.com/jwh3times/magic-agenda/compare/v1.8.15...v1.8.16
[1.8.15]: https://github.com/jwh3times/magic-agenda/compare/v1.8.14...v1.8.15
[1.8.14]: https://github.com/jwh3times/magic-agenda/compare/v1.8.13...v1.8.14
[1.8.13]: https://github.com/jwh3times/magic-agenda/compare/v1.8.12...v1.8.13
[1.8.12]: https://github.com/jwh3times/magic-agenda/compare/v1.8.11...v1.8.12
[1.8.11]: https://github.com/jwh3times/magic-agenda/compare/v1.8.10...v1.8.11
[1.8.10]: https://github.com/jwh3times/magic-agenda/compare/v1.8.9...v1.8.10
[1.8.9]: https://github.com/jwh3times/magic-agenda/compare/v1.8.8...v1.8.9
[1.8.8]: https://github.com/jwh3times/magic-agenda/compare/v1.8.7...v1.8.8
[1.8.7]: https://github.com/jwh3times/magic-agenda/compare/v1.8.6...v1.8.7
[1.8.6]: https://github.com/jwh3times/magic-agenda/compare/v1.8.5...v1.8.6
[1.8.5]: https://github.com/jwh3times/magic-agenda/compare/v1.8.4...v1.8.5
[1.8.4]: https://github.com/jwh3times/magic-agenda/compare/v1.8.3...v1.8.4
[1.8.3]: https://github.com/jwh3times/magic-agenda/compare/v1.8.2...v1.8.3
[1.8.2]: https://github.com/jwh3times/magic-agenda/compare/v1.8.1...v1.8.2
[1.8.1]: https://github.com/jwh3times/magic-agenda/compare/v1.8.0...v1.8.1
[1.8.0]: https://github.com/jwh3times/magic-agenda/compare/v1.7.0...v1.8.0
[1.7.0]: https://github.com/jwh3times/magic-agenda/compare/v1.6.0...v1.7.0
[1.6.0]: https://github.com/jwh3times/magic-agenda/compare/v1.5.0...v1.6.0
[1.5.0]: https://github.com/jwh3times/magic-agenda/compare/v1.4.3...v1.5.0
[1.4.3]: https://github.com/jwh3times/magic-agenda/compare/v1.4.2...v1.4.3
[1.4.2]: https://github.com/jwh3times/magic-agenda/compare/v1.4.1...v1.4.2
[1.4.1]: https://github.com/jwh3times/magic-agenda/compare/v1.4.0...v1.4.1
[1.4.0]: https://github.com/jwh3times/magic-agenda/compare/v1.3.0...v1.4.0
[1.3.0]: https://github.com/jwh3times/magic-agenda/compare/v1.2.80...v1.3.0
[1.2.80]: https://github.com/jwh3times/magic-agenda/compare/v1.2.79...v1.2.80
[1.2.79]: https://github.com/jwh3times/magic-agenda/compare/v1.2.78...v1.2.79
[1.2.78]: https://github.com/jwh3times/magic-agenda/compare/v1.2.77...v1.2.78
[1.2.77]: https://github.com/jwh3times/magic-agenda/compare/v1.2.76...v1.2.77
[1.2.76]: https://github.com/jwh3times/magic-agenda/compare/v1.2.75...v1.2.76
[1.2.75]: https://github.com/jwh3times/magic-agenda/compare/v1.2.74...v1.2.75
[1.2.74]: https://github.com/jwh3times/magic-agenda/compare/v1.2.73...v1.2.74
[1.2.73]: https://github.com/jwh3times/magic-agenda/compare/v1.2.72...v1.2.73
[1.2.72]: https://github.com/jwh3times/magic-agenda/compare/v1.2.71...v1.2.72
[1.2.71]: https://github.com/jwh3times/magic-agenda/compare/v1.2.70...v1.2.71
[1.2.70]: https://github.com/jwh3times/magic-agenda/compare/v1.2.69...v1.2.70
[1.2.69]: https://github.com/jwh3times/magic-agenda/compare/v1.2.68...v1.2.69
[1.2.68]: https://github.com/jwh3times/magic-agenda/compare/v1.2.67...v1.2.68
[1.2.67]: https://github.com/jwh3times/magic-agenda/compare/v1.2.66...v1.2.67
[1.2.66]: https://github.com/jwh3times/magic-agenda/compare/v1.2.65...v1.2.66
[1.2.65]: https://github.com/jwh3times/magic-agenda/compare/v1.2.64...v1.2.65
[1.2.64]: https://github.com/jwh3times/magic-agenda/compare/v1.2.63...v1.2.64
[1.2.63]: https://github.com/jwh3times/magic-agenda/compare/v1.2.62...v1.2.63
[1.2.62]: https://github.com/jwh3times/magic-agenda/compare/v1.2.61...v1.2.62
[1.2.61]: https://github.com/jwh3times/magic-agenda/compare/v1.2.60...v1.2.61
[1.2.60]: https://github.com/jwh3times/magic-agenda/compare/v1.2.59...v1.2.60
[1.2.59]: https://github.com/jwh3times/magic-agenda/compare/v1.2.58...v1.2.59
[1.2.58]: https://github.com/jwh3times/magic-agenda/compare/v1.2.57...v1.2.58
[1.2.57]: https://github.com/jwh3times/magic-agenda/compare/v1.2.56...v1.2.57
[1.2.56]: https://github.com/jwh3times/magic-agenda/compare/v1.2.55...v1.2.56
[1.2.55]: https://github.com/jwh3times/magic-agenda/compare/v1.2.54...v1.2.55
[1.2.54]: https://github.com/jwh3times/magic-agenda/compare/v1.2.53...v1.2.54
[1.2.53]: https://github.com/jwh3times/magic-agenda/compare/v1.2.52...v1.2.53
[1.2.52]: https://github.com/jwh3times/magic-agenda/compare/v1.2.51...v1.2.52
[1.2.51]: https://github.com/jwh3times/magic-agenda/compare/v1.2.50...v1.2.51
[1.2.50]: https://github.com/jwh3times/magic-agenda/compare/v1.2.49...v1.2.50
[1.2.49]: https://github.com/jwh3times/magic-agenda/compare/v1.2.48...v1.2.49
[1.2.48]: https://github.com/jwh3times/magic-agenda/compare/v1.2.47...v1.2.48
[1.2.47]: https://github.com/jwh3times/magic-agenda/compare/v1.2.46...v1.2.47
[1.2.46]: https://github.com/jwh3times/magic-agenda/compare/v1.2.45...v1.2.46
[1.2.45]: https://github.com/jwh3times/magic-agenda/compare/v1.2.44...v1.2.45
[1.2.44]: https://github.com/jwh3times/magic-agenda/compare/v1.2.43...v1.2.44
[1.2.43]: https://github.com/jwh3times/magic-agenda/compare/v1.2.42...v1.2.43
[1.2.42]: https://github.com/jwh3times/magic-agenda/compare/v1.2.41...v1.2.42
[1.2.41]: https://github.com/jwh3times/magic-agenda/compare/v1.2.40...v1.2.41
[1.2.40]: https://github.com/jwh3times/magic-agenda/compare/v1.2.39...v1.2.40
[1.2.39]: https://github.com/jwh3times/magic-agenda/compare/v1.2.38...v1.2.39
[1.2.38]: https://github.com/jwh3times/magic-agenda/compare/v1.2.37...v1.2.38
[1.2.37]: https://github.com/jwh3times/magic-agenda/compare/v1.2.36...v1.2.37
[1.2.36]: https://github.com/jwh3times/magic-agenda/compare/v1.2.35...v1.2.36
[1.2.35]: https://github.com/jwh3times/magic-agenda/compare/v1.2.34...v1.2.35
[1.2.34]: https://github.com/jwh3times/magic-agenda/compare/v1.2.33...v1.2.34
[1.2.33]: https://github.com/jwh3times/magic-agenda/compare/v1.2.32...v1.2.33
[1.2.32]: https://github.com/jwh3times/magic-agenda/compare/v1.2.31...v1.2.32
[1.2.31]: https://github.com/jwh3times/magic-agenda/compare/v1.2.30...v1.2.31
[1.2.30]: https://github.com/jwh3times/magic-agenda/compare/v1.2.29...v1.2.30
[1.2.29]: https://github.com/jwh3times/magic-agenda/compare/v1.2.28...v1.2.29
[1.2.28]: https://github.com/jwh3times/magic-agenda/compare/v1.2.27...v1.2.28
[1.2.27]: https://github.com/jwh3times/magic-agenda/compare/v1.2.26...v1.2.27
[1.2.26]: https://github.com/jwh3times/magic-agenda/compare/v1.2.25...v1.2.26
[1.2.25]: https://github.com/jwh3times/magic-agenda/compare/v1.2.24...v1.2.25
[1.2.24]: https://github.com/jwh3times/magic-agenda/compare/v1.2.23...v1.2.24
[1.2.23]: https://github.com/jwh3times/magic-agenda/compare/v1.2.22...v1.2.23
[1.2.22]: https://github.com/jwh3times/magic-agenda/compare/v1.2.21...v1.2.22
[1.2.21]: https://github.com/jwh3times/magic-agenda/compare/v1.2.20...v1.2.21
[1.2.20]: https://github.com/jwh3times/magic-agenda/compare/v1.2.19...v1.2.20
[1.2.19]: https://github.com/jwh3times/magic-agenda/compare/v1.2.18...v1.2.19
[1.2.18]: https://github.com/jwh3times/magic-agenda/compare/v1.2.17...v1.2.18
[1.2.17]: https://github.com/jwh3times/magic-agenda/compare/v1.2.16...v1.2.17
[1.2.16]: https://github.com/jwh3times/magic-agenda/compare/v1.2.15...v1.2.16
[1.2.15]: https://github.com/jwh3times/magic-agenda/compare/v1.2.14...v1.2.15
[1.2.14]: https://github.com/jwh3times/magic-agenda/compare/v1.2.13...v1.2.14
[1.2.13]: https://github.com/jwh3times/magic-agenda/compare/v1.2.12...v1.2.13
[1.2.12]: https://github.com/jwh3times/magic-agenda/compare/v1.2.11...v1.2.12
[1.2.11]: https://github.com/jwh3times/magic-agenda/compare/v1.2.10...v1.2.11
[1.2.10]: https://github.com/jwh3times/magic-agenda/compare/v1.2.9...v1.2.10
[1.2.9]: https://github.com/jwh3times/magic-agenda/compare/v1.2.8...v1.2.9
[1.2.8]: https://github.com/jwh3times/magic-agenda/compare/v1.2.7...v1.2.8
[1.2.7]: https://github.com/jwh3times/magic-agenda/compare/v1.2.6...v1.2.7
[1.2.6]: https://github.com/jwh3times/magic-agenda/compare/v1.2.5...v1.2.6
[1.2.5]: https://github.com/jwh3times/magic-agenda/compare/v1.2.4...v1.2.5
[1.2.4]: https://github.com/jwh3times/magic-agenda/compare/v1.2.3...v1.2.4
[1.2.3]: https://github.com/jwh3times/magic-agenda/compare/v1.2.2...v1.2.3
[1.2.2]: https://github.com/jwh3times/magic-agenda/compare/v1.2.1...v1.2.2
[1.2.1]: https://github.com/jwh3times/magic-agenda/compare/v1.2.0...v1.2.1
[1.2.0]: https://github.com/jwh3times/magic-agenda/compare/v1.1.1...v1.2.0
[1.1.1]: https://github.com/jwh3times/magic-agenda/compare/v1.1.0...v1.1.1
[1.1.0]: https://github.com/jwh3times/magic-agenda/compare/v1.0.1...v1.1.0
[1.0.1]: https://github.com/jwh3times/magic-agenda/compare/v1.0.0...v1.0.1
[1.0.0]: https://github.com/jwh3times/magic-agenda/releases/tag/v1.0.0
