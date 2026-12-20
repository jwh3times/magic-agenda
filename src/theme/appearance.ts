import { useCallback, useSyncExternalStore } from 'react'

/**
 * Appearance (CONTEXT.md, #803): System, Light or Dark for the pages outside a Board. It is
 * stored and resolved by `public/appearance.js`, which runs before first paint and exposes itself
 * on `window`; this file is how the app reads it. BoardPage, Settings and Admin follow the
 * Account's Theme instead and never read this.
 */
export type Appearance = 'system' | 'light' | 'dark'
export type ResolvedAppearance = 'light' | 'dark'

export const APPEARANCES: readonly Appearance[] = ['system', 'light', 'dark']

export const APPEARANCE_NAMES: Record<Appearance, string> = {
  system: 'System',
  light: 'Light',
  dark: 'Dark',
}

interface AppearanceModule {
  get(): Appearance
  resolved(): ResolvedAppearance
  set(value: Appearance): void
  subscribe(listener: () => void): () => void
}

declare global {
  interface Window {
    __magicAgendaAppearance?: AppearanceModule
  }
}

const installedAppearance = (): AppearanceModule | undefined => window.__magicAgendaAppearance

const subscribe = (listener: () => void) => installedAppearance()?.subscribe(listener) ?? (() => {})

/**
 * What System resolves to without the script, which an offline launch runs without: the service
 * worker never serves it. It matches `src/index.css`, whose page fill follows
 * `prefers-color-scheme` when the root is unmarked, so the palette and the fill agree.
 */
function deviceAppearance(): ResolvedAppearance {
  if (typeof window.matchMedia !== 'function') return 'dark'
  // The same question the script asks, so the two cannot disagree about a device.
  return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'
}

export interface AppearanceState {
  appearance: Appearance
  resolved: ResolvedAppearance
  /** Absent when the pre-paint script never ran: the pages follow the device, unchangeably. */
  setAppearance?: (value: Appearance) => void
}

/** The visitor's Appearance and what it resolves to, kept current as either changes. */
export function useAppearance(): AppearanceState {
  const appearance = useSyncExternalStore(subscribe, () => installedAppearance()?.get() ?? 'system')
  const resolved = useSyncExternalStore(
    subscribe,
    () => installedAppearance()?.resolved() ?? deviceAppearance(),
  )
  const set = useCallback((value: Appearance) => installedAppearance()?.set(value), [])
  return { appearance, resolved, setAppearance: installedAppearance() ? set : undefined }
}
