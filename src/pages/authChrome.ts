import type { CSSProperties } from 'react'
import { publicPageBackground, usePublicPalette, type PublicPalette } from '../theme/publicPalette'

/**
 * Shared styling for the auth pages (Login, ResetPassword, AuthConfirm, InvitePage,
 * UnsubscribePage and the two-factor challenge): the glass card over the glowing page. Every colour
 * comes from the public-page palette (#801), so the card follows whichever palette is in effect.
 */
export interface AuthChrome {
  page: CSSProperties
  card: CSSProperties
  field: CSSProperties
  submit: CSSProperties
  linkBtn: CSSProperties
  /** The bold link a card ends on, such as "Back to sign in". */
  link: CSSProperties
}

export function authChrome(p: PublicPalette): AuthChrome {
  return {
    page: {
      minHeight: '100%',
      display: 'grid',
      // Without an explicit column the implicit one is `auto`, which sizes to the item's
      // max-content — and that is driven by the logo. The card's `width: min(400px, 100%)` then
      // resolves its 100% against that inflated column instead of the viewport, which is how a
      // 390px phone ended up with a 400px card and 59px of horizontal page overflow.
      // minmax(0, 1fr) caps the column at the container, so the percentage means what it looks
      // like it means.
      gridTemplateColumns: 'minmax(0, 1fr)',
      placeItems: 'center',
      padding: 20,
      background: publicPageBackground(p),
      fontFamily: 'system-ui, sans-serif',
      color: p.text,
    },
    card: {
      width: 'min(400px, 100%)',
      background: p.cardBg,
      border: `1px solid ${p.cardBorder}`,
      borderRadius: 18,
      padding: 28,
      boxShadow: `0 30px 80px ${p.cardShadow}`,
      backdropFilter: 'blur(12px)',
      WebkitBackdropFilter: 'blur(12px)',
    },
    field: {
      width: '100%',
      padding: '12px 14px',
      borderRadius: 10,
      border: `1px solid ${p.fieldBorder}`,
      background: p.fieldBg,
      color: p.text,
      fontSize: 16, // ≥16px so iOS Safari doesn't zoom on focus
      fontFamily: 'system-ui, sans-serif',
    },
    submit: {
      marginTop: 4,
      padding: '12px 14px',
      borderRadius: 10,
      border: 'none',
      background: p.accent,
      color: p.accentFg,
      fontSize: 14,
      fontWeight: 800,
    },
    linkBtn: {
      background: 'none',
      border: 'none',
      color: p.link,
      cursor: 'pointer',
      fontSize: 13,
      fontWeight: 700,
      padding: 0,
    },
    link: { color: p.link, fontWeight: 700, fontSize: 14 },
  }
}

/** The auth styles in the palette now in effect. */
export function useAuthChrome(): AuthChrome {
  return authChrome(usePublicPalette())
}

/**
 * The lockup's height on every auth card: 280px wide, inside the card's 342px content box. On a
 * narrower phone `MagicAgendaLogo` shrinks to the box rather than overflow it (the old logo, fixed
 * at 381px wide, pushed the page 59px past a 390px viewport).
 */
export const AUTH_LOGO_HEIGHT = 48
