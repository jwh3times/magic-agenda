import {
  useCallback,
  useEffect,
  useReducer,
  useRef,
  useState,
  type Dispatch,
  type SetStateAction,
} from 'react'
import { supabase } from '../lib/supabase'
import { errorMessage } from '../lib/errors'
import { rowToTask, taskToRow } from './mappers'
import { loadBoardTasks } from './loadBoardTasks'
import { canPersistSnapshot, readBoardSnapshot, writeBoardSnapshot } from './snapshot'
import { applyRollForward, applyToggleCompletion } from './selectors'
import { applyTaskChange, payloadToChange } from './realtime'
import { useOwnWrites, useSyncedTable, type ChangePayload } from './useSyncedTable'
import {
  SNAPSHOT_READ_RETRY,
  snapshotFallbackReason,
  type SnapshotFallbackReason,
} from './snapshotFallback'
import {
  instanceKey,
  pendingInstances,
  planBulkDelete,
  planDeleteOccurrence,
  planDeleteSeriesFrom,
  planEditSeriesFrom,
  planEndSeriesAt,
  planPromoteToSeries,
  resolveDelete,
  resolveSave,
  type DeletionTarget,
  type RecurScope,
  type SaveModifiers,
  type SeriesPlan,
  type SeriesState,
} from './series'
import { describeBulkChange, planBulkUpdate, type BulkChange } from './bulk'
import { captureUndo, countTasks, planUndo, quoted, type UndoEntry } from './undo'
import { captureTaskAttachments, restoreAttachments, type Attachment } from './attachments'
import { newId } from '../lib/id'
import { ymd } from '../lib/dates'
import { isSeriesDefinition, type SeriesDefinition, type Task, type TaskDraft } from '../types/task'
import { revertPreview, type Mode } from '../dnd/reorder'
import type { RealtimePostgresChangesPayload } from '@supabase/supabase-js'
import type { Database, Json } from '../types/database.types'
import type { SaveConflict, TaskBoard } from './taskBoardContext'
import { boardFailure } from '../board/outcome'

type TaskRow = Database['public']['Tables']['tasks']['Row']

/**
 * What a write returns when its rows are needed only to settle echo suppression (#432): the id
 * and the revision `tasks_stamp_attribution` stamped. Writes that reconcile select whole rows.
 */
const WRITTEN = 'id, revision'

/**
 * One plan for `apply_task_writes` (#434): the whole write in one transaction.
 *
 * `inserts` are rows that are genuinely new; `updates` are rows that already exist and are written
 * UPDATE-only, so a row another member deleted meanwhile stays deleted rather than being re-created
 * by an upsert. `expected` pins the Series definitions a plan was computed against; a stale one
 * refuses the whole plan (`stale-revision`).
 */
interface WritePlan {
  expected?: { id: string; revision: number }[]
  inserts?: ReturnType<typeof taskToRow>[]
  updates?: ReturnType<typeof taskToRow>[]
  deletions?: DeletionTarget[]
}

function applyWrites(boardId: string, plan: WritePlan) {
  return supabase.rpc('apply_task_writes', {
    p_board_id: boardId,
    p_expected: (plan.expected ?? []) as unknown as Json,
    p_inserts: (plan.inserts ?? []) as unknown as Json,
    p_updates: (plan.updates ?? []) as unknown as Json,
    p_deletions: (plan.deletions ?? []) as unknown as Json,
  })
}

/**
 * Whether an update-only write came back short: some row it named no longer exists, because
 * another member deleted it. Nothing was re-created, and the caller reloads to show that.
 */
function cameBackShort(sent: readonly unknown[], returned: readonly unknown[] | null) {
  return returned !== null && returned.length < sent.length
}

/**
 * Records the server revisions a read or write returned, so an editor save can be compare-and-swap
 * against the revision it opened on (#433). Module-level and fed the ref's Map, so no callback's
 * dependency list changes because of it.
 */
function recordRevisions(
  revisions: Map<string, number>,
  rows: readonly { id?: unknown; revision?: unknown }[] | null | undefined,
): void {
  for (const row of rows ?? []) {
    if (typeof row.id === 'string' && typeof row.revision === 'number') {
      revisions.set(row.id, row.revision)
    }
  }
}

export interface UseTasks extends TaskBoard {
  loading: boolean
  error: string | null
  clearError: () => void
  reload: () => Promise<void>
  createTask: (task: Task) => Promise<void>
  updateTask: (task: Task) => Promise<void>
  removeTask: (id: string, beforeDelete?: () => Promise<void>) => Promise<boolean>
  /** True when the board is showing the last-known local snapshot instead of a live server load. */
  offline: boolean
  /** Why the live read failed while this snapshot is shown. Null when the load is live. */
  fallbackReason: SnapshotFallbackReason | null
  /** When that snapshot was taken (epoch ms), for the offline banner. Null when online. */
  savedAt: number | null
}

/**
 * `userId` is only a resolved id for *reading* — it may be the last-known id from
 * `readLastUserId()` with no live session behind it, which is what lets an offline boot look up
 * its snapshot. `hasSession` is the separate, stricter signal for *writing*: true only when there
 * is an actual authenticated session. The two diverge for a signed-out visitor whose session
 * vanished without a `SIGNED_OUT` event: `userId` stays non-empty while `hasSession` is false, and
 * a `reload()` in that state succeeds against RLS with `[]` and no error — a "successful" load
 * that authenticated nothing. See `hasLoadedFromServer` below.
 */
/** Undo re-inserted fewer rows than it sent; the reload that follows shows what is there. */
const UNDO_INCOMPLETE =
  'Undo could not restore everything. The Board has been reloaded to show what is there.'

