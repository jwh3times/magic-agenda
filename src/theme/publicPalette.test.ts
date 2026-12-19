import { describe, expect, it } from 'vitest'
import { contrast, over, parseColor, type RGB } from '../test/contrast'
import { PUBLIC_PALETTES, type PublicPalette } from './publicPalette'

/**
 * Every page that will follow Appearance, and the shared pieces they draw with (#801), as source
 * text. A colour written into one of these instead of read from the palette is a colour Appearance
 * cannot swap.
 */
const PUBLIC_SOURCES = import.meta.glob<string>(
  [
    '../pages/authChrome.ts',
    '../pages/Landing.tsx',
    '../pages/Login.tsx',
    '../pages/AuthCallback.tsx',
    '../pages/AuthConfirm.tsx',
    '../pages/ResetPassword.tsx',
    '../pages/InvitePage.tsx',
    '../pages/UnsubscribePage.tsx',
    '../pages/Privacy.tsx',
    '../pages/Terms.tsx',
    '../components/LegalLayout.tsx',
    '../components/Spinner.tsx',
    '../auth/MfaChallenge.tsx',
  ],
  { query: '?raw', import: 'default', eager: true },
)

/**
 * Colours that belong to someone else's brand, not to the page: Google's sign-in button and its
 * four-colour mark, which Google's branding guidelines fix whatever the page around them is.
 */
const BRAND_COLOURS: Record<string, string[]> = {
  '../pages/Login.tsx': ['#4285F4', '#34A853', '#FBBC05', '#EA4335', '#fff', '#1f1f1f'],
}

/** Comments are dropped first, so an issue reference such as `#131` is not read as a colour. */
function colourLiterals(source: string): string[] {
  const code = source.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:])\/\/.*$/gm, '$1')
  return [
    ...code.matchAll(/#[0-9a-fA-F]{3}(?:[0-9a-fA-F]{3})?(?:[0-9a-fA-F]{2})?\b|(?:rgb|hsl)a?\(/g),
  ].map((m) => m[0])
}

describe('the public pages take their colours from the palette', () => {
  // A glob that matches nothing is silent, so a renamed page would drop out of the check unseen.
  it('finds every file it is meant to check', () => {
    expect(Object.keys(PUBLIC_SOURCES)).toHaveLength(13)
  })

  it.each(Object.entries(PUBLIC_SOURCES))('%s writes no colour of its own', (file, source) => {
    const allowed = BRAND_COLOURS[file] ?? []
    expect(colourLiterals(source).filter((c) => !allowed.includes(c))).toEqual([])
  })

  it('reads a comment as a comment and a string as a colour', () => {
    expect(colourLiterals("// see #131\nconst c = '#a78bfa' /* #499 */")).toEqual(['#a78bfa'])
    expect(colourLiterals("const u = 'https://x.test'; const c = 'rgba(0,0,0,.5)'")).toEqual([
      'rgba(',
    ])
  })
})

/**
 * Text that must stay readable (WCAG AA, 4.5:1), each over the opaque surface it is drawn on: the
 * page, a translucent card over the page, or a translucent field over the card. A Light palette
 * gets the same checks the moment it is added.
 */
function textPairs(p: PublicPalette): [string, string, RGB][] {
  const page = parseColor(p.pageBg)[0]
  const card = over(p.cardBg, page)
  const field = over(p.fieldBg, card)
  return [
    ['text on the page', p.text, page],
    ['legal text on the page', p.legalText, page],
    ['a link on the page', p.link, page],
    ['text on a card', p.text, card],
    ['a link on a card', p.link, card],
    ['text in a field', p.text, field],
    ['success on a card', p.successFg, card],
    ['an error on a card', p.errorFg, card],
    ['an invitation error on a card', p.inviteErrorFg, card],
    ['a two-factor error on a card', p.twoFactorErrorFg, card],
    ['the accent foreground on the accent', p.accentFg, parseColor(p.accent)[0]],
  ]
}

describe.each(Object.entries(PUBLIC_PALETTES))('the %s palette', (_name, palette) => {
  it.each(textPairs(palette))('%s meets 4.5:1', (_label, fg, under) => {
    expect(contrast(over(fg, under), under)).toBeGreaterThanOrEqual(4.5)
  })
})
