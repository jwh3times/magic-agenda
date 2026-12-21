import { useCallback, useState } from 'react'
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { afterEach, describe, vi } from 'vitest'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router'
import { ThemeProvider } from '../theme/ThemeProvider'
import { Board, CARRYING_NOTICE, UNDONE_NOTICE } from './Board'
import { applyToggleCompletion } from '../data/selectors'
import { describeBulkChange, planBulkUpdate } from '../data/bulk'
import { countTasks, quoted } from '../data/undo'
import { makeMockTasks } from '../data/mockTasks'
import { ymd } from '../lib/dates'
import { OfflineContext } from '../data/offlineContext'
import { TodayContext } from '../data/todayContext'
import { DueClockContext } from '../data/dueClockContext'
import { TaskBoardContext, type SaveConflict, type TaskBoard } from '../data/taskBoardContext'
import {
  asOccurrence,
  asTask,
  NO_RECUR,
  type Task,
  type TaskDraft,
  type ViewName,
} from '../types/task'
import { LabelDirectoryContext } from '../labels/labelDirectoryContext'
import { MOCK_LABEL_DIRECTORY } from '../data/mockLabels'

// Mimics BoardPage's data ownership with local state (no Supabase) so Board stays hermetic.
// MemoryRouter is here because the inbox foot links to /privacy and /terms (ROADMAP 5.3); Board
// still owns no data and touches no network.
function Harness({
  weekStart,
  initialView,
  canAssignLabels,
  seed,
  keyboardShortcuts,
  bulkFails = false,
  conflicts,
  rollForward = () => {},
}: {
  rollForward?: () => void
  weekStart?: number
  initialView?: ViewName
  canAssignLabels?: boolean
  seed?: Task[]
  keyboardShortcuts?: boolean
  /** The data layer refused or rolled back every bulk write. */
  bulkFails?: boolean
  /**
   * Compare-and-swap refusals to answer editor saves with, in order (#433). Each save records the
   * revision it was conditioned on in `conflicts.revisions`; an exhausted queue saves normally.
   */
  conflicts?: { queue: SaveConflict[]; revisions: (number | undefined)[] }
}) {
  const [tasks, setTasks] = useState<Task[]>(() => seed ?? makeMockTasks())
  // Whole-board snapshot undo: enough to exercise the board's toast and wiring. Row-scoped restore
  // is the data layer's job and is tested in undo.test.ts and useTasks.test.ts.
  const [undoState, setUndoState] = useState<{ id: number; label: string; prev: Task[] } | null>(
    null,
  )
  const offerUndo = (label: string) =>
    setUndoState((current) => ({ id: (current?.id ?? 0) + 1, label, prev: tasks }))
  const dismissUndo = useCallback(() => setUndoState(null), [])
  const taskBoard: TaskBoard = {
    tasks,
    previewReorder: setTasks,
    persistReorder: setTasks,
    cancelReorder: () => {},
    // This in-memory adapter applies the scope-free cases only; recurrence dispatch is tested
    // directly through resolveSave/resolveDelete in src/data/series.test.ts.
    revisionOf: () => (conflicts ? 5 : undefined),
    saveTask: (_orig, draft, isNew, _scope, _modifiers, expectedRevision) => {
      if (conflicts) {
        conflicts.revisions.push(expectedRevision)
        const next = conflicts.queue.shift()
        if (next) return Promise.resolve(next)
      }
      // The editor hands back a flat draft; the board holds real Tasks.
      const saved = asTask(draft)
      setTasks((prev) =>
        isNew ? [...prev, saved] : prev.map((task) => (task.id === saved.id ? saved : task)),
      )
    },
    updateTask: (task) =>
      setTasks((prev) => prev.map((current) => (current.id === task.id ? task : current))),
    deleteTask: (id) => {
      const task = tasks.find((t) => t.id === id)
      if (task) offerUndo(`Deleted ${quoted(task)}`)
      setTasks((prev) => prev.filter((t) => t.id !== id))
    },
    toggleCompletion: (id) => {
      const next = applyToggleCompletion(tasks, id, '2026-09-03T15:00:00.000Z').tasks
      const toggled = next.find((t) => t.id === id)
      if (toggled)
        offerUndo(`${toggled.status === 'completed' ? 'Completed' : 'Reopened'} ${quoted(toggled)}`)
      setTasks(next)
    },
    rollForward,
    // Plain Tasks only, like saveTask above; Series bulk semantics are tested in series.test.ts.
    bulkUpdate: (ids, change) => {
      if (bulkFails) return false
      const plan = planBulkUpdate(tasks, ids, change, '2026-09-03T15:00:00.000Z')
      offerUndo(describeBulkChange(change, plan.changed.length))
      setTasks(plan.tasks)
      return true
    },
    bulkDelete: (ids) => {
      if (bulkFails) return false
      offerUndo(`Deleted ${countTasks(tasks.filter((t) => ids.has(t.id)).length)}`)
      setTasks((prev) => prev.filter((task) => !ids.has(task.id)))
      return true
    },
    lastUndo: undoState && { id: undoState.id, label: undoState.label },
    undo: () => {
      if (!undoState) return false
      setTasks(undoState.prev)
      setUndoState(null)
      return true
    },
    dismissUndo,
    getTemplate: () => undefined,
  }
  return (
    <MemoryRouter>
      <ThemeProvider>
        <LabelDirectoryContext.Provider value={MOCK_LABEL_DIRECTORY}>
          <TaskBoardContext.Provider value={taskBoard}>
            <Board
              weekStart={weekStart}
              initialView={initialView}
              canAssignLabels={canAssignLabels}
              keyboardShortcuts={keyboardShortcuts}
            />
          </TaskBoardContext.Provider>
        </LabelDirectoryContext.Provider>
      </ThemeProvider>
    </MemoryRouter>
  )
}

const renderBoard = () => render(<Harness />)

const renderOffline = () =>
  render(
    <OfflineContext.Provider
      value={{
        readOnly: true,
        fallbackReason: 'network',
        savedAt: Date.parse('2026-07-27T12:41:00Z'),
        timezone: null,
      }}
    >
      <Harness />
    </OfflineContext.Provider>,
  )

// DndContext always mounts its own hidden `role="status"` live region (dnd-kit's screen-reader
// drag announcer, @dnd-kit/accessibility's LiveRegion) regardless of drag activity or offline
// state — it renders with empty text content until a drag actually fires an announcement. So
// `getByRole('status')` alone is ambiguous (matches both it and the OfflineBanner); scope to the
// one with non-empty text to find the banner specifically.
const visibleStatus = () => screen.queryAllByRole('status').find((el) => el.textContent?.trim())

test('offline shows a banner naming when the board was saved', () => {
  renderOffline()
  expect(visibleStatus()).toHaveTextContent(/offline/i)
})

test('offline disables the add-task affordance', () => {
  renderOffline()
  expect(screen.getByRole('button', { name: '+ New task' })).toBeDisabled()
})

// dnd-kit's useDraggable/useSortable puts `aria-disabled` on the SortableCard wrapper (role
// "button") straight from the `disabled` option passed in, so this is an observable proxy for
// "drag is off" without simulating an actual pointer drag.
test('offline disables drag via the DragDisabledContext', () => {
  renderOffline()
  const card = screen.getByText('Renew passport').closest('[role="button"]')
  expect(card).toHaveAttribute('aria-disabled', 'true')
})

// TaskCard renders the Pin and Completion controls as buttons only when handed handlers, falling
// back to a non-interactive <span> otherwise (see TaskCard.tsx) — this is the same mechanism
// the drag test above relies on, applied to the two per-card mutation affordances the brief
// missed (a coordinator-flagged Critical: neither was gated on readOnly).
test('offline disables the per-card Completion and Pin controls', () => {
  renderOffline()
  const card = screen.getByText('Renew passport').closest('[role="button"]') as HTMLElement
  expect(within(card).queryByRole('button', { name: 'Pin' })).not.toBeInTheDocument()
  expect(within(card).queryByRole('button', { name: 'Complete' })).not.toBeInTheDocument()
})

test('online keeps the per-card Completion and Pin controls interactive', () => {
  renderBoard()
  const card = screen.getByText('Renew passport').closest('[role="button"]') as HTMLElement
  expect(within(card).getByRole('button', { name: 'Pin' })).toBeEnabled()
  expect(within(card).getByRole('button', { name: 'Complete' })).toBeEnabled()
})

// #337: Pin and Complete are separate controls that screen readers reach on their own (measured
// in Chromium and Firefox over AT-SPI). Named from its content, the card also read their labels
// as part of its own name ("Renew passport Expires in 4 months. Errands Pin Complete"), where
// "Complete" sounds like the Task's status. The title names it; the details describe it.
test('a card is named by its title and described by its details, never by its buttons', () => {
  renderBoard()
  const card = screen.getByText('Renew passport').closest('[role="button"]') as HTMLElement
  expect(card).toHaveAccessibleName('Renew passport')
  expect(card).toHaveAccessibleDescription(/Expires in 4 months\./)
  expect(card).toHaveAccessibleDescription(/Errands/)
  // dnd-kit's own instructions stay part of the description.
  expect(card).toHaveAccessibleDescription(/To open a task, press Enter\./)
  expect(card).not.toHaveAccessibleDescription(/\b(Pin|Unpin|Complete|Reopen)\b/)
})

test('online leaves the board fully interactive', () => {
  renderBoard()
  expect(visibleStatus()).toBeUndefined()
  expect(screen.getByRole('button', { name: '+ New task' })).toBeEnabled()
})

