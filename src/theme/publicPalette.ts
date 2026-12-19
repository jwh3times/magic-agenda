/**
 * The public-page palette: every colour the pages outside a Board draw with (#801). Those pages
 * are Landing, Login, AuthCallback, AuthConfirm, ResetPassword, InvitePage, UnsubscribePage,
 * Privacy, Terms and the two-factor challenge, plus the shared pieces they use (`authChrome`,
 * `LegalLayout`, `Spinner`). BoardPage, Settings and Admin follow the Account's Theme instead
 * (`themeConf`). One piece crosses over: `Spinner` is also the loading screen of BoardPage,
 * Settings and Admin, so it draws from this palette there too. That is invisible while Dark is
 * the only palette; whoever adds Light decides what those loading screens follow.
 *
 * It exists so that Appearance (CONTEXT.md) can swap the Dark palette for a Light one in one
 * place. Only Dark exists so far, and it is today's navy exactly. Read it through
 * `usePublicPalette()`, never by importing `PUBLIC_PALETTES.dark` into a page: the hook is the one
 * place that will decide which palette is in effect.
 *
 * `src/theme/publicPalette.test.ts` fails on any colour written straight into one of those files,
 * and holds each palette's full-strength text to WCAG AA on the surface it sits on. It does not
 * reach the pages' secondary text, which is still this text faded with `opacity`; a Light palette
 * needs that measured, or replaced with a muted colour of its own.
 */
export interface PublicPalette {
  /** The page fill, under the glow. */
  pageBg: string
  /** The accent glow at the top of the auth pages and the landing page. */
  pageGlow: string
  /** Body text, field text and the auth card's headings. */
  text: string
  /** The legal pages' body text. */
  legalText: string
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
  pageBg: '#0b0f1f',
  pageGlow: 'rgba(124,92,255,.25)',
  text: '#eaf0ff',
  legalText: '#e7ecf6',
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

export const PUBLIC_PALETTES = { dark: DARK } as const satisfies Record<string, PublicPalette>

/**
 * The palette the public pages draw with. Always Dark until Appearance arrives; it is a hook now so
 * that choosing a palette later changes this function and none of its callers.
 */
export function usePublicPalette(): PublicPalette {
  return PUBLIC_PALETTES.dark
}

/** The glow over the page fill, as the auth pages and the landing page paint it. */
export function publicPageBackground(p: PublicPalette): string {
  return `radial-gradient(1200px 600px at 70% -10%, ${p.pageGlow}, transparent 60%), ${p.pageBg}`
}
