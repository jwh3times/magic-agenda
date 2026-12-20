import AxeBuilder from '@axe-core/playwright'
import { expect, test, type Locator, type Page } from '@playwright/test'
import { readFileSync, writeFileSync } from 'node:fs'
import path from 'node:path'
import { seedBoard, SEEDED_TITLES, type Theme, type View } from './fixtures/seedBoard'
import { landingReady, PINNED_DAY, PINNED_TIME, settle } from './fixtures/determinism'
import {
  inviteeSession,
  joinAsInvitee,
  leaveAsInvitee,
  nameInvitee,
  type InviteeSession,
} from './fixtures/invitee'
import { testBoardId, testClient } from './fixtures/supabase'
import {
  baselineFor,
  EXPECTED_LABELS,
  formatContrast,
  formatFindings,
  formatIncompleteContrast,
  parseBaseline,
  tally,
  toBaseline,
  type BaselineEntry,
  type ContrastData,
  type Finding,
} from '../../scripts/a11y-baseline'

// Two families are baselined as ACCEPTED violations, not pending fixes. Nothing is pending.
//
// nested-interactive (decided 2026-07-31):
//
//   nested-interactive  src/dnd/SortableCard.tsx spreads dnd-kit's attributes (including
//                       role="button") onto the wrapper around TaskCard's pin and done buttons.
//                       Two remedies were evaluated and declined for now: swapping the wrapper to
//                       role="group" (clears the rule with no visual change, but leans on
//                       aria-roledescription for the announcement), and the canonical drag-handle
//                       pattern (better keyboard discoverability, but adds a visible control to
//                       every card in three prototype-faithful themes). Working keyboard drag
//                       exists today (KeyboardSensor in useBoardDnd) and must survive whichever
//                       remedy is eventually taken.
//                       Measured 2026-10-16 (#337): the rule is conservative here. Over AT-SPI,
//                       the layer Linux screen readers read, Chromium and Firefox both expose each
//                       card's Pin/Unpin and Complete as focusable buttons inside it, and Tab
//                       reaches them (card, Pin, Complete, next card). Kept as accepted. The one
//                       real defect was the card's name, computed from its content, which read
//                       those buttons' labels into it: the card is now named by its title and
//                       described by its details (cardA11y.ts). Safari/VoiceOver is unmeasured.
//
// label-content-name-mismatch (decided 2026-10-20, when axe-core 4.14 took the rule out of
// `experimental` and so into the default run):
//
//   label-content-name-mismatch  The same cards. The rule wants ALL of a widget's visible text,
//                       in order, inside its accessible name. #543 named the card by its title
//                       alone and moved the rest (Label, time, description, progress, stamp) into
//                       aria-describedby. Satisfying the rule would put those back into the name,
//                       which is most of what #543 removed; the assignee chip's initials would
//                       still not match its "Assigned to …" label. Accepted because the title IS
//                       the card's label and leads its name, so a voice-control user who says what
//                       they see still reaches it; the rest describes the card, it does not label
//                       it. Counted once per board scan, on the seeded Inbox card. The two
//                       calendar cards pass only because their cell's scrollport, about one title
//                       tall, clips their Label row and axe does not count clipped text as
//                       visible; scroll a cell and its card counts too (the editor and bulk scans
//                       reset the scroll their click causes). So the count moves with seed data
//                       and with card or cell geometry, and a change there that moves it is
//                       expected. The phone Calendar scans see only today's card in the panel,
//                       which counts for both families once. The phone Week and Kanban scans see
//                       all three cards, unclipped, and the two families need not count the same
//                       cards there. The desktop Week, Kanban and Completed-card scans count all
//                       three for both.
//                       The Agenda's cards aren't draggable, so neither family counts them at any
//                       width.
//
// color-contrast reached zero in two passes (2026-07-31): near-miss token nudges, then per-theme
// judgment calls recorded in src/theme/themeConf.ts. The first phone Kanban scan reopened it with a
// chip's fade, whose call sits in src/theme/cardStyles.ts (#607), and the first desktop one with an
// empty column's placeholder in brutal (#615), fixed and held in src/theme/controls.test.ts.
// New theme colours must clear 4.5:1 against every background they sit on. This
// suite enforces that only where axe can reach a verdict: on the phone Calendar it could judge 41 of
// 42 day numbers in brutal and none in cork or glass, whose translucent cells over a gradient come
// back `bgGradient` and whose single digits come back `shortTextContent`, both as incomplete rather
// than as violations (measured 2026-10-31, #565). scan() logs each surface's incomplete count and
// reasons, unasserted, so the gap stays visible in CI. The day numbers' colours are held by numeric
// tests in src/theme/controls.test.ts instead, which found three below AA and fixed them (#579).
//
// The baseline is JSON and takes no comments, which is why this note lives here.
const BASELINE = path.join('tests', 'e2e', 'a11y-baseline.json')