test('renders the calendar board with mock tasks and an inbox', () => {
  renderBoard()
  expect(screen.getByText('Finish Q3 deck')).toBeInTheDocument() // scheduled today
  expect(screen.getByText('Renew passport')).toBeInTheDocument() // inbox
  expect(screen.getByText('Inbox')).toBeInTheDocument()
})

test('switches between Calendar and Kanban views', async () => {
  const user = userEvent.setup()
  renderBoard()

  // Workflow Status words also appear in the filter dropdown, so scope to the column spans.
  expect(screen.queryByText('In Progress', { selector: 'span' })).not.toBeInTheDocument()

  await user.click(screen.getByRole('button', { name: 'Kanban' }))
  expect(screen.getByText('To Do', { selector: 'span' })).toBeInTheDocument()
  expect(screen.getByText('In Progress', { selector: 'span' })).toBeInTheDocument()
  expect(screen.getByText('Completed', { selector: 'span' })).toBeInTheDocument()

  await user.click(screen.getByRole('button', { name: 'Calendar' }))
  expect(screen.getByText('Inbox')).toBeInTheDocument()
})

test('Week and Agenda views render', async () => {
  const user = userEvent.setup()
  renderBoard()

  await user.click(screen.getByRole('button', { name: 'Week' }))
  expect(screen.getByText('Finish Q3 deck')).toBeInTheDocument() // today falls in the current week
  expect(screen.getByText('Inbox')).toBeInTheDocument() // sidebar still present

  await user.click(screen.getByRole('button', { name: 'Agenda' }))
  expect(screen.getByText('Unscheduled · Inbox')).toBeInTheDocument()
  expect(screen.getByText('Finish Q3 deck')).toBeInTheDocument()
})

test('+ New task creates a task via the editor', async () => {
  const user = userEvent.setup()
  renderBoard()

  await user.click(screen.getByRole('button', { name: '+ New task' }))
  await user.type(screen.getByPlaceholderText('Task title…'), 'Water the plants')
  await user.click(screen.getByRole('button', { name: 'Add task' }))

  expect(screen.queryByPlaceholderText('Task title…')).not.toBeInTheDocument()
  expect(screen.getByText('Water the plants')).toBeInTheDocument()
})

test('new tasks start Unlabeled', async () => {
  const user = userEvent.setup()
  renderBoard()
  await user.click(screen.getByRole('button', { name: '+ New task' }))
  expect(screen.getByRole('button', { name: 'Unlabeled' })).toHaveAttribute('aria-pressed', 'true')
})

test('the Board’s assignLabels capability gates editor Label controls', async () => {
  const user = userEvent.setup()
  render(<Harness canAssignLabels={false} />)
  await user.click(screen.getByRole('button', { name: '+ New task' }))
  expect(screen.getByRole('button', { name: 'Unlabeled' })).toBeDisabled()
  expect(screen.getByRole('button', { name: 'Work' })).toBeDisabled()
})

test('clicking a card opens the editor prefilled', async () => {
  const user = userEvent.setup()
  renderBoard()

  await user.click(screen.getByText('Finish Q3 deck'))
  expect(screen.getByDisplayValue('Finish Q3 deck')).toBeInTheDocument()
  expect(screen.getByText('Edit task')).toBeInTheDocument()
})

// ——— keyboard access to the editor (#281) ———
// Before this, a card's only tab stop answered Space AND Enter, both claimed by dnd-kit's
// KeyboardSensor — so a keyboard user could reorder the whole board and never open a task. The
// pointer path is TaskCard's onClick, which a keyboard never reaches.

const cardFor = (title: string) => screen.getByText(title).closest('[role="button"]') as HTMLElement

test('Enter on a focused card opens the editor', async () => {
  const user = userEvent.setup()
  renderBoard()

  cardFor('Finish Q3 deck').focus()
  await user.keyboard('{Enter}')

  expect(screen.getByDisplayValue('Finish Q3 deck')).toBeInTheDocument()
  expect(screen.getByText('Edit task')).toBeInTheDocument()
})

test('Space is left to the drag sensor and does not open the editor', async () => {
  // The two actions share one tab stop, so the split only works if each key keeps its own job.
  const user = userEvent.setup()
  renderBoard()

  cardFor('Finish Q3 deck').focus()
  await user.keyboard('[Space]')

  expect(screen.queryByText('Edit task')).not.toBeInTheDocument()
})

test('Enter aimed at a nested card control does not also open the editor', async () => {
  // The pin and completion buttons sit inside the focusable card, so their keydown bubbles to it.
  // Without the target guard, every Enter on a nested control would fire two actions at once — the
  // button's own, and the editor on top of it.
  //
  // Asserted as "the editor stayed shut" rather than "the task got pinned" on purpose: jsdom does
  // not synthesise the click a real browser fires for Enter on a <button>, so the pin half is not
  // observable here. The bubbling half — the part the guard exists for — is, because keydown
  // bubbles either way.
  const user = userEvent.setup()
  renderBoard()

  for (const name of ['Pin', 'Complete']) {
    within(cardFor('Finish Q3 deck')).getByRole('button', { name }).focus()
    await user.keyboard('{Enter}')
    expect(screen.queryByText('Edit task')).not.toBeInTheDocument()
  }
})

test('Enter dropping a card mid-drag does not also open the editor', async () => {
  // Enter is still a DROP key (KEYBOARD_CODES.end), so dropping a card must not also open it.
  //
  // This asserts the OUTCOME, not the mechanism, and the distinction is worth stating: under jsdom
  // the drop Enter never reaches SortableCard's handler at all, because starting a keyboard drag
  // moves focus away from the card. The `isDragging` clause that would catch it otherwise is
  // therefore NOT exercised here — removing it leaves this test green. It stays in the source
  // because jsdom's focus behaviour is not a promise about real browsers.
  const user = userEvent.setup()
  renderBoard()

  cardFor('Finish Q3 deck').focus()
  await user.keyboard('[Space]')
  await user.keyboard('{Enter}')

  expect(screen.queryByText('Edit task')).not.toBeInTheDocument()
})

// A keyboard drag leaves the pointer free, while a preview has already moved Tasks in state. These
// actions would save that placement or open an editor on it (#585). Any card, not only the carried
// one, because a preview renumbers the cards around the move too.
describe('while a card is carried', () => {
  const pinOf = (title: string) =>
    within(cardFor(title)).getByRole('button', { name: /^(Pin|Unpin)$/ })
  const editorIsOpen = () => screen.queryByPlaceholderText('Task title…') !== null

  async function pickUp(title: string, user = userEvent.setup()) {
    cardFor(title).focus()
    await user.keyboard('[Space]')
    return user
  }

  test('a card button does nothing and says why', async () => {
    renderBoard()
    const pinnedBefore = pinOf('Renew passport').getAttribute('aria-label')
    const user = await pickUp('Finish Q3 deck')

    await user.click(pinOf('Renew passport'))
    await user.click(within(cardFor('Renew passport')).getByRole('button', { name: 'Complete' }))

    expect(pinOf('Renew passport')).toHaveAttribute('aria-label', pinnedBefore)
    expect(
      within(cardFor('Renew passport')).getByRole('button', { name: 'Complete' }),
    ).toBeVisible()
    expect(screen.getByText(CARRYING_NOTICE)).toBeVisible()
  })

  test('clicking a card or adding a Task opens no editor', async () => {
    renderBoard()
    const user = await pickUp('Finish Q3 deck')

    await user.click(screen.getByText('Renew passport'))
    expect(editorIsOpen()).toBe(false)

    await user.click(screen.getByRole('button', { name: '+ New task' }))
    expect(editorIsOpen()).toBe(false)
  })

  // Agenda's cards can't be dragged, but switching to it doesn't end a drag begun elsewhere.
  test('moving overdue Tasks to today waits too', async () => {
    sessionStorage.removeItem('ma-board-view')
    const rollForward = vi.fn()
    const seeded = (title: string, day: string) =>
      asTask({ ...makeMockTasks()[0], ...NO_RECUR, id: title, title, day })
    render(
      <Harness
        initialView="week"
        rollForward={rollForward}
        seed={[seeded('Carried', ymd(new Date())), seeded('Long overdue', '2020-01-06')]}
      />,
    )
    const user = await pickUp('Carried')

    await user.click(screen.getByRole('button', { name: 'Agenda' }))
    await user.click(screen.getByRole('button', { name: 'Move all to today' }))
    expect(rollForward).not.toHaveBeenCalled()
    expect(screen.getByText(CARRYING_NOTICE)).toBeVisible()

    await user.keyboard('{Escape}')
    await user.click(screen.getByRole('button', { name: 'Move all to today' }))
    expect(rollForward).toHaveBeenCalledTimes(1)
  })

  test('a refusal shows over an undo offer without losing it', async () => {
    renderBoard()
    const user = userEvent.setup()
    await user.click(within(cardFor('Renew passport')).getByRole('button', { name: 'Complete' }))
    expect(screen.getByRole('button', { name: 'Undo' })).toBeVisible()

    await pickUp('Finish Q3 deck', user)
    await user.click(pinOf('Renew passport'))
    expect(screen.getByText(CARRYING_NOTICE)).toBeVisible()

    await user.keyboard('{Escape}')
    expect(screen.getByRole('button', { name: 'Undo' })).toBeVisible()
  })

  // Undo writes only rows from before the drag, but a cancel would then put back on screen the
  // placement it just replaced, so the screen and the server would disagree.
  test('Undo waits too, and is still there afterwards', async () => {
    renderBoard()
    const user = userEvent.setup()
    const complete = () =>
      within(cardFor('Renew passport')).queryByRole('button', { name: 'Complete' })
    await user.click(complete() as HTMLElement)

    await pickUp('Finish Q3 deck', user)
    await user.click(screen.getByRole('button', { name: 'Undo' }))
    expect(complete()).toBeNull()
    expect(screen.getByText(CARRYING_NOTICE)).toBeVisible()

    await user.keyboard('{Escape}')
    await user.click(screen.getByRole('button', { name: 'Undo' }))
    expect(complete()).not.toBeNull()
  })

  test('the notice goes when the drag ends, and the actions work again', async () => {
    renderBoard()
    const pinnedBefore = pinOf('Renew passport').getAttribute('aria-label')
    const user = await pickUp('Finish Q3 deck')
    await user.click(pinOf('Renew passport'))

    await user.keyboard('{Escape}')
    expect(screen.queryByText(CARRYING_NOTICE)).not.toBeInTheDocument()

    await user.click(pinOf('Renew passport'))
    expect(pinOf('Renew passport')).not.toHaveAttribute('aria-label', pinnedBefore)
  })
})

