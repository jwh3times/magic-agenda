/**
 * The UI icon set's artwork (#798, #802): the brand kit's icons, copied from
 * `design/brand-kit/ui/*.svg`, each drawn on a 24 px grid for 2 px round strokes. `Icon` renders
 * them.
 */
export const ICON_PATHS = {
  search: 'M18 10.5A7.5 7.5 0 1 1 3 10.5A7.5 7.5 0 1 1 18 10.5 M16 16L21 21',
  add: 'M4 12H20 M12 4V20',
  close: 'M5 5L19 19M19 5L5 19',
  done: 'M3 12L9 18L21 5',
  pin: 'M9 3H19L17 6V10L21 14H5L9 10V3 M13 14V22',
} as const

export type IconName = keyof typeof ICON_PATHS

export const ICON_NAMES = Object.keys(ICON_PATHS) as IconName[]
