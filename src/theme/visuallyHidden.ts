import type { CSSProperties } from 'react'

/**
 * Text for assistive technology only: kept in the accessibility tree, clipped to nothing on
 * screen. Never `display: none` or `visibility: hidden`, which remove it from the tree too.
 */
export const VISUALLY_HIDDEN: CSSProperties = {
  position: 'absolute',
  width: 1,
  height: 1,
  overflow: 'hidden',
  clip: 'rect(0 0 0 0)',
  whiteSpace: 'nowrap',
  margin: -1,
}
