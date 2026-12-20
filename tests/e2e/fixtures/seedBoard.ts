import type { SupabaseClient } from '@supabase/supabase-js'
import { testBoardId, testClient, testUserId } from './supabase'

/**
 * Resets the E2E account to a known board.
 *
 * Dates are RELATIVE to an anchor day, not absolute. `Board` anchors on today
 * (src/components/Board.tsx:120) and `CalendarView` renders a fixed 42-cell grid around that
 * month (src/data/selectors.ts:35-58) -- so a row hard-coded to 2026-06-15 exists in the database
 * and renders on no screen. An assertion against it fails while the app is perfectly healthy.
 *
 * The anchor is computed in UTC to match the seeded `timezone: 'UTC'`, which is what the app reads
 * today through `todayYmd(tz)`. Computing it in the runner's local zone instead would disagree
 * with the board for a few hours either side of midnight.
 *
 * The date helpers are duplicated rather than imported from src/lib/dates.ts on purpose: `tests/**`
 * is a separate tsconfig project and imports nothing from `src/**` anywhere in this repo today.
 *
 * Column names are ROW shape, not app shape: `order_index` (not `order`, which is reserved SQL),
 * and `day` is a real NULL for the inbox rather than the app's `'inbox'` sentinel. That mapping
 * lives in src/data/mappers.ts and does not apply here -- see AGENTS.md.
 *
 * This fixture must match the branch schema. E2E runs on a freshly migrated local stack, so a
 * schema PR and its fixture change are verified together instead of meeting production one release
 * apart. Nothing else in the suite writes tasks.
 */
export const SEEDED_TITLES = ['Draft the launch note', 'Book the venue', 'Unscheduled idea']

/**
 * Fixed task ids, one per seeded row, in SEEDED_TITLES order.
 *
 * Deliberately NOT left to the database's `gen_random_uuid()` default, because two things the board
 * renders are functions of a task's id, and both made the visual canaries (#280) nondeterministic:
 *
 *   - **Card tilt.** `rotOf(task.id)` (src/theme/cardStyles.ts) hashes the id into the rotation
 *     cork and brutal apply to every card. A fresh UUID per seed meant a fresh tilt per run.
 *   - **Tie order.** Two seeded rows share `order_index` and `korder` 0, and `loadBoardTasks` reads
 *     in id order, so random ids could swap the two To Do cards in the kanban view.
 *
 * Measured, not assumed: the kanban canary matched its baseline on one run and differed by 14,936
 * pixels on the next, with no app change between them. The other cork/brutal canaries drifted the
 * same way and passed only because their cards are small enough to stay under the old 1% tolerance.
 *
 * Reusing the same ids every run is safe: the delete below clears this Board first, the INSERT grant
 * includes `id` (it is part of the `taskToRow` payload for upserts), and a primary key here is
 * fixture data, not a secret, which is what the realtime DELETE fan-out rule asks of a published table.
 */
export const SEEDED_IDS = [
  '00000000-0000-4000-8000-00000000e2e1',
  '00000000-0000-4000-8000-00000000e2e2',
  '00000000-0000-4000-8000-00000000e2e3',
]

export type Theme = 'cork' | 'brutal' | 'glass'
export type View = 'calendar' | 'week' | 'agenda' | 'kanban'

export interface SeedOptions {
  theme?: Theme
  /** Seeded `default_view`. Task 5 uses 'kanban' when the fixed clock turns out unusable. */
  view?: View
  /**
   * 'YYYY-MM-DD' anchor for the two dated rows; the second lands two days later. Defaults to today
   * in UTC. If a test pins `page.clock`, it MUST pass the matching anchor -- the clock moves the
   * board's month while this fixture still runs in real time.
   */
  anchor?: string
  /**
   * Seeds the first row Completed (#613). Off by default, because the shared seed completes nothing
   * and every other scan's and canary's counts are measured against that; a scan that needs a
   * Completed card asks for one.
   */
  completed?: boolean
  /**
   * Seeds this many more Tasks on the anchor day, so that its Calendar cell scrolls (#595). None by
   * default, for the same reason as `completed`: every scan's and canary's counts are measured
   * against the three shared rows.
   */
  crowd?: number
  /**
   * Seeds a Recurring Series whose one Occurrence falls on the anchor day (#804), so the visual
   * canaries show the repeat badge an Occurrence's card carries. Off by default, for the same reason
   * as `completed`.
   */
  occurrence?: boolean
}

/** Titles of the Tasks `crowd` adds to the anchor day, in order. */
export const crowdTitle = (n: number): string => `Crowded day ${n}`

/** The title of the Occurrence `occurrence` seeds. */
export const OCCURRENCE_TITLE = 'Water the plants'

/** Fixed ids for the same reason as SEEDED_IDS: a card's tilt is a function of its id. */
const SERIES_ID = '00000000-0000-4000-8000-0000000052e1'
const OCCURRENCE_ID = '00000000-0000-4000-8000-0000000052e2'

const utcToday = (): string => new Date().toISOString().slice(0, 10)

function plusDays(day: string, n: number): string {
  const d = new Date(`${day}T00:00:00Z`)
  d.setUTCDate(d.getUTCDate() + n)
  return d.toISOString().slice(0, 10)
}

