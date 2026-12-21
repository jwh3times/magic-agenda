import { useAppearance, type ResolvedAppearance } from './appearance'

/**
 * The public-page palette: every colour the pages outside a Board draw with (#801). Those pages
 * are Landing, Login, AuthCallback, AuthConfirm, ResetPassword, InvitePage, UnsubscribePage,
 * Privacy, Terms and the two-factor challenge, plus the shared pieces they use (`AuthCard`, `authChrome`,
 * `LegalLayout`, `Spinner`). BoardPage, Settings and Admin follow the Account's Theme instead
 * (`themeConf`). One piece crosses over: `Spinner` is also the loading screen of BoardPage,
 * Settings and Admin, shown before the Account's Theme has loaded, so it follows Appearance there
 * too, as the page background under it does (#803).
 *
 * There is one palette per resolved Appearance (CONTEXT.md, #803): Dark, the navy the pages always
 * had, and Light, warm white with ink text. Read it through `usePublicPalette()`, never by
 * importing `PUBLIC_PALETTES.dark` into a page: the hook is the one place that decides which
 * palette is in effect. `src/index.css` repeats the two page fills for the moment before React
 * paints, and for the `<noscript>` page.
 *
 * `src/theme/publicPalette.test.ts` fails on any colour written straight into one of those files,
 * and on secondary text faded with a fixed `opacity`. It holds each palette's text, muted text,
 * links and messages to WCAG AA on the surfaces they sit on.
 */
export interface PublicPalette {
  /** The CSS `color-scheme` the page declares, so native controls and scrollbars match it. */
  scheme: ResolvedAppearance
  /** The lockup the page shows: multicolour on Dark, ink on Light, so the logo always has contrast. */
  logo: 'color' | 'ink'
  /** The page fill, under the glow. */
  pageBg: string
  /** The accent glow at the top of the auth pages and the landing page. */
  pageGlow: string
  /** Body text, field text and the auth card's headings. */
  text: string
  /** The legal pages' body text. */
  legalText: string
  /**
   * Secondary text: subtitles, hints, captions, the spinner's label. These pages faded `text` with
   * `opacity` until Appearance, which no contrast check can hold, since it multiplies whatever sits
   * under it; this colour is measured instead, as the Board's themes do with `mutedFg` (#624).
   */
  mutedText: string
  /** The auth card's translucent fill, its edge and its drop shadow. */
  cardBg: string
  cardBorder: string
  cardShadow: string
  /** A text field's translucent fill and edge, on the card. */
  fieldBg: string
  fieldBorder: string
  /** A hairline rule: Login's "or" divider and the legal pages' footer rule. */
  divider: string
  /** The landing footer's rule, fainter than `divider`. */
  footerRule: string
  /** The edge of an outlined control: Login's Google button and the landing Theme chips. */
  controlBorder: string
  /** The space the landing board preview holds while its chunk loads. */
  placeholderBg: string
  placeholderBorder: string
  /** The loading spinner's ring; its moving arc is `accent`. */
  spinnerTrack: string
  /** The primary button's fill and the text on it. */
  accent: string
  accentFg: string
  /** A selected landing Theme chip's fill. */
  accentSoft: string
  /** Links and link-styled buttons. */
  link: string
  /** A confirmation on the auth card. */
  successFg: string
  /**
   * Error text. The three pages that show one each picked their own red, and they are kept apart
   * only so this palette reproduces today's pages exactly; Appearance may fold them into one.
   */
  errorFg: string
  inviteErrorFg: string
  twoFactorErrorFg: string
}

const DARK: PublicPalette = {
  scheme: 'dark',
  logo: 'color',
  pageBg: '#0b0f1f',
  pageGlow: 'rgba(124,92,255,.25)',
  text: '#eaf0ff',
  legalText: '#e7ecf6',
  mutedText: '#9196a5',
  cardBg: 'rgba(255,255,255,.04)',
  cardBorder: 'rgba(255,255,255,.1)',
  cardShadow: 'rgba(0,0,0,.45)',
  fieldBg: 'rgba(255,255,255,.05)',
  fieldBorder: 'rgba(255,255,255,.12)',
  divider: 'rgba(255,255,255,.1)',
  footerRule: 'rgba(255,255,255,.08)',
  controlBorder: 'rgba(255,255,255,.14)',
  placeholderBg: 'rgba(255,255,255,.03)',
  placeholderBorder: 'rgba(255,255,255,.06)',
  spinnerTrack: 'rgba(255,255,255,.15)',
  accent: '#7452ff',
  accentFg: '#fff',
  accentSoft: 'rgba(124,92,255,.18)',
  link: '#a78bfa',
  successFg: '#86efac',
  errorFg: '#ff8b8b',
  inviteErrorFg: '#fca5a5',
  twoFactorErrorFg: '#ff9d9d',
}

/**
 * Warm white with ink text (spec #798). The accent is Dark's: it reads 4.54:1 on this page and
 * white on it 4.78:1, so the primary button is unchanged. Links take a deeper violet, since the
 * accent clears AA here by a hair. One red serves all three error messages.
 */
const LIGHT: PublicPalette = {
  scheme: 'light',
  logo: 'ink',
  pageBg: '#faf9f6',
  pageGlow: 'rgba(116,82,255,.12)',
  text: '#191922',
  legalText: '#191922',
  mutedText: '#5c5c68',
  cardBg: 'rgba(255,255,255,.7)',
  cardBorder: 'rgba(25,25,34,.1)',
  cardShadow: 'rgba(25,25,34,.12)',
  fieldBg: 'rgba(25,25,34,.03)',
  fieldBorder: 'rgba(25,25,34,.2)',
  divider: 'rgba(25,25,34,.12)',
  footerRule: 'rgba(25,25,34,.08)',
  controlBorder: 'rgba(25,25,34,.2)',
  placeholderBg: 'rgba(25,25,34,.03)',
  placeholderBorder: 'rgba(25,25,34,.08)',
  spinnerTrack: 'rgba(25,25,34,.12)',
  accent: '#7452ff',
  accentFg: '#fff',
  accentSoft: 'rgba(116,82,255,.12)',
  link: '#5b3fd6',
  successFg: '#15803d',
  errorFg: '#b91c1c',
  inviteErrorFg: '#b91c1c',
  twoFactorErrorFg: '#b91c1c',
}

export const PUBLIC_PALETTES = { dark: DARK, light: LIGHT } as const satisfies Record<
  string,
  PublicPalette
>

/** The palette the public pages draw with: the one for the visitor's resolved Appearance. */
export function usePublicPalette(): PublicPalette {
  return PUBLIC_PALETTES[useAppearance().resolved]
}

/** The glow over the page fill, as the auth pages and the landing page paint it. */
export function publicPageBackground(p: PublicPalette): string {
  return `radial-gradient(1200px 600px at 70% -10%, ${p.pageGlow}, transparent 60%), ${p.pageBg}`
}
