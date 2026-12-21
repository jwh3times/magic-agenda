import source from '../../public/appearance.js?raw'

/**
 * Runs the real pre-paint Appearance script (`public/appearance.js`, #803) in jsdom, the way
 * `index.html` runs it before the app: after this, `window.__magicAgendaAppearance` is the module
 * the app reads, and the document root carries its mark.
 *
 * jsdom's own `matchMedia` answers every query against a fixed 1024px light viewport, so it is
 * replaced: `(prefers-color-scheme: dark)` answers `prefersDark`, and `setDevice` changes the
 * answer the way a device switching modes does. Every other query matches nothing.
 * `storage: 'blocked'` replaces `localStorage` with one that throws on every call, as a browser
 * that blocks storage does. Call `uninstallAppearance` in `afterEach`, which puts jsdom's own
 * `matchMedia` back.
 */
export function installAppearance({
  stored = null,
  storage = 'ok',
  prefersDark = false,
  script = true,
}: {
  stored?: string | null
  storage?: 'ok' | 'blocked'
  prefersDark?: boolean
  /** False leaves the script unrun, as an offline launch does: the worker never serves it. */
  script?: boolean
} = {}): { setDevice(dark: boolean): void } {
  if (storage === 'blocked') {
    const refuse = () => {
      throw new DOMException('The operation is insecure.', 'SecurityError')
    }
    Object.defineProperty(window, 'localStorage', {
      configurable: true,
      get: refuse,
    })
  } else if (stored !== null) {
    localStorage.setItem('ma-appearance', stored)
  }

  const listeners = new Set<(event: { matches: boolean }) => void>()
  const scheme = {
    media: '(prefers-color-scheme: dark)',
    matches: prefersDark,
    addEventListener: (_type: string, fn: (event: { matches: boolean }) => void) =>
      listeners.add(fn),
    removeEventListener: (_type: string, fn: (event: { matches: boolean }) => void) =>
      listeners.delete(fn),
  }
  Object.defineProperty(window, 'matchMedia', {
    configurable: true,
    writable: true,
    value: (query: string) =>
      query === scheme.media
        ? scheme
        : {
            media: query,
            matches: false,
            addEventListener() {},
            removeEventListener() {},
            addListener() {},
            removeListener() {},
          },
  })

  // Run as a classic script runs in the page: in this realm, whose globals are jsdom's `window`
  // and `document`. jsdom here does not execute `<script>` elements, and the app's tsconfig has no
  // types for `node:vm`, so the Function constructor is how the real file gets run.
  // oxlint-disable-next-line typescript/no-implied-eval, typescript/no-unsafe-call
  if (script) new Function(source)()

  return {
    setDevice(dark) {
      scheme.matches = dark
      for (const fn of listeners) fn({ matches: dark })
    },
  }
}

const baselineStorage = globalThis.localStorage
// jsdom's own `matchMedia`, an accessor on `window`, as it was before any test replaced it.
const baselineMatchMedia = Object.getOwnPropertyDescriptor(window, 'matchMedia')

/** Undoes `installAppearance`: the module, the root's mark, `matchMedia` and blocked storage. */
export function uninstallAppearance(): void {
  delete (window as { __magicAgendaAppearance?: unknown }).__magicAgendaAppearance
  if (baselineMatchMedia) Object.defineProperty(window, 'matchMedia', baselineMatchMedia)
  else delete (window as { matchMedia?: unknown }).matchMedia
  document.documentElement.removeAttribute('data-appearance')
  Object.defineProperty(window, 'localStorage', {
    configurable: true,
    writable: true,
    value: baselineStorage,
  })
}
