import { describe, expect, it } from 'vitest'
import { installAppearance, uninstallAppearance } from './appearance'

describe('uninstallAppearance', () => {
  // jsdom 31.3 has its own `matchMedia`: an accessor on `window`, answering against a 1024px
  // viewport. Deleting it would leave later tests in the file in a browser with no `matchMedia`.
  it("puts back jsdom's own matchMedia", () => {
    const own = Object.getOwnPropertyDescriptor(window, 'matchMedia')
    expect(Object.keys(own ?? {})).toContain('get')
    const jsdomMatchMedia = window.matchMedia

    installAppearance({ script: false, prefersDark: true })
    expect(window.matchMedia('(prefers-color-scheme: dark)').matches).toBe(true)
    uninstallAppearance()

    expect(Object.getOwnPropertyDescriptor(window, 'matchMedia')).toEqual(own)
    expect(window.matchMedia).toBe(jsdomMatchMedia)
    expect(window.matchMedia('(prefers-color-scheme: dark)').matches).toBe(false)
  })
})
