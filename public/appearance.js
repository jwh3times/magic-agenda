// The Appearance module (#803): System, Light or Dark for the pages outside a Board (CONTEXT.md).
// It is the one place that knows the storage key and the rules, and it does three things:
//
// - Before first paint, it marks the document root `data-appearance="light"` or `"dark"`, so
//   `src/index.css` can paint the page background and nothing flashes the other way. That is why
//   it is a blocking, same-origin classic script in `index.html`'s head, like
//   `auth-token-bootstrap.js`: the CSP's `script-src 'self'` already allows it, and it must run
//   before the app's module bundle.
// - It keeps the root in step: on System, a change in the device's `prefers-color-scheme` re-marks
//   it live.
// - It exposes `window.__magicAgendaAppearance` (`get`, `resolved`, `set`, `subscribe`), which is
//   all the app reads it through (`src/theme/appearance.ts`).
//
// The value lives on this device only (`localStorage`), never in the Account. Storage that is
// blocked, unreadable or holds anything but the three values means System, and a choice the
// browser cannot store still holds for the rest of the visit. The Board, Settings and Admin follow
// the Account's Theme and ignore the mark. `scripts/appearance.test.mjs` runs this file the way a
// browser does (`npm run test:scripts`).
;(function () {
  const KEY = 'ma-appearance'
  const VALUES = ['system', 'light', 'dark']
  // Absent in a browser that cannot answer it (and in jsdom). The stylesheet's default page is
  // Dark, so System resolves to Dark there too.
  const media =
    typeof window.matchMedia === 'function'
      ? window.matchMedia('(prefers-color-scheme: dark)')
      : null

  function read() {
    try {
      const stored = window.localStorage.getItem(KEY)
      return VALUES.includes(stored) ? stored : 'system'
    } catch {
      return 'system'
    }
  }

  let preference = read()

  function resolved() {
    if (preference !== 'system') return preference
    return !media || media.matches ? 'dark' : 'light'
  }

  function apply() {
    document.documentElement.setAttribute('data-appearance', resolved())
  }

  const listeners = new Set()

  function changed() {
    apply()
    for (const listener of listeners) listener()
  }

  function set(value) {
    if (!VALUES.includes(value)) throw new Error(`Appearance must be one of ${VALUES.join(', ')}`)
    preference = value
    try {
      window.localStorage.setItem(KEY, value)
    } catch {
      // Storage blocked or full: the choice still holds for this visit.
    }
    changed()
  }

  function subscribe(listener) {
    listeners.add(listener)
    return () => listeners.delete(listener)
  }

  media?.addEventListener('change', () => {
    if (preference === 'system') changed()
  })

  apply()

  Object.defineProperty(window, '__magicAgendaAppearance', {
    configurable: true,
    value: Object.freeze({
      get: () => preference,
      resolved,
      set,
      subscribe,
    }),
  })
})()
