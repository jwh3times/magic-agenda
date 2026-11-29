import { useCallback, useEffect, useRef, useState } from 'react'
import { supabase } from '../lib/supabase'
import { checkBoardName, normalizeBoardName } from './boardName'
import { readRememberedBoard, writeRememberedBoard } from './rememberedBoard'
import {
  cachedBoardIds,
  purgeBoardSnapshots,
  readDirectorySnapshot,
  writeDirectorySnapshot,
} from '../data/snapshot'
import { asBoardRole } from './role'
import { purgeableBoardIds, resolveSelection, type BoardSummary } from './selection'
import type { ViewName } from '../types/task'
import {
  SNAPSHOT_READ_RETRY,
  snapshotFallbackReason,
  type SnapshotFallbackReason,
} from '../data/snapshotFallback'
import { useOwnWrites, useSyncedTable, type ChangePayload } from '../data/useSyncedTable'

/**
 * How often an open, visible tab re-asks which Boards it can still reach (#439).
 *
 * The backstop for a dropped Realtime channel: the `board_memberships` channel normally delivers a
 * revocation within a second, but a socket can die silently while the tab stays in the foreground,
 * which the visibility/online catch-up never sees. Five minutes bounds how long a removed member
 * can keep looking at a Board in that case. It is a background revalidation, so it costs one small
 * query and never a spinner.
 */
export const REVALIDATE_INTERVAL_MS = 5 * 60_000

/**
 * Loads the Boards this Account is a current member of, remembers which one was open, and purges
 * the local snapshots of Boards it can no longer reach.
 *
 * It takes `userId` and `hasSession` for the same reason `useTasks` and `useSettings` do: `userId`
 * may be a last-known id with no live session behind it (the offline-boot fallback), which is fine
 * for reading a snapshot and not fine for trusting an empty server response. See
 * `canPersistSnapshot`'s docstring for why that distinction is load-bearing rather than fussy.
 *
 * **The purge is the security-relevant part of this hook, not the Board list.** Access ending is
 * silent — the server simply stops returning a Board — so this is the only place that notices, and
 * it must notice before an empty task query gets interpreted as an empty Board.
 */

export interface UseBoardDirectory {
  boards: BoardSummary[]
  /** The Board the app should show, or null when this Account has none. */
  selectedBoardId: string | null
  selectBoard: (boardId: string) => void
  loading: boolean
  error: string | null
  /** True when the list came from a local snapshot rather than a live load. */
  offline: boolean
  /** Why the live read failed while this snapshot is shown. Null when the load is live. */
  fallbackReason: SnapshotFallbackReason | null
  reload: () => Promise<void>
  /** Set the Default View for one Board's Membership. The only Membership Preference so far. */
  setDefaultView: (boardId: string, view: ViewName) => Promise<void>
  /**
   * Create a Board, become its Owner, and open it. Resolves to an error message, or null on
   * success — nothing here rejects, for the same reason `AuthGateway` does not.
   */
  createBoard: (name: string) => Promise<string | null>
  /**
   * Delete a Board and everything in it. Resolves to an error message, or null on success.
   *
   * Destructive and irreversible — see `deleteBoard`'s own docstring for what "everything" covers.
   */
  deleteBoard: (boardId: string) => Promise<string | null>
  /** Rename a Board. Resolves to an error message, or null on success. */
  renameBoard: (boardId: string, name: string) => Promise<string | null>
  /**
   * The name of a Board this Account lost access to while the app was open — removed by an Owner,
   * or the Board deleted by someone else — for a notice saying so (#439). Null otherwise.
   *
   * Set only by a *background* revalidation (Realtime, heartbeat, catch-up), never by a load the
   * user started, so leaving or deleting a Board yourself does not announce it back to you. The
   * wording must not say which of the two happened: the server does not tell a former member.
   */
  lostAccess: string | null
  dismissLostAccess: () => void
}

/**
 * One membership row joined to its board, as the Data API returns it.
 *
 * The embedded `boards` relation comes back as an object for a to-one relationship, but PostgREST's
 * generated types describe it loosely enough that narrowing by hand is clearer than fighting them.
 */
interface MembershipRow {
  id: string
  board_id: string
  role: string
  default_view: string
  boards: { id: string; name: string } | { id: string; name: string }[] | null
}

