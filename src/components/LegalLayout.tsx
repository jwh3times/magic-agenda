import type { CSSProperties, ReactNode } from 'react'
import { AppearanceCorner } from './AppearanceMenu'
import { MagicAgendaLogo } from './MagicAgendaLogo'
import { usePublicPalette } from '../theme/publicPalette'

/**
 * Shared shell for the public legal pages (/privacy, /terms), drawn from the public-page palette
 * rather than a Theme.
 */
export function LegalLayout({
  title,
  lastUpdated,
  children,
}: {
  title: string
  lastUpdated: string
  children: ReactNode
}) {
  const palette = usePublicPalette()
  const link: CSSProperties = { color: palette.link, textDecoration: 'none' }
  return (
    <div
      style={{
        minHeight: '100%',
        background: palette.pageBg,
        color: palette.legalText,
        fontFamily: 'system-ui, sans-serif',
        padding: '40px 20px 64px',
        colorScheme: palette.scheme,
      }}
    >
      <AppearanceCorner />
      <div style={{ maxWidth: 760, margin: '0 auto' }}>
        <header>
          <a href="/" aria-label="Magic Agenda home" style={{ display: 'inline-block' }}>
            <MagicAgendaLogo variant={palette.logo} height={30} />
          </a>
        </header>
        <main>
          <h1 style={{ fontFamily: "'Caveat', cursive", fontSize: 44, margin: '18px 0 2px' }}>
            {title}
          </h1>
          <p style={{ color: palette.mutedText, fontSize: 13, margin: '0 0 28px' }}>
            Last updated: {lastUpdated}
          </p>
          <div style={{ fontSize: 15, lineHeight: 1.65 }}>{children}</div>
          <div
            style={{
              marginTop: 40,
              paddingTop: 18,
              borderTop: `1px solid ${palette.divider}`,
              fontSize: 13,
              color: palette.mutedText,
            }}
          >
            Questions about this policy? Contact{' '}
            <a href="mailto:jerryholland00@gmail.com" style={link}>
              jerryholland00@gmail.com
            </a>
            .
          </div>
        </main>
      </div>
    </div>
  )
}
