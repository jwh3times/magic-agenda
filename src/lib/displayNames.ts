import type { ThemeName, ViewName } from '../types/task'

/** A Theme as a control offers it: the stored key, and the name a person reads. */
export interface ThemeOption {
  key: ThemeName
  label: string
}

/** A View as a control offers it: the stored key, and the name a person reads. */
export interface ViewOption {
  key: ViewName
  label: string
}

/**
 * The one name each Theme and each View goes by in the app's controls: the Settings Theme switcher,
 * the View switcher, the default-view choice, the command palette, the shortcuts help and the
 * landing page's Theme buttons (#800). Each list is in the order those controls show it, and the
 * number keys follow `VIEW_OPTIONS`' order. When renaming a label, follow the rename checklist
 * in the `displayNames.ts` bullet of `docs/agents/ui.md` for copies written by hand.
 *
 * Only the labels are shown. The keys are what `user_settings` and the saved View store, and they
 * never change: the `kanban` View is called "Kanban" so it is never confused with the Board it
 * shows, and a stored `brutal` still loads as Neon-Brutalist.
 */
export const THEME_OPTIONS: readonly ThemeOption[] = [
  { key: 'cork', label: 'Cork' },
  { key: 'brutal', label: 'Neon-Brutalist' },
  { key: 'glass', label: 'Aurora-Glass' },
]

export const VIEW_OPTIONS: readonly ViewOption[] = [
  { key: 'calendar', label: 'Calendar' },
  { key: 'week', label: 'Week' },
  { key: 'agenda', label: 'Agenda' },
  { key: 'kanban', label: 'Kanban' },
]
