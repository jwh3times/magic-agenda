import { describe, expect, it } from 'vitest'
import { contrast, over, parseColor, type RGB } from '../test/contrast'
import { PUBLIC_PALETTES, type PublicPalette } from './publicPalette'
import STYLESHEET from '../index.css?raw'

/**
 * Every page that will follow Appearance, and the shared pieces they draw with (#801), as source
 * text. A colour written into one of these instead of read from the palette is a colour Appearance
 * cannot swap.
 */
const PUBLIC_SOURCES = import.meta.glob<string>(
  [
    '../pages/authChrome.ts',
    '../pages/AuthCard.tsx',
    '../pages/Landing.tsx',
    '../pages/Login.tsx',
    '../pages/AuthCallback.tsx',
    '../pages/AuthConfirm.tsx',
    '../pages/ResetPassword.tsx',
    '../pages/InvitePage.tsx',
    '../pages/UnsubscribePage.tsx',
    '../pages/PageLoadFailed.tsx',
    '../pages/Privacy.tsx',
    '../pages/Terms.tsx',
    '../components/LegalLayout.tsx',
    '../components/Spinner.tsx',
    '../components/AppearanceMenu.tsx',
    '../auth/MfaChallenge.tsx',
  ],
  { query: '?raw', import: 'default', eager: true },
)

/**
 * Hex colours of every length, the CSS colour functions, and the named colours a hand-written style
 * reaches for, written as a whole value (`'white'`) or as the last word of one (`'1px solid white'`).
 * Named colours match in any case. `transparent`, `inherit` and `currentColor` are not page
 * colours and are allowed.
 */
const COLOUR =
  /#(?:[0-9a-f]{8}|[0-9a-f]{6}|[0-9a-f]{4}|[0-9a-f]{3})\b|\b(?:rgba?|hsla?|hwb|lab|lch|oklab|oklch|color-mix)\(|['"` ](?:white|black|gray|grey|silver|red|orange|yellow|green|blue|navy|purple|violet|indigo|pink)['"`]/gi

/**
 * Comments are dropped first, so an issue reference such as `#131` is not read as a colour. A `//`
 * after a colon is kept, so a URL in a string survives. Known blind spot: a string holding `/*` or
 * a bare `//` would hide what follows it; none of the scanned files has one.
 */
function colourLiterals(source: string): string[] {
  const code = source.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:])\/\/.*$/gm, '$1')
  return [...code.matchAll(COLOUR)].map((m) => m[0])
}

describe('the public pages take their colours from the palette', () => {
  // A glob that matches nothing is silent, so a renamed page would drop out of the check unseen.
  it('finds every file it is meant to check', () => {
    expect(Object.keys(PUBLIC_SOURCES)).toHaveLength(16)
  })

  it.each(Object.entries(PUBLIC_SOURCES))('%s writes no colour of its own', (_file, source) => {
    expect(colourLiterals(source)).toEqual([])
  })

  // Opacity multiplies whatever sits under it, so faded text has no contrast the palette can hold;
  // secondary text is `mutedText` instead (#803, as the Board's `mutedFg` in #624). A disabled
  // button may still fade, since WCAG exempts it, and it does so by a condition, which this allows.
  it.each(Object.entries(PUBLIC_SOURCES))('%s fades nothing with a fixed opacity', (_f, source) => {
    expect(source.match(/opacity:\s*0?\.\d+\s*[,}\n]/g) ?? []).toEqual([])
  })

  it('reads a comment as a comment and a string as a colour', () => {
    expect(colourLiterals("// see #131\nconst c = '#a78bfa' /* #499 */")).toEqual(['#a78bfa'])
    expect(colourLiterals("const u = 'https://x.test'; const c = 'rgba(0,0,0,.5)'")).toEqual([
      'rgba(',
    ])
    expect(colourLiterals("a: '#fff8', b: 'oklch(70% .1 280)', c: '1px solid white'")).toEqual([
      '#fff8',
      'oklch(',
      " white'",
    ])
    expect(colourLiterals("a: '#11223344', b: 'Navy'")).toEqual(['#11223344', "'Navy'"])
    expect(
      colourLiterals("c: 'transparent', d: 'inherit', e: 'currentColor', f: 'whitespace'"),
    ).toEqual([])
  })

  // Spelled out here, not read from the pattern, so dropping a name from the pattern fails.
  it.each([
    'white',
    'black',
    'gray',
    'grey',
    'silver',
    'red',
    'orange',
    'yellow',
    'green',
    'blue',
    'navy',
    'purple',
    'violet',
    'indigo',
    'pink',
  ])('reads the named colour %s as a colour', (name) => {
    expect(colourLiterals(`color: '${name}'`)).toEqual([`'${name}'`])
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
    ['muted text on the page', p.mutedText, page],
    ['muted text on a card', p.mutedText, card],
    ['success on a card', p.successFg, card],
    ['an error on a card', p.errorFg, card],
    ['an invitation error on a card', p.inviteErrorFg, card],
    ['a two-factor error on a card', p.twoFactorErrorFg, card],
    ['text on a selected landing Theme chip', p.text, over(p.accentSoft, page)],
    ['the accent foreground on the accent', p.accentFg, over(p.accent, page)],
  ]
}

it('has a palette for each resolved Appearance', () => {
  expect(Object.keys(PUBLIC_PALETTES).sort()).toEqual(['dark', 'light'])
})

// `src/index.css` paints the page before React and the `<noscript>` page, so it repeats the
// palettes' colours in CSS. A palette change that missed it would flash the old fill on every load.
it.each(Object.entries(PUBLIC_PALETTES))(
  'the stylesheet paints with the %s palette',
  (_name, palette) => {
    const css = STYLESHEET.toLowerCase()
    for (const colour of [palette.pageBg, palette.text, palette.mutedText]) {
      expect(css).toContain(colour.toLowerCase())
    }
  },
)

it.each([
  ['the page before any mark', String.raw`^body \{[^}]*background: (#[0-9a-f]+);`, 'dark'],
  [
    'a light device before any mark',
    String.raw`@media \(prefers-color-scheme: light\) \{\s*body \{\s*background: (#[0-9a-f]+);`,
    'light',
  ],
  [
    'a Dark mark',
    String.raw`:root\[data-appearance='dark'\] body \{\s*background: (#[0-9a-f]+);`,
    'dark',
  ],
  [
    'a Light mark',
    String.raw`:root\[data-appearance='light'\] body \{\s*background: (#[0-9a-f]+);`,
    'light',
  ],
] as const)('the stylesheet fills %s with the %s palette', (_rule, pattern, scheme) => {
  const fill = new RegExp(pattern, 'mi').exec(STYLESHEET)?.[1]
  expect(fill?.toLowerCase()).toBe(PUBLIC_PALETTES[scheme].pageBg.toLowerCase())
})

it('reads the stylesheet it checks', () => {
  expect(STYLESHEET).toContain('.noscript-page')
})

describe.each(Object.entries(PUBLIC_PALETTES))('the %s palette', (_name, palette) => {
  it.each(textPairs(palette))('%s meets 4.5:1', (_label, fg, under) => {
    expect(contrast(over(fg, under), under)).toBeGreaterThanOrEqual(4.5)
  })
})
