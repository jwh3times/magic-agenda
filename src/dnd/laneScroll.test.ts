import { afterEach, describe, expect, it } from 'vitest'
import { LANE_ATTRIBUTE, restoreLaneScroll, snapshotLaneScroll } from './laneScroll'

function lane(id: string, scrollTop = 0): HTMLElement {
  const el = document.createElement('div')
  el.setAttribute(LANE_ATTRIBUTE, id)
  el.scrollTop = scrollTop
  document.body.append(el)
  return el
}

afterEach(() => {
  document.body.replaceChildren()
})

describe('restoring lane scroll after a drag (#595)', () => {
  it('puts a lane the drag scrolled back where it was', () => {
    const crossed = lane('2026-07-02', 12)
    const snapshot = snapshotLaneScroll()

    crossed.scrollTop = 48
    restoreLaneScroll(snapshot, null)

    expect(crossed.scrollTop).toBe(12)
  })

  it('leaves the lane the card was dropped into where the drag left it', () => {
    const crossed = lane('2026-07-02')
    const destination = lane('2026-07-03')
    const snapshot = snapshotLaneScroll()

    crossed.scrollTop = 48
    destination.scrollTop = 42
    restoreLaneScroll(snapshot, '2026-07-03')

    expect(crossed.scrollTop).toBe(0)
    expect(destination.scrollTop).toBe(42)
  })

  it('skips a lane that has unmounted since the drag began', () => {
    const gone = lane('2026-07-02')
    const snapshot = snapshotLaneScroll()

    gone.remove()
    gone.scrollTop = 48
    restoreLaneScroll(snapshot, null)

    expect(gone.scrollTop).toBe(48)
  })
})