/**
 * No try/catch, on purpose.
 *
 * This is only reached in asserting mode, where a missing, truncated or conflict-markered baseline
 * must be an error. Under the old increases-only scheme an empty baseline was the STRICTEST possible
 * state — every finding is new — so swallowing a read error was survivable. Under equality, an empty
 * baseline means "expect zero violations everywhere", which is a legitimate PASSING state. The moment
 * the last baselined violation is fixed, a deleted baseline becomes indistinguishable from success.
 */
function readBaseline(): BaselineEntry[] {
  return parseBaseline(readFileSync(BASELINE, 'utf8'), EXPECTED_LABELS)
}

/** Set E2E_A11Y_UPDATE_BASELINE=1 to rewrite the baseline instead of asserting against it. */
const UPDATING = process.env.E2E_A11Y_UPDATE_BASELINE === '1'
const collected: Finding[] = []
const scanned = new Set<string>()

async function scan(page: Page, label: string): Promise<Finding[]> {
  const results = await new AxeBuilder({ page }).analyze()
  // Recorded separately from the findings: a clean surface yields zero findings, so its label would
  // otherwise be indistinguishable from a surface that never ran at all.
  scanned.add(label)
  const found = results.violations.flatMap((violation) =>
    violation.nodes.map((node) => ({
      label,
      ruleId: violation.id,
      target: node.target.join(' '),
      // Only color-contrast carries colour data, and it is the only family where knowing WHICH
      // colours failed saves work later — see this file's header note on the deferred redesign.
      detail:
        violation.id === 'color-contrast'
          ? formatContrast(
              node.any.find((check) => check.id === 'color-contrast')?.data as
                ContrastData | undefined,
            )
          : undefined,
    })),
  )
  // Unconditional, and BEFORE the assertion. Logging after the assert would skip every surface
  // that fails and cost another full browser run to discover the complete replacement baseline.
  // Logged, never asserted: what axe could NOT judge, which a clean tally says nothing about (#579).
  const undecided = formatIncompleteContrast(
    results.incomplete.find((result) => result.id === 'color-contrast')?.nodes ?? [],
  )
  console.log(
    `[a11y] ${label} ${JSON.stringify(tally(found))}\n${formatFindings(found)}\n  ${undecided}`,
  )
  return found
}

test.afterAll(() => {
  if (!UPDATING) return

  // Refuse to write a partial baseline.
  //
  // `collected` and `scanned` are module state and afterAll runs PER WORKER. Playwright discards a
  // worker after a test failure and continues in a fresh process, so a mid-run failure would
  // otherwise write a baseline holding only what the surviving worker saw -- silently dropping every
  // entry for the surfaces that ran before it. A filtered regeneration (`-g "landing"`) does the
  // same thing. Both look like success, and both quietly disarm the ratchet.
  const missing = EXPECTED_LABELS.filter((label) => !scanned.has(label))
  if (missing.length) {
    throw new Error(
      `Refusing to write a partial a11y baseline: ${missing.join(', ')} did not scan in this worker.\n` +
        'Regenerate with a full, unfiltered run:\n' +
        '  E2E_A11Y_UPDATE_BASELINE=1 npm run test:e2e -- a11y.spec.ts',
    )
  }

  writeFileSync(BASELINE, `${JSON.stringify(toBaseline(collected), null, 2)}\n`)
})

/**
 * Strict equality, in both directions.
 *
 * A count that ROSE is a regression. A count that FELL means the baseline is stale — which is a
 * failure on purpose: tolerating it is what lets a ratchet's ceiling drift above reality and stop
 * being a ratchet.
 */
async function scanAndAssert(page: Page, label: string): Promise<void> {
  const found = await scan(page, label)
  if (UPDATING) {
    collected.push(...found)
    return
  }
  expect(
    tally(found),
    `a11y violation counts changed on "${label}".\n` +
      'A count that ROSE is a regression — fix it.\n' +
      'A count that FELL means the baseline is stale — commit the lower number.\n' +
      'Observed violations:\n' +
      formatFindings(found),
  ).toEqual(baselineFor(readBaseline(), label))
}

