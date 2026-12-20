import { useCallback, useSyncExternalStore } from 'react'

/**
 * Appearance (CONTEXT.md, #803): System, Light or Dark for the pages outside a Board. The rules
 * and the storage live in one place, `public/appearance.js`, which runs before first paint and
 * exposes them on `window`; this file is how the app reads them. BoardPage, Settings and Admin
 * follow the Account's Theme instead and never read this.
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

const module = (): AppearanceModule | undefined => window.__magicAgendaAppearance

const subscribe = (listener: () => void) => module()?.subscribe(listener) ?? (() => {})

export interface AppearanceState {
  appearance: Appearance
  resolved: ResolvedAppearance
  /** Absent when the pre-paint script never ran, which leaves the pages Dark and unchangeable. */
  setAppearance?: (value: Appearance) => void
}

/** The visitor's Appearance and what it resolves to, kept current as either changes. */
export function useAppearance(): AppearanceState {
  const appearance = useSyncExternalStore(subscribe, () => module()?.get() ?? 'system')
  const resolved = useSyncExternalStore(subscribe, () => module()?.resolved() ?? 'dark')
  const set = useCallback((value: Appearance) => module()?.set(value), [])
  return { appearance, resolved, setAppearance: module() ? set : undefined }
}
