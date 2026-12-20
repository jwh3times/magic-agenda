// The pre-paint Appearance script (#803), run the way the browser runs it: as a classic script in
// a window of its own, before any app code. Each run gets fake storage, a fake `matchMedia` and a
// fake document root, so a test controls what the device prefers and what this device stored.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { runInNewContext } from 'node:vm'

const source = readFileSync(new URL('../public/appearance.js', import.meta.url), 'utf8')
const KEY = 'ma-appearance'

/**
 * A browser the script can run in. `stored` is what this device holds under the Appearance key;
 * `storage: 'blocked'` makes every storage access throw, as a browser that blocks storage does.
 * `prefersDark` is the device's colour-scheme preference, which `setDevice` changes later.
 */
function browser({ stored = null, storage = 'ok', prefersDark = false, media = true } = {}) {
  const values = new Map(stored === null ? [] : [[KEY, stored]])
  const localStorage = {
    getItem: (k) => (values.has(k) ? values.get(k) : null),
    setItem: (k, v) => void values.set(k, String(v)),
    removeItem: (k) => void values.delete(k),
  }
  const listeners = new Set()
  const query = {
    media: '(prefers-color-scheme: dark)',
    matches: prefersDark,
    addEventListener: (type, fn) => type === 'change' && listeners.add(fn),
    removeEventListener: (type, fn) => listeners.delete(fn),
  }
  const attributes = new Map()
  const documentElement = {
    setAttribute: (name, value) => void attributes.set(name, String(value)),
    getAttribute: (name) => (attributes.has(name) ? attributes.get(name) : null),
  }
  const document = { documentElement }
  const window = { document }
  if (media) {
    window.matchMedia = (text) => {
      assert.equal(text, '(prefers-color-scheme: dark)')
      return query
    }
  }
  Object.defineProperty(window, 'localStorage', {
    get() {
      if (storage === 'blocked') throw new Error('storage is blocked')
      return localStorage
    },
  })

  runInNewContext(source, { window, document })

  return {
    api: window.__magicAgendaAppearance,
    root: () => documentElement.getAttribute('data-appearance'),
    stored: () => (values.has(KEY) ? values.get(KEY) : null),
    setDevice(dark) {
      query.matches = dark
      for (const fn of listeners) fn({ matches: dark, media: query.media })
    },
  }
}

test('with nothing stored, the root takes the device preference before the app runs', () => {
  assert.equal(browser({ prefersDark: true }).root(), 'dark')
  assert.equal(browser({ prefersDark: false }).root(), 'light')
})

test('a stored Light or Dark overrides the device', () => {
  assert.equal(browser({ stored: 'light', prefersDark: true }).root(), 'light')
  assert.equal(browser({ stored: 'dark', prefersDark: false }).root(), 'dark')
  assert.equal(browser({ stored: 'system', prefersDark: true }).root(), 'dark')
})

test('an unknown stored value, or storage that throws, means System', () => {
  for (const stored of ['sepia', '', 'Light', '"dark"']) {
    const page = browser({ stored, prefersDark: true })
    assert.equal(page.root(), 'dark', `stored ${JSON.stringify(stored)}`)
    assert.equal(page.api.get(), 'system')
  }
  const blocked = browser({ storage: 'blocked', prefersDark: false })
  assert.equal(blocked.root(), 'light')
  assert.equal(blocked.api.get(), 'system')
})

test('choosing a value stores it and marks the root; System follows the device again', () => {
  const page = browser({ prefersDark: true })
  page.api.set('light')
  assert.equal(page.stored(), 'light')
  assert.equal(page.api.get(), 'light')
  assert.equal(page.root(), 'light')

  page.api.set('system')
  assert.equal(page.stored(), 'system')
  assert.equal(page.api.get(), 'system')
  assert.equal(page.root(), 'dark')
})

test('a choice the browser cannot store still holds for this visit', () => {
  const page = browser({ storage: 'blocked', prefersDark: false })
  assert.doesNotThrow(() => page.api.set('dark'))
  assert.equal(page.api.get(), 'dark')
  assert.equal(page.root(), 'dark')
})

test('on System, a change on the device updates the root and tells subscribers', () => {
  const page = browser({ prefersDark: false })
  const seen = []
  const unsubscribe = page.api.subscribe(() => seen.push([page.api.get(), page.api.resolved()]))
  assert.equal(page.api.resolved(), 'light')

  page.setDevice(true)
  assert.equal(page.root(), 'dark')
  assert.deepEqual(seen, [['system', 'dark']])

  page.api.set('light')
  assert.deepEqual(seen.at(-1), ['light', 'light'])

  unsubscribe()
  page.api.set('dark')
  assert.equal(seen.length, 2)
})

test('a chosen Light or Dark ignores a change on the device', () => {
  const page = browser({ stored: 'light', prefersDark: false })
  let notified = 0
  page.api.subscribe(() => notified++)
  page.setDevice(true)
  assert.equal(page.root(), 'light')
  assert.equal(page.api.resolved(), 'light')
  // Nothing the page shows changed, so nothing is told to redraw.
  assert.equal(notified, 0)
})

// The stylesheet's default page is Dark, and `prefers-color-scheme: light` is what makes it light,
// so a browser that cannot answer the query gets Dark from both.
test('a browser without matchMedia resolves System to Dark and still takes a choice', () => {
  const page = browser({ media: false })
  assert.equal(page.root(), 'dark')
  page.api.set('light')
  assert.equal(page.root(), 'light')
})

test('only the three values can be chosen', () => {
  const page = browser({ stored: 'dark' })
  assert.throws(() => page.api.set('sepia'), /Appearance/)
  assert.equal(page.api.get(), 'dark')
  assert.equal(page.stored(), 'dark')
})