/**
 * Clicking a calendar card scrolls its title into view inside its cell, whose scrollport is about
 * one title tall, and that can bring the card's Label row out from under the cell's clip. Whether it
 * does is a pixel or two of theme geometry, and it decides whether this card counts for
 * label-content-name-mismatch (see the note at the top). Unscrolled, the board is the one the board
 * scans see.
 */
async function unscrollAncestors(card: Locator): Promise<void> {
  await card.evaluate((el) => {
    for (let node = el.parentElement; node; node = node.parentElement) node.scrollTop = 0
  })
}

test.describe('signed out', () => {
  // The pages outside a Board follow the device until an Appearance is chosen (#803), and Playwright
  // emulates a light device by default: these are the Dark scans, and the Light ones follow.
  test.use({ storageState: { cookies: [], origins: [] }, colorScheme: 'dark' })

  test('landing matches the a11y baseline', async ({ page }) => {
    await page.goto('/')
    // NOT a redundant wait — same reason as the settings wait above. `/` routes through HomeRoute
    // (src/App.tsx), which renders <Spinner/> while auth is loading, and axe's isModalOpen()
    // heuristic passes landmark-one-main and page-has-heading-one for free against a full-screen
    // Spinner. Wait for real content before scanning, the lazy board preview included (#498).
    await landingReady(page)
    await settle(page)
    await scanAndAssert(page, 'landing')
  })

  test('login matches the a11y baseline', async ({ page }) => {
    await page.goto('/login')
    await settle(page)
    await scanAndAssert(page, 'login')
  })

  test.describe('light', () => {
    test.use({ colorScheme: 'light' })

    test('landing (light) matches the a11y baseline', async ({ page }) => {
      await page.goto('/')
      await landingReady(page)
      await settle(page)
      await scanAndAssert(page, 'landing-light')
    })

    test('login (light) matches the a11y baseline', async ({ page }) => {
      await page.goto('/login')
      await settle(page)
      await scanAndAssert(page, 'login-light')
    })
  })
})