function toSummary(row: MembershipRow): BoardSummary | null {
  const board = Array.isArray(row.boards) ? row.boards[0] : row.boards
  const role = asBoardRole(row.role)
  // A row whose role this client does not recognise means the client is older than the schema.
  // Dropping the board is the fail-closed answer: `asBoardRole` deliberately refuses to guess, and
  // showing a board while guessing at what may be done with it is the mistake worth avoiding.
  if (!board || !role) return null
  return {
    id: board.id,
    name: board.name,
    role,
    defaultView: row.default_view as ViewName,
    membershipId: row.id,
  }
}

export function useBoardDirectory(userId: string, hasSession: boolean): UseBoardDirectory {
  const [boards, setBoards] = useState<BoardSummary[]>([])
  const [remembered, setRemembered] = useState<string | null>(() => readRememberedBoard())
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [offline, setOffline] = useState(false)
  const [fallbackReason, setFallbackReason] = useState<SnapshotFallbackReason | null>(null)
  const inFlight = useRef(false)
  const [lostAccess, setLostAccess] = useState<string | null>(null)
  // The list a background revalidation compares against, to name a Board that disappeared.
  const boardsRef = useRef<BoardSummary[]>([])
  useEffect(() => {
    boardsRef.current = boards
  }, [boards])

  const hydrateFromSnapshot = useCallback(
    (reason: SnapshotFallbackReason, loadError: string | null): boolean => {
      const snap = readDirectorySnapshot(userId)
      if (!snap) return false
      setBoards(snap.boards as BoardSummary[])
      setOffline(true)
      setFallbackReason(reason)
      setError(loadError)
      return true
    },
    [userId],
  )

  /**
   * One read of the caller's current Memberships.
   *
   * `background` is a revalidation nobody asked for — Realtime, the heartbeat, tab focus, network
   * return — and it must not touch `loading`: `BoardPage` renders a full-page spinner while the
   * directory loads, so a background read that set it would unmount the Board, and whatever the
   * user was editing, every time the tab regained focus or the heartbeat fired.
   */
  const load = useCallback(
    async (background: boolean) => {
      if (!userId) {
        setLoading(false)
        return
      }
      if (inFlight.current) return
      inFlight.current = true
      if (!background) setLoading(true)
      setError(null)
      try {
        const response = await supabase
          .from('board_memberships')
          .select('id, board_id, role, default_view, boards ( id, name )')
          .is('ended_at', null)
          .order('joined_at', { ascending: true })
          .retry(SNAPSHOT_READ_RETRY)
        const { data, error: err } = response

        if (err) {
          const reason = snapshotFallbackReason(response.status)
          if (hydrateFromSnapshot(reason, reason === 'network' ? null : err.message)) return
          setError(err.message)
          return
        }

        const next = ((data ?? []) as unknown as MembershipRow[])
          .map(toSummary)
          .filter((b): b is BoardSummary => b !== null)

        setBoards(next)
        setOffline(false)
        setFallbackReason(null)

        // Only a load made under a real session is authoritative about what this Account can reach.
        // A sessionless read succeeds against RLS with `[]` and no error, and treating that as "you
        // are in no boards" would purge every snapshot on the offline-boot path — destroying exactly
        // the data that path exists to show.
        if (hasSession) {
          if (background) {
            const lost = boardsRef.current.find((b) => !next.some((n) => n.id === b.id))
            if (lost) setLostAccess(lost.name)
          }
          purgeBoardSnapshots(purgeableBoardIds(cachedBoardIds(), next))
          const selected = resolveSelection(next, readRememberedBoard())
          writeRememberedBoard(selected)
          setRemembered(selected)
          writeDirectorySnapshot(userId, next)
        }
      } catch (e) {
        const message = e instanceof Error ? e.message : String(e)
        if (hydrateFromSnapshot('request-error', message)) return
        setError(message)
      } finally {
        setLoading(false)
        inFlight.current = false
      }
    },
    [userId, hasSession, hydrateFromSnapshot],
  )
  const reload = useCallback(() => load(false), [load])
  const revalidate = useCallback(() => load(true), [load])
  const dismissLostAccess = useCallback(() => setLostAccess(null), [])

  useEffect(() => {
    // Same shape and same justification as the identical call in `useTasks`: `void reload()` runs
    // reload's synchronous prefix inline, and that prefix does call setState — `setLoading(true)`
    // and `setError(null)`, plus `setLoading(false)` on the signed-out early return. The rule is
    // right that setState happens during this effect.
    //
    // It is safe because it fires once rather than in a loop. On the initial mount both values are
    // identical to their `useState` initials, so React's Object.is bailout means neither triggers a
    // re-render; and `reload` is referentially stable in the inputs that matter — it depends on
    // `[userId, hasSession, hydrateFromSnapshot]`, and `hydrateFromSnapshot` on `[userId]` — so
    // calling it cannot change this effect's own dependencies and re-fire it.
    //
    // Note this disable blankets an entire async function, so any new synchronous setState added to
    // reload's pre-await prefix is silently un-linted. Re-verify this reasoning before adding one.
    // oxlint-disable-next-line react/set-state-in-effect
    void reload()
  }, [reload])

  // Membership revalidation: Realtime, catch-up, and a heartbeat (#439).
  //
  // The server does not tell a client it was removed; it stops returning the Board, and the task
  // channel, filtered by `board_id`, goes quiet rather than announcing anything. So three things
  // re-ask, all in the background: the `board_memberships` channel, filtered to this Account's own
  // rows, which hears the UPDATE that ends a Membership within a second; `useSyncedTable`'s
  // reconnect and visibility/online catch-up, which used to be a hand-rolled copy here; and the
  // heartbeat below, for a channel that died while the tab stayed open and focused.
  const { markWrites, screenEcho } = useOwnWrites()
  const membershipIds = useRef(new Set<string>())
  useEffect(() => {
    membershipIds.current = new Set(boards.map((b) => b.membershipId))
  }, [boards])
  const onMembershipChange = useCallback(
    (payload: ChangePayload) => {
      // DELETE events are fanned out to every subscriber with no owner check — a Board deleted
      // anywhere by anyone reaches this client. Only one of our own Memberships is worth a read.
      if (payload.eventType === 'DELETE') {
        const id = (payload.old as { id?: unknown } | null)?.id
        if (typeof id !== 'string' || !membershipIds.current.has(id)) return
      }
      void revalidate()
    },
    [revalidate],
  )
  useSyncedTable({
    userId,
    table: 'board_memberships',
    primaryKey: 'id',
    filterColumn: 'account_id',
    filterValue: userId,
    reload: revalidate,
    onChange: onMembershipChange,
    screenEcho,
  })

  useEffect(() => {
    if (!userId || !hasSession) return
    const id = window.setInterval(() => {
      if (document.visibilityState === 'visible') void revalidate()
    }, REVALIDATE_INTERVAL_MS)
    return () => window.clearInterval(id)
  }, [userId, hasSession, revalidate])

  const selectBoard = useCallback((boardId: string) => {
    writeRememberedBoard(boardId)
    setRemembered(boardId)
  }, [])

  /**
   * Create a Board through `public.create_board`, then reload and open it.
   *
   * An RPC rather than a pair of inserts, and not for convenience: a Board and its Owner Membership
   * must appear together — a Board with no Membership is unreachable by every policy — and there is
   * no non-escalating way to let a client write the Membership itself. `board_memberships` has no
   * INSERT policy at all, so this is the only path.
   *
   * Deliberately NOT optimistic, unlike every other write in this codebase. The server assigns the
   * id, and a `BoardSummary` also needs the Membership id that the same call creates, so there is
   * nothing truthful to render until the reload returns. Inventing a placeholder Board would mean
   * showing an entry that no query can find.
   */
  const createBoard = useCallback(
    async (name: string): Promise<string | null> => {
      if (!hasSession) return 'You need to be signed in to create a board.'

      const { data, error: rpcError } = await supabase.rpc('create_board', { board_name: name })
      if (rpcError || !data) {
        return rpcError?.message ?? 'Could not create the board.'
      }

      // Remember before reloading: `reload` resolves the selection itself and writes the result, so
      // setting it first is what makes the new Board the one that opens rather than a Board the
      // user was already on.
      writeRememberedBoard(data)
      setRemembered(data)
      await reload()
      return null
    },
    [hasSession, reload],
  )

  /**
   * Rename a Board.
   *
   * Optimistic, unlike creation and deletion. Those change *which* Boards exist, so showing a
   * result the server has not agreed to means rendering an entry no query can find; a name is one
   * field of a row that is already there, and snapping it back on failure is honest rather than
   * confusing. The rollback restores the previous list rather than the previous name, so a
   * concurrent change to another Board is not clobbered by this one failing.
   */
  const renameBoard = useCallback(
    async (boardId: string, rawName: string): Promise<string | null> => {
      if (!hasSession) return 'You need to be signed in to rename a board.'

      const name = normalizeBoardName(rawName)
      const problem = checkBoardName(name)
      if (problem) return problem

      const previous = boards
      if (!previous.some((b) => b.id === boardId)) return null
      setBoards(previous.map((b) => (b.id === boardId ? { ...b, name } : b)))

      const { error: writeError } = await supabase.from('boards').update({ name }).eq('id', boardId)
      if (writeError) {
        setBoards(previous)
        return writeError.message
      }
      return null
    },
    [boards, hasSession],
  )

  /**
   * Delete a Board, then reload.
   *
   * A plain DELETE rather than an RPC: only one row is written here, and the Board's contents
   * follow through `on delete cascade` on `tasks`, `labels`, and `board_memberships`. That is also
   * why this is the most destructive call in the app — every Task in the Board (recurrence
   * templates and instances included) and its whole Label vocabulary go with it, and referential
   * actions are not subject to RLS, so nothing downstream gets a say.
   *
   * **Where the boundary now lives, since #399.** This used to be a Data API DELETE guarded by
   * `boards_delete_owner`, and that policy was the whole of it. It is a command now, and its
   * handler holds a service-role client that bypasses RLS entirely — so the Owner check the
   * endpoint performs against the verified caller *is* the boundary, and the policy behind it is
   * defence in depth for any caller that still reaches the table directly. `can.deleteBoard` only
   * ever hid the control.
   *
   * Not optimistic. Removing the Board from local state before the server agrees would, on
   * failure, have to restore a Board the user just watched disappear — and if that Board was the
   * selected one, the app would swing through the zero-Board state and back. The reload afterwards
   * also does the snapshot cleanup for free: it purges any Board the server no longer returns.
   */
  const deleteBoard = useCallback(
    async (boardId: string): Promise<string | null> => {
      if (!hasSession) return 'You need to be signed in to delete a board.'

      // A command, not a Data API DELETE (#399). The Board's attachment objects have to go with
      // it, in that order: the object policies authorize by matching the path's first segment
      // against `board_memberships`, so once the Board row is gone nobody can ever authorize the
      // file delete. A client-driven sequence could be interrupted between the two; the endpoint
      // does both server-side and leaves the Board intact if the sweep fails, so a retry finishes.
      //
      // This is the mirror of `create_board`: creation is an RPC because a Board and its Owner
      // Membership must appear together, and deletion is a command because they must disappear
      // together.
      const response = await supabase.functions.invoke<unknown>('delete-board', {
        method: 'POST',
        body: { boardId },
      })
      const invokeError: unknown = response.error
      if (invokeError) {
        return invokeError instanceof Error
          ? invokeError.message
          : 'Could not delete that board. Please try again.'
      }

      // Reload rather than trusting the response: the server's list is the answer, and it also
      // purges any Board the server no longer returns from the offline snapshot.
      await reload()
      return null
    },
    [hasSession, reload],
  )

  /**
   * Set this Membership's Default View — the one Membership Preference the domain model defines.
   *
   * Written through the column-level `grant update (default_view)` rather than a command, which is
   * why this is a direct table write when every other Membership field is administration. RLS
   * scopes the row to the caller; the column grant is what stops the same statement from touching
   * `role`, because a policy cannot see the old row and so cannot express "only this column
   * changed".
   *
   * Optimistic, and deliberately not rolled back on failure: this is a display preference, and a
   * view that snaps back under the user mid-interaction is worse than one that is briefly out of
   * sync with a row nobody else is reading. The next load reconciles it.
   */
  const setDefaultView = useCallback(
    async (boardId: string, view: ViewName) => {
      setBoards((prev) => prev.map((b) => (b.id === boardId ? { ...b, defaultView: view } : b)))
      if (!hasSession) return
      const membershipId = boards.find((b) => b.id === boardId)?.membershipId
      if (!membershipId) return
      markWrites([membershipId])
      await supabase.from('board_memberships').update({ default_view: view }).eq('id', membershipId)
    },
    [boards, hasSession, markWrites],
  )

  // Resolved rather than stored, so a remembered id that has gone away degrades to another board
  // instead of a blank screen — and so the answer cannot drift from the list it is derived from.
  const selectedBoardId = resolveSelection(boards, remembered)

  return {
    boards,
    selectedBoardId,
    selectBoard,
    createBoard,
    deleteBoard,
    renameBoard,
    setDefaultView,
    loading,
    error,
    offline,
    fallbackReason,
    reload,
    lostAccess,
    dismissLostAccess,
  }
}
