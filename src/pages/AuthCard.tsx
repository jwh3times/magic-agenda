import type { ReactNode } from 'react'
import { AppearanceCorner } from '../components/AppearanceMenu'
import { MagicAgendaLogo } from '../components/MagicAgendaLogo'
import { usePublicPalette } from '../theme/publicPalette'
import { AUTH_LOGO_HEIGHT, authChrome } from './authChrome'

export function AuthCard({ children }: { children: ReactNode }) {
  const palette = usePublicPalette()
  const chrome = authChrome(palette)
  return (
    <div style={chrome.page}>
      <AppearanceCorner />
      <main style={chrome.card}>
        <h1 style={{ margin: '0 0 6px' }}>
          <MagicAgendaLogo variant={palette.logo} height={AUTH_LOGO_HEIGHT} />
        </h1>
        {children}
      </main>
    </div>
  )
}
