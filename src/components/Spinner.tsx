import { usePublicPalette } from '../theme/publicPalette'
import { AppearanceCorner } from './AppearanceMenu'

/**
 * The full-screen loading state. It follows Appearance wherever it shows, the Board's own loading
 * screens included, since those show before the Account's Theme has loaded (#803).
 *
 * `offerAppearance` adds the Appearance control, for a page outside a Board that waits on the
 * network (a link being checked, an invitation opening), so the control does not vanish for the
 * wait. The brief spinners while auth settles leave it out: `App.tsx` shows the same one in front
 * of the Board, which ignores Appearance.
 */
export function Spinner({
  label = 'Loading…',
  offerAppearance = false,
}: {
  label?: string
  offerAppearance?: boolean
}) {
  const palette = usePublicPalette()
  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        display: 'grid',
        placeItems: 'center',
        background: palette.pageBg,
        color: palette.text,
        fontFamily: 'system-ui, sans-serif',
        colorScheme: palette.scheme,
      }}
    >
      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 14 }}>
        <div
          style={{
            width: 34,
            height: 34,
            borderRadius: '50%',
            border: `3px solid ${palette.spinnerTrack}`,
            borderTopColor: palette.accent,
            animation: 'spin .8s linear infinite',
          }}
        />
        <div style={{ color: palette.mutedText, fontSize: 14 }}>{label}</div>
      </div>
      {offerAppearance && <AppearanceCorner />}
    </div>
  )
}
