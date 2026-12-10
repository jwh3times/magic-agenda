import { useRollout } from './useRollout'

/**
 * Whether the Board-sharing UI is shown (#443): to administrators always, and to everyone once the
 * `board-sharing` flag is enabled. `useRollout` holds why the rollout takes that shape.
 *
 * The commands and policies behind sharing hold for everyone regardless; a non-admin who is
 * invited can accept and use a shared Board before the flag is on, they simply do not see the
 * membership controls yet.
 */
export function useBoardSharing(): boolean {
  return useRollout('board-sharing')
}
