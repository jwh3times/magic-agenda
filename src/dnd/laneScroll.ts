/**
 * Puts drop lanes back where a drag found them (#595).
 *
 * Every lane's card list scrolls on its own, and during a drag dnd-kit's auto-scroll scrolls
 * whichever lane is under the pointer, while a hover also moves the card into each lane it crosses
 * and back out. Nothing scrolls them back, so a fast sweep across crowded Calendar days left the
 * crossed cells scrolled, with a card's title partly hidden. The drag records every lane when it
 * starts and restores them when it ends.
 */

/** Marks a drop lane's scroll container. Its value is the lane id the drag logic uses. */
export const LANE_ATTRIBUTE = 'data-drop-lane'

interface LanePosition {
  readonly lane: string
  readonly element: HTMLElement
  readonly scrollTop: number
}

export type LaneScrollSnapshot = readonly LanePosition[]

/** Records the scroll position of every mounted drop lane. */
export function snapshotLaneScroll(): LaneScrollSnapshot {
  return [...document.querySelectorAll<HTMLElement>(`[${LANE_ATTRIBUTE}]`)].map((element) => ({
    lane: element.getAttribute(LANE_ATTRIBUTE) ?? '',
    element,
    scrollTop: element.scrollTop,
  }))
}

/**
 * Puts every recorded lane back to its recorded position, except `keep`: the lane a dropped card
 * settled in keeps the scroll the drag left, since that is where the person put the card. A cancel
 * passes `null` and restores them all. A lane that has unmounted since the snapshot is skipped.
 */
export function restoreLaneScroll(snapshot: LaneScrollSnapshot, keep: string | null): void {
  for (const { lane, element, scrollTop } of snapshot) {
    if (lane !== keep && element.isConnected) element.scrollTop = scrollTop
  }
}