export function useTasks(userId: string, boardId: string, hasSession: boolean): UseTasks {
  const [tasks, _setTasks] = useState<Task[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [offline, setOffline] = useState(false)
  const [fallbackReason, setFallbackReason] = useState<SnapshotFallbackReason | null>(null)
  const [savedAt, setSavedAt] = useState<number | null>(null)
  const [templatesVersion, bumpTemplatesVersion] = useReducer((version: number) => version + 1, 0)
  const tasksRef = useRef<Task[]>([])
  const templatesRef = useRef<SeriesDefinition[]>([])
  // The Board whose load is running, and that load's number. A reload for the same Board is
  // dropped while one runs; a reload for another Board supersedes it, and the superseded load
  // checks `loadSeq` after every await so its rows never land on the Board now selected.
  const inFlight = useRef<string | null>(null)
  const loadSeq = useRef(0)
  // The Board that `tasks`, the Series definitions, and the revisions belong to.
  const heldBoard = useRef(boardId)
  // Set true only by reload()'s success path, and only when that load actually happened under a
  // real session — never by hydrateFromSnapshot(), and never by a sessionless reload's empty
  // `{ data: [], error: null }` (RLS answering "nothing" is not the same as "board confirmed
  // empty"). Gates the snapshot writer so neither a failed load with no prior snapshot NOR an
  // unauthenticated-but-"successful" reload can write an empty board that then reads back as
  // "recently saved offline data" on the next boot, permanently masking the fact that we've never
  // actually talked to the server on this user's behalf.
  const hasLoadedFromServer = useRef(false)

  // Echo suppression for this client's own writes. The registry, the channel, the reconnect
  // backoff, and the tab/network catch-up all live in useSyncedTable now, shared with useSettings.
  // Every write that marks ids reports its outcome: `settleWrites` with the rows it returned (their
  // `revision` is what lets another writer's newer edit through, #432) or `abandonWrites` when it
  // fails. That is why writes whose rows are otherwise unneeded still `.select(WRITTEN)`.
  const { markWrites, settleWrites, abandonWrites, screenEcho } = useOwnWrites()
  // The last server revision seen per Task (#433): loads, realtime, and every returned write.
  const revisions = useRef(new Map<string, number>())

  const setTasks = useCallback<Dispatch<SetStateAction<Task[]>>>((update) => {
    _setTasks((prev) => {
      const next = typeof update === 'function' ? update(prev) : update
      tasksRef.current = next
      return next
    })
  }, [])

  /** Replace optimistic rows with the post-trigger values returned by PostgREST. */
  const reconcileReturnedRows = useCallback(
    (rows: TaskRow[] | null) => {
      if (!rows || rows.length === 0) return
      const returned = rows.map(rowToTask)
      const byId = new Map(returned.map((task) => [task.id, task]))
      setTasks((current) =>
        current.map((task) => {
          const replacement = byId.get(task.id)
          return replacement && !isSeriesDefinition(replacement) ? replacement : task
        }),
      )

      const templateIds = new Set(templatesRef.current.map((task) => task.id))
      const templates = returned.filter(
        (task): task is SeriesDefinition => isSeriesDefinition(task) && templateIds.has(task.id),
      )
      if (templates.length > 0) {
        const replacements = new Map(templates.map((task) => [task.id, task]))
        templatesRef.current = templatesRef.current.map((task) => replacements.get(task.id) ?? task)
        bumpTemplatesVersion()
      }
    },
    [setTasks],
  )

  // ——— undo (#271) ———
  // One level: the latest undoable action. Any other write from this client forgets it, since
  // undoing past a later edit would silently revert that edit too. Remote changes do not forget it;
  // undo is last-write-wins against another device, and the toast says so.
  //
  // Every write takes a generation from `forgetUndo()` before it awaits, and may offer undo only if
  // no later write has started since. Without that, a slow Complete could offer undo *after* an
  // editor save to the same Task began, and undoing would revert the save.
  //
  // An entry belongs to the Board it was recorded on. Switching Boards hides and refuses it: undo
  // writes rows with the current `boardId`, so restoring Board A's rows on Board B would move or
  // re-insert them there.
  const [undoable, setUndoable] = useState<{
    id: number
    boardId: string
    entry: UndoEntry
  } | null>(null)
  const undoSeq = useRef(0)
  const writeGen = useRef(0)
  // Bumped by anything that changes the board without a local write: a reload or a remote change.
  const boardGen = useRef(0)
  // The board as it was when the current drag began. `previewReorder` replaces state on every
  // hover, so by the time a drop persists, `tasksRef` already holds the moved board. Stamped with
  // both generations and the Board, because something else can change the board during a drag, and
  // Undo must not then restore this stale copy. `shown` is the latest preview, which is what a cancel
  // takes back out. A drag's drop or cancel clears all of this, so it never outlives the drag.
  const dragOrigin = useRef<{
    writeGen: number
    boardGen: number
    boardId: string
    tasks: Task[]
    shown: Task[]
  } | null>(null)
  const originIsCurrent = useCallback(
    (origin: typeof dragOrigin.current): origin is NonNullable<typeof origin> =>
      origin !== null &&
      origin.writeGen === writeGen.current &&
      origin.boardGen === boardGen.current &&
      origin.boardId === boardId,
    [boardId],
  )

  const forgetUndo = useCallback(() => {
    writeGen.current += 1
    setUndoable(null)
    return writeGen.current
  }, [])
  const offerUndo = useCallback(
    (
      generation: number,
      label: string,
      before: SeriesState,
      ids: Iterable<string>,
      // Only a delete has any: an action that writes no DELETE cascades nothing away (#404).
      attachments: readonly Attachment[] = [],
    ) => {
      if (generation !== writeGen.current) return
      undoSeq.current += 1
      setUndoable({
        id: undoSeq.current,
        boardId,
        entry: captureUndo(label, before, ids, attachments),
      })
    },
    [boardId],
  )
  const dismissUndo = useCallback(() => setUndoable(null), [])

  const previewReorder = useCallback(
    (next: Task[]) => {
      // Only the first preview of a drag records the board. A later one holds the moved board, and
      // recording that would have Undo "restore" the move itself.
      if (dragOrigin.current?.boardId === boardId) {
        dragOrigin.current.shown = next
      } else {
        dragOrigin.current = {
          writeGen: writeGen.current,
          boardGen: boardGen.current,
          boardId,
          tasks: tasksRef.current,
          shown: next,
        }
      }
      setTasks(next)
    },
    [setTasks, boardId],
  )

  /**
   * Insert any missing instances for the given templates within the rolling horizon.
   *
   * `board` is the authoritative set of already-materialized instances to check against, and it is
   * **required** — `pendingInstances` has no default to take. `tasksRef.current` is written inside
   * a deferred React state updater, so right after `setTasks(...)` it can still hold the pre-load
   * value (empty on a fresh mount); passing that makes every occurrence look missing and
   * re-inserts rows that already exist (23505 on tasks_recur_instance_uniq). This used to default
   * to the ref, and three of its four call sites took that default.
   */
  const materialize = useCallback(
    async (templates: Task[], board: Task[]) => {
      // Browser-local on purpose, not the user's configured zone. Threading the timezone in would
      // re-run materialization whenever settings change, and a spurious re-run risks duplicate
      // instance rows (23505). Since #210 this clock sets the *lower* bound of the window as well
      // as the horizon end, so a ±1-day shift is no longer immaterial at both ends — a board
      // whose zone is behind the browser's would drop its current Occurrence below the floor.
      // `MATERIALIZE_GRACE_DAYS` in recurrence.ts absorbs exactly that, which is what keeps this
      // call site on the cheap clock.
      const instances = pendingInstances(templates, board, ymd(new Date()), newId)
      if (instances.length === 0) return false
      // The insert below still belongs to this Board if the user switches during it; what must
      // not happen is its outcome being applied to the Board selected since.
      const switched = () => heldBoard.current !== boardId
      // missingInstances already excludes covered occurrences, so these are all new; a plain insert
      // avoids ON CONFLICT (which can't target the partial unique index). The index still blocks
      // true duplicates at the DB level.
      setTasks((prev) => {
        const present = new Set(prev.filter((t) => t.recurParentId).map(instanceKey))
        return [...prev, ...instances.filter((i) => !present.has(instanceKey(i)))]
      })
      const ids = instances.map((i) => i.id)
      markWrites(ids)
      try {
        const { data, error: err } = await supabase
          .from('tasks')
          .insert(instances.map((t) => taskToRow(t, boardId)))
          .select(WRITTEN)
        if (switched()) {
          abandonWrites(ids)
          return false
        }
        if (err) abandonWrites(ids)
        else {
          settleWrites(data)
          recordRevisions(revisions.current, data)
        }
        // Another client or the daily job may have committed the same Occurrence after our read.
        // The plain batch inserted nothing, so its optimistic rows must be replaced by a fresh,
        // complete Board read. The caller owns that reload because this function also runs inside
        // reload's in-flight guard.
        if (err?.code === '23505') return true
        if (err) throw new Error(err.message)
      } catch (e) {
        abandonWrites(ids)
        if (!switched()) setError(errorMessage(e))
      }
      return false
    },
    [setTasks, boardId, markWrites, settleWrites, abandonWrites],
  )

  /**
   * Fall back to the last-known board. Deliberately does NOT materialize: materialize()
   * inserts rows, and running it against snapshot-hydrated state on a flaky connection can
   * duplicate instances and hit tasks_recur_instance_uniq (23505). Offline is read-only, so
   * there is nothing to materialize for anyway.
   */
  const hydrateFromSnapshot = useCallback(
    (reason: SnapshotFallbackReason, loadError: string | null) => {
      const snap = readBoardSnapshot(userId, boardId)
      if (!snap) return false
      templatesRef.current = snap.templates
      bumpTemplatesVersion()
      setTasks(snap.tasks)
      setSavedAt(snap.savedAt)
      setOffline(true)
      setFallbackReason(reason)
      setError(loadError)
      return true
    },
    [userId, boardId, setTasks],
  )

  const reload = useCallback(async () => {
    // Signed out. `BoardPage` calls this hook before its own `if (!userId) return <Spinner/>`,
    // and the settings side has guarded this since it was hoisted above <Routes>; without it
    // every signed-out visitor fires a `tasks` select that RLS answers with `[]`.
    // `!boardId` is the same shape of guard for the same reason: the Board Directory resolves
    // asynchronously, so this hook mounts with no Board selected. An unfiltered load in that window
    // would fetch every task the account owns across every Board — which is precisely the
    // "unfiltered production task load" this phase exists to make impossible.
    // Another Board's cards must not outlive the switch. Every write stamps the row with the
    // current `boardId`, so a card left on screen while this load is slow, or after it fails, is
    // one click from being saved into the Board now selected. Before the guards below, so that
    // selecting no Board clears them too.
    if (heldBoard.current !== boardId) {
      heldBoard.current = boardId
      templatesRef.current = []
      bumpTemplatesVersion()
      revisions.current = new Map()
      hasLoadedFromServer.current = false
      boardGen.current += 1
      setTasks([])
      setOffline(false)
      setFallbackReason(null)
      setSavedAt(null)
    }
    if (!userId || !boardId) {
      loadSeq.current += 1
      inFlight.current = null
      setLoading(false)
      return
    }
    // Guard against concurrent loads (notably React StrictMode's double-invoked effect),
    // which would materialize the same instances twice and hit the unique index.
    if (inFlight.current === boardId) return
    inFlight.current = boardId
    loadSeq.current += 1
    const seq = loadSeq.current
    const superseded = () => seq !== loadSeq.current
    boardGen.current += 1
    hasLoadedFromServer.current = false
    setLoading(true)
    setError(null)
    try {
      while (true) {
        const response = await loadBoardTasks(boardId, SNAPSHOT_READ_RETRY)
        if (superseded()) return
        const { data, error: err } = response
        if (err) {
          const reason = snapshotFallbackReason(response.status)
          if (hydrateFromSnapshot(reason, reason === 'network' ? null : err.message)) return
          setError(err.message)
          return
        }
        revisions.current = new Map()
        recordRevisions(revisions.current, data)
        const all = (data ?? []).map(rowToTask)
        templatesRef.current = all.filter(isSeriesDefinition)
        bumpTemplatesVersion()
        const instances = all.filter((t) => !isSeriesDefinition(t))
        if (hasSession) hasLoadedFromServer.current = true
        setOffline(false)
        setFallbackReason(null)
        setSavedAt(null)
        setTasks(instances)
        // Pass the freshly-loaded instances directly: tasksRef.current is not yet updated here.
        const raced = await materialize(templatesRef.current, instances)
        if (superseded() || !raced) break
      }
    } catch (e) {
      if (superseded()) return
      // postgrest resolves fetch failures rather than throwing, so this is defensive: a future
      // .throwOnError() must not turn an offline boot into an unhandled rejection.
      const message = errorMessage(e)
      if (hydrateFromSnapshot('request-error', message)) return
      setError(message)
    } finally {
      // A superseded load leaves both to the load that replaced it.
      if (!superseded()) {
        setLoading(false)
        inFlight.current = null
      }
    }
  }, [userId, boardId, setTasks, materialize, hydrateFromSnapshot, hasSession])

  useEffect(() => {
    // `void reload()` runs reload's synchronous prefix (before its first `await`) inline, and
    // that prefix does call `setLoading(true)` and `setError(null)` — the rule is right that a
    // setState call happens during this effect's execution. It's safe here because that call
    // fires once, not in a loop: on the initial mount both are value-identical to the initial
    // `useState(true)` / `useState<string | null>(null)`, so React's Object.is bailout means
    // neither actually triggers a re-render; and `reload` is referentially stable — `setTasks`
    // and `markWrites` are `useCallback(…, [])`, `hydrateFromSnapshot` depends only on
    // `[userId, setTasks]` — so calling it can't change this effect's own dependencies and
    // re-fire it. Unlike useSettings.ts's disable of this same rule (which covers one direct
    // `setSettings(null)` call), this one blankets an entire async function: any new synchronous
    // setState added to reload()'s pre-await prefix is silently un-linted, so re-verify this
    // reasoning before adding one.
    // oxlint-disable-next-line react/set-state-in-effect
    void reload()
  }, [reload])

  /**
   * The reload a write asks for once it settles: a short result, a materialize race, a conflict,
   * or a failure. It is this closure's `reload`, which loads the write's Board, so after a switch
   * to another Board it would take the hook back to the old one while the new one is selected,
   * and nothing would load the new one again (#538). It refuses then. It returns whether the hook
   * still holds this Board, checked again after the reload because a switch can also land while
   * it runs: a caller that explains its reload with a message must not put that message on the
   * other Board either.
   */
  const reloadAfterWrite = useCallback(async (): Promise<boolean> => {
    if (heldBoard.current !== boardId) return false
    await reload()
    return heldBoard.current === boardId
  }, [reload, boardId])

  // Persist the board for offline reads. Debounced because optimistic CRUD churns `tasks`;
  // a rolled-back write re-renders the restored state and the next tick writes that, so this
  // is self-correcting and needs no "confirmed" bookkeeping. Every clause of the gate — and why
  // `hasSession` is re-checked here rather than trusted through `hasLoadedFromServer` — is
  // documented on `canPersistSnapshot`, which useSettings uses too.
  useEffect(() => {
    if (
      !canPersistSnapshot({
        userId,
        hasSession,
        offline,
        loading,
        loadedFromServer: hasLoadedFromServer.current,
      })
    )
      return
    const id = window.setTimeout(() => {
      writeBoardSnapshot(userId, boardId, tasksRef.current, templatesRef.current)
    }, 1000)
    return () => window.clearTimeout(id)
    // Visible Tasks and hidden Series definitions are independent debounce triggers. The callback
    // reads their coherent pair from refs after either changes.
    // oxlint-disable-next-line react/exhaustive-effect-dependencies
  }, [userId, boardId, hasSession, offline, loading, tasks, templatesVersion])

  // Live changes from other devices/sessions.
  const onRemoteChange = useCallback(
    (payload: ChangePayload) => {
      const change = payloadToChange(payload as RealtimePostgresChangesPayload<TaskRow>)
      if (!change) return
      if (payload.eventType === 'DELETE') {
        const id = (payload.old as { id?: unknown } | null)?.id
        if (typeof id === 'string') revisions.current.delete(id)
      } else {
        recordRevisions(revisions.current, [payload.new])
      }
      boardGen.current += 1
      // Functional update: bursts of events (a series creation is a template + many instance
      // frames before a render flush) must compose through React's queue — a value-form dispatch
      // computed from tasksRef would drop all but the first and last. Same-reference returns
      // still bail out of re-renders.
      setTasks((prevTasks) => {
        const prev = { tasks: prevTasks, templates: templatesRef.current }
        const next = applyTaskChange(prev, change)
        // Idempotent under StrictMode double-invoke (pure function of same inputs).
        templatesRef.current = next.templates
        return next.tasks
      })
      bumpTemplatesVersion()
    },
    [setTasks],
  )

  useSyncedTable({
    userId,
    table: 'tasks',
    primaryKey: 'id',
    // Board-scoped, not account-scoped: this client only shows one Board, and after the
    // authorization cutover `board_id` is also what the server uses to decide visibility.
    // DELETE events remain unfilterable and fan out regardless, which is why the reducer treats
    // an unknown id as a no-op.
    filterColumn: 'board_id',
    filterValue: boardId,
    reload,
    onChange: onRemoteChange,
    screenEcho,
  })

  const createTask = useCallback(
    async (task: Task) => {
      forgetUndo()
      if (isSeriesDefinition(task)) {
        templatesRef.current = [...templatesRef.current, task]
        bumpTemplatesVersion()
        markWrites([task.id])
        try {
          const { data, error: err } = await supabase
            .from('tasks')
            .insert(taskToRow(task, boardId))
            .select()
          if (err) throw new Error(err.message)
          reconcileReturnedRows(data)
          settleWrites(data)
          recordRevisions(revisions.current, data)
        } catch (e) {
          abandonWrites([task.id])
          setError(errorMessage(e))
          return
        }
        // The board is unchanged by adding a template (templates are never in it).
        if (await materialize([task], tasksRef.current)) void reloadAfterWrite()
        return
      }
      const prev = tasksRef.current
      const order =
        prev.filter((t) => t.day === task.day).reduce((m, t) => Math.max(m, t.order), -1) + 1
      const korder =
        prev.filter((t) => t.status === task.status).reduce((m, t) => Math.max(m, t.korder), -1) + 1
      const full: Task = { ...task, order, korder }
      setTasks((p) => [...p, full])
      markWrites([full.id])
      try {
        const { data, error: err } = await supabase
          .from('tasks')
          .insert(taskToRow(full, boardId))
          .select()
        if (err) throw new Error(err.message)
        reconcileReturnedRows(data)
        settleWrites(data)
        recordRevisions(revisions.current, data)
      } catch (e) {
        setTasks(prev)
        // After the rollback: a foreign edit held during the write is delivered on top of it.
        abandonWrites([full.id])
        setError(errorMessage(e))
      }
    },
    [
      setTasks,
      materialize,
      boardId,
      markWrites,
      settleWrites,
      abandonWrites,
      reconcileReturnedRows,
      forgetUndo,
      reloadAfterWrite,
    ],
  )

  /**
   * Update one board Task in place.
   *
   * Adding a Recurrence Rule is deliberately NOT handled here. It used to be — the row was turned
   * into the hidden template and materialization produced a fresh first Occurrence — and that lost
   * the user's status, checklist progress, and position (#206). `resolveSave` now routes it to
   * `planPromoteToSeries`, so the decision lives with every other series decision.
   */
  const updateTask = useCallback(
    async (task: Task) => {
      forgetUndo()
      const prev = tasksRef.current
      setTasks((p) => p.map((t) => (t.id === task.id ? task : t)))
      markWrites([task.id])
      try {
        const previous = prev.find((item) => item.id === task.id)
        const { data, error: err } = await supabase
          .from('tasks')
          .update(taskToRow(task, boardId))
          .eq('id', task.id)
          .eq('board_id', boardId)
          .select()
        if (err) throw new Error(err.message)
        // Only a status change reconciles: the lifecycle trigger stamps its values. Otherwise the
        // returned row is read for its revision alone, so it cannot overwrite a newer local edit.
        if (previous?.status !== task.status) reconcileReturnedRows(data)
        settleWrites(data)
        recordRevisions(revisions.current, data)
      } catch (e) {
        setTasks(prev)
        // After the rollback: a foreign edit held during the write is delivered on top of it.
        abandonWrites([task.id])
        setError(errorMessage(e))
      }
    },
    [setTasks, boardId, markWrites, settleWrites, abandonWrites, reconcileReturnedRows, forgetUndo],
  )

  /**
   * After a compare-and-swap save matched no row, find out why (#433) — and leave the board showing
   * the truth: the other writer's version, or the Task gone.
   *
   * The three answers need three reads because the server does not distinguish them for the caller:
   * a Task still visible means someone saved first; invisible while the caller is still a member
   * means it was deleted; invisible because the Membership ended means access is gone.
   */
  const explainMissedSave = useCallback(
    async (id: string): Promise<SaveConflict | undefined> => {
      const latest = await supabase.from('tasks').select().eq('id', id).maybeSingle()
      if (latest.error) {
        setError(latest.error.message)
        return undefined
      }
      if (latest.data) {
        reconcileReturnedRows([latest.data])
        recordRevisions(revisions.current, [latest.data])
        return {
          reason: 'stale-revision',
          message: boardFailure('stale-revision').message,
          latestRevision: latest.data.revision,
        }
      }
      const membership = await supabase
        .from('board_memberships')
        .select('id')
        .eq('board_id', boardId)
        .is('ended_at', null)
        .maybeSingle()
      if (membership.error) {
        setError(membership.error.message)
        return undefined
      }
      if (membership.data) {
        setTasks((current) => current.filter((task) => task.id !== id))
        return {
          reason: 'task-deleted',
          message: 'Someone else deleted this task, so your changes were not saved.',
        }
      }
      return { reason: 'membership-ended', message: boardFailure('membership-ended').message }
    },
    [boardId, reconcileReturnedRows, setTasks],
  )

  /**
   * An editor save of one Task or Occurrence, conditioned on the revision the editor opened on
   * (#433). It is an UPDATE, never an upsert, so a Task another member deleted cannot come back; a
   * zero-row result means nothing was written, the optimistic change is undone, and the caller
   * gets a `SaveConflict` saying why. Small actions (pin, complete, a Step) stay on `updateTask`
   * and friends, which write their own field against the latest row.
   */
  const casUpdate = useCallback(
    async (task: Task, expectedRevision: number): Promise<SaveConflict | undefined> => {
      forgetUndo()
      const prev = tasksRef.current
      setTasks((p) => p.map((t) => (t.id === task.id ? task : t)))
      markWrites([task.id])
      try {
        const previous = prev.find((item) => item.id === task.id)
        const { data, error: err } = await supabase
          .from('tasks')
          .update(taskToRow(task, boardId))
          .eq('id', task.id)
          .eq('board_id', boardId)
          .eq('revision', expectedRevision)
          .select()
        if (err) throw new Error(err.message)
        if (data && data.length > 0) {
          if (previous?.status !== task.status) reconcileReturnedRows(data)
          settleWrites(data)
          recordRevisions(revisions.current, data)
          return undefined
        }
        setTasks(prev)
        abandonWrites([task.id])
        return await explainMissedSave(task.id)
      } catch (e) {
        setTasks(prev)
        // After the rollback: a foreign edit held during the write is delivered on top of it.
        abandonWrites([task.id])
        setError(errorMessage(e))
        return undefined
      }
    },
    [
      setTasks,
      boardId,
      markWrites,
      settleWrites,
      abandonWrites,
      reconcileReturnedRows,
      forgetUndo,
      explainMissedSave,
    ],
  )

  const revisionOf = useCallback((id: string) => revisions.current.get(id), [])

  /**
   * Delete one plain row. Resolves whether the delete landed; undo is offered by the caller.
   *
   * `beforeDelete` runs after the optimistic removal and before the DELETE — the only window in
   * which a caller can still read rows the cascade is about to take (#404). It must not throw:
   * anything it fails at is the caller's to absorb, not a reason to abandon the delete.
   */
  const removeTask = useCallback(
    async (id: string, beforeDelete?: () => Promise<void>): Promise<boolean> => {
      const prev = tasksRef.current
      setTasks((p) => p.filter((t) => t.id !== id))
      markWrites([id])
      try {
        await beforeDelete?.()
        const { error: err } = await supabase
          .from('tasks')
          .delete()
          .eq('id', id)
          .eq('board_id', boardId)
        if (err) throw new Error(err.message)
        // Deliberately never settled: the row's DELETE echo stays ours for the whole TTL.
        return true
      } catch (e) {
        setTasks(prev)
        // After the rollback: a foreign edit held during the write is delivered on top of it.
        abandonWrites([id])
        setError(errorMessage(e))
        return false
      }
    },
    [setTasks, boardId, markWrites, abandonWrites],
  )

  const toggleCompletion = useCallback(
    async (id: string) => {
      const generation = forgetUndo()
      const prev = tasksRef.current
      const before = { tasks: prev, templates: templatesRef.current }
      const { tasks: next } = applyToggleCompletion(prev, id, new Date().toISOString())
      setTasks(next)
      const toggled = next.find((t) => t.id === id)
      if (!toggled) return
      markWrites([id])
      try {
        const { data, error: err } = await supabase
          .from('tasks')
          .update(taskToRow(toggled, boardId))
          .eq('id', id)
          .eq('board_id', boardId)
          .select()
        if (err) throw new Error(err.message)
        reconcileReturnedRows(data)
        settleWrites(data)
        recordRevisions(revisions.current, data)
        const verb = toggled.status === 'completed' ? 'Completed' : 'Reopened'
        offerUndo(generation, `${verb} ${quoted(toggled)}`, before, [id])
      } catch (e) {
        setTasks(prev)
        // After the rollback: a foreign edit held during the write is delivered on top of it.
        abandonWrites([id])
        setError(errorMessage(e))
      }
    },
    [
      setTasks,
      boardId,
      markWrites,
      settleWrites,
      abandonWrites,
      reconcileReturnedRows,
      forgetUndo,
      offerUndo,
    ],
  )

  const persistReorder = useCallback(
    async (next: Task[], containers: string[], mode: Mode) => {
      const origin = originIsCurrent(dragOrigin.current) ? dragOrigin.current.tasks : null
      dragOrigin.current = null
      const generation = forgetUndo()
      setTasks(next)
      const moved = next.filter((t) => containers.includes(mode === 'day' ? t.day : t.status))
      const rows = moved.map((t) => taskToRow(t, boardId))
      if (rows.length === 0) return
      markWrites(rows.map((r) => r.id))
      try {
        // Update-only, over the complete unfiltered lanes (#434): last-accepted-wins, and a Task
        // deleted meanwhile is not re-created by being part of a lane.
        const { data, error: err } = await applyWrites(boardId, { updates: rows })
        if (err) throw new Error(err.message)
        if (mode === 'status') reconcileReturnedRows(data)
        settleWrites(data)
        recordRevisions(revisions.current, data)
        if (cameBackShort(rows, data)) void reloadAfterWrite()
        // Undo needs the pre-drag board; a drop without one (something else changed the board during
        // the drag) has none.
        if (origin) {
          const before = new Map(origin.map((t) => [t.id, t]))
          const relocated = moved.filter((t) => {
            const was = before.get(t.id)
            return was && (mode === 'day' ? was.day !== t.day : was.status !== t.status)
          })
          const label = relocated.length === 1 ? `Moved ${quoted(relocated[0])}` : 'Reordered tasks'
          offerUndo(
            generation,
            label,
            { tasks: origin, templates: templatesRef.current },
            moved.map((t) => t.id),
          )
        }
      } catch (e) {
        abandonWrites(rows.map((r) => r.id))
        // Reload first, then say why: a reload clears the error as it starts.
        if (await reloadAfterWrite()) setError(errorMessage(e))
      }
    },
    [
      setTasks,
      boardId,
      reloadAfterWrite,
      markWrites,
      settleWrites,
      abandonWrites,
      reconcileReturnedRows,
      forgetUndo,
      offerUndo,
      originIsCurrent,
    ],
  )

  const cancelReorder = useCallback(() => {
    const origin = dragOrigin.current
    dragOrigin.current = null
    if (origin?.boardId !== boardId) return
    setTasks((current) => revertPreview(current, origin.tasks, origin.shown))
  }, [setTasks, boardId])

  const rollForward = useCallback(
    async (todayStr: string, onlyIds?: ReadonlySet<string>) => {
      const generation = forgetUndo()
      const prev = tasksRef.current
      const before = { tasks: prev, templates: templatesRef.current }
      const { tasks: next, changed } = applyRollForward(prev, todayStr, onlyIds)
      if (changed.length === 0) return
      setTasks(next)
      const ids = changed.map((t) => t.id)
      markWrites(ids)
      try {
        const rows = changed.map((t) => taskToRow(t, boardId))
        const { data, error: err } = await applyWrites(boardId, { updates: rows })
        if (err) throw new Error(err.message)
        settleWrites(data)
        recordRevisions(revisions.current, data)
        if (cameBackShort(rows, data)) void reloadAfterWrite()
        offerUndo(
          generation,
          `Rolled ${countTasks(changed.length)} forward to today`,
          before,
          changed.map((t) => t.id),
        )
      } catch (e) {
        setTasks(prev)
        // After the rollback: a foreign edit held during the write is delivered on top of it.
        abandonWrites(ids)
        setError(errorMessage(e))
      }
    },
    [
      setTasks,
      markWrites,
      settleWrites,
      abandonWrites,
      boardId,
      forgetUndo,
      offerUndo,
      reloadAfterWrite,
    ],
  )

  /**
   * Apply one change to a selection (#270): optimistic, one batched upsert of only the rows the
   * change altered, and a whole-selection rollback on failure. A status change re-selects its rows
   * so the lifecycle trigger's Completion values replace the optimistic guesses, as a Kanban drag
   * does.
   */
  const bulkUpdate = useCallback(
    async (ids: ReadonlySet<string>, change: BulkChange): Promise<boolean> => {
      const generation = forgetUndo()
      const prev = tasksRef.current
      const before = { tasks: prev, templates: templatesRef.current }
      const { tasks: next, changed } = planBulkUpdate(prev, ids, change, new Date().toISOString())
      if (changed.length === 0) return true
      setTasks(next)
      const changedIds = changed.map((t) => t.id)
      markWrites(changedIds)
      try {
        const rows = changed.map((t) => taskToRow(t, boardId))
        const { data, error: err } = await applyWrites(boardId, { updates: rows })
        if (err) throw new Error(err.message)
        if (change.kind === 'status') reconcileReturnedRows(data)
        settleWrites(data)
        recordRevisions(revisions.current, data)
        if (cameBackShort(rows, data)) void reloadAfterWrite()
        offerUndo(
          generation,
          describeBulkChange(change, changed.length),
          before,
          changed.map((t) => t.id),
        )
        return true
      } catch (e) {
        setTasks(prev)
        // After the rollback: a foreign edit held during the write is delivered on top of it.
        abandonWrites(changedIds)
        setError(errorMessage(e))
        return false
      }
    },
    [
      setTasks,
      markWrites,
      settleWrites,
      abandonWrites,
      boardId,
      reconcileReturnedRows,
      forgetUndo,
      offerUndo,
      reloadAfterWrite,
    ],
  )

  const clearError = useCallback(() => setError(null), [])

  const getTemplate = useCallback(
    (parentId: string) => templatesRef.current.find((t) => t.id === parentId),
    [],
  )

  /**
   * Execute a series plan: optimistic state first, then the writes.
   *
   * Every decision lives in `series.ts`; this knows only how to hand the plan to
   * `apply_task_writes`, which executes it in one transaction (#434) — rows, then deletions, all or
   * nothing. That is what keeps a failed content write from trimming a Series down to a Rule that
   * never persisted: there is no longer a partial outcome for per-step `FailureHandling` to manage.
   * The Series definitions the plan touches are pinned to their known revisions, so a concurrent
   * edit to the same Series refuses this one (`stale-revision`) and the board reloads.
   *
   * `beforeWrites` runs after the optimistic state and before the first write, for the same reason
   * `removeTask`'s does: it is the last moment a caller can read rows a deletion in this plan is
   * about to cascade away (#404). It must not throw.
   */
  const runPlan = useCallback(
    async (plan: SeriesPlan, beforeWrites?: () => Promise<void>): Promise<boolean> => {
      // Snapshots (including snapshots made by older capped clients) do not prove completeness.
      if (!hasSession || !hasLoadedFromServer.current) {
        setError('Reload the complete Board before editing a Recurring Series.')
        return false
      }
      const prevTasks = tasksRef.current
      const prevTemplates = templatesRef.current
      markWrites(plan.markIds)
      templatesRef.current = [...plan.state.templates]
      bumpTemplatesVersion()
      setTasks([...plan.state.tasks])
      await beforeWrites?.()

      // One transaction for the whole plan (#434): its rows and its deletions land together or not
      // at all, so the planners' per-step failure handling has nothing left to decide — a failure
      // wrote nothing, and the pre-plan state is exact.
      const existing = new Set([...prevTasks, ...prevTemplates].map((task) => task.id))
      const previous = new Map(
        [...prevTasks, ...prevTemplates].map((task) => [task.id, task.status]),
      )
      const changesStatus = plan.upserts.some(
        (task) => previous.has(task.id) && previous.get(task.id) !== task.status,
      )
      // Rows this client already holds are updates, written UPDATE-only so a row deleted meanwhile
      // stays deleted; only the rest are inserts.
      const inserts = plan.upserts
        .filter((task) => !existing.has(task.id))
        .map((task) => taskToRow(task, boardId))
      const updates = plan.upserts
        .filter((task) => existing.has(task.id))
        .map((task) => taskToRow(task, boardId))
      // Pin every Series definition the plan touches to the revision it was computed against, so a
      // concurrent edit to the same Series refuses this one instead of interleaving with it.
      const definitionIds = new Set([
        ...plan.upserts
          .filter((task) => isSeriesDefinition(task) && existing.has(task.id))
          .map((task) => task.id),
        ...plan.deletions.flatMap(({ target }) => ('parentId' in target ? [target.parentId] : [])),
      ])
      const expected = [...definitionIds].flatMap((id) => {
        const revision = revisions.current.get(id)
        return revision === undefined ? [] : [{ id, revision }]
      })

      let failed = false
      try {
        const { data, error: err } = await applyWrites(boardId, {
          expected,
          inserts,
          updates,
          deletions: plan.deletions.map((deletion) => deletion.target),
        })
        if (err) {
          if (err.message === 'stale-revision') {
            // Someone else changed this Series first: show theirs rather than restore ours.
            // Reload first, then say why: a reload clears the error, so the other order would
            // swallow the one message explaining why the edit disappeared.
            abandonWrites(plan.markIds)
            if (await reloadAfterWrite()) setError(boardFailure('stale-revision').message)
            return false
          }
          throw new Error(err.message)
        }
        if (changesStatus) reconcileReturnedRows(data)
        settleWrites(data)
        recordRevisions(revisions.current, data)
        if (cameBackShort(updates, data)) void reloadAfterWrite()
      } catch (e) {
        failed = true
        setError(errorMessage(e))
        templatesRef.current = prevTemplates
        bumpTemplatesVersion()
        setTasks(prevTasks)
        // After the rollback: a foreign edit held during the write is delivered on top of it.
        abandonWrites(plan.markIds)
      }

      // Pass the plan's own board rather than the ref: `setTasks` writes the ref inside a
      // deferred React updater, so the ref may still hold the pre-plan value here.
      if (!failed && plan.materialize.length > 0) {
        if (await materialize(plan.materialize, [...plan.state.tasks])) void reloadAfterWrite()
      }
      return !failed
    },
    [
      setTasks,
      markWrites,
      settleWrites,
      abandonWrites,
      boardId,
      reloadAfterWrite,
      materialize,
      reconcileReturnedRows,
      hasSession,
    ],
  )

  const seriesState = useCallback(
    () => ({ tasks: tasksRef.current, templates: templatesRef.current }),
    [],
  )

  const saveTask = useCallback(
    async (
      orig: TaskDraft | null,
      draft: TaskDraft,
      isNew: boolean,
      scope?: RecurScope,
      modifiers?: SaveModifiers,
      expectedRevision?: number,
    ): Promise<void | SaveConflict> => {
      forgetUndo()
      const op = resolveSave(orig, draft, isNew, scope)
      if (op.kind === 'create') return createTask(op.task)
      if (op.kind === 'promote-to-series') {
        const plan = planPromoteToSeries(seriesState(), op.task, newId)
        // A draft with no Rule does not describe a Series; `resolveSave` never routes one here.
        if (plan) await runPlan(plan)
        return
      }
      if (op.kind === 'end-series-at') {
        await runPlan(planEndSeriesAt(seriesState(), op.instance, op.draft))
        return
      }
      if (op.kind === 'update-series-from') {
        const plan = planEditSeriesFrom(seriesState(), op.instance, op.draft, modifiers)
        // No template means the series is gone; there is nothing coherent to edit "from here on".
        if (plan) await runPlan(plan)
        return
      }
      // 'update-plain' and 'update-occurrence' differ only in the task `resolveSave` produced.
      // With the revision the editor opened on, the save is compare-and-swap (#433).
      if (expectedRevision === undefined) return updateTask(op.task)
      return casUpdate(op.task, expectedRevision)
    },
    [createTask, updateTask, casUpdate, runPlan, seriesState, forgetUndo],
  )

  const deleteTask = useCallback(
    async (id: string, scope?: RecurScope) => {
      const generation = forgetUndo()
      const task = tasksRef.current.find((t) => t.id === id)
      // Already gone — from another device, or a double-click. The row is deleted either way.
      if (!task) return
      const before = seriesState()
      const op = resolveDelete(task, scope)
      // Filled in by the capture below, which runs inside the write and therefore cannot return
      // its result: the row read has to sit between the optimistic removal and the DELETE (#404).
      // A field, not a reassigned `let`, which oxlint 1.91 react/immutability rejects (#654).
      const captured: { attachments: Attachment[] } = { attachments: [] }
      if (op.kind === 'delete-plain') {
        const capture = async () => {
          captured.attachments = await captureTaskAttachments([op.id])
        }
        if (await removeTask(op.id, capture))
          offerUndo(generation, `Deleted ${quoted(task)}`, before, [op.id], captured.attachments)
        return
      }
      // Deleting this and every later Occurrence is a Series-level operation: not undoable (#271).
      // Nothing to capture, because nothing will be offered to put back.
      if (op.kind === 'delete-series-from') {
        await runPlan(planDeleteSeriesFrom(before, op.instance))
        return
      }
      const plan = planDeleteOccurrence(before, op.instance)
      const capture = async () => {
        captured.attachments = await captureTaskAttachments(plan.markIds)
      }
      if (await runPlan(plan, capture))
        offerUndo(generation, `Deleted ${quoted(task)}`, before, plan.markIds, captured.attachments)
    },
    [removeTask, runPlan, seriesState, forgetUndo, offerUndo],
  )

  /**
   * Delete a selection (#270). A selection of plain Tasks is one batched delete with rollback. One
   * that includes Occurrences goes through `runPlan`, because its exclusions and any Series it
   * retires follow the same rules, failure handling, and complete-load gate as a single delete.
   */
  const bulkDelete = useCallback(
    async (ids: ReadonlySet<string>): Promise<boolean> => {
      const generation = forgetUndo()
      const before = seriesState()
      const plan = planBulkDelete(before, ids)
      if (plan.markIds.length === 0) return true
      const deleted = before.tasks.filter((t) => ids.has(t.id)).length
      // Every id the entry covers, not only the ones being deleted: a selection that retires a
      // Series also records rows it merely updated. Capturing an attachment whose Task survives
      // is harmless — `restoreAttachments` puts back only what is missing (#404).
      const captured: { attachments: Attachment[] } = { attachments: [] }
      const capture = async () => {
        captured.attachments = await captureTaskAttachments(plan.markIds)
      }
      const offer = () =>
        offerUndo(
          generation,
          `Deleted ${countTasks(deleted)}`,
          before,
          plan.markIds,
          captured.attachments,
        )
      const touchesSeries =
        plan.upserts.length > 0 || plan.deletions.some((deletion) => deletion.target.by !== 'ids')
      if (touchesSeries) {
        const ok = await runPlan(plan, capture)
        if (ok) offer()
        return ok
      }

      const prev = tasksRef.current
      setTasks([...plan.state.tasks])
      markWrites(plan.markIds)
      try {
        await capture()
        // One transaction for the whole selection (#434), rather than one request per target.
        const { error: err } = await applyWrites(boardId, {
          deletions: plan.deletions.map((deletion) => deletion.target),
        })
        if (err) throw new Error(err.message)
        offer()
        return true
      } catch (e) {
        setTasks(prev)
        setError(errorMessage(e))
        return false
      }
    },
    [seriesState, runPlan, setTasks, markWrites, forgetUndo, offerUndo, boardId],
  )

  /**
   * Restore the latest undoable action's rows (#271). Definitions are written before Occurrences,
   * and deleted rows return with their original ids through the same upsert (an INSERT to the
   * database, which keeps their recorded Completion and Archive instants).
   *
   * Two limits, both deliberate. Undoing a Reopen is an UPDATE back to Completed, and the lifecycle
   * trigger stamps that Completion afresh rather than trusting the client's instant (see
   * docs/agents/completion.md). A re-inserted row is also a new row to the attribution trigger:
   * its author becomes whoever clicked Undo, with a fresh revision and creation time — which is
   * true of a restored attachment's `uploaded_by` and `created_at` for the same reason. And it is
   * last-write-wins: a change another device made to the
   * same rows since is overwritten. It needs the same complete authenticated load as a Series plan,
   * because it may restore a definition whose cascade reaches rows this client never loaded.
   */
  const undo = useCallback(async (): Promise<boolean> => {
    const pending = undoable
    if (!pending || pending.boardId !== boardId) return false
    if (!hasSession || !hasLoadedFromServer.current) {
      setError('Reload the complete Board before undoing.')
      return false
    }
    forgetUndo()
    const before = seriesState()
    const plan = planUndo(pending.entry, before)
    templatesRef.current = [...plan.state.templates]
    bumpTemplatesVersion()
    setTasks([...plan.state.tasks])
    markWrites(plan.markIds)
    try {
      // One transaction (#434). Rows still on the board are updates; rows the undone action deleted
      // are inserts, and Series definitions go first so their Occurrences have something to point at.
      const existing = new Set([...before.tasks, ...before.templates].map((task) => task.id))
      const restored = [...plan.upsertTemplates, ...plan.upsertTasks]
      if (restored.length > 0) {
        const reinserted = restored.filter((task) => !existing.has(task.id))
        const { data, error: err } = await applyWrites(boardId, {
          inserts: reinserted.map((task) => taskToRow(task, boardId)),
          updates: restored
            .filter((task) => existing.has(task.id))
            .map((task) => taskToRow(task, boardId)),
        })
        if (err) throw new Error(err.message)
        reconcileReturnedRows(data)
        settleWrites(data)
        recordRevisions(revisions.current, data)
        // The command skips an insert whose id is already taken rather than failing, and the id of
        // a deleted Task is public: every realtime subscriber receives it in the DELETE event, so
        // another Account can claim it on a Board of its own first. A skipped row is missing from
        // the result and nowhere else, and "Undone" over a Task that never came back is the bug.
        // The reload comes first because it clears the error as it starts; the message is set
        // after it so it survives to be read.
        const returned = new Set((data ?? []).map((row) => row.id))
        if (reinserted.some((task) => !returned.has(task.id))) {
          if (await reloadAfterWrite()) setError(UNDO_INCOMPLETE)
          return false
        }
      }
      // Last, and only now: `task_attachments` has a composite foreign key to `tasks
      // (board_id, id)`, so these rows have nowhere to point until the upserts above have landed.
      await restoreAttachments(plan.insertAttachments)
      return true
    } catch (e) {
      // Part of the restore may have landed; only the server knows which. Reload first, then say
      // why: a reload clears the error as it starts.
      if (await reloadAfterWrite()) setError(errorMessage(e))
      return false
    }
  }, [
    undoable,
    hasSession,
    forgetUndo,
    seriesState,
    setTasks,
    markWrites,
    settleWrites,
    boardId,
    reconcileReturnedRows,
    reloadAfterWrite,
  ])

  return {
    tasks,
    loading,
    error,
    clearError,
    reload,
    previewReorder,
    createTask,
    updateTask,
    removeTask,
    toggleCompletion,
    persistReorder,
    cancelReorder,
    rollForward,
    getTemplate,
    saveTask,
    revisionOf,
    deleteTask,
    bulkUpdate,
    bulkDelete,
    lastUndo:
      undoable && undoable.boardId === boardId
        ? { id: undoable.id, label: undoable.entry.label }
        : null,
    undo,
    dismissUndo,
    offline,
    fallbackReason,
    savedAt,
  }
}
