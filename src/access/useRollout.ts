import { useFlags } from './useFlags'
import { useRole } from './useRole'

/** The feature flags that gate a staged rollout. */
export type RolloutFlag = 'board-sharing' | 'daily-agenda'

/**
 * Whether a feature behind a staged rollout is shown: to administrators always, and to everyone
 * once its flag is enabled (#443, #770).
 *
 * A feature flag here is global — one `enabled` boolean, no per-account targeting — so the flag
 * alone cannot express "admins first, then everyone". Showing the feature to admins
 * unconditionally is that first stage: it begins when the feature ships, the flag is the second
 * stage, and neither needs a code change later.
 *
 * Like every flag, this is UI-only. The commands, policies and senders behind a feature hold for
 * everyone regardless of it.
 */
export function useRollout(flag: RolloutFlag): boolean {
  const { isAdmin } = useRole()
  const { isEnabled } = useFlags()
  return isAdmin || isEnabled(flag)
}
