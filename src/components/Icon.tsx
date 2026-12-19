import { ICON_PATHS, type IconName } from './iconPaths'

interface IconProps {
  name: IconName
  /** Rendered width and height in pixels; the artwork keeps its 24 px grid. */
  size?: number
}

/**
 * One icon of the UI set, inline in `currentColor`, so it takes the colour of the text around it
 * in every Theme. Never a sprite with `<use>`, like the install section's pictures: an inline path
 * needs no request to draw offline.
 *
 * Always hidden from assistive technology, so the control it sits in must carry the name, through
 * its text or its `aria-label`; an icon-only control must also carry a `title` for pointer users.
 */
export function Icon({ name, size = 16 }: IconProps) {
  return (
    <svg
      aria-hidden="true"
      focusable="false"
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      style={{ flex: 'none', display: 'block' }}
    >
      <path d={ICON_PATHS[name]} />
    </svg>
  )
}