/**
 * One sign-in per run, reused across every seedBoard() call.
 *
 * `supabase/config.toml` caps sign-ins at 30 per 5 minutes per IP and CI egress is shared, so a
 * fresh password grant per seed (~10 a run) spends that budget for nothing.
 */
let cached: { client: SupabaseClient; userId: string; boardId: string } | null = null

async function seedSession(): Promise<{ client: SupabaseClient; userId: string; boardId: string }> {
  if (!cached) {
    const client = await testClient()
    const userId = await testUserId(client)
    cached = { client, userId, boardId: await testBoardId(client) }
  }
  return cached
}

export async function seedBoard(options: SeedOptions = {}): Promise<void> {
  const {
    theme = 'cork',
    view = 'calendar',
    anchor = utcToday(),
    completed = false,
    crowd = 0,
    occurrence = false,
  } = options
  const { client, userId, boardId } = await seedSession()

  const { error: deleteError } = await client.from('tasks').delete().eq('board_id', boardId)
  if (deleteError) throw new Error(`seed: clearing tasks failed: ${deleteError.message}`)

  const { error: insertError } = await client.from('tasks').insert([
    {
      id: SEEDED_IDS[0],
      board_id: boardId,
      title: SEEDED_TITLES[0],
      day: anchor,
      order_index: 0,
      // The database's token for Completed is `done`; the app translates it at the seam.
      status: completed ? 'done' : 'todo',
      color: 'yellow',
    },
    {
      id: SEEDED_IDS[1],
      board_id: boardId,
      title: SEEDED_TITLES[1],
      // +2 days always stays inside the rendered grid: the 42 cells pad the anchor month to whole
      // weeks, which leaves at least five trailing days past month end in every calendar layout.
      day: plusDays(anchor, 2),
      order_index: 0,
      status: 'doing',
      color: 'blue',
    },
    {
      id: SEEDED_IDS[2],
      board_id: boardId,
      title: SEEDED_TITLES[2],
      day: null,
      order_index: 0,
      status: 'todo',
      color: 'mint',
    },
    // Every row names the same columns: PostgREST sends NULL for a key some rows of a batch omit.
    ...Array.from({ length: crowd }, (_, i) => ({
      id: `00000000-0000-4000-8000-0000000c${String(i + 1).padStart(4, '0')}`,
      board_id: boardId,
      title: crowdTitle(i + 1),
      day: anchor,
      order_index: i + 1,
      status: 'todo',
      color: 'yellow',
    })),
  ])
  if (insertError) throw new Error(`seed: inserting tasks failed: ${insertError.message}`)

  if (occurrence) {
    // A batch of its own, because these rows name the Rule columns and the rows above do not. The
    // hidden Series definition comes first, and its Rule ends on the anchor day, so the app's
    // materialization (from yesterday to 90 days out, docs/agents/recurrence.md) finds nothing
    // missing and adds no card a canary didn't ask for.
    const rule = { recur_interval: 1, recur_weekdays: [], recur_count: null, recur_skip: [] }
    const { error: seriesError } = await client.from('tasks').insert([
      {
        id: SERIES_ID,
        board_id: boardId,
        title: OCCURRENCE_TITLE,
        day: anchor,
        order_index: 0,
        status: 'todo',
        color: 'lilac',
        recur_freq: 'weekly',
        recur_until: anchor,
        recur_parent_id: null,
        recur_origin_day: null,
        ...rule,
      },
      {
        id: OCCURRENCE_ID,
        board_id: boardId,
        title: OCCURRENCE_TITLE,
        day: anchor,
        // After the first seeded row, which stays the first card on the anchor day.
        order_index: 1,
        status: 'todo',
        color: 'lilac',
        recur_freq: 'none',
        recur_until: null,
        recur_parent_id: SERIES_ID,
        recur_origin_day: anchor,
        ...rule,
      },
    ])
    if (seriesError) throw new Error(`seed: inserting the Series failed: ${seriesError.message}`)
  }

  // The signup trigger already created this row, so update rather than insert.
  const { error: settingsError } = await client
    .from('user_settings')
    .update({ theme, week_start: 0, timezone: 'UTC' })
    .eq('user_id', userId)
  if (settingsError) throw new Error(`seed: writing settings failed: ${settingsError.message}`)

  // Default View is a Membership Preference, not an Account one. It used to be seeded onto
  // `user_settings.default_view`; the app stopped reading that copy when the compatibility layer
  // was retired, so seeding it there would silently stop steering which view the board opens in --
  // a fixture that still "worked" while testing the wrong thing.
  const { error: viewError } = await client
    .from('board_memberships')
    .update({ default_view: view })
    .eq('board_id', boardId)
  if (viewError) throw new Error(`seed: writing the default view failed: ${viewError.message}`)

  // NO signOut() here. supabase-js defaults to scope 'global', which revokes every refresh token
  // for the user -- including the one baked into the storageState that globalSetup saved for the
  // browser. Runs would survive only while jwt_expiry (3600s, supabase/config.toml) outlasts the
  // suite; the first refresh attempt would sign the browser out mid-test. There is also nothing to
  // clean up: testClient() sets persistSession: false, so the session is memory-only.
}
