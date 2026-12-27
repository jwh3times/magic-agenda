# UI: responsive layout, dates, and theming

The three things that decide how the board looks and when it re-lays-out. Read before changing a
view module, a theme token, or anything that asks what day it is.

## Responsive layout branches on `useIsMobile()`, not CSS media queries

Because styles are inline objects (below), media queries cannot reach them. Components and pages
that adapt to phones call `useIsMobile()` from `src/lib/useMediaQuery.ts` (a reactive `matchMedia`
hook; breakpoint `MOBILE_QUERY` = 760px) and branch in JSX, spreading overrides onto the chrome
styles: in `src/components/`, `Board`, `Toolbar`, `BoardSwitcher`, `WeekView`, `KanbanView`,
`Inbox`, `SearchFilterBar`, `TaskEditor`, `BulkActionBar`, `CommandPalette`, `LabelsSection`,
`ShortcutHelp` and `landing/BoardPreview`; in `src/pages/`, `AdminPage`, `Landing` and
`SettingsPage`. The hook returns `false` where `matchMedia` is missing. jsdom has one, answering
against a 1024px viewport, so `MOBILE_QUERY` is false there and tests render the desktop layout
unless they stub `matchMedia` (see the mobile block in `Board.test.tsx`). Mobile layouts: a two-row
toolbar with the controls behind one button (below), a whole-month Calendar with a day and Inbox
panel (below), vertical Week list, snap-scroll kanban columns, and, under the Week view, a collapsible
full-width Inbox whose header is the toggle: a `button` role with `aria-expanded`, worked by Enter
and Space, and a chevron icon that is only decoration (#805). The shell height is the `.app-root` CSS class (`100dvh` with a `100vh` fallback): inline
styles cannot express the fallback, so do not move it back into `rootStyle`. Form fields use >=16px
text on mobile (smaller triggers iOS Safari's focus zoom).

**The phone controls (#564) sit behind one toolbar button in all four views.** At or below the
breakpoint `SearchFilterBar` (search, the Label and status filters, Pinned, Assigned to me, and
Select) is not mounted until the "Search and filters" button in `Toolbar` opens it. It opens inline and pushes the
board down, so it is not a modal. Five things are easy to break:

- **A filter outlives the bar.** `filter` and the open state are separate in `Board`, so shutting the
  bar keeps the filter, and the button then carries a visible dot so a filtered month does not read
  as an empty one. The button's accessible name gains ", filters active", and the dot is
  `aria-hidden` because the name already says so.
- **The search shortcut and the palette's search action must open the bar first.** `focusSearch`
  uses `flushSync`, because the input does not exist until the bar renders, so the open has to commit
  before `focus()` runs. An effect would run too late. Only a keyboard opens a path to `focusSearch`:
  `/`, or the palette that Ctrl/Cmd+K opens, though a row in it can then be tapped. That tap calls
  `focus()` inside its own click handler, which iOS Safari requires before it raises the keyboard;
  this has not been checked on a real iPhone. The "Search and filters" button only toggles the bar,
  deliberately leaving the keyboard down so it does not cover the filters (#573).
- **Selection belongs to the action bar, not to the controls.** Select toggles it while the bar is
  open, but shutting the bar leaves selection running, and `BulkActionBar`'s Done ends it.
- **The two rows are measured, not assumed.** Row one holds the compact mark, `ViewSwitcher` with its
  `compact` buttons, the controls button, and Settings. A `compact` View button shows the View's icon
  alone and carries the View's name as its `aria-label` and `title`; desktop shows the icon beside
  the name. Row two holds `BoardSwitcher`, the date
  controls (Calendar and Week only), and New task, which shows only the add icon but keeps "+ New
  task" as its accessible name. Row two wraps instead of overflowing: the Board creator takes a line of its own while it is open, and a
  window under about 340px gets a third row. `smoke.spec.ts` (`phone-width board`) checks all four
  views at 390×844 and every theme's fit at 360×800, since jsdom has no layout engine. It measures
  the shell's layers rather than the document, because `.app-root` is `overflow: hidden` and clips
  anything too wide before the document can report it.
- **Sign out is not in the phone header.** It is in Settings → Profile at every width, including the
  offline-boot fallback, and it calls `AuthProvider.signOut`, the path that releases this device's
  push subscription first. Desktop's toolbar keeps its own button.

**The phone Calendar (#565) is its own component.** At or below the breakpoint `Board` renders
`PhoneCalendar` in place of both `CalendarView` and the docked `Inbox`: all seven columns at full
width, with 46px day buttons that never shrink, above a panel that lists the selected day or the
Inbox. The rules worth keeping:

- **What a day draws and says is pure.** `dayMarkers` and `dayCellName` in `src/data/selectors.ts`
  decide it from the already-filtered Tasks, so markers, the panel, and the counts all follow a
  filter. Up to three markers show, then `+N`. Overdue comes first so `+N` can never hide it, Completed
  Tasks get no marker, and a day holding only Completed Tasks gets one hollow marker. The spoken name
  still counts them ("1 task, 2 completed"), so a day agrees with its tab's count of the cards listed.
- **Marker colour is the Label Color**, or `UNLABELED_DOT_COLOR` when Unlabeled. Note Color is never
  used. Shape carries the meaning as well (`dayMarkerStyle`): a red diamond for Overdue, a ring for
  hollow, and a filled circle otherwise.
- **The selected day and active tab are `PhoneCalendar`'s state, and are never saved.**
  `defaultSelectedDay` picks today if the visible month contains it, otherwise the 1st. A tap
  overrides that until the visible month changes, and coming back to a month starts from the rule
  again. `Board` counts the Today action in `todayRequest` because Today in the visible month changes
  no other prop; it always selects today and shows the day tab.
- **The panel reuses the Inbox's surface and full-width `inbox` card**, so a card opens the editor,
  pins, and completes as it does elsewhere. A long panel scrolls inside itself. The whole view
  scrolls only in a window too short for both the month and the panel's 200px minimum.
- **A long-press drags a panel card onto a day or the Inbox tab (#566).** The target highlights and
  the overlay names it, the Task lands at the end of that day, and the panel stays where it was so
  several Tasks can be moved in a row. Dragging within the panel still reorders. The editor's date
  field reaches another month, and moves a Task without dragging, as does Select's bulk action. The
  rules are in [Drag-and-drop](drag-and-drop.md).
- **A read-only Board shows no add button in the panel**, the same answer as the Toolbar's disabled
  New task, because the editor it would open cannot save.
- **Only the Calendar changed.** Week keeps its docked, collapsible Inbox, and the desktop grid's
  `DayCell` is untouched. The Privacy and Terms links sit at the foot of the Inbox tab
  (`BoardLegalLinks`).

`CalendarView`, `WeekView`, and `KanbanView` remain separate modules on purpose: each concentrates a
layout behind a narrow task/layout interface, so folding them into `Board` would move complexity
without removing it. `WeekView` and `KanbanView` also carry a responsive fork, and their direct tests
stub `matchMedia` and pin the mobile scroll/stack/snap behavior; keep those assertions at the view
seam.

## Dates are timezone-aware through one context, week start through one prop

`lib/dates.ts` still builds every `YYYY-MM-DD` from local `Date` parts, but "today" no longer comes
from an ad-hoc `ymd(new Date())`. It comes from `todayYmd(tz)` (pinned to the
`en-US-u-ca-gregory` locale so a non-Gregorian ambient locale cannot yield a Buddhist-era year),
published by `TodayProvider` and read with `useToday()`. The provider re-evaluates on a 60s timer
and on `visibilitychange`, so a board left open across midnight rolls over on its own.

`user_settings.timezone` is an IANA id where **NULL means "follow the browser"**, which is what
every pre-4.1 row means and why a single-device user sees no change. Settings → Dates' Automatic
option stores NULL. A server-side reader has no browser to resolve NULL against, so the senders
need a concrete zone: the preference trigger (`public.enforce_reminder_preferences()`) refuses a
Reminder lead time or a [Daily Agenda](pwa-offline.md#the-daily-agenda-770) hour unless `timezone`
names a zone in `pg_timezone_names`, and Settings → Dates disables Automatic while either is on
(#773). Settings → Notifications won't turn either on until a specific zone is chosen in Dates,
rather than capturing the browser's zone for the user. The calendar feed (#277,
[Boards](boards.md#the-calendar-feeds-capability-token-277)) is a third server-side reader of the
same NULL and resolves it differently again: **through the zone the feed link was copied in**
(`tz` on the URL, from `browserTimezone()`). It used to emit RFC 5545 floating local time, on the
reasoning that a calendar client picks its own display zone. A real-client check disproved that:
Apple Calendar reads floating time as device-local, but Google Calendar reads it as UTC and showed
a 09:45 Task at 05:45 in New York. Floating time remains only as the fallback for a link with no
usable `tz`. The zone is fixed when the link is copied, and a named Account Timezone always wins.

Two settings, two delivery mechanisms, on purpose: `today` goes through a **context** because
`TaskCard` is four levels deep (`CalendarView → DayCell → SortableCard → TaskCard`), while
`weekStart` is a **prop** (`BoardPage → Board → CalendarView`) because it travels two levels and is
a parameter of a pure function. `TodayContext` lives in `todayContext.ts`, apart from the provider
component, so it stays a hook-only module (`react-refresh/only-export-components`); its default is
browser-local today, which is what lets every component test render unwrapped.

Overdue uses a second clock because midnight polling is not precise enough for Due Time.
`DueClockProvider` receives the complete Task collection and Account Timezone at `BoardPage`, then
schedules the earliest Due Moment or local-day boundary and catches up on `visibilitychange`.
`useDueClock()` publishes one shared `nowMs`; cards and aggregate views derive state with the pure
helpers in `src/data/dueMoment.ts`. The conversion uses compatible daylight-saving disambiguation:
the first instant in an overlap, and the first valid wall-clock instant after a gap.

One call site is deliberately **not** converted: `useTasks`'s `materialize()` keeps browser-local
time, because re-running materialization on a settings change risks duplicate instance rows (23505).
This paragraph used to add "it only anchors a 90-day rolling horizon, where a ±1-day shift at the
far end is immaterial" — true until #210, which made the same clock set the window's **lower** bound
too. A ±1-day shift there is not immaterial: a board whose zone is behind the browser's would drop
its current Occurrence below the floor and never create it, permanently, since the floor only moves
forward. `MATERIALIZE_GRACE_DAYS` in `recurrence.ts` is one day of slack below today that absorbs
exactly that skew, and it is what keeps this call site on the cheap clock instead of forcing the
timezone through. `CellMeta.dow` carries each cell's real weekday so
`WeekView` can label a rotated week without knowing `weekStart`; weekend shading stays absolute
Sat/Sun and never rotates.

## Theming is an inline-style-object model, not CSS

Ported verbatim from the prototype. `theme/constants.ts` (COLORS/STATUS/PAPER), `theme/themeConf.ts`
(~37 tokens per theme), `theme/cardStyles.ts` (the style half of the prototype's `noteView`, incl.
`rotOf`, pin, COMPLETED stamp), and `theme/chrome.ts` (board/cell/inbox/column/toolbar styles) all
return plain style objects with per-theme branching (rotation, pins, hard vs. soft shadows, blur). Three
themes: `cork` / `brutal` / `glass`. **Do not refactor this to CSS variables**: the look depends on the
branching that CSS vars cannot express cleanly.

**The pages outside a Board draw from the public-page palette, not a Theme (#801).** Landing,
Login, AuthCallback, AuthConfirm, ResetPassword, InvitePage, UnsubscribePage, Privacy, Terms and the
two-factor challenge, along with `LegalLayout` and `Spinner`, read every colour from
`theme/publicPalette.ts` through `usePublicPalette()`. The shared `pages/AuthCard.tsx` renders
the page, Appearance control, card and logo heading using that palette and `authChrome` (#811).
Each screen supplies its own content, including any secondary heading.
There is one palette per resolved Appearance (CONTEXT.md, #803):
Dark, the navy these pages always had, and Light, warm white with ink text, which also swaps the
logo to the ink lockup (`palette.logo`) and declares `color-scheme` (`palette.scheme`). Secondary
text is `mutedText`, never `text` faded with `opacity`, for the reason given below for the Board's
`mutedFg`. `publicPalette.test.ts` fails on a colour literal written into any of those files
(Google's button and mark live apart, in `components/GoogleBrand.tsx`, because their colours are
Google's) or on text faded with a fixed `opacity`, and holds each palette's text, muted text, links
and messages to 4.5:1 on the surfaces they sit on. It also holds `src/index.css` to both palettes,
since that stylesheet repeats the page fills for the moment before React paints and for the
`<noscript>` page; `vite.config.ts` lets that one stylesheet through Vitest's `css` option for it.
`Spinner` is also the loading screen of BoardPage, Settings and Admin, shown before the Account's
Theme has loaded, so it follows Appearance there too. So does `PageLoadFailed`, the `AuthCard` shown
in place of one of them whose code did not load ([PWA](pwa-offline.md), #861). The three pages
themselves ignore Appearance;
only the `src/index.css` body fill, which shows past them at overscroll, follows it with them.

**Appearance is stored and resolved by `public/appearance.js`, not by React (#803).** It is a
blocking same-origin classic script in `index.html`'s `<head>`, right after
`auth-token-bootstrap.js`, so the CSP needs nothing new. Before first paint it marks the root
`data-appearance="light"` or `"dark"`, which `src/index.css` paints the body fill from, so a
remembered choice never flashes the other way; on System it re-marks the root live when the device's
`prefers-color-scheme` changes. The choice lives in `localStorage` (`ma-appearance`) on this device
only; storage that is blocked or holds anything else means System, and a choice the browser cannot
store still holds for the visit. The app reads it only through `window.__magicAgendaAppearance`, via
`useAppearance()` in `theme/appearance.ts`. Without the script (an offline launch, since the service
worker never serves it — see [PWA](pwa-offline.md)) the pages follow the device and the control is
disabled. The control is `components/AppearanceMenu.tsx`, a WAI-ARIA menu button ("Appearance:
System") placed top-right by `AppearanceCorner` and in Landing's header; `Spinner` offers it
(`offerAppearance`) only on a public page waiting on the network. Turnstile takes the resolved
Appearance as its theme and draws a fresh challenge when it changes. The script's own suite is
`scripts/appearance.test.mjs` (`npm run test:scripts`).

`theme/chrome.ts` contains shared or theme-branching chrome factories, not speculative interaction
states. The DnD adapter publishes a hover state only for the phone Calendar's grid cells and
Inbox tab (`phoneDayChrome`'s `dropOver`, `phonePanelChrome`'s `tabDropOver`, both E2E-tested), so
`cellChrome` / `columnChrome` have no `isDrop` parameter. Add such a branch only together with a real
caller and an observable interaction test.

Scrollbars are themed the same way, via `scrollbars(conf)` in `chrome.ts` — spread into every
container that can overflow (the shared month/desktop-week `grid`, a day cell's `notesWrap`,
`inboxList`, a kanban column's `listStyle`, and the mobile-only scrollers in `WeekView` and
`phoneMonthChrome`). It works because `scrollbar-width` and `scrollbar-color` are **standard**
properties and so are expressible
in an inline style object; the per-theme thumb is the `scrollThumb` token. The
`::-webkit-scrollbar` rules in `index.css` are only a fallback for engines without standard support
— Firefox ignores that pseudo-element entirely, which is exactly why a themed board there used to
render a bulky grey platform scrollbar. Add `scrollbars(conf)` to any new scrollable surface, and
do not try to make the `index.css` rules theme-aware: pseudo-elements cannot read inline styles,
and reaching for CSS variables to bridge that is the refactor the paragraph above forbids.
`theme.test.ts` asserts every container in `chrome.ts` that sets `overflow: auto` also carries it.

**Day-number colours live in one place, `cellChrome`'s `numStyle`, and a number holds them to AA,
not axe (#579).** `DayCell` (the desktop month grid and the Week view), `phoneDayChrome` (the phone
Calendar) and the landing `BoardPreview` all draw them from there. axe can't judge most of them in
cork or glass, so `src/theme/controls.test.ts` holds every cell state — in-month, weekend, today,
out-of-month — to 4.5:1 over the theme's page and board fill; change a colour there, not by eye.
That is why cork draws today's rust number on a cream pill rather than straight on the cork. Why axe
can't reach them: "What the scans can't judge" in [Testing layers and lint policy](testing.md).

**Secondary text on Settings and Admin uses `mutedFg`, and success text uses `successFg`. Never dim
text with `opacity` (#624, #642).** Field labels, hints, status lines, the footer, and Admin's tile
labels and chart labels all use these. Opacity multiplies whatever ink is under it, so its contrast
depends on where it's used rather than on the theme. Cork's translucent card is where that failed:
hints at `.7` read 3.6:1. `controls.test.ts` holds both tokens to 4.5:1 on the card, and `mutedFg`
also on the bare page and on an `insetPanelStyle()` panel, where Admin's phone account list sits.
`dimmedText()` fails the Settings, Members, Invitations, calendar-feed, Admin and `DailyChart` render
tests on any text faded with opacity. No scan reaches Admin, which needs an admin on an `aal2`
session, so those render tests are its only guard. A disabled control may still fade, since WCAG
exempts it, and so may a graphic that is not text, such as the chart's hairlines and its bars.

**The board's panels draw from `panelBg`, their secondary text from `panelSubFg`, and a
toggled-on filter control from `toggledOnFg` (#625).** The Inbox, the phone Calendar's panel and a
Kanban column share one fill. Cork's was too pale a brown for cream text, so it was deepened to
`.60` rather than given dark ink, and the legal links at the Inbox's foot moved from faded `numFg`
to `panelSubFg`. `filterBarChrome` owns the search bar's control colours. `toggledOnFg` exists
because `accent` is a fill colour meant for white text. `controls.test.ts` holds all of these to
4.5:1. axe can't judge them in cork or glass, because the panels and controls are translucent over
the page.

**Only glass fades a Completed card (#613).** In cork and brutal the card stays opaque, and the
title's strike-through (plus cork's `COMPLETED` stamp) carries the signal, because the old
whole-card fade took their chips below 4.5:1. Glass's translucent papers have contrast to spare.
`theme.test.ts` holds a Completed card's chips and title on every opaque paper, and the stamp on
every cork paper, so a fade or a lighter stamp that came back fails there.

**`focusRing` (#281) is a per-theme token, not a reuse of `accent`, and the reason is the same as
`numTodayFg` not being `accent`: the ring sits on a card, so the six paper colours are the only
backgrounds it ever has to beat.** Cork and brutal papers are light, so their rings are near-black
(`#2f1d0c`, `#111111`); glass cards are dark translucent with light ink, so its ring is near-white
(`#eaf0ff`). `accent` would put glass's `#7452ff` on a dark card — the one combination that
disappears. axe does not evaluate focus indicators, so a new theme's value is a deliberate judgement
call, not a number a check hands you.

**Where the ring is drawn is part of the design, and it was wrong until #361.** It used to be an
outline 2px _outside_ the card on `SortableCard`'s wrapper, which put it on the board background
rather than the paper its colours were chosen for — and the calendar cell's card container is
`overflow: auto` with no padding, so that ring was clipped out of sight in every theme. It was
rendered, its computed style was right, and nobody could see it. The ring is now an outline on the
card element itself (passed through `TaskCard`'s `wrapStyle`), drawn **inside** the edge by a
negative `outline-offset` taken from a per-theme `focusRingInset` token: flush on cork's borderless
paper, 5–8px in on brutal so a strip of paper separates it from the 2.5px black border it would
otherwise merge with, and just inside glass's 1px edge. **A keyboard-focused card is also straightened** (`transform: 'none'`): cork tilts cards up to 3° and brutal 1°, and a tilted card's corners poke past the unpadded cell by `(width ÷ 2) × sin(tilt)` — about 2px on a narrow card and 5.5px on a wide monitor's cell — which clipped even the inset ring on cork, and no single inset clears every width without crowding the title. The card's existing transform transition animates it, and it doubles as a 'selected' cue; mouse focus does not trigger it. On the card element it also rotates with the
paper and follows each theme's radius. Two rules follow: **do not move the ring back outside the
card**, and **do not put it back on the unrotated wrapper**, where a straight rectangle slides off a
tilted card's corners.

The ring itself is the sharpest example yet of the inline-style-object / pseudo-class tension this
section already warns about: `:focus-visible` cannot be expressed as an inline style, so
`SortableCard` tracks focus in React state instead, set from `onFocus` by reading
`e.currentTarget.matches(':focus-visible')` — that match, not raw focus, is what keeps a mouse click
from lighting the ring. **Measured, not assumed: jsdom implements the `:focus-visible` selector well
enough not to throw, but always returns `false`,** so this state can never become `true` under
`vitest` and a unit test asserting the ring would pass for the wrong reason. Verifying it needs a
real browser, which the `focus ring (<theme>)` visual canaries in `tests/e2e/visual.spec.ts` (#359) now provide: each gives a card focus with the **Tab key** — a click or `.focus()` would not match `:focus-visible` and would screenshot no ring — asserts the **card's** computed outline — colour, width, and the theme's `focusRingInset` as a negative offset — and that no scrolling ancestor clips the ring's top or sides, and only then screenshots it. The visibility check is not redundant: the first cut of the canary saw a correct computed outline in all three themes and a screenshot with no ring in any of them (#361). Do not add a jsdom test for
this ring — the code comment at the call site exists specifically so nobody writes one later
believing it proves something.

## Themed controls and the Settings layout (#464)

**New UI on a themed card uses the controls module, not raw elements or one-off styles.**
`src/theme/controls.ts` holds per-theme style factories — `buttonStyle` (variants `primary`,
`secondary`, `danger`, `destructive`; sizes `md`, `sm`), `fieldStyle`, `checkboxStyle`,
`colorInputStyle`, `insetPanelStyle`, and `navItemStyle` — and `src/components/controls.tsx` wraps
them as `Button`, `LinkButton`, `AnchorButton`, `TextInput`, `Select`, `Checkbox`, and `ColorInput`.
Browser-default controls ignore the theme and were the visible seam on Settings. The wrappers read
the theme through `useThemeOrDefault()` in `ThemeProvider.tsx`, which falls back to cork outside a
provider so section unit tests need no provider; `useTheme` still throws, which is what you want
where a missing provider is a bug. `src/theme/controls.test.ts` checks WCAG AA contrast of every
control in every theme against the composited card, so a new variant or token is covered by adding
it there.

**`dangerFg` is a per-theme token, not a reuse of `#b42318`, for the same reason as `numTodayFg`:**
the text sits on a card. `#b42318` measured 3.1:1 on cork's card and 2.7:1 on glass's, so cork is
`#7f1a10`, brutal keeps `#b42318`, and glass is the light `#ff8f85`. The filled `destructive`
button is the exception — it keeps `#b42318` (`DESTRUCTIVE_FILL`) with white text, since its
background is its own fill rather than the card.

**`TextInput` draws its own focus ring from `conf.focusRing`.** `src/index.css` sets
`outline: none` on focused inputs, and an inline style cannot express `:focus-visible`, so a text
input styled only by `fieldStyle` had no visible focus. Use `TextInput` rather than a bare
`<input>` for text fields; do not delete the `index.css` rule to fix one input, as other surfaces
rely on it.

**A list of rows on a Settings card uses `rowListStyle(gap)`, not a bare `display: grid`.** A
grid column's minimum is the widest row's min-content. A text input's min-content is its default
~20-character width, whatever its `min-width`, so a row with a name field and themed buttons pushed
a Label row's Delete button 35–57px off a 402px phone. `rowListStyle` makes the column
`minmax(0, 1fr)`. The `phone-width settings` block in `tests/e2e/smoke.spec.ts` checks every theme
at 360px, and the Theme switcher's wrap at 320px, because jsdom has no layout engine to catch it.

**The Settings layout branches on `useIsMobile()`, not a media query.** On desktop a sticky
`<nav aria-label="Settings sections">` sits beside the content column and the page is capped at
1480px (it was 640px); phones keep the single column. Nav links, and links from one section to
another, go through `goToSection` in `src/lib/settingsSections.ts`. It scrolls the section into view
and focuses its heading, and **never sets `location.hash`**: the blocking auth bootstrap in `public/`
owns the URL fragment, and a stray hash could be read as a token fragment.

The active entry follows scroll position through `currentSection` in `src/lib/sectionSpy.ts`: the
last section whose top has reached `SPY_LINE` (80px, just below where a jump lands a section), or
the last section at the bottom of the page. **Keep the line near the top.** The first cut used a
third of the window, and on a 1440p monitor a short section's successor had already crossed it when
the jump finished, so the nav highlighted the section after the one clicked. A nav click also holds
its choice until the smooth scroll it started has been quiet for 150ms. Otherwise a section the page
cannot scroll to the top, anything near the bottom, would read as the last section.

**`AdminPage` follows the same controls and width cap (#467).** It uses `Button`, `LinkButton`,
`TextInput`, and `Checkbox`, the same `isMobile ? 640 : 1480` cap and heading sizes, and
`rowListStyle(12)` for the feature-flag list (one row per flag on desktop, stacked on phones). It has
only three sections, so it has no section nav.

**Admin's 30-day history is two column charts (#468), `src/admin/DailyChart.tsx`, not a library.**
New accounts and New Tasks are separate charts because their counts differ by orders of magnitude;
never put them on one chart with a second axis. The columns are plain elements rather than SVG, so
they share the card's width without stretching the 4px rounded bar tops, and the plot is
`aria-hidden` behind a one-sentence summary, with the exact values in the "Show as table"
disclosure. Bars use the per-theme **`chartMark`** token, which is held to 3:1 against the card
(WCAG 1.4.11 for graphics) in `controls.test.ts`. It is its own token for the same reason as
`dangerFg`: cork's `accent` is only 2.5:1 on its translucent card, so cork darkens the rust to
`#8f3520`, while brutal and glass reuse their accents.

**The toolbar is not a card, so its controls come from `toolbarChrome` in `src/theme/chrome.ts` (#483),
not from `controls.ts`.** Every toolbar is dark (glass's is translucent), and the card factories are
tuned for paper. **Every toolbar control shares `TOOLBAR_CONTROL_HEIGHT` (34px, border-box):**
Settings and the phone's controls button (`iconBtn`, a square), New task (`addBtn`, also square on a
phone), Sign out and Today (`todayBtn`), and the arrows (`navBtn`). On desktop, Settings, New task,
and Sign out sit side by side and used to be three heights.
Keep a border, margin, or glyph from setting one control's size; `controls.test.ts` pins the shared
height. The Board switcher's `select` and `field` styles keep 16px text (iOS zoom) and set
`colorScheme: 'dark'`, so the native option list is light on dark in every theme. Its options also
carry a solid background, because glass's toolbar is translucent.

**The desktop toolbar's first row wraps; it must never clip (#807).** The logo, Board switcher,
View switcher and date controls need about 1,100px on one line. Below that the row wraps: the date
controls move to a second line, joined there by the View switcher below about 900px, while Settings,
New task and Sign out keep the line the header's own wrap already gave them. The row used to be a
`nowrap` line with `minWidth: 0`, which let it shrink below its content: from the phone breakpoint
to about 1,100px the month and Today were cut off inside the header, and the page never grew wider,
so no document-width check could see it. `smoke.spec.ts` (`desktop-width board`) measures the
shell's layers and keeps every toolbar control in view, for each Theme at 761px, the narrowest
desktop width, and each View at 768px.

**Every `<select>` draws its own chevron through `chevronSelect` in `src/theme/selectChevron.ts`
(#484).** It sets `appearance: none` and layers an inline-SVG chevron, in the control's own text
colour, over the control's fill, so the arrow meets the same contrast as its text. The element stays
a native `<select>`. The helper writes `background` and `padding` as whole shorthands, so spread
it **after** a control's own style rather than adding longhands over a shorthand, which React warns
about. `Select` in `controls.tsx`, the filter bar, the bulk bar, the task editor, and the toolbar
all use it; a new `<select>` should too. A select on a dark surface also needs
`colorScheme: 'dark'`, or its native option list comes up light.

## Keyboard shortcuts, the command palette, and quick-add

#269 split this into layers with one job each, so every rule is testable without a DOM.

- **`src/lib/keyboardShortcuts.ts` decides; `useKeyboardShortcuts` only listens.** `shortcutFor(key, state)`
  is the whole policy: Ctrl/Cmd+K opens the palette, and `n`, `t`, `1`–`4`, `/`, `?` are the
  single-character shortcuts. Three rules are easy to get backwards. **Ctrl/Cmd+K works inside a text
  field and with shortcuts turned off**, because WCAG 2.1.4 (Character Key Shortcuts) covers only
  single-key shortcuts — yet it is still blocked by an open dialog. **Single-character shortcuts never
  fire in an editable field**, or typing "n" into search would open a new task. And **nothing fires
  while a dialog or a keyboard drag is active** — the task editor, palette, and help overlay own their
  keys, and `t` mid-drag would move the calendar under the card being carried. The hook attaches one
  document listener and reads the latest state through `useEffectEvent`, so it never re-subscribes.
- **The account's `keyboardShortcuts` preference is the WCAG 2.1.4 off switch** (Settings → Keyboard
  shortcuts). It is an Account Preference by the maintainer's decision, so it follows the account to
  every device; [Client state and realtime sync](state-and-sync.md) records how its column shipped.
- **`CHARACTER_SHORTCUTS` is the one list** the `?` overlay renders, so the overlay cannot describe a
  key that does nothing.
- **`src/lib/displayNames.ts` supplies the Theme and View labels for controls** (#800). The Settings
  Theme switcher, View switcher, default-view choice, palette commands, number keys, `?` overlay
  and landing page's Theme buttons all read it. This keeps controls from drifting back to short
  names like "Neon", "Aurora" and a "Board" View. Only the labels are shown. The keys stored in
  `user_settings` and the saved View (`brutal`, `kanban`) never change. The Theme switcher wraps
  at 320 px so the full names fit. A smoke test checks that no name breaks across lines.

  **Rename checklist (#824).** After changing a label, check these hand-written copies.

  - Check the Theme paragraph and “Four views” in `src/pages/Landing.tsx`. In `README.md`, check
    “Three themes” (which uses nonbreaking hyphens), “Four views” and the project tree’s
    `components/` line.
  - For Views, check “Reporting bugs” in `SUPPORT.md` and the lowercase list under “What this is”
    in `AGENTS.md`. Check the Theme and View entries in `CONTEXT.md` through `/domain-modeling`.
  - Review the layout descriptions in this guide and the visual test cases in
    [Testing layers and lint policy](testing.md) for references to the old name.
  - Check the reference copies in `design/brand-kit/README.md` and
    `design/brand-kit/campaign/copy.md` when refreshing the kit.
  - Check label expectations in `src/components/{Board,Toolbar,CommandPalette}.test.tsx`,
    `src/pages/{Landing,SettingsPage}.test.tsx` and `tests/e2e/smoke.spec.ts`.
  - Search tracked Markdown and `src/` for the old label, including examples in
    `src/lib/displayNames.ts`, `src/components/MagicAgendaLogo.tsx` and `src/theme/chrome.ts`.
    Leave stored keys and historical records such as `CHANGELOG.md` and
    `docs/specs/2026-07-27-public-landing-page-design.md` intact.

**Quick-add is `src/data/quickAdd.ts`, a pure token grammar with no natural-language dependency.** It
recognizes one date phrase **at the end of the line only** — `today`, `tomorrow`, a weekday,
`Mar 4` / `March 4` / `4 March`, or a numeric date, with an optional `on` before it — so a title
that merely contains a date-like word is left alone. Four decisions shape it:

- **Numeric dates follow the browser's locale** (the maintainer's decision). `dateOrderForLocale()`
  reads month-first or day-first from `Intl`, once per board, and the parser takes the order as an
  argument, so the parser itself reads neither a locale nor a clock. Year-first locales read as
  month-before-day.
- **It never guesses.** An unrecognized or impossible date ("2/30", "13/4") stays in the title and the
  task goes to the Inbox. A line that is only a date ("tomorrow", "on friday") keeps the whole line as
  its title rather than creating an untitled task.
- **A weekday means the next one after today**, never today itself, because `today` exists for that.
  A date without a year means the next one to come; Feb 29 skips to the next leap year.
- **Quick-add creates the task immediately** (the maintainer's decision) and confirms with a toast
  naming where it went. It is refused wherever **+ New task** is — a read-only board shows no "Add
  task" row at all — and a title the editor would reject is refused with the same `taskLimitError`
  message rather than written.

## `design/Task Board.dc.html` is the source of truth, reference-only

The original 821-line vanilla-JS prototype. The visual layer and the reorder/recurrence logic were
ported from it. It is **not built**, is in `.prettierignore`, and should not be edited.

## `design/brand-kit/` is the identity's source, reference-only

The "Three notes, one spark" kit (#799): SVG masters, PNG exports, the brand guide, campaign art,
fonts with their OFL notices, a preview page and a theme snapshot. Like the prototype it is not
built and not formatted. The app takes three things from it:

- **The logo** is `src/components/MagicAgendaLogo.tsx`, the kit's geometry drawn inline. Its
  default `mono` variant fills with `currentColor`, so the board toolbar's logo is the Theme's
  `toolbarFg` with no Theme value of its own: the full lockup on desktop, the compact mark on
  phones. The auth, invitation, unsubscribe, two-factor and legal pages use the multicolour lockup;
  the landing header's mark is `decorative`, because the text beside it names the product. Every
  logo in the app is one of these; the app bundles no logo image.
- **The UI icons** are `src/components/Icon.tsx`, with path data in `src/components/iconPaths.ts`.
  Most are copied from `design/brand-kit/ui/*.svg` (#802, #804): change the kit, then copy. Only the
  icons the app uses are copied: search, add, close, done, pin, repeat, calendar, week, agenda,
  kanban, inbox, undo, archive and move. Thirteen are drawn in the repository to the kit's grid and
  stroke, because the kit has none, and their source comments say so: monitor, sun and moon, for
  the Appearance control's System, Light and Dark (#803); and settings (the gear), chevronLeft and
  chevronRight (Previous and Next, and the phone Inbox while collapsed), chevronDown (the phone
  Inbox while open), arrowLeft (the back links from Settings and Admin), arrowRight (the drag
  overlay's destination), arrowUp and arrowDown (moving a Label), person (Assigned to me) and
  select (the bulk Select toggle) (#805). `Icon` draws inline on the kit's 24 px
  grid with a 2 px round stroke in `currentColor`, so an icon takes the text colour around it in
  every Theme; never a `<use>` sprite, an icon library or an emoji glyph. It is always
  `aria-hidden`, so the control carries the name: an icon-only button needs an `aria-label` and a
  `title` that repeats it, and an icon beside text leaves the text as the name. An icon that marks
  a state rather than a control, such as the repeat badge on an Occurrence's card (#804), pairs
  visually hidden text (`VISUALLY_HIDDEN` in `src/theme/visuallyHidden.ts`) with a `title`. The
  card's pin button sets `color: 'inherit'` in
  `cardStyles` for that reason, or the pin would draw in the browser's button text colour.
  `Icon.test.tsx` scans source text in two lists: it fails if the old glyphs (📌, ✕, ✓ and their
  variants) come back in the six components that used them (#802), or if ⚙ ‹ › ← ▸ ▾ ↑ ↓ → 👤 or ☑
  comes back in the seven files that drew those (#805). No control is named by a glyph: the
  icon-only month and week buttons are named and titled "Previous" and "Next", the bulk toggle is
  "Select", and the back links are "Settings" and "Board".
- **The public icons** in `public/` are byte copies of `design/brand-kit/public/`: change the kit,
  then copy. `icon-maskable-192.png` stays in the kit, since the manifest lists only the 512 px
  maskable icon. Two consumers outside the page head read them by URL: the auth email templates
  show `apple-touch-icon.png` from the production origin, and push notifications use
  `icon-192.png` as icon and badge. Changing the bytes changes both.

The kit's theme snapshot (`system/themes.*`) is not one of them: `ThemeProvider` stays the one
authority for Theme values.

`icons/favicon-120.png` is the dark-tile mark for the Google OAuth consent screen, rendered from
`public/favicon.svg` with `@resvg/resvg-js-cli`.

**One line differs from the kit as delivered.** In `system/preview.html` the Theme picker built the
logo's `src` straight from the `<select>`'s value, which CodeQL rates a high "XSS through DOM"
alert, and the merge gate blocks on it (#806). The line now maps the value to one of three string
literals first. Keep it that way when replacing the kit.
