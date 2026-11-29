import { act, fireEvent, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import { serializeExport, type LegacyTask } from '../data/exportImport'
import { asTask, NO_RECUR, type Task, type TaskDraft } from '../types/task'
import { fakeBoardDirectory, fakeBoardSession, fakeBoardSummary } from '../board/fakeBoardDirectory'
import { fakeLabel, fakeLabelDirectory } from '../labels/fakeLabelDirectory'
import type { Database } from '../types/database.types'
import type { BoardRole } from '../board/role'
import type { Label } from '../types/label'

const h = vi.hoisted(() => {
  const inserted: unknown[][] = []
  /** What the head+exact count read answers. `{}` is the no-count-header case. */
  const attachmentCount: { count?: number | null; error?: { message: string } | null } = {}
  const roles: BoardRole[] = ['owner']
  return {
    inserted,
    role: roles[0],
    destinationLabels: [] as Label[],
    selectTasks: vi.fn((_column: string, _boardId: string) =>
      Promise.resolve({ data: [] as unknown[], error: null }),
    ),
    selectLabels: vi.fn(() => Promise.resolve({ data: [] as unknown[], error: null })),
    /** `record_board_export` (#442): every export writes an Owner-visible activity record first. */
    recordExport: vi.fn((_name: string, _args: unknown) =>
      Promise.resolve({ data: null, error: null as { message: string } | null }),
    ),
    attachmentCount,
    /** Observed so a negative assertion can wait for the read instead of racing it. */
    attachmentCountRead: vi.fn(),
    /** Switched mid-test to prove a count never outlives the Board it was read for. */
    selectedBoardId: 'b1',
    /** Set to hold a read open, so the window before a count arrives can be observed. */
    heldCount: null as Promise<unknown> | null,
    insert: vi.fn((rows: unknown[]): Promise<{ error: { message: string } | null }> => {
      inserted.push(rows)
      return Promise.resolve({ error: null })
    }),
  }
})

vi.mock('../lib/supabase', () => ({
  supabase: {
    rpc: h.recordExport,
    from: vi.fn((table: string) =>
      table === 'tasks'
        ? {
            select: vi.fn(() => ({
              eq: (column: string, boardId: string) => ({
                order: () => ({
                  // The Board read ends in `.retry()` (#699), which is where it fires.
                  range: (from: number, to: number) => ({
                    retry: async () => {
                      const result = await h.selectTasks(column, boardId)
                      return {
                        ...result,
                        count: result.data.length,
                        status: 200,
                        data: result.data.slice(from, Math.min(to + 1, from + 1000)),
                      }
                    },
                  }),
                }),
              }),
            })),
            insert: h.insert,
          }
        : table === 'task_attachments'
          ? {
              select: vi.fn(() => ({
                eq: () => {
                  h.attachmentCountRead()
                  return h.heldCount ?? Promise.resolve(h.attachmentCount)
                },
              })),
            }
          : { select: vi.fn(() => ({ eq: h.selectLabels })) },
    ),
  },
}))

vi.mock('../board/BoardDirectoryProvider', () => ({
  useBoardDirectoryContext: () => fakeBoardDirectory({ selectedBoardId: h.selectedBoardId }),
  useBoardSession: () => fakeBoardSession(fakeBoardSummary({ role: h.role })),
}))
vi.mock('../labels/LabelDirectoryProvider', () => ({
  useLabelDirectoryContext: () => fakeLabelDirectory({ labels: h.destinationLabels }),
}))
vi.mock('../auth/AuthProvider', () => ({
  useAuth: () => ({ user: { id: 'u1' } }),
}))

import { DataSection } from './DataSection'

function task(over: Partial<TaskDraft> = {}): Task {
  return asTask({
    id: 'id-1',
    title: 'T',
    description: '',
    labelId: null,
    assigneeId: null,
    color: 'yellow',
    checklist: [],
    status: 'todo',
    completedAt: null,
    reopenStatus: 'todo',
    archivedAt: null,
    day: '2026-07-10',
    order: 0,
    korder: 0,
    atTime: null,
    pinned: false,
    ...NO_RECUR,
    ...over,
  })
}

function legacyTask(over: Partial<LegacyTask> = {}): LegacyTask {
  const {
    labelId: _labelId,
    assigneeId: _assigneeId,
    occurrenceDate,
    excludedDates,
    completedAt: _completedAt,
    reopenStatus: _reopenStatus,
    archivedAt: _archivedAt,
    status,
    ...base
  } = task()
  return {
    ...base,
    status: status === 'completed' ? 'done' : status,
    done: status === 'completed',
    recurOriginDay: occurrenceDate,
    recurSkip: excludedDates,
    category: 'work',
    ...over,
  } satisfies LegacyTask
}

function legacyExport(tasks: LegacyTask[], templates: LegacyTask[] = []): string {
  return JSON.stringify({
    version: 1,
    exportedAt: '2026-07-10T00:00:00Z',
    settings: { theme: 'glass', defaultView: 'agenda', weekStart: 1, timezone: 'UTC' },
    tasks,
    templates,
  })
}

type TaskRow = Database['public']['Tables']['tasks']['Row']

function taskRow(over: Partial<TaskRow> = {}): TaskRow {
  return {
    id: 'r1',
    board_id: 'b1',
    title: 'Exported',
    description: '',
    label_id: 'l-work',
    assignee_account_id: null,
    color: 'yellow',
    checklist: [],
    status: 'todo',
    completed_at: null,
    reopen_status: 'todo',
    archived_at: null,
    day: null,
    at_time: null,
    pinned: false,
    order_index: 0,
    korder: 0,
    recur_freq: 'none',
    recur_interval: 1,
    recur_until: null,
    recur_parent_id: null,
    recur_skip: [],
    recur_origin_day: null,
    recur_weekdays: [],
    recur_count: null,
    author_id: null,
    last_editor_id: null,
    author_kind: 'author',
    revision: 1,
    created_at: '2026-08-16T00:00:00Z',
    updated_at: '2026-08-16T00:00:00Z',
    ...over,
  }
}

let exportedBlob: Blob | null = null

beforeEach(() => {
  h.inserted.length = 0
  h.role = 'owner'
  h.destinationLabels = [
    fakeLabel({ id: 'l-work', name: 'Work', position: 0 }),
    fakeLabel({ id: 'l-ideas', name: 'Ideas', dotColor: '#7c3aed', position: 1 }),
  ]
  h.selectTasks.mockReset().mockResolvedValue({ data: [], error: null })
  h.selectLabels.mockReset().mockResolvedValue({ data: [], error: null })
  h.attachmentCount = { count: 0, error: null }
  h.attachmentCountRead.mockClear()
  h.selectedBoardId = 'b1'
  h.heldCount = null
  h.insert.mockReset().mockImplementation((rows: unknown[]) => {
    h.inserted.push(rows)
    return Promise.resolve({ error: null })
  })
  exportedBlob = null
  vi.stubGlobal('URL', {
    ...URL,
    createObjectURL: vi.fn((blob: Blob) => {
      exportedBlob = blob
      return 'blob:test'
    }),
    revokeObjectURL: vi.fn(),
  })
})
afterEach(() => vi.unstubAllGlobals())

function importFile(json: string) {
  const input = screen.getByLabelText<HTMLInputElement>('Import file')
  const file = new File([json], 'export.json', { type: 'application/json' })
  fireEvent.change(input, { target: { files: [file] } })
}

test('v2 import requires an explicit same-name mapping and inserts templates before instances', async () => {
  render(<DataSection />)
  const sourceLabels = [{ id: 'source-work', name: 'Work', dotColor: '#2563eb', position: 0 }]
  const template = task({ id: 'tpl-1', labelId: 'source-work', recurFreq: 'daily' })
  const instance = task({
    id: 'inst-1',
    labelId: 'source-work',
    assigneeId: null,
    recurParentId: 'tpl-1',
    occurrenceDate: '2026-07-10',
  })
  importFile(serializeExport([instance], [template], sourceLabels, 'x'))

  await screen.findByText(/1 task.*1 repeating series/i)
  const mapping = screen.getByRole('combobox', { name: 'Destination for Work' })
  expect(mapping).toHaveValue('')
  expect(screen.getByRole('button', { name: 'Import' })).toBeDisabled()

  await userEvent.selectOptions(mapping, 'l-work')
  await userEvent.click(screen.getByRole('button', { name: 'Import' }))
  await waitFor(() => expect(h.inserted.length).toBe(2))

  const [templateBatch, taskBatch] = h.inserted as {
    recur_freq: string
    recur_parent_id: string | null
    id: string
    label_id: string | null
    label_assignment_explicit: boolean
  }[][]
  expect(templateBatch[0].recur_freq).toBe('daily')
  expect(taskBatch[0].recur_parent_id).toBe(templateBatch[0].id)
  expect(templateBatch[0].id).not.toBe('tpl-1')
  expect(templateBatch[0].label_id).toBe('l-work')
  expect(taskBatch[0].label_id).toBe('l-work')
})

test('v1 Categories use the same mapping UI and may map to Unlabeled without writing Category', async () => {
  render(<DataSection />)
  importFile(legacyExport([legacyTask({ category: 'ideas' })]))

  await screen.findByText(/1 task.*0 repeating series/i)
  const mapping = screen.getByRole('combobox', { name: 'Destination for Ideas' })
  expect(mapping).toHaveValue('')
  await userEvent.selectOptions(mapping, 'unlabeled')
  await userEvent.click(screen.getByRole('button', { name: 'Import' }))
  await waitFor(() => expect(h.inserted.length).toBe(1))

  const row = h.inserted[0][0] as Record<string, unknown>
  expect(row.label_id).toBeNull()
  // The compatibility columns left the payload entirely with the Category bridge that read them.
  expect(row).not.toHaveProperty('label_assignment_explicit')
  expect(row).not.toHaveProperty('category')
})

test('export downloads v4 with Board Labels, Completion fields and Rule parameters', async () => {
  h.selectTasks.mockResolvedValue({ data: [taskRow()], error: null })
  h.selectLabels.mockResolvedValue({
    data: [{ id: 'l-work', board_id: 'b1', name: 'Work', dot_color: '#2563eb', position: 0 }],
    error: null,
  })
  render(<DataSection />)

  await userEvent.click(screen.getByRole('button', { name: 'Export my data' }))
  await screen.findByText('Export downloaded.')
  if (!exportedBlob) throw new Error('export blob was not created')
  const exported = JSON.parse(await exportedBlob.text()) as {
    version: number
    labels: Array<Record<string, unknown>>
    tasks: Array<Record<string, unknown>>
    settings?: unknown
  }
  expect(exported.version).toBe(4)
  expect(exported.labels).toEqual([
    { id: 'l-work', name: 'Work', dotColor: '#2563eb', position: 0 },
  ])
  expect(exported.tasks[0].labelId).toBe('l-work')
  expect(exported.tasks[0]).toMatchObject({
    status: 'todo',
    completedAt: null,
    reopenStatus: 'todo',
    archivedAt: null,
    recurWeekdays: [],
    recurCount: null,
  })
  expect(exported.tasks[0]).not.toHaveProperty('done')
  expect(exported.tasks[0]).not.toHaveProperty('category')
  expect(exported).not.toHaveProperty('settings')
  expect(h.selectTasks).toHaveBeenCalledWith('board_id', 'b1')
  expect(h.selectLabels).toHaveBeenCalledWith('board_id', 'b1')
})

test.each([
  // Export is every role's since #442; import still needs transferContent (Editor+).
  ['owner', false, false],
  ['editor', false, false],
  ['viewer', false, true],
] as const)(
  '%s capabilities gate export and import independently',
  (role, exportDisabled, importDisabled) => {
    h.role = role
    render(<DataSection />)
    expect(screen.getByRole('button', { name: 'Export my data' })).toHaveProperty(
      'disabled',
      exportDisabled,
    )
    expect(screen.getByRole('button', { name: 'Import from file…' })).toHaveProperty(
      'disabled',
      importDisabled,
    )
  },
)

test('an invalid file surfaces the validator error and inserts nothing', async () => {
  render(<DataSection />)
  importFile('{"version": 99}')
  await screen.findByText(/Unsupported export version/)
  expect(h.inserted.length).toBe(0)
})

test('a batch failure keeps the prepared rows; retrying resumes without re-inserting', async () => {
  render(<DataSection />)
  const sourceLabels = [{ id: 'source-work', name: 'Work', dotColor: '#2563eb', position: 0 }]
  const template = task({ id: 'tpl-1', labelId: 'source-work', recurFreq: 'daily' })
  const instance = task({
    id: 'inst-1',
    labelId: 'source-work',
    assigneeId: null,
    recurParentId: 'tpl-1',
    occurrenceDate: '2026-07-10',
  })
  importFile(serializeExport([instance], [template], sourceLabels, 'x'))
  await screen.findByText(/1 task.*1 repeating series/i)
  await userEvent.selectOptions(
    screen.getByRole('combobox', { name: 'Destination for Work' }),
    'l-work',
  )

  h.insert.mockImplementationOnce((rows: unknown[]) => {
    h.inserted.push(rows)
    return Promise.resolve({ error: null })
  })
  h.insert.mockImplementationOnce(() => Promise.resolve({ error: { message: 'boom' } }))

  await userEvent.click(screen.getByRole('button', { name: 'Import' }))
  await screen.findByText(/Import failed partway/)
  expect(h.inserted.length).toBe(1)
  expect(screen.getByRole('combobox', { name: 'Destination for Work' })).toBeDisabled()
  const firstTemplateId = (h.inserted[0][0] as { id: string }).id

  await userEvent.click(screen.getByRole('button', { name: 'Resume import' }))
  await waitFor(() => expect(h.inserted.length).toBe(2))
  await screen.findByText(/Imported 1 task.*1 repeating series/i)
  expect((h.inserted[0][0] as { id: string }).id).toBe(firstTemplateId)
  expect((h.inserted[1][0] as { recur_parent_id: string }).recur_parent_id).toBe(firstTemplateId)
})

test('a rejected insert keeps resume state and clears busy', async () => {
  render(<DataSection />)
  importFile(serializeExport([task()], [], [], 'x'))
  await screen.findByText(/1 task.*0 repeating series/i)
  h.insert.mockImplementationOnce(() => Promise.reject(new Error('network exploded')))

  await userEvent.click(screen.getByRole('button', { name: 'Import' }))
  await screen.findByText(/Import failed partway/)
  expect(await screen.findByRole('button', { name: 'Resume import' })).toBeEnabled()
})

test('export clears busy and surfaces an error when the load throws', async () => {
  h.selectTasks.mockImplementationOnce(() => Promise.reject(new Error('network exploded')))
  render(<DataSection />)
  const exportButton = screen.getByRole('button', { name: 'Export my data' })
  await userEvent.click(exportButton)
  expect(await screen.findByText(/Could not load your data/)).toBeInTheDocument()
  expect(exportButton).toBeEnabled()
})

test('exports every Task on a Board larger than the API row cap', async () => {
  h.selectTasks.mockResolvedValue({
    data: Array.from({ length: 1250 }, (_, i) => ({
      ...taskRow(),
      id: `task-${i}`,
      label_id: null,
      assignee_account_id: null,
    })),
    error: null,
  })
  render(<DataSection />)
  await userEvent.click(screen.getByRole('button', { name: 'Export my data' }))
  await waitFor(() => expect(exportedBlob).not.toBeNull())
  const exported = JSON.parse(await exportedBlob!.text()) as { tasks: Task[] }
  expect(exported.tasks).toHaveLength(1250)
  expect(new Set(exported.tasks.map((task) => task.id)).size).toBe(1250)
})

test('a later export page failure never downloads a partial Board', async () => {
  h.selectTasks
    .mockResolvedValueOnce({
      data: Array.from({ length: 1250 }, (_, i) => ({
        ...taskRow(),
        id: `task-${i}`,
        label_id: null,
        assignee_account_id: null,
      })),
      error: null,
    })
    .mockRejectedValueOnce(new Error('later page failed'))
  render(<DataSection />)
  const button = screen.getByRole('button', { name: 'Export my data' })
  await userEvent.click(button)
  await waitFor(() => expect(button).toBeEnabled())
  expect(exportedBlob).toBeNull()
  expect(screen.getByText('Could not load your data. Please try again.')).toBeInTheDocument()
})

/**
 * The export dialog names what it will leave behind (#398).
 *
 * The static sentence is unconditional because it is unconditionally true; the count is the part
 * that makes it land, and it has to be on screen before the click rather than in a notice after the
 * file has already downloaded.
 */
test('the export copy always says attachments are excluded, and names the count when there is one', async () => {
  h.attachmentCount = { count: 3, error: null }
  render(<DataSection />)
  expect(screen.getByText(/attachments are not included/i)).toBeInTheDocument()
  expect(await screen.findByText(/This Board has 3 attachments/)).toBeInTheDocument()
})

test('one attachment reads as singular', async () => {
  h.attachmentCount = { count: 1, error: null }
  render(<DataSection />)
  expect(await screen.findByText(/This Board has 1 attachment,/)).toBeInTheDocument()
})

/**
 * Wait until the count read has happened *and* its state update has flushed.
 *
 * `waitFor` around a negative assertion is not enough and quietly proves nothing: it succeeds on
 * its first poll, before the resolved read has set state, so the line it claims is absent has
 * simply not been rendered yet. Both no-line tests below passed against a deliberately broken
 * guard until this existed.
 */
const settleAttachmentCount = async () => {
  await waitFor(() => expect(h.attachmentCountRead).toHaveBeenCalled())
  await act(async () => {})
}

test('a Board with no attachments gets no count line, only the standing sentence', async () => {
  h.attachmentCount = { count: 0, error: null }
  render(<DataSection />)
  await settleAttachmentCount()
  expect(screen.getByText(/attachments are not included/i)).toBeInTheDocument()
  expect(screen.queryByText(/This Board has/)).not.toBeInTheDocument()
})

test('a success with no count header renders no line, not a placeholder number', async () => {
  // The failure mode pinned here is not a missing line but a present, wrong one. An absent count
  // header arrives as `undefined`, which a `=== null` guard typechecks against supabase-js's
  // `number | null` and still lets through — to be interpolated into the copy as "undefined".
  // This case carries no error on purpose: an error short-circuits first and would not reach it.
  h.attachmentCount = {}
  render(<DataSection />)
  await settleAttachmentCount()
  expect(screen.getByText(/attachments are not included/i)).toBeInTheDocument()
  expect(screen.queryByText(/This Board has/)).not.toBeInTheDocument()
  expect(screen.queryByText(/undefined/)).not.toBeInTheDocument()
})

test('a failed count degrades to the standing sentence', async () => {
  h.attachmentCount = { error: { message: 'refused' } }
  render(<DataSection />)
  await settleAttachmentCount()
  expect(screen.getByText(/attachments are not included/i)).toBeInTheDocument()
  expect(screen.queryByText(/This Board has/)).not.toBeInTheDocument()
})

test('a count never outlives the Board it was read for', async () => {
  // The hazard is the *window* between switching Boards and the new count arriving, so the second
  // read is held open to observe it. Asserting only the settled state proves nothing: both a paired
  // and an unpaired count end up agreeing once the second read resolves, which is how an earlier
  // version of this test passed against the unpaired implementation.
  //
  // Held open, an unpaired count leaves the first Board's 3 sitting under the second Board's name —
  // a specific, confident, wrong number, which is worse than showing none.
  h.attachmentCount = { count: 3, error: null }
  const { rerender } = render(<DataSection />)
  expect(await screen.findByText(/This Board has 3 attachments/)).toBeInTheDocument()

  h.heldCount = new Promise(() => {})
  h.selectedBoardId = 'b2'
  h.attachmentCountRead.mockClear()
  rerender(<DataSection />)
  await settleAttachmentCount()
  expect(screen.queryByText(/This Board has 3 attachments/)).not.toBeInTheDocument()
})

test('an export records itself before downloading, naming only the Board (#442)', async () => {
  h.role = 'viewer'
  render(<DataSection />)
  await userEvent.click(screen.getByRole('button', { name: 'Export my data' }))
  await screen.findByText('Export downloaded.')
  expect(h.recordExport).toHaveBeenCalledWith('record_board_export', { p_board_id: 'b1' })
})

test('an export that cannot be recorded is not downloaded', async () => {
  h.recordExport.mockResolvedValueOnce({ data: null, error: { message: 'membership-ended' } })
  render(<DataSection />)
  await userEvent.click(screen.getByRole('button', { name: 'Export my data' }))
  await screen.findByText(/Could not record this export/)
  expect(screen.queryByText('Export downloaded.')).toBeNull()
})