// The editor has no focus trap, so Shift+Tab reaches the cards behind it. A card picked up there has
// a preview in state when the editor saves, and a save across a Series writes the rows it touches.
test('a card behind an open editor cannot be picked up', async () => {
  const user = userEvent.setup()
  renderBoard()
  expect(cardFor('Finish Q3 deck')).not.toHaveAttribute('aria-disabled', 'true')

  await user.click(screen.getByText('Renew passport'))

  expect(screen.getByPlaceholderText('Task title…')).toBeVisible()
  expect(cardFor('Finish Q3 deck')).toHaveAttribute('aria-disabled', 'true')
})

test('search hides non-matching tasks live', async () => {
  const user = userEvent.setup()
  renderBoard()

  expect(screen.getByText('Renew passport')).toBeInTheDocument()
  await user.type(screen.getByPlaceholderText('Search tasks…'), 'Finish')
  expect(screen.getByText('Finish Q3 deck')).toBeInTheDocument()
  expect(screen.queryByText('Renew passport')).not.toBeInTheDocument()
})

// jsdom's matchMedia answers against a 1024px viewport, so every other test renders the desktop
// layout; this one stubs a phone-width match to exercise the mobile branches (stacked layout,
// collapsible inbox).
describe('mobile layout', () => {
  afterEach(() => vi.unstubAllGlobals())

  const stubMobile = () =>
    vi.stubGlobal(
      'matchMedia',
      vi.fn(() => ({
        matches: true,
        addEventListener: () => {},
        removeEventListener: () => {},
      })),
    )

  test('Week keeps its docked, collapsible Inbox on a phone-width screen', async () => {
    stubMobile()
    const user = userEvent.setup()
    renderBoard()

    await user.click(screen.getByRole('button', { name: 'Week' }))
    expect(screen.getByText('Finish Q3 deck')).toBeInTheDocument()
    expect(screen.getByRole('complementary', { name: 'Inbox' })).toBeInTheDocument()
    expect(screen.queryByRole('tablist')).not.toBeInTheDocument()
    expect(screen.getByText('Renew passport')).toBeInTheDocument()
    await user.click(screen.getByText('Inbox'))
    expect(screen.queryByText('Renew passport')).not.toBeInTheDocument() // collapsed
    await user.click(screen.getByText('Inbox'))
    expect(screen.getByText('Renew passport')).toBeInTheDocument() // expanded again

    await user.click(screen.getByRole('button', { name: 'Kanban' }))
    expect(screen.getByText('In Progress', { selector: 'span' })).toBeInTheDocument()
  })

  // #805: the collapse chevron was a ▾ or ▸ glyph in the header's text; it is an icon now, beside
  // the Inbox icon, whether the Inbox is open or collapsed.
  test('the phone Inbox header draws its collapse chevron as an icon', async () => {
    stubMobile()
    const user = userEvent.setup()
    renderBoard()
    await user.click(screen.getByRole('button', { name: 'Week' }))

    const header = () => screen.getByText('Inbox')
    const drawsOnlyIcons = () => {
      expect(header()).toHaveTextContent(/^Inbox$/)
      expect(header().querySelectorAll('svg[aria-hidden="true"]')).toHaveLength(2)
    }
    drawsOnlyIcons() // open
    await user.click(header())
    expect(screen.queryByText('Renew passport')).not.toBeInTheDocument()
    drawsOnlyIcons() // collapsed
  })

  // The chevron's direction is hidden from assistive technology, so the header says it instead: on
  // a phone it is a toggle that reports whether the Inbox is open, and the keyboard works it.
  test('the phone Inbox header is a toggle that reports and changes whether the Inbox is open', async () => {
    stubMobile()
    const user = userEvent.setup()
    renderBoard()
    await user.click(screen.getByRole('button', { name: 'Week' }))

    const toggle = within(screen.getByRole('complementary', { name: 'Inbox' })).getByRole(
      'button',
      { name: /^Inbox/ },
    )
    expect(toggle).toHaveAttribute('aria-expanded', 'true')

    // A keyboard user reaches it in the Tab order, not only by a script focusing it.
    for (let i = 0; i < 100 && document.activeElement !== toggle; i++) await user.tab()
    expect(toggle).toHaveFocus()

    await user.keyboard('{Enter}')
    expect(toggle).toHaveAttribute('aria-expanded', 'false')
    expect(screen.queryByText('Renew passport')).not.toBeInTheDocument()

    await user.keyboard(' ')
    expect(toggle).toHaveAttribute('aria-expanded', 'true')
    expect(screen.getByText('Renew passport')).toBeInTheDocument()

    // The keys are the toggle's alone: Space must not also scroll the page under it. fireEvent
    // returns false when the handler cancelled the key's default action.
    expect(fireEvent.keyDown(toggle, { key: 'Enter' })).toBe(false)
    expect(fireEvent.keyDown(toggle, { key: ' ' })).toBe(false)
    expect(toggle).toHaveAttribute('aria-expanded', 'true')
  })

  test('the desktop Inbox header is not a toggle', () => {
    renderBoard()
    const inbox = screen.getByRole('complementary', { name: 'Inbox' })
    expect(within(inbox).queryByRole('button', { name: /^Inbox/ })).not.toBeInTheDocument()
  })

  // ——— the install suggestion (#568) ———

  describe('the install suggestion', () => {
    const suggestion = () => screen.queryByRole('region', { name: 'Install the app' })

    test('shows on a phone-width Board', () => {
      stubMobile()
      renderBoard()

      expect(suggestion()).toBeInTheDocument()
    })

    test('stays off the desktop Board', () => {
      renderBoard()

      expect(suggestion()).not.toBeInTheDocument()
    })

    test('stays off a read-only Board, which may have no session behind it', () => {
      stubMobile()
      renderOffline()

      expect(visibleStatus()).toHaveTextContent(/offline/i)
      expect(suggestion()).not.toBeInTheDocument()
    })
  })

  // ——— the phone Calendar (#565) ———

  describe('the phone Calendar', () => {
    const TODAY = '2026-03-17' // A Tuesday.
    const NOW = Date.parse('2026-03-17T12:00:00Z')

    const task = (id: string, title: string, day: string, over: Partial<TaskDraft> = {}): Task =>
      asTask({
        ...makeMockTasks()[0],
        id,
        title,
        day,
        description: '',
        checklist: [],
        labelId: null,
        atTime: null,
        order: 0,
        ...NO_RECUR,
        ...over,
      })

    const completed = {
      status: 'completed',
      completedAt: '2026-03-01T12:00:00.000Z',
      reopenStatus: 'todo',
    } as const

    const SEED = [
      task('standup', 'Standup', TODAY, { order: 1, labelId: 'demo-work' }),
      task('bank', 'Call the bank', TODAY, { order: 2, atTime: '09:00' }),
      task('flowers', 'Buy flowers', '2026-03-20'),
      task('taxes', 'File taxes', '2026-03-22', completed),
      task('trip', 'Plan a trip', 'inbox'),
      ...['one', 'two', 'three', 'four', 'five'].map((id, order) =>
        task(id, `Errand ${id}`, '2026-03-24', { order }),
      ),
    ]

    function renderPhone(seed: Task[] = SEED) {
      sessionStorage.removeItem('ma-board-view')
      stubMobile()
      render(
        <TodayContext.Provider value={TODAY}>
          <DueClockContext.Provider value={{ nowMs: NOW, timezone: 'UTC' }}>
            <Harness seed={seed} />
          </DueClockContext.Provider>
        </TodayContext.Provider>,
      )
      return userEvent.setup()
    }

    const day = (name: string | RegExp) => screen.getByRole('button', { name })
    const SELECTED_TODAY = 'Tuesday 17 March, 2 tasks, 1 overdue'

    test('shows every day of the grid as a button, with today selected and listed', () => {
      renderPhone()
      expect(screen.getAllByRole('button', { name: /^\w+day \d+ \w+, / })).toHaveLength(42)
      expect(screen.getAllByText(/^(Sun|Mon|Tue|Wed|Thu|Fri|Sat)$/)).toHaveLength(7)
      expect(day(SELECTED_TODAY)).toHaveAttribute('aria-pressed', 'true')
      expect(day(SELECTED_TODAY)).toHaveAttribute('aria-current', 'date')
      expect(screen.getByText('Standup')).toBeInTheDocument()
      expect(screen.getByText('Call the bank')).toBeInTheDocument()
      expect(screen.queryByText('Buy flowers')).not.toBeInTheDocument()
    })

    test('the desktop Calendar has none of this', () => {
      sessionStorage.removeItem('ma-board-view')
      render(
        <TodayContext.Provider value={TODAY}>
          <Harness seed={SEED} />
        </TodayContext.Provider>,
      )
      expect(screen.queryByRole('tablist')).not.toBeInTheDocument()
      expect(screen.queryByRole('button', { name: /^\w+day \d+ \w+, / })).not.toBeInTheDocument()
      expect(screen.getByRole('complementary', { name: 'Inbox' })).toBeInTheDocument()
      expect(screen.getByText('Buy flowers')).toBeInTheDocument()
    })

    test('a day’s name and markers say what it holds, with Completed Tasks left out', () => {
      renderPhone()
      expect(within(day(SELECTED_TODAY)).getAllByTestId('day-marker')).toHaveLength(2)
      expect(
        within(day(SELECTED_TODAY))
          .getAllByTestId('day-marker')
          .map((marker) => marker.dataset.kind),
      ).toEqual(['overdue', 'open'])

      const empty = day('Monday 16 March, no tasks')
      expect(within(empty).queryByTestId('day-marker')).not.toBeInTheDocument()

      const hollow = within(day('Sunday 22 March, 1 completed task')).getByTestId('day-marker')
      expect(hollow.dataset.kind).toBe('completed')

      const busy = day('Tuesday 24 March, 5 tasks')
      expect(within(busy).getAllByTestId('day-marker')).toHaveLength(3)
      expect(within(busy).getByText('+2')).toBeInTheDocument()
    })

    test('Overdue, hollow, and open markers differ by more than color', () => {
      renderPhone()
      const shape = (marker: HTMLElement) => ({
        rotated: marker.style.transform !== '',
        filled: marker.style.background !== '',
      })
      const [overdue, open] = within(day(SELECTED_TODAY)).getAllByTestId('day-marker')
      const hollow = within(day('Sunday 22 March, 1 completed task')).getByTestId('day-marker')
      expect(shape(overdue)).toEqual({ rotated: true, filled: true })
      expect(shape(open)).toEqual({ rotated: false, filled: true })
      expect(shape(hollow)).toEqual({ rotated: false, filled: false })
    })

    test('tapping a day selects it, marks it, and lists its Tasks', async () => {
      const user = renderPhone()
      await user.click(day('Friday 20 March, 1 task'))

      expect(day('Friday 20 March, 1 task')).toHaveAttribute('aria-pressed', 'true')
      expect(day(SELECTED_TODAY)).toHaveAttribute('aria-pressed', 'false')
      expect(screen.getByRole('tab', { name: 'Fri 20 Mar, 1 task' })).toBeInTheDocument()
      expect(screen.getByText('Buy flowers')).toBeInTheDocument()
      expect(screen.queryByText('Standup')).not.toBeInTheDocument()
    })

    test('a dimmed day from the next month can be tapped without leaving the month', async () => {
      const user = renderPhone()
      await user.click(day('Thursday 2 April, no tasks'))
      expect(day('Thursday 2 April, no tasks')).toHaveAttribute('aria-pressed', 'true')
      expect(screen.getByText('March 2026')).toBeInTheDocument()
      expect(screen.getByText('Nothing on Thu 2 Apr')).toBeInTheDocument()
    })

    test('a card in the panel opens the Task editor', async () => {
      const user = renderPhone()
      await user.click(screen.getByText('Standup'))
      expect(screen.getByText('Edit task')).toBeInTheDocument()
    })

    test('an empty day says so, and its add button creates a Task on that day', async () => {
      const user = renderPhone()
      await user.click(day('Wednesday 18 March, no tasks'))
      expect(screen.getByText('Nothing on Wed 18 Mar')).toBeInTheDocument()

      await user.click(screen.getByRole('button', { name: '+ Add a task' }))
      await user.type(screen.getByPlaceholderText('Task title…'), 'Water the plants')
      await user.click(screen.getByRole('button', { name: 'Add task' }))

      expect(screen.getByText('Water the plants')).toBeInTheDocument()
      expect(screen.queryByText('Nothing on Wed 18 Mar')).not.toBeInTheDocument()
      expect(day('Wednesday 18 March, 1 task')).toBeInTheDocument()
    })

    test('the panel header’s add button creates a Task on the selected day', async () => {
      const user = renderPhone()
      await user.click(day('Friday 20 March, 1 task'))
      await user.click(screen.getByRole('button', { name: 'Add a task on Fri 20 Mar' }))
      await user.type(screen.getByPlaceholderText('Task title…'), 'Order the cake')
      await user.click(screen.getByRole('button', { name: 'Add task' }))

      expect(screen.getByText('Order the cake')).toBeInTheDocument()
      expect(day('Friday 20 March, 2 tasks')).toBeInTheDocument()
    })

    test('the day and Inbox are tabs with counts, and the Inbox tab adds to the Inbox', async () => {
      const user = renderPhone()
      expect(screen.queryByRole('complementary', { name: 'Inbox' })).not.toBeInTheDocument()
      const dayTab = screen.getByRole('tab', { name: 'Tue 17 Mar, 2 tasks' })
      const inboxTab = screen.getByRole('tab', { name: 'Inbox, 1 task' })
      expect(dayTab).toHaveAttribute('aria-selected', 'true')
      expect(inboxTab).toHaveAttribute('aria-selected', 'false')
      expect(screen.getByRole('tabpanel')).toHaveAccessibleName('Tue 17 Mar, 2 tasks')

      await user.click(inboxTab)
      expect(inboxTab).toHaveAttribute('aria-selected', 'true')
      expect(screen.getByRole('tabpanel')).toHaveAccessibleName('Inbox, 1 task')
      expect(screen.getByText('Plan a trip')).toBeInTheDocument()
      expect(screen.queryByText('Standup')).not.toBeInTheDocument()

      await user.click(screen.getByRole('button', { name: 'Add to inbox' }))
      await user.type(screen.getByPlaceholderText('Task title…'), 'Read a book')
      await user.click(screen.getByRole('button', { name: 'Add task' }))
      expect(screen.getByText('Read a book')).toBeInTheDocument()
      expect(screen.getByRole('tab', { name: 'Inbox, 2 tasks' })).toBeInTheDocument()
    })

    test('the arrow keys move between the tabs', async () => {
      const user = renderPhone()
      const dayTab = screen.getByRole('tab', { name: /^Tue 17 Mar/ })
      const inboxTab = screen.getByRole('tab', { name: /^Inbox/ })
      expect(dayTab).toHaveAttribute('tabindex', '0')
      expect(inboxTab).toHaveAttribute('tabindex', '-1')

      dayTab.focus()
      await user.keyboard('{ArrowRight}')
      expect(inboxTab).toHaveFocus()
      expect(inboxTab).toHaveAttribute('aria-selected', 'true')

      await user.keyboard('{ArrowLeft}')
      expect(dayTab).toHaveFocus()
      expect(dayTab).toHaveAttribute('aria-selected', 'true')
    })

    test('tapping a day from the Inbox tab shows that day', async () => {
      const user = renderPhone()
      await user.click(screen.getByRole('tab', { name: /^Inbox/ }))
      await user.click(day('Friday 20 March, 1 task'))
      expect(screen.getByRole('tab', { name: /^Fri 20 Mar/ })).toHaveAttribute(
        'aria-selected',
        'true',
      )
      expect(screen.getByText('Buy flowers')).toBeInTheDocument()
    })

    test('the selected day follows the month, and a tap lasts only until the month changes', async () => {
      const user = renderPhone()
      await user.click(day('Friday 20 March, 1 task'))

      await user.click(screen.getByRole('button', { name: 'Next' }))
      expect(screen.getByText('April 2026')).toBeInTheDocument()
      expect(day('Wednesday 1 April, no tasks')).toHaveAttribute('aria-pressed', 'true')

      await user.click(screen.getByRole('button', { name: 'Previous' }))
      expect(day(SELECTED_TODAY)).toHaveAttribute('aria-pressed', 'true')
      expect(day('Friday 20 March, 1 task')).toHaveAttribute('aria-pressed', 'false')
    })

    test('Today always selects today and shows it, even from the Inbox tab', async () => {
      const user = renderPhone()
      await user.click(day('Friday 20 March, 1 task'))
      await user.click(screen.getByRole('tab', { name: /^Inbox/ }))

      await user.click(screen.getByRole('button', { name: /^Today/ }))

      expect(day(SELECTED_TODAY)).toHaveAttribute('aria-pressed', 'true')
      expect(screen.getByRole('tab', { name: /^Tue 17 Mar/ })).toHaveAttribute(
        'aria-selected',
        'true',
      )
      expect(screen.getByText('Standup')).toBeInTheDocument()
    })

    test('Today comes back from another month and selects today', async () => {
      const user = renderPhone()
      await user.click(screen.getByRole('button', { name: 'Next' }))
      await user.click(screen.getByRole('button', { name: 'Next' }))
      expect(screen.getByText('May 2026')).toBeInTheDocument()

      await user.click(screen.getByRole('button', { name: /^Today/ }))

      expect(screen.getByText('March 2026')).toBeInTheDocument()
      expect(day(SELECTED_TODAY)).toHaveAttribute('aria-pressed', 'true')
    })

    test('a day counts its Completed Tasks too, so it agrees with its tab', async () => {
      const user = renderPhone([
        task('open', 'Still to do', '2026-03-20'),
        task('done', 'Already done', '2026-03-20', { ...completed, order: 1 }),
      ])
      await user.click(day('Friday 20 March, 1 task, 1 completed'))
      expect(screen.getByRole('tab', { name: 'Fri 20 Mar, 2 tasks' })).toBeInTheDocument()
      expect(screen.getByText('Still to do')).toBeInTheDocument()
      expect(screen.getByText('Already done')).toBeInTheDocument()
    })

    test('an empty Inbox tab says so', async () => {
      const user = renderPhone(SEED.filter((t) => t.day !== 'inbox'))
      await user.click(screen.getByRole('tab', { name: 'Inbox, 0 tasks' }))
      expect(screen.getByText('Nothing in the Inbox')).toBeInTheDocument()
    })

    test('a read-only Board offers no add button in the panel', async () => {
      sessionStorage.removeItem('ma-board-view')
      stubMobile()
      const user = userEvent.setup()
      render(
        <OfflineContext.Provider
          value={{ readOnly: true, fallbackReason: 'network', savedAt: NOW, timezone: 'UTC' }}
        >
          <TodayContext.Provider value={TODAY}>
            <Harness seed={SEED} />
          </TodayContext.Provider>
        </OfflineContext.Provider>,
      )
      expect(screen.queryByRole('button', { name: /^Add a task on/ })).not.toBeInTheDocument()
      await user.click(screen.getByRole('button', { name: /^Wednesday 18 March/ }))
      expect(screen.getByText('Nothing on Wed 18 Mar')).toBeInTheDocument()
      expect(screen.queryByRole('button', { name: '+ Add a task' })).not.toBeInTheDocument()
      await user.click(screen.getByRole('tab', { name: /^Inbox/ }))
      expect(screen.queryByRole('button', { name: 'Add to inbox' })).not.toBeInTheDocument()
    })

    describe('dragging (#566)', () => {
      // dnd-kit's live region stays empty until a drag begins, and "Picked up" is replaced at once.
      const pickedUp = () =>
        screen.getAllByRole('status').some((el) => /draggable item/i.test(el.textContent ?? ''))

      // The panel follows today until a day is tapped, so midnight would otherwise swap its lane
      // under a held card, and hovering that new lane would silently move the Task to it.
      test('a drag in progress holds the panel on its day when midnight passes', async () => {
        sessionStorage.removeItem('ma-board-view')
        stubMobile()
        const tree = (today: string) => (
          <TodayContext.Provider value={today}>
            <DueClockContext.Provider value={{ nowMs: NOW, timezone: 'UTC' }}>
              <Harness seed={SEED} />
            </DueClockContext.Provider>
          </TodayContext.Provider>
        )
        const user = userEvent.setup()
        const { rerender } = render(tree(TODAY))

        cardFor('Standup').focus()
        await user.keyboard('[Space]')
        expect(pickedUp()).toBe(true)

        rerender(tree('2026-03-18'))
        expect(screen.getByRole('tab', { name: 'Tue 17 Mar, 2 tasks' })).toBeInTheDocument()
        expect(screen.getByText('Call the bank')).toBeInTheDocument()

        await user.keyboard('{Escape}')
        expect(screen.getByRole('tab', { name: 'Wed 18 Mar, 0 tasks' })).toBeInTheDocument()
        expect(screen.getByText('Nothing on Wed 18 Mar')).toBeInTheDocument()
      })

      test('an active filter disables dragging a panel card', async () => {
        const user = renderPhone()
        expect(cardFor('Standup')).not.toHaveAttribute('aria-disabled', 'true')
        await user.click(screen.getByRole('button', { name: 'Search and filters' }))
        await user.type(screen.getByRole('textbox', { name: 'Search tasks' }), 'Standup')
        expect(cardFor('Standup')).toHaveAttribute('aria-disabled', 'true')
      })

      test('a read-only Board disables dragging a panel card', () => {
        sessionStorage.removeItem('ma-board-view')
        stubMobile()
        render(
          <OfflineContext.Provider
            value={{ readOnly: true, fallbackReason: 'network', savedAt: NOW, timezone: 'UTC' }}
          >
            <TodayContext.Provider value={TODAY}>
              <Harness seed={SEED} />
            </TodayContext.Provider>
          </OfflineContext.Provider>,
        )
        expect(cardFor('Standup')).toHaveAttribute('aria-disabled', 'true')
      })

      test('selection mode disables dragging a panel card', async () => {
        const user = renderPhone()
        await user.click(screen.getByRole('button', { name: 'Search and filters' }))
        await user.click(screen.getByRole('button', { name: /Select$/ }))
        cardFor('Standup').focus()
        await user.keyboard('[Space]')
        expect(pickedUp()).toBe(false)
      })
    })

    test('the week starts on the weekday chosen in Settings', () => {
      sessionStorage.removeItem('ma-board-view')
      stubMobile()
      render(
        <TodayContext.Provider value={TODAY}>
          <Harness seed={SEED} weekStart={1} />
        </TodayContext.Provider>,
      )
      const headers = screen.getAllByText(/^(Sun|Mon|Tue|Wed|Thu|Fri|Sat)$/)
      expect(headers[0]).toHaveTextContent('Mon')
      expect(screen.getAllByRole('button', { name: /^\w+day \d+ \w+, / })[0]).toHaveAccessibleName(
        'Monday 23 February, no tasks',
      )
    })

    test('markers, the panel, and the counts all follow an active filter', async () => {
      const user = renderPhone()
      await user.click(screen.getByRole('button', { name: /^Search and filters/ }))
      await user.type(screen.getByRole('textbox', { name: 'Search tasks' }), 'Standup')

      expect(day('Tuesday 17 March, 1 task')).toBeInTheDocument()
      expect(within(day('Tuesday 17 March, 1 task')).getAllByTestId('day-marker')).toHaveLength(1)
      expect(day('Friday 20 March, no tasks')).toBeInTheDocument()
      expect(screen.getByRole('tab', { name: 'Tue 17 Mar, 1 task' })).toBeInTheDocument()
      expect(screen.getByRole('tab', { name: 'Inbox, 0 tasks' })).toBeInTheDocument()
      expect(screen.queryByText('Call the bank')).not.toBeInTheDocument()
    })

    test('a selection survives switching days', async () => {
      const user = renderPhone()
      await user.click(screen.getByRole('button', { name: /^Search and filters/ }))
      await user.click(screen.getByRole('button', { name: 'Select' }))
      await user.click(screen.getByText('Standup'))
      await user.click(day('Friday 20 March, 1 task'))
      await user.click(screen.getByText('Buy flowers'))

      const bar = screen.getByRole('toolbar', { name: 'Bulk actions' })
      expect(within(bar).getByText('2 selected')).toBeInTheDocument()

      await user.click(day(SELECTED_TODAY))
      expect(within(bar).getByText('2 selected')).toBeInTheDocument()
      expect(screen.getByRole('button', { name: /Standup/, pressed: true })).toBeInTheDocument()
    })
  })

  // ——— phone controls (#564) ———

  const controlsButton = () => screen.getByRole('button', { name: /^Search and filters/ })
  const searchBox = () => screen.queryByRole('textbox', { name: 'Search tasks' })

  const PHONE_VIEWS: ViewName[] = ['calendar', 'week', 'agenda', 'kanban']

  test.each(PHONE_VIEWS)('%s view hides the controls until the button opens them', async (view) => {
    sessionStorage.removeItem('ma-board-view')
    stubMobile()
    const user = userEvent.setup()
    render(<Harness initialView={view} />)

    expect(searchBox()).not.toBeInTheDocument()
    expect(screen.queryByRole('combobox', { name: 'Filter by label' })).not.toBeInTheDocument()
    expect(screen.queryByRole('combobox', { name: 'Filter by status' })).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Show pinned only' })).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Select' })).not.toBeInTheDocument()
    expect(controlsButton()).toHaveAttribute('aria-expanded', 'false')

    await user.click(controlsButton())

    expect(controlsButton()).toHaveAttribute('aria-expanded', 'true')
    expect(searchBox()).toBeInTheDocument()
    // The button opens the bar without focusing search (#573).
    expect(searchBox()).not.toHaveFocus()
    expect(screen.getByRole('combobox', { name: 'Filter by label' })).toBeInTheDocument()
    expect(screen.getByRole('combobox', { name: 'Filter by status' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Show pinned only' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Select' })).toBeInTheDocument()

    await user.click(controlsButton())
    expect(searchBox()).not.toBeInTheDocument()
    sessionStorage.removeItem('ma-board-view')
  })

  test('the controls button is marked while a filter is active, even with the controls shut', async () => {
    stubMobile()
    const user = userEvent.setup()
    renderBoard()
    const marker = () => within(controlsButton()).queryByTestId('filter-marker')
    expect(controlsButton()).toHaveAccessibleName('Search and filters')
    expect(marker()).not.toBeInTheDocument()

    await user.click(controlsButton())
    await user.click(screen.getByRole('button', { name: 'Show pinned only' }))
    expect(controlsButton()).toHaveAccessibleName('Search and filters, filters active')
    expect(marker()).toBeInTheDocument()

    // Shutting the controls keeps the filter, which is exactly when the marker matters.
    await user.click(controlsButton())
    expect(controlsButton()).toHaveAccessibleName('Search and filters, filters active')
    expect(marker()).toBeInTheDocument()

    await user.click(controlsButton())
    await user.click(screen.getByRole('button', { name: 'Clear' }))
    expect(controlsButton()).toHaveAccessibleName('Search and filters')
    expect(marker()).not.toBeInTheDocument()
  })

  test('/ opens the controls and focuses the search box', async () => {
    stubMobile()
    const user = userEvent.setup()
    renderBoard()
    expect(searchBox()).not.toBeInTheDocument()

    await user.keyboard('/')

    expect(searchBox()).toHaveFocus()
    expect(searchBox()).toHaveValue('')
  })

  test('the palette’s search action opens the controls and focuses the search box', async () => {
    stubMobile()
    const user = userEvent.setup()
    renderBoard()

    await user.keyboard('{Control>}k{/Control}')
    await user.click(screen.getByRole('option', { name: 'Search tasks' }))

    expect(searchBox()).toHaveFocus()
  })

  test('selection started from the controls works, and its action bar still ends it', async () => {
    stubMobile()
    const user = userEvent.setup()
    renderBoard()

    await user.click(controlsButton())
    await user.click(screen.getByRole('button', { name: 'Select' }))
    await user.click(screen.getByText('Finish Q3 deck'))

    const bar = screen.getByRole('toolbar', { name: 'Bulk actions' })
    expect(within(bar).getByText('1 selected')).toBeInTheDocument()
    expect(screen.queryByText('Edit task')).not.toBeInTheDocument()

    // Shutting the controls is not leaving selection: the bar, not the panel, owns the mode.
    await user.click(controlsButton())
    expect(within(bar).getByText('1 selected')).toBeInTheDocument()

    await user.click(within(bar).getByRole('button', { name: 'Done' }))
    expect(screen.queryByRole('toolbar', { name: 'Bulk actions' })).not.toBeInTheDocument()
  })

  test('a filter set through the controls still narrows the board once they shut', async () => {
    stubMobile()
    const user = userEvent.setup()
    renderBoard()

    await user.click(controlsButton())
    await user.type(screen.getByRole('textbox', { name: 'Search tasks' }), 'Passport')
    await user.click(controlsButton())

    expect(screen.queryByText('Finish Q3 deck')).not.toBeInTheDocument()
    await user.click(screen.getByRole('tab', { name: 'Inbox, 1 task' }))
    expect(screen.getByText('Renew passport')).toBeInTheDocument()
  })
})

