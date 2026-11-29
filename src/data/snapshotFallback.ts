/**
 * The PostgREST retry setting for every read that falls back to a snapshot (#699): pass it to
 * `.retry()`. postgrest-js retries a failed GET after 1 s, 2 s and 4 s by default. Boot runs two
 * rounds of these reads one after the other (settings and the Board list, then labels and Tasks), so
 * an unreachable Supabase held the offline Board back for about 14 s. The snapshot is the answer to
 * that failure, and its recovery is already handled: offline mode reloads on `online`, on tab focus
 * and on every realtime reconnect (`useSyncedTable`). This also drops the library's retry of a 503
 * (PostgREST's schema cache still loading) or a 520 (a Cloudflare timeout), so such a response
 * falls back to the snapshot, or shows the error screen when there is none, instead of waiting. Reads with no snapshot,
 * including export and Completion History through `loadBoardTasks`, keep the retry.
 */
export const SNAPSHOT_READ_RETRY = false

/** Why a live read fell back to a local snapshot. */
export type SnapshotFallbackReason = 'network' | 'auth' | 'request-error'

/**
 * Classify the final Supabase/PostgREST response without depending on vendor message prose.
 * postgrest-js resolves transport failures with status 0; HTTP failures keep their real status.
 */
export function snapshotFallbackReason(status: number): SnapshotFallbackReason {
  if (status === 0) return 'network'
  if (status === 401 || status === 403) return 'auth'
  return 'request-error'
}

/** Pick the most actionable reason when several Board reads fell back independently. */
export function dominantSnapshotFallbackReason(
  reasons: readonly (SnapshotFallbackReason | null)[],
): SnapshotFallbackReason | null {
  if (reasons.includes('auth')) return 'auth'
  if (reasons.includes('request-error')) return 'request-error'
  if (reasons.includes('network')) return 'network'
  return null
}
