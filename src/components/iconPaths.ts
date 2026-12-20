/**
 * The UI icon set's artwork (#798), each drawn on a 24 px grid for 2 px round strokes. `Icon`
 * renders them.
 *
 * Most are the brand kit's icons, copied from `design/brand-kit/ui/*.svg` (#802): change the kit,
 * then copy. The rest are drawn here to the kit's grid and stroke because the kit has none, and
 * each says so.
 */
export const ICON_PATHS = {
  search: 'M18 10.5A7.5 7.5 0 1 1 3 10.5A7.5 7.5 0 1 1 18 10.5 M16 16L21 21',
  add: 'M4 12H20 M12 4V20',
  close: 'M5 5L19 19M19 5L5 19',
  done: 'M3 12L9 18L21 5',
  pin: 'M9 3H19L17 6V10L21 14H5L9 10V3 M13 14V22',
  repeat: 'M4 10V8Q4 5 7 5H20L17 2 M20 5L17 8 M20 14V16Q20 19 17 19H4L7 16 M4 19L7 22',
  calendar:
    'M3 6Q3 4 5 4H19Q21 4 21 6V19Q21 21 19 21H5Q3 21 3 19Z M7 2V6 M17 2V6 M3 10H21 M8 15H10',
  week: 'M3 4H21V20H3Z M9 4V20 M15 4V20 M3 9H21',
  agenda: 'M4 6H5 M4 12H5 M4 18H5 M10 6H21 M10 12H21 M10 18H21',
  kanban: 'M4 4V15 M12 4V20 M20 4V11',
  inbox: 'M3 14L7 4H17L21 14V20H3Z M3 14H8L10 17H14L16 14H21',
  undo: 'M9 5L3 11L9 17 M3 11H15Q21 11 21 19',
  archive: 'M3 4H21V9H3Z M5 9V20H19V9 M10 13H14',
  move: 'M3 12H21 M12 3V21 M6 9L3 12L6 15 M18 9L21 12L18 15 M9 6L12 3L15 6 M9 18L12 21L15 18',
  /** Drawn here: Appearance's System (#803), a screen on its stand. */
  monitor: 'M4 4H20V16H4Z M8 20H16 M12 16V20',
  /** Drawn here: Appearance's Light (#803), a disc with eight rays. */
  sun: 'M16 12A4 4 0 1 1 8 12A4 4 0 1 1 16 12 M12 2V4 M12 20V22 M2 12H4 M20 12H22 M4.9 4.9L6.3 6.3 M17.7 17.7L19.1 19.1 M4.9 19.1L6.3 17.7 M17.7 6.3L19.1 4.9',
  /** Drawn here: Appearance's Dark (#803), a crescent. */
  moon: 'M12 3A6 6 0 0 0 21 12A9 9 0 1 1 12 3Z',
} as const

export type IconName = keyof typeof ICON_PATHS

export const ICON_NAMES = Object.keys(ICON_PATHS) as IconName[]