test('the desktop layout shows the controls with no button in front of them', () => {
  renderBoard()
  expect(screen.queryByRole('button', { name: /^Search and filters/ })).not.toBeInTheDocument()
  expect(screen.getByRole('textbox', { name: 'Search tasks' })).toBeInTheDocument()
  expect(screen.getByRole('button', { name: 'Select' })).toBeInTheDocument()
})

test('mounts on the view stored in sessionStorage', () => {
  sessionStorage.setItem('ma-board-view', 'kanban')
  render(<Harness initialView="week" />)
  // Kanban shows the status columns; calendar/week show the Inbox instead.
  expect(screen.getByText('To Do', { selector: 'span' })).toBeInTheDocument()
})

test('uses the configured default view when this tab has no stored choice', () => {
  sessionStorage.removeItem('ma-board-view')
  render(<Harness initialView="agenda" />)
  expect(screen.getByText('Unscheduled · Inbox')).toBeInTheDocument()
})

test('switching views remembers the choice per tab', async () => {
  const user = userEvent.setup()
  renderBoard()
  await user.click(screen.getByRole('button', { name: 'Week' }))
  expect(sessionStorage.getItem('ma-board-view')).toBe('week')
})

test('opens on the month of the configured today, not the browser clock', () => {
  sessionStorage.removeItem('ma-board-view')
  // `shouldAdvanceTime` so dnd-kit's and Board's own timers still fire normally under fake time.
  vi.useFakeTimers({ shouldAdvanceTime: true })
  vi.setSystemTime(new Date('2026-07-28T12:00:00Z'))
  try {
    render(
      <TodayContext.Provider value="2026-03-15">
        <Harness />
      </TodayContext.Provider>,
    )
    // The browser clock says July; the user's timezone-resolved today is in March. Asserting the
    // absence of July is the half that actually proves `new Date()` is no longer the source.
    expect(screen.getByText('March 2026')).toBeInTheDocument()
    expect(screen.queryByText('July 2026')).not.toBeInTheDocument()
  } finally {
    vi.useRealTimers()
  }
})

