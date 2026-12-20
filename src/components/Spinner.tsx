import { usePublicPalette } from '../theme/publicPalette'

export function Spinner({ label = 'Loading…' }: { label?: string }) {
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
    </div>
  )
}
