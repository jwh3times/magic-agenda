import { useAuth } from './AuthProvider'
import { useOnline } from '../lib/useOnline'
import { hasAnyBoardSnapshot } from '../data/snapshot'
import { readLastUserId } from '../lib/lastUser'

/**
 * Whether this visit reads the last-known Board offline instead of going to sign-in: no session,
 * the browser reports offline, no password is owed, and this device holds a Board snapshot for the
 * last-known user. `/` and every `ProtectedRoute` page share this one condition; when they each
 * kept a copy, the copies diverged once and the board was unreachable from `/` offline.
 *
 * Not an authorization decision: the data is already on this device, and every write offline
 * fails regardless. It also needs no settled session read, which is why the routes check it
 * before `loading` (#740). The read can take about 25 s offline while GoTrue retries an expired
 * token's refresh. A session it ends in turns this off, and the usual guards then decide.
 */
export function useOfflineBoardFallback(): boolean {
  const { session, passwordRecovery } = useAuth()
  const online = useOnline()
  return !session && !online && !passwordRecovery && hasAnyBoardSnapshot(readLastUserId())
}