test('renders a Monday-start month grid when configured', () => {
  sessionStorage.removeItem('ma-board-view')
  render(<Harness weekStart={1} />)
  const headers = screen.getAllByText(/^(Sun|Mon|Tue|Wed|Thu|Fri|Sat)$/)
  expect(headers).toHaveLength(7)
  expect(headers[0]).toHaveTextContent('Mon')
  expect(headers[6]).toHaveTextContent('Sun')
})

test('week view highlights the cell for the configured today, not the browser clock', async () => {
  sessionStorage.removeItem('ma-board-view')
  // `shouldAdvanceTime` so dnd-kit's and Board's own timers still fire normally under fake time.
  vi.useFakeTimers({ shouldAdvanceTime: true })
  vi.setSystemTime(new Date('2026-07-28T12:00:00Z'))
  try {
    const user = userEvent.setup()
    render(
      <TodayContext.Provider value="2026-03-15">
        <Harness />
      </TodayContext.Provider>,
    )
    await user.click(screen.getByRole('button', { name: 'Week' }))

    // 2026-03-15 is a Sunday, so it is the first cell of its own week — the browser clock's
    // today (Jul 28, a different week entirely) never appears on screen at all, so the only way
    // this assertion can pass is if the pinned context date drove the highlight.
    const pinnedCell = screen.getByText('15')
    expect(pinnedCell).toHaveStyle({ backgroundColor: 'rgba(255,250,240,.85)' })

    // None of the other six day-number cells in the week carry that highlight.
    for (const dayNum of ['16', '17', '18', '19', '20', '21']) {
      expect(screen.getByText(dayNum)).not.toHaveStyle({ backgroundColor: 'rgba(255,250,240,.85)' })
    }
  } finally {
    vi.useRealTimers()
  }
})

