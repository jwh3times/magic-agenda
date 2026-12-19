/**
 * Google's brand, as the "Continue with Google" button on Login draws it. Its colours are Google's,
 * fixed by Google's branding guidelines whatever the page around them is, so they live here rather
 * than in the public-page palette, and `publicPalette.test.ts` does not scan this file.
 */

/**
 * Google's official mark, inline. Their branding guidelines require the real multi-colour "G" on a
 * "Continue with Google" button rather than a substitute glyph. Inline SVG because `public/_headers`
 * sets `script-src 'self'` and we add no external asset hosts for this.
 */
function GoogleMark() {
  return (
    <svg width="18" height="18" viewBox="0 0 18 18" aria-hidden="true" focusable="false">
      <path
        fill="#4285F4"
        d="M17.64 9.2c0-.64-.06-1.25-.16-1.84H9v3.48h4.84a4.14 4.14 0 0 1-1.8 2.72v2.26h2.92c1.7-1.57 2.68-3.88 2.68-6.62Z"
      />
      <path
        fill="#34A853"
        d="M9 18c2.43 0 4.47-.8 5.96-2.18l-2.92-2.26c-.81.54-1.84.86-3.04.86-2.34 0-4.32-1.58-5.03-3.7H.96v2.33A9 9 0 0 0 9 18Z"
      />
      <path
        fill="#FBBC05"
        d="M3.97 10.72a5.41 5.41 0 0 1 0-3.44V4.95H.96a9 9 0 0 0 0 8.1l3.01-2.33Z"
      />
      <path
        fill="#EA4335"
        d="M9 3.58c1.32 0 2.5.45 3.44 1.35l2.58-2.58C13.46.89 11.43 0 9 0A9 9 0 0 0 .96 4.95l3.01 2.33C4.68 5.16 6.66 3.58 9 3.58Z"
      />
    </svg>
  )
}

/**
 * The "Continue with Google" button. It keeps Google's light button colours whatever the page's
 * palette, since they are Google's brand, not the page's; only its edge, `borderColor`, comes from
 * the page.
 */
export function ContinueWithGoogle({
  borderColor,
  onClick,
}: {
  borderColor: string
  onClick: () => void
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      style={{
        width: '100%',
        padding: '11px 14px',
        borderRadius: 10,
        border: `1px solid ${borderColor}`,
        background: '#fff',
        color: '#1f1f1f',
        fontSize: 14,
        fontWeight: 700,
        cursor: 'pointer',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 10,
      }}
    >
      <GoogleMark /> Continue with Google
    </button>
  )
}