test.describe('signed in', () => {
  // Per theme for the same reason as the board below: since #464 every Settings control takes its
  // colours from the theme, so one theme's scan says nothing about the other two.
  for (const theme of ['cork', 'brutal', 'glass'] as Theme[]) {
    test(`settings (${theme}) matches the a11y baseline`, async ({ page }) => {
      await page.clock.setFixedTime(new Date(PINNED_TIME))
      await seedBoard({ theme, anchor: PINNED_DAY })
      await page.goto('/settings')
      // NOT a redundant wait. SettingsPage renders <Spinner/> until the settings load resolves, and
      // Spinner is `position: fixed; inset: 0` — which axe's isModalOpen() heuristic reads as an open
      // modal (any absolute/fixed element covering >=75% of the viewport whose pointer-events is not
      // 'none'). Both page-level rules carry passForModal: true and short-circuit through
      // has-descendant-evaluate, so scanning the loading state makes landmark-one-main AND
      // page-has-heading-one pass for free. That is exactly how the pre-2026-07-30 baseline came to
      // hold one `region: #root` entry for this surface and nothing else: it never scanned the
      // settings page at all. A scan that races a loading state does not merely miss content — a
      // full-screen loader actively suppresses the page-level rules and scores clean.
      await page.getByRole('heading', { name: 'Settings', level: 1 }).waitFor()
      // The flags load after the page renders, so this button is the sign the scan sees what
      // production shows (#494) rather than the pre-sharing page.
      await page.getByRole('button', { name: 'Members…' }).waitFor()
      await settle(page)
      await scanAndAssert(page, `settings-${theme}`)
    })
  }

  // Contrast risk is per-theme, so each theme is its own scan. Themes are seeded into
  // user_settings and the page reloaded, rather than driven through the settings UI.
  for (const theme of ['cork', 'brutal', 'glass'] as Theme[]) {
    test(`board (${theme}) matches the a11y baseline`, async ({ page }) => {
      await page.clock.setFixedTime(new Date(PINNED_TIME))
      await seedBoard({ theme, anchor: PINNED_DAY })
      await page.goto('/')
      await page.getByRole('button', { name: '+ New task' }).waitFor()
      // All THREE seeded cards, not just the two dated ones. nested-interactive is exactly one per
      // rendered card, so a board that has painted 2 of 3 yields a count of 2 — which the old
      // increases-only ratchet passed (fewer targets, no new pair) and equality fails as a stale
      // baseline. Scanning a partly-painted board would also miss most of the per-theme CARD
      // contrast this loop exists to measure.
      for (const title of SEEDED_TITLES) await page.getByText(title).waitFor()
      await settle(page)
      await scanAndAssert(page, `board-${theme}`)
    })
  }

  // The other three views at desktop width (#611). Week and Kanban lay out differently from the
  // phone scans below. The search bar, shut on a phone until its button opens it, shows the
  // viewport held. The Calendar shows the same three cards, so each test also waits for something
  // only its view draws.
  async function openDesktopBoard(
    page: Page,
    theme: Theme,
    view: View = 'calendar',
    seed: { completed?: boolean } = {},
  ) {
    await page.clock.setFixedTime(new Date(PINNED_TIME))
    await seedBoard({ theme, view, anchor: PINNED_DAY, ...seed })
    await page.goto('/')
    await page.getByRole('search').waitFor()
    for (const title of SEEDED_TITLES) await page.getByText(title).waitFor()
  }

  for (const theme of ['cork', 'brutal', 'glass'] as Theme[]) {
    // Week shares its row with the Inbox, which is open at this width.
    test(`week (${theme}) matches the a11y baseline`, async ({ page }) => {
      await openDesktopBoard(page, theme, 'week')
      await page.getByText('Mon 15', { exact: true }).waitFor()
      await page.getByText('Unscheduled · drag onto a day').waitFor()
      await settle(page)
      await scanAndAssert(page, `week-${theme}`)
    })

    test(`agenda (${theme}) matches the a11y baseline`, async ({ page }) => {
      await openDesktopBoard(page, theme, 'agenda')
      await page.getByText('Unscheduled · Inbox').waitFor()
      await settle(page)
      await scanAndAssert(page, `agenda-${theme}`)
    })

    // The seeded Tasks leave Completed empty, and its placeholder appears in no other view.
    test(`kanban (${theme}) matches the a11y baseline`, async ({ page }) => {
      await openDesktopBoard(page, theme, 'kanban')
      await page.getByText('Drop tasks here').waitFor()
      await settle(page)
      await scanAndAssert(page, `kanban-${theme}`)
    })

    // A Completed card (#613). The shared seed completes nothing, so no other scan renders one,
    // and its whole-card fade had taken cork's and brutal's chips below 4.5:1 unseen. Seeding the
    // first card Completed puts it in Kanban's Completed column, and leaves no column empty, so
    // no placeholder joins this scan.
    test(`completed card (${theme}) matches the a11y baseline`, async ({ page }) => {
      await openDesktopBoard(page, theme, 'kanban', { completed: true })
      await expect(page.getByText('Drop tasks here')).toHaveCount(0)
      await settle(page)
      await scanAndAssert(page, `completed-${theme}`)
    })
  }

  // One theme: the bulk bar is theme-neutral on purpose.
  test('bulk actions match the a11y baseline', async ({ page }) => {
    await openDesktopBoard(page, 'cork')
    await page.getByRole('button', { name: 'Select' }).click()
    const card = page.getByText(SEEDED_TITLES[0]).first()
    await card.click()
    await page.getByRole('toolbar', { name: 'Bulk actions' }).getByText('1 selected').waitFor()
    await unscrollAncestors(card)
    await settle(page)
    await scanAndAssert(page, 'bulk')
  })

  // The phone layout (#570). At 760px or below the Board renders its own header, and the other scans
  // never see it: they run at the desktop viewport. The controls get a scan of their own because the
  // search and filter bar does not exist until that button opens it.
  test.describe('phone width', () => {
    test.use({ viewport: { width: 390, height: 844 } })

    async function openCalendar(page: Page, theme: Theme) {
      await page.clock.setFixedTime(new Date(PINNED_TIME))
      await seedBoard({ theme, anchor: PINNED_DAY })
      await page.goto('/')
      // Waits only the phone layout can satisfy: `+ New task` exists at every width. Only today's
      // card renders here. The other two seeded Tasks are a marker and a card in the unopened Inbox
      // tab, so the day's spoken name is what proves the second one has loaded.
      await page.getByRole('button', { name: 'Search and filters' }).waitFor()
      await page.getByText(SEEDED_TITLES[0]).waitFor()
      await page
        .getByRole('button', { name: /, 1 task$/ })
        .nth(1)
        .waitFor()
      await page.getByRole('tab', { name: 'Inbox, 1 task' }).waitFor()
    }

    /** The other three views show every seeded Task, the Inbox one included. */
    async function openView(page: Page, theme: Theme, view: View) {
      await page.clock.setFixedTime(new Date(PINNED_TIME))
      await seedBoard({ theme, view, anchor: PINNED_DAY })
      await page.goto('/')
      await page.getByRole('button', { name: 'Search and filters' }).waitFor()
      for (const title of SEEDED_TITLES) await page.getByText(title).waitFor()
    }

    /**
     * No section list is the part only a phone can satisfy: every other width renders that nav.
     * Labels load on their own, and until they do the section holds none of its phone layout.
     */
    async function settingsReady(page: Page) {
      await page.getByRole('heading', { name: 'Settings', level: 1 }).waitFor()
      await page.getByRole('button', { name: 'Members…' }).waitFor()
      await page.getByLabel('New label', { exact: true }).waitFor()
      await expect(page.getByRole('navigation', { name: 'Settings sections' })).toHaveCount(0)
    }

    async function openSettings(page: Page, theme: Theme) {
      await page.clock.setFixedTime(new Date(PINNED_TIME))
      await seedBoard({ theme, anchor: PINNED_DAY })
      await page.goto('/settings')
      await settingsReady(page)
    }

    // One theme each for these three. The bulk bar is theme-neutral on purpose, and the install states
    // add no colour pair the per-theme Settings scan has not already met.
    test('phone bulk actions match the a11y baseline', async ({ page }) => {
      await openCalendar(page, 'cork')
      await page.getByRole('button', { name: 'Search and filters' }).click()
      await page.getByRole('button', { name: 'Select' }).click()
      await page.getByText(SEEDED_TITLES[0]).click()
      await page.getByRole('toolbar', { name: 'Bulk actions' }).getByText('1 selected').waitFor()
      await settle(page)
      await scanAndAssert(page, 'phone-bulk')
    })

    // Chromium never offers a real prompt, so a simulated one reaches the Install button. It fires on
    // the Board and Settings opens later without a reload, as it would for real.
    test('phone install prompt matches the a11y baseline', async ({ page }) => {
      await openCalendar(page, 'cork')
      await page.evaluate(() =>
        window.dispatchEvent(new Event('beforeinstallprompt', { cancelable: true })),
      )
      await page.getByRole('button', { name: 'Settings', exact: true }).click()
      await settingsReady(page)
      await page
        .getByRole('region', { name: 'Install the app' })
        .getByRole('button', { name: 'Install the app' })
        .waitFor()
      await settle(page)
      await scanAndAssert(page, 'phone-install-prompt')
    })

    test.describe('on an iPhone', () => {
      test.use({
        userAgent:
          'Mozilla/5.0 (iPhone; CPU iPhone OS 18_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.5 Mobile/15E148 Safari/604.1',
      })

      test('phone install steps match the a11y baseline', async ({ page }) => {
        await openSettings(page, 'cork')
        await page.getByRole('list', { name: 'Steps to install on iPhone or iPad' }).waitFor()
        await settle(page)
        await scanAndAssert(page, 'phone-install-ios')
      })
    })

    for (const theme of ['cork', 'brutal', 'glass'] as Theme[]) {
      test(`phone week (${theme}) matches the a11y baseline`, async ({ page }) => {
        await openView(page, theme, 'week')
        await settle(page)
        await scanAndAssert(page, `phone-week-${theme}`)
      })

      test(`phone agenda (${theme}) matches the a11y baseline`, async ({ page }) => {
        await openView(page, theme, 'agenda')
        await settle(page)
        await scanAndAssert(page, `phone-agenda-${theme}`)
      })

      test(`phone kanban (${theme}) matches the a11y baseline`, async ({ page }) => {
        await openView(page, theme, 'kanban')
        await settle(page)
        await scanAndAssert(page, `phone-kanban-${theme}`)
      })

      test(`phone task editor (${theme}) matches the a11y baseline`, async ({ page }) => {
        await openCalendar(page, theme)
        await page.getByText(SEEDED_TITLES[0]).click()
        // An existing task's editor: Delete appears only there, and it is the last control to paint.
        await page.getByRole('button', { name: 'Delete' }).waitFor()
        await settle(page)
        await scanAndAssert(page, `phone-editor-${theme}`)
      })

      test(`phone settings (${theme}) matches the a11y baseline`, async ({ page }) => {
        await openSettings(page, theme)
        await settle(page)
        await scanAndAssert(page, `phone-settings-${theme}`)
      })

      // Clear and the marker exist only while a filter is active, and Clear is the accent colour on
      // the themed control fill.
      test(`phone filtered (${theme}) matches the a11y baseline`, async ({ page }) => {
        await openCalendar(page, theme)
        await page.getByRole('button', { name: 'Search and filters' }).click()
        await page.getByLabel('Search tasks').fill(SEEDED_TITLES[0])
        await page.getByRole('button', { name: 'Clear' }).waitFor()
        await page.getByRole('banner').getByTestId('filter-marker').waitFor()
        await settle(page)
        await scanAndAssert(page, `phone-filtered-${theme}`)
      })

      test(`phone board (${theme}) matches the a11y baseline`, async ({ page }) => {
        await openCalendar(page, theme)
        await settle(page)
        await scanAndAssert(page, `phone-board-${theme}`)
      })

      test(`phone controls (${theme}) match the a11y baseline`, async ({ page }) => {
        await openCalendar(page, theme)
        await page.getByRole('button', { name: 'Search and filters' }).click()
        await page.getByRole('search').waitFor()
        await settle(page)
        await scanAndAssert(page, `phone-controls-${theme}`)
      })

      // An empty day's message and add button appear nowhere else, and they sit in the panel's
      // secondary colours.
      test(`phone empty day (${theme}) matches the a11y baseline`, async ({ page }) => {
        await openCalendar(page, theme)
        await page
          .getByRole('button', { name: /, no tasks$/ })
          .first()
          .click()
        await page.getByRole('button', { name: '+ Add a task' }).waitFor()
        await settle(page)
        await scanAndAssert(page, `phone-empty-${theme}`)
      })
    }
  })

  // The open task editor (#486). It was never scanned, which is how two of its controls shipped
  // with no accessible name. Per theme for the same reason as the board: its colours are themed.
  for (const theme of ['cork', 'brutal', 'glass'] as Theme[]) {
    test(`task editor (${theme}) matches the a11y baseline`, async ({ page }) => {
      await page.clock.setFixedTime(new Date(PINNED_TIME))
      await seedBoard({ theme, anchor: PINNED_DAY })
      await page.goto('/')
      for (const title of SEEDED_TITLES) await page.getByText(title).waitFor()
      const card = page.getByText(SEEDED_TITLES[0]).first()
      await card.click()
      // An existing task's editor: Delete appears only there, and it is the last control to paint.
      await page.getByRole('button', { name: 'Delete' }).waitFor()
      await unscrollAncestors(card)
      await settle(page)
      await scanAndAssert(page, `editor-${theme}`)
    })
  }

  // The open Members panel (#494), never scanned while the E2E stack ran without `board-sharing`.
  // With a second member on the Board, so the per-member controls an Owner sees — role, Name…,
  // Remove… — and the unassigned-reminder opt-in are all on screen.
  test.describe('members panel', () => {
    let invitee: InviteeSession
    let boardId: string

    test.beforeAll(async () => {
      const owner = await testClient()
      boardId = await testBoardId(owner)
      invitee = await inviteeSession()
      await nameInvitee(invitee, 'Ivy Invitee')
      await joinAsInvitee(owner, boardId, invitee, 'editor')
    })

    test.afterAll(async () => {
      await leaveAsInvitee(invitee, boardId)
      await nameInvitee(invitee, '')
    })

    for (const theme of ['cork', 'brutal', 'glass'] as Theme[]) {
      test(`members (${theme}) matches the a11y baseline`, async ({ page }) => {
        await page.clock.setFixedTime(new Date(PINNED_TIME))
        await seedBoard({ theme, anchor: PINNED_DAY })
        await page.goto('/settings')
        await page.getByRole('button', { name: 'Members…' }).click()
        const panel = page.getByRole('group', { name: /^Members of / })
        await panel.getByRole('button', { name: 'Name…' }).waitFor()
        // The opt-in reads on its own after the list does; it is the last control to paint.
        await panel.getByRole('checkbox').waitFor()
        await settle(page)
        await scanAndAssert(page, `members-${theme}`)
      })
    }
  })
})