test('the board exposes the landmarks a screen reader navigates by', () => {
  // A tag-level check for <search>, not getByRole('search'): aria-query 5.3.0 has no <search>
  // mapping, so jsdom cannot resolve the implicit landmark role (see SearchFilterBar.test.tsx for
  // the full rationale — same component, same constraint).
  const { container } = renderBoard()
  expect(screen.getByRole('banner')).toBeInTheDocument()
  expect(container.querySelector('search')).not.toBeNull()
  expect(screen.getByRole('main')).toBeInTheDocument()
  expect(screen.getByRole('complementary', { name: 'Inbox' })).toBeInTheDocument()
})

describe('Archived Tasks are absent from every ordinary Board view', () => {
  // Scheduled today so the card falls inside every view's window — calendar month, week, agenda,
  // and the Completed kanban column — which is what makes the positive control below meaningful.
  const completedToday = (archivedAt: string | null): Task[] => [
    ...makeMockTasks(),
    asTask({
      ...makeMockTasks()[0],
      id: 'archive-probe',
      title: 'Archived chore',
      day: ymd(new Date()),
      status: 'completed',
      completedAt: '2026-09-03T15:00:00.000Z',
      reopenStatus: 'todo',
      archivedAt,
      recurFreq: 'none',
      recurUntil: null,
      recurParentId: null,
      occurrenceDate: null,
    }),
  ]
  const views: ViewName[] = ['calendar', 'week', 'agenda', 'kanban']

  test.each(views)('%s view shows a Completed Task but hides it once Archived', (view) => {
    // Positive control first: without it, a view that never rendered Completed cards at all
    // would make the absence assertion pass for the wrong reason.
    const { unmount } = render(<Harness initialView={view} seed={completedToday(null)} />)
    expect(screen.getByText('Archived chore')).toBeInTheDocument()
    unmount()

    render(<Harness initialView={view} seed={completedToday('2026-09-04T08:00:00.000Z')} />)
    expect(screen.queryByText('Archived chore')).not.toBeInTheDocument()
  })

  test('search never surfaces an Archived Task', async () => {
    const user = userEvent.setup()
    render(<Harness seed={completedToday('2026-09-04T08:00:00.000Z')} />)
    await user.type(screen.getByPlaceholderText('Search tasks…'), 'Archived chore')
    expect(screen.queryByText('Archived chore')).not.toBeInTheDocument()
  })
})

// #804: an Occurrence's card carries a repeat badge whose icon is decorative and whose hidden
// text says "Repeats"; a standalone Task's card says nothing of the kind.
describe('the repeat badge marks Occurrences of a Recurring Series', () => {
  const today = ymd(new Date())
  const base = makeMockTasks()[0]
  const seed: Task[] = [
    asTask({
      ...base,
      id: 'occurrence-probe',
      title: 'Water the plants',
      day: today,
      status: 'todo',
      completedAt: null,
      archivedAt: null,
      ...asOccurrence('series-probe', today),
    }),
    asTask({
      ...base,
      id: 'standalone-probe',
      title: 'Return the library book',
      day: today,
      status: 'todo',
      completedAt: null,
      archivedAt: null,
      ...NO_RECUR,
    }),
  ]
  // The card itself, in every View: the title's parent is the card, whether or not a View wraps
  // it in a draggable button.
  const card = (title: string) => screen.getByText(title).parentElement as HTMLElement

  test.each(['calendar', 'week', 'agenda', 'kanban'] satisfies ViewName[])(
    "%s view badges an Occurrence's card as repeating, and no other card",
    (view) => {
      render(<Harness initialView={view} seed={seed} />)
      const occurrence = within(card('Water the plants'))
      // Visible, not merely present: a hidden style of `display: none` would take the text out of
      // the accessibility tree too, which jsdom's queries do not notice.
      expect(occurrence.getByText('Repeats')).toBeVisible()
      // The tooltip names the icon for pointer users.
      expect(occurrence.getByTitle('Repeats')).toBeInTheDocument()
      expect(within(card('Return the library book')).queryByText('Repeats')).toBeNull()
      expect(within(card('Return the library book')).queryByTitle('Repeats')).toBeNull()
    },
  )

  // Agenda's cards are not buttons, so their text is read as content; the others' is the
  // button's description.
  test.each(['calendar', 'week', 'kanban'] satisfies ViewName[])(
    '%s view describes the draggable Occurrence as repeating',
    (view) => {
      render(<Harness initialView={view} seed={seed} />)
      expect(cardFor('Water the plants')).toHaveAccessibleDescription(/Repeats/)
      expect(cardFor('Return the library book')).not.toHaveAccessibleDescription(/Repeats/)
    },
  )
})

