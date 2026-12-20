import { AppearanceCorner } from '../components/AppearanceMenu'
import { useState, type ReactNode } from 'react'
import { Link } from 'react-router'
import {
  capturedUnsubscribeToken,
  turnOffDailyAgenda,
  type UnsubscribeOutcome,
} from '../notifications/dailyAgendaUnsubscribe'
import { usePublicPalette } from '../theme/publicPalette'
import { AUTH_LOGO_HEIGHT, authChrome } from './authChrome'
import { MagicAgendaLogo } from '../components/MagicAgendaLogo'

const body = { margin: '0 0 14px', fontSize: 14, lineHeight: 1.5 } as const
/** Inline in the card's body text, so it takes that text's size. */
function SettingsLink() {
  const palette = usePublicPalette()
  return (
    <Link to="/settings" style={{ color: palette.link, fontWeight: 700 }}>
      Settings
    </Link>
  )
}

function Card({ children }: { children: ReactNode }) {
  const palette = usePublicPalette()
  const chrome = authChrome(palette)
  return (
    <div style={chrome.page}>
      <AppearanceCorner />
      <main style={chrome.card}>
        <h1 style={{ margin: '0 0 6px' }}>
          <MagicAgendaLogo variant={palette.logo} height={AUTH_LOGO_HEIGHT} />
        </h1>
        <h2 style={{ margin: '0 0 12px', fontSize: 18 }}>Daily Agenda email</h2>
        {children}
      </main>
    </div>
  )
}

/**
 * `/unsubscribe` — where a Daily Agenda email's unsubscribe link lands (#770). Public: it works
 * signed out, because stopping an email must never depend on being able to sign in.
 *
 * **Opening the page does nothing.** Mail scanners and link previewers follow links on their own,
 * so only the explicit **Turn off** button acts. A mail app's own unsubscribe button skips this
 * page entirely and POSTs to the function directly (RFC 8058).
 *
 * The page can only turn the Daily Agenda off. Turning it back on is in Settings, behind sign-in.
 */
export function UnsubscribePage() {
  const [token] = useState(capturedUnsubscribeToken)
  const [busy, setBusy] = useState(false)
  const [outcome, setOutcome] = useState<UnsubscribeOutcome | null>(null)
  const chrome = authChrome(usePublicPalette())

  if (!token) {
    return (
      <Card>
        <p style={body}>
          There is nothing to turn off here. Open the link in your email again, or turn the Daily
          Agenda off in <SettingsLink /> → Notifications.
        </p>
      </Card>
    )
  }

  if (outcome === 'off') {
    return (
      <Card>
        <p role="status" style={body}>
          Your Daily Agenda is off. You will not get another one unless you turn it back on in{' '}
          <SettingsLink /> → Notifications. Reminders and account emails are not affected.
        </p>
      </Card>
    )
  }

  if (outcome === 'invalid') {
    return (
      <Card>
        <p role="alert" style={body}>
          This link is not valid. It may be from an email sent before the links were changed. You
          can turn the Daily Agenda off in <SettingsLink /> → Notifications instead.
        </p>
      </Card>
    )
  }

  const turnOff = async () => {
    setBusy(true)
    setOutcome(await turnOffDailyAgenda(token))
    setBusy(false)
  }

  return (
    <Card>
      <p style={body}>
        Stop the Daily Agenda email? It only affects the Daily Agenda: Reminders and account emails
        keep working.
      </p>
      {outcome === 'failed' && (
        <p role="alert" style={body}>
          Could not turn it off. Check your connection and try again.
        </p>
      )}
      <button
        type="button"
        disabled={busy}
        onClick={() => void turnOff()}
        style={{ ...chrome.submit, width: '100%' }}
      >
        {busy ? 'Turning off…' : 'Turn off'}
      </button>
    </Card>
  )
}
