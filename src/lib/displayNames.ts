import type { ThemeName, ViewName } from '../types/task'

/**
 * The one name each Theme and each View goes by, wherever a person reads it: the Settings Theme
 * switcher, the View switcher, the default-view choice, the command palette, the shortcuts help and
 * the landing page (#800). Each list is in the order those controls show it.
 *
 * Only the labels are shown. The keys are what `user_settings` and the saved View store, and they
 * never change: the `kanban` View is called "Kanban" so it is never confused with the Board it
 * shows, and a stored `brutal` still loads as Neon-Brutalist.
 */
export const THEME_OPTIONS: readonly { key: ThemeName; label: string }[] = [
  { key: 'cork', label: 'Cork' },
  { key: 'brutal', label: 'Neon-Brutalist' },
  { key: 'glass', label: 'Aurora-Glass' },
]

export const VIEW_OPTIONS: readonly { key: ViewName; label: string }[] = [
  { key: 'calendar', label: 'Calendar' },
  { key: 'week', label: 'Week' },
  { key: 'agenda', label: 'Agenda' },
  { key: 'kanban', label: 'Kanban' },
]