describe('keyboard shortcuts and the command palette (#269)', () => {
  const palette = () => screen.queryByRole('dialog', { name: 'Command palette' })
  const editorTitle = () => screen.queryByPlaceholderText('Task title…')

  test('Ctrl+K opens the command palette', async () => {
    const user = userEvent.setup()
    renderBoard()
    expect(palette()).not.toBeInTheDocument()
    await user.keyboard('{Control>}k{/Control}')
    expect(palette()).toBeInTheDocument()
  })

  test('n opens a new task, but not while typing in the search field', async () => {
    const user = userEvent.setup()
    renderBoard()
    await user.click(screen.getByPlaceholderText('Search tasks…'))
    await user.keyboard('n')
    expect(editorTitle()).not.toBeInTheDocument()
    expect(screen.getByPlaceholderText('Search tasks…')).toHaveValue('n')

    await user.click(document.body)
    await user.keyboard('n')
    expect(editorTitle()).toBeInTheDocument()
  })

  test('with shortcuts turned off, letters do nothing but Ctrl+K still opens the palette', async () => {
    const user = userEvent.setup()
    render(<Harness keyboardShortcuts={false} />)
    await user.keyboard('n?')
    expect(editorTitle()).not.toBeInTheDocument()
    expect(screen.queryByRole('dialog', { name: 'Keyboard shortcuts' })).not.toBeInTheDocument()
    await user.keyboard('{Control>}k{/Control}')
    expect(palette()).toBeInTheDocument()
  })

  test('number keys switch views', async () => {
    const user = userEvent.setup()
    sessionStorage.removeItem('ma-board-view')
    renderBoard()
    await user.keyboard('2')
    expect(sessionStorage.getItem('ma-board-view')).toBe('week')
    await user.keyboard('4')
    expect(screen.getByText('To Do', { selector: 'span' })).toBeInTheDocument()
    sessionStorage.removeItem('ma-board-view')
  })

  test('/ focuses the search field without typing a slash into it', async () => {
    const user = userEvent.setup()
    renderBoard()
    await user.keyboard('/')
    const search = screen.getByPlaceholderText('Search tasks…')
    expect(search).toHaveFocus()
    expect(search).toHaveValue('')
  })

  test('? opens the keyboard shortcuts overlay', async () => {
    const user = userEvent.setup()
    renderBoard()
    await user.keyboard('?')
    const help = screen.getByRole('dialog', { name: 'Keyboard shortcuts' })
    // The number keys' Views, named as the View switcher names them (#800).
    expect(within(help).getByText('Calendar, Week, Agenda, Kanban view')).toBeInTheDocument()
  })

  test('quick-add from the palette creates the task immediately and says where it went', async () => {
    const user = userEvent.setup()
    renderBoard()
    await user.keyboard('{Control>}k{/Control}')
    await user.keyboard('Water the ferns tomorrow{Enter}')
    expect(palette()).not.toBeInTheDocument()
    expect(screen.getByText('Water the ferns')).toBeInTheDocument()
    expect(screen.getByText(/^Added “Water the ferns” to /)).toBeInTheDocument()
  })

  test('no shortcut fires while the task editor is open, not even Ctrl+K', async () => {
    const user = userEvent.setup()
    renderBoard()
    await user.keyboard('n')
    expect(editorTitle()).toBeInTheDocument()
    await user.keyboard('{Control>}k{/Control}')
    expect(palette()).not.toBeInTheDocument()
  })

  test('the palette offers each Theme under its full name, found by either half (#800)', async () => {
    const user = userEvent.setup()
    renderBoard()
    await user.keyboard('{Control>}k{/Control}')
    expect(screen.getByRole('option', { name: 'Theme: Cork' })).toBeInTheDocument()
    await user.keyboard('Brutalist')
    expect(screen.getByRole('option', { name: 'Theme: Neon-Brutalist' })).toBeInTheDocument()
    await user.clear(within(palette()!).getByRole('combobox'))
    await user.keyboard('Glass')
    expect(screen.getByRole('option', { name: 'Theme: Aurora-Glass' })).toBeInTheDocument()
  })

  test('the palette and the View switcher call the kanban View "Kanban" (#800)', async () => {
    const user = userEvent.setup()
    renderBoard()
    expect(screen.getByRole('button', { name: 'Kanban' })).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Board' })).not.toBeInTheDocument()

    // Before typing, while the palette lists every command.
    await user.keyboard('{Control>}k{/Control}')
    expect(screen.getByRole('option', { name: 'Calendar view' })).toBeInTheDocument()
    expect(screen.queryByRole('option', { name: 'Board view' })).not.toBeInTheDocument()
    await user.keyboard('Kanban')
    await user.click(screen.getByRole('option', { name: 'Kanban view' }))
    expect(screen.getByText('In Progress', { selector: 'span' })).toBeInTheDocument()
  })

  test('a read-only board offers neither New task nor quick-add in the palette', async () => {
    const user = userEvent.setup()
    renderOffline()
    await user.keyboard('{Control>}k{/Control}')
    expect(screen.queryByRole('option', { name: 'New task' })).not.toBeInTheDocument()
    await user.keyboard('groceries')
    expect(screen.queryByRole('option', { name: /^Add task/ })).not.toBeInTheDocument()
  })
})

// ——— bulk multi-select (#270) ———

describe('selection mode', () => {
  const toolbar = () => screen.getByRole('toolbar', { name: 'Bulk actions' })

  test('the action bar sits in a named landmark, so a screen reader can jump to it', async () => {
    const user = userEvent.setup()
    renderBoard()

    await user.click(screen.getByRole('button', { name: 'Select' }))

    expect(screen.getByRole('region', { name: 'Selected tasks' })).toContainElement(toolbar())
  })

  test('Ctrl-click selects a card instead of opening it, and enters selection mode', async () => {
    const user = userEvent.setup()
    renderBoard()

    await user.keyboard('{Control>}')
    await user.click(screen.getByText('Finish Q3 deck'))
    await user.keyboard('{/Control}')

    expect(screen.queryByText('Edit task')).not.toBeInTheDocument()
    expect(cardFor('Finish Q3 deck')).toHaveAttribute('aria-pressed', 'true')
    expect(within(toolbar()).getByText('1 selected')).toBeInTheDocument()
  })

  test('the Select toggle makes plain clicks and Enter toggle selection, and disables drag', async () => {
    const user = userEvent.setup()
    renderBoard()

    await user.click(screen.getByRole('button', { name: 'Select' }))
    expect(within(toolbar()).getByText('0 selected')).toBeInTheDocument()
    expect(within(toolbar()).getByRole('button', { name: 'Delete' })).toBeDisabled()
    // Drag is off while selecting, but the card is an available toggle, so it must not be
    // announced as a disabled button (dnd-kit's own aria-disabled is overridden here).
    expect(cardFor('Call plumber')).not.toHaveAttribute('aria-disabled', 'true')
    expect(cardFor('Call plumber')).toHaveAttribute('aria-pressed', 'false')

    await user.click(screen.getByText('Call plumber'))
    cardFor('Pay rent').focus()
    await user.keyboard('{Enter}')
    expect(screen.queryByText('Edit task')).not.toBeInTheDocument()
    expect(within(toolbar()).getByText('2 selected')).toBeInTheDocument()

    // Toggling again deselects.
    await user.click(screen.getByText('Call plumber'))
    expect(within(toolbar()).getByText('1 selected')).toBeInTheDocument()
  })

  test('Move sends the selection to the Inbox and says so', async () => {
    const user = userEvent.setup()
    renderBoard()
    const inbox = screen.getByRole('complementary')
    expect(within(inbox).queryByText('Call plumber')).not.toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Select' }))
    await user.click(screen.getByText('Call plumber'))
    await user.click(screen.getByText('Pay rent'))
    await user.click(within(toolbar()).getByRole('button', { name: 'To Inbox' }))

    expect(within(inbox).getByText('Call plumber')).toBeInTheDocument()
    expect(within(inbox).getByText('Pay rent')).toBeInTheDocument()
    expect(await screen.findByText('Moved 2 tasks to Inbox')).toBeInTheDocument()
    // The selection survives an update, so actions can be chained.
    expect(within(toolbar()).getByText('2 selected')).toBeInTheDocument()
  })

  test('status applies to every selected card and counts only the cards it changed', async () => {
    const user = userEvent.setup()
    renderBoard()
    await user.click(screen.getByRole('button', { name: 'Select' }))
    await user.click(screen.getByText('Call plumber'))
    await user.click(screen.getByText('Pay rent'))

    // "Pay rent" is already Completed in the seed board.
    await user.selectOptions(within(toolbar()).getByLabelText('Set status'), 'completed')
    expect(await screen.findByText('Set 1 task to Completed')).toBeInTheDocument()
    for (const title of ['Call plumber', 'Pay rent']) {
      expect(within(cardFor(title)).getByRole('button', { name: 'Reopen' })).toBeInTheDocument()
    }
  })

  test('delete asks for confirmation, removes the selection, and leaves selection mode', async () => {
    const user = userEvent.setup()
    renderBoard()
    await user.click(screen.getByRole('button', { name: 'Select' }))
    await user.click(screen.getByText('Call plumber'))
    await user.click(screen.getByText('Pay rent'))

    await user.click(within(toolbar()).getByRole('button', { name: 'Delete' }))
    expect(within(toolbar()).getByText('Delete 2 tasks?')).toBeInTheDocument()
    await user.click(within(toolbar()).getByRole('button', { name: 'Cancel' }))
    expect(screen.getByText('Call plumber')).toBeInTheDocument()

    await user.click(within(toolbar()).getByRole('button', { name: 'Delete' }))
    await user.click(within(toolbar()).getByRole('button', { name: 'Confirm delete' }))
    expect(screen.queryByText('Call plumber')).not.toBeInTheDocument()
    expect(screen.queryByText('Pay rent')).not.toBeInTheDocument()
    expect(await screen.findByText('Deleted 2 tasks')).toBeInTheDocument()
    expect(screen.queryByRole('toolbar', { name: 'Bulk actions' })).not.toBeInTheDocument()
  })

  test('Escape while confirming a delete cancels the confirmation, not the selection', async () => {
    const user = userEvent.setup()
    renderBoard()
    await user.click(screen.getByRole('button', { name: 'Select' }))
    await user.click(screen.getByText('Call plumber'))
    await user.click(within(toolbar()).getByRole('button', { name: 'Delete' }))
    await user.keyboard('{Escape}')
    expect(within(toolbar()).queryByText('Delete 1 task?')).not.toBeInTheDocument()
    expect(within(toolbar()).getByText('1 selected')).toBeInTheDocument()
  })

  test('a refused bulk write announces nothing and keeps the selection', async () => {
    const user = userEvent.setup()
    render(<Harness bulkFails />)
    await user.click(screen.getByRole('button', { name: 'Select' }))
    await user.click(screen.getByText('Call plumber'))

    await user.click(within(toolbar()).getByRole('button', { name: 'To Inbox' }))
    await user.click(within(toolbar()).getByRole('button', { name: 'Delete' }))
    await user.click(within(toolbar()).getByRole('button', { name: 'Confirm delete' }))

    expect(screen.queryByText(/^Moved|^Deleted/)).not.toBeInTheDocument()
    expect(within(toolbar()).getByText('1 selected')).toBeInTheDocument()
  })

  test('Escape in the search field is left to the field', async () => {
    const user = userEvent.setup()
    renderBoard()
    await user.click(screen.getByRole('button', { name: 'Select' }))
    await user.click(screen.getByLabelText('Search tasks'))
    await user.keyboard('{Escape}')
    expect(screen.getByRole('toolbar', { name: 'Bulk actions' })).toBeInTheDocument()
  })

  test('Escape and Done leave selection mode and clear the selection', async () => {
    const user = userEvent.setup()
    renderBoard()
    await user.click(screen.getByRole('button', { name: 'Select' }))
    await user.click(screen.getByText('Call plumber'))
    await user.keyboard('{Escape}')
    expect(screen.queryByRole('toolbar', { name: 'Bulk actions' })).not.toBeInTheDocument()
    expect(cardFor('Call plumber')).not.toHaveAttribute('aria-pressed')

    await user.click(screen.getByRole('button', { name: 'Select' }))
    expect(within(toolbar()).getByText('0 selected')).toBeInTheDocument()
    await user.click(within(toolbar()).getByRole('button', { name: 'Done' }))
    // A plain click opens the editor again.
    await user.click(screen.getByText('Call plumber'))
    expect(screen.getByText('Edit task')).toBeInTheDocument()
  })

  test('a card hidden by search is dropped from the selection', async () => {
    const user = userEvent.setup()
    renderBoard()
    await user.click(screen.getByRole('button', { name: 'Select' }))
    await user.click(screen.getByText('Call plumber'))
    await user.click(screen.getByText('Pay rent'))
    await user.type(screen.getByLabelText('Search tasks'), 'plumber')
    expect(within(toolbar()).getByText('1 selected')).toBeInTheDocument()
  })

  test('a read-only board offers no selection at all', async () => {
    const user = userEvent.setup()
    renderOffline()
    expect(screen.queryByRole('button', { name: 'Select' })).not.toBeInTheDocument()
    await user.keyboard('{Control>}')
    await user.click(screen.getByText('Renew passport'))
    await user.keyboard('{/Control}')
    expect(screen.queryByRole('toolbar', { name: 'Bulk actions' })).not.toBeInTheDocument()
  })
})

// ——— undo (#271) ———

// #804: an icon joins each of these beside its text; the names people and assistive technology
// use stay exactly as they were.
describe('icons beside unchanged names', () => {
  const icon = (el: HTMLElement) => el.querySelector('svg[aria-hidden="true"]')

  test('the Inbox header carries the inbox icon', () => {
    renderBoard()
    const header = within(screen.getByRole('complementary', { name: 'Inbox' })).getByText('Inbox')
    expect(icon(header)).not.toBeNull()
  })

  test('the toast’s Undo carries the undo icon and keeps its name', async () => {
    const user = userEvent.setup()
    renderBoard()
    await user.click(within(cardFor('Renew passport')).getByRole('button', { name: 'Complete' }))
    const undo = screen.getByRole('button', { name: 'Undo' })
    expect(undo).toHaveTextContent(/^Undo$/)
    expect(icon(undo)).not.toBeNull()
  })

  test('the bulk Move carries the move icon and keeps its name', async () => {
    const user = userEvent.setup()
    renderBoard()
    await user.click(screen.getByRole('button', { name: 'Select' }))
    await user.click(screen.getByText('Call plumber'))
    const bar = screen.getByRole('toolbar', { name: 'Bulk actions' })
    const move = within(bar).getByRole('button', { name: 'Move' })
    expect(move).toHaveTextContent(/^Move$/)
    expect(icon(move)).not.toBeNull()
  })
})

describe('undo', () => {
  const undoButton = () => screen.getByRole('button', { name: 'Undo' })

  test('completing a card offers Undo, and Undo reopens it and explains last-write-wins', async () => {
    const user = userEvent.setup()
    renderBoard()
    await user.click(within(cardFor('Call plumber')).getByRole('button', { name: 'Complete' }))

    expect(screen.getByText('Completed “Call plumber”')).toBeInTheDocument()
    await user.click(undoButton())

    expect(
      within(cardFor('Call plumber')).getByRole('button', { name: 'Complete' }),
    ).toBeInTheDocument()
    expect(await screen.findByText(UNDONE_NOTICE)).toBeInTheDocument()
  })

  test('a bulk delete can be undone from its toast', async () => {
    const user = userEvent.setup()
    renderBoard()
    await user.click(screen.getByRole('button', { name: 'Select' }))
    await user.click(screen.getByText('Call plumber'))
    await user.click(screen.getByText('Pay rent'))
    await user.click(screen.getByRole('button', { name: 'Delete' }))
    await user.click(screen.getByRole('button', { name: 'Confirm delete' }))

    expect(await screen.findByText('Deleted 2 tasks')).toBeInTheDocument()
    await user.click(undoButton())
    expect(screen.getByText('Call plumber')).toBeInTheDocument()
    expect(screen.getByText('Pay rent')).toBeInTheDocument()
  })

  test('dismissing the toast forgets the action', async () => {
    const user = userEvent.setup()
    renderBoard()
    await user.click(within(cardFor('Call plumber')).getByRole('button', { name: 'Complete' }))
    await user.click(screen.getByRole('button', { name: 'Dismiss' }))
    expect(screen.queryByRole('button', { name: 'Undo' })).not.toBeInTheDocument()
  })
})

// ——— compare-and-swap conflicts (#433) ———

const STALE: SaveConflict = {
  reason: 'stale-revision',
  message: 'Someone else changed this first. Review their version before saving yours.',
  latestRevision: 9,
}

async function editAndSave(user: ReturnType<typeof userEvent.setup>) {
  await user.click(screen.getByText('Finish Q3 deck'))
  const title = screen.getByDisplayValue('Finish Q3 deck')
  await user.clear(title)
  await user.type(title, 'My version')
  await user.click(screen.getByRole('button', { name: 'Save' }))
}

test('an editor save is conditioned on the revision the editor opened on', async () => {
  const user = userEvent.setup()
  const conflicts = { queue: [], revisions: [] as (number | undefined)[] }
  render(<Harness conflicts={conflicts} />)
  await editAndSave(user)
  expect(conflicts.revisions).toEqual([5])
})

test('a stale save shows the conflict; Keep theirs dismisses it', async () => {
  const user = userEvent.setup()
  render(<Harness conflicts={{ queue: [STALE], revisions: [] }} />)
  await editAndSave(user)
  expect(await screen.findByRole('alertdialog')).toHaveTextContent('Someone else changed this')
  await user.click(screen.getByRole('button', { name: 'Keep theirs' }))
  expect(screen.queryByRole('alertdialog')).toBeNull()
})

test('Overwrite retries against the reported revision, and can conflict again', async () => {
  const user = userEvent.setup()
  const conflicts = {
    queue: [STALE, { ...STALE, latestRevision: 10 }],
    revisions: [] as (number | undefined)[],
  }
  render(<Harness conflicts={conflicts} />)
  await editAndSave(user)
  await user.click(await screen.findByRole('button', { name: 'Overwrite with mine' }))
  // Conflicted again: still showing, now against the newer revision.
  await user.click(await screen.findByRole('button', { name: 'Overwrite with mine' }))
  await waitFor(() => expect(screen.queryByRole('alertdialog')).toBeNull())
  expect(conflicts.revisions).toEqual([5, 9, 10])
})

test('a deleted Task offers no overwrite, because saving would resurrect it', async () => {
  const user = userEvent.setup()
  render(
    <Harness
      conflicts={{
        queue: [{ reason: 'task-deleted', message: 'Someone else deleted this task.' }],
        revisions: [],
      }}
    />,
  )
  await editAndSave(user)
  expect(await screen.findByRole('alertdialog')).toHaveTextContent('deleted')
  expect(screen.queryByRole('button', { name: 'Overwrite with mine' })).toBeNull()
  await user.click(screen.getByRole('button', { name: 'OK' }))
  expect(screen.queryByRole('alertdialog')).toBeNull()
})
