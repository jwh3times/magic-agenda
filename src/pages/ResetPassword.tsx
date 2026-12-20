import { AppearanceCorner } from '../components/AppearanceMenu'
import { useState, type FormEvent } from 'react'
import { Link, useNavigate } from 'react-router'
import { useAuth } from '../auth/AuthProvider'
import { useTokenRedemption } from '../auth/redemption'
import { MIN_PASSWORD, PASSWORD_RULE } from '../auth/passwordPolicy'
import { Spinner } from '../components/Spinner'
import { usePublicPalette } from '../theme/publicPalette'
import { AUTH_LOGO_HEIGHT, authChrome } from './authChrome'
import { MagicAgendaLogo } from '../components/MagicAgendaLogo'

/**
 * Password-recovery landing page. The emailed link carries ?token_hash=…&type=recovery, redeemed
 * exactly once by `useTokenRedemption` — which fires PASSWORD_RECOVERY, so AuthProvider raises the
 * per-tab recovery flag.
 *
 * The form renders on (session && passwordRecovery), never on "redemption succeeded in this
 * mount": the token is single-use, and a reload or ProtectedRoute bounce after it is spent must
 * still land on the form. A non-recovery session never redeems — that guard lives in
 * `redeemDecision`, shared with AuthConfirm.
 */
export function ResetPassword() {
  const {
    session,
    loading,
    passwordRecovery,
    passwordGateReason,
    clearPasswordRecovery,
    setPassword: setAccountPassword,
  } = useAuth()
  const navigate = useNavigate()
  const redemption = useTokenRedemption('recovery')
  const [password, setPassword] = useState('')
  const [confirm, setConfirm] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const palette = usePublicPalette()
  const chrome = authChrome(palette)

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    if (password.length < MIN_PASSWORD) {
      setError(`Use at least ${MIN_PASSWORD} characters.`)
      return
    }
    if (password !== confirm) {
      setError('Passwords do not match.')
      return
    }
    setBusy(true)
    setError(null)
    const outcome = await setAccountPassword(password)
    setBusy(false)
    if (!outcome.ok) {
      setError(outcome.failure.message)
      return
    }
    clearPasswordRecovery()
    void navigate('/', { replace: true })
  }

  if (loading) return <Spinner />

  const showForm = Boolean(session) && passwordRecovery
  // The same form serves a newly confirmed Account, which has no password yet: the database
  // discards whatever was stored before the address was confirmed.
  const firstPassword = passwordGateReason === 'signup'

  if (showForm) {
    return (
      <div style={chrome.page}>
        <AppearanceCorner />
        <main style={chrome.card}>
          <h1 style={{ margin: '0 0 6px' }}>
            <MagicAgendaLogo variant={palette.logo} height={AUTH_LOGO_HEIGHT} />
          </h1>
          <p style={{ margin: '0 0 22px', color: palette.mutedText, fontSize: 14 }}>
            {firstPassword
              ? 'Your email is confirmed. Choose a password for your account.'
              : 'Choose a new password for your account.'}
          </p>
          <form
            onSubmit={(event) => void submit(event)}
            style={{ display: 'flex', flexDirection: 'column', gap: 11 }}
          >
            <input
              type="password"
              required
              minLength={MIN_PASSWORD}
              placeholder={firstPassword ? 'Password' : 'New password'}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              style={chrome.field}
            />
            <input
              type="password"
              required
              placeholder={firstPassword ? 'Confirm password' : 'Confirm new password'}
              value={confirm}
              onChange={(e) => setConfirm(e.target.value)}
              style={chrome.field}
            />
            <div style={{ fontSize: 12, color: palette.mutedText, lineHeight: 1.4 }}>
              {PASSWORD_RULE}
            </div>
            {error && (
              <div style={{ color: palette.errorFg, fontSize: 13, lineHeight: 1.4 }}>{error}</div>
            )}
            <button
              type="submit"
              disabled={busy}
              style={{
                ...chrome.submit,
                cursor: busy ? 'default' : 'pointer',
                opacity: busy ? 0.6 : 1,
              }}
            >
              {busy ? 'Please wait…' : firstPassword ? 'Set password' : 'Set new password'}
            </button>
          </form>
        </main>
      </div>
    )
  }

  // An existing, non-recovery session: nothing was redeemed. The copy splits on whether there was
  // actually a link to refuse — telling a signed-in user with no link that their "reset link
  // wasn't used" was a real wrong claim before the guard moved into `redeemDecision`.
  if (redemption.status === 'refused') {
    return (
      <div style={chrome.page}>
        <AppearanceCorner />
        <main style={chrome.card}>
          <h1 style={{ margin: '0 0 6px' }}>
            <MagicAgendaLogo variant={palette.logo} height={AUTH_LOGO_HEIGHT} />
          </h1>
          <p
            style={{ margin: '0 0 18px', fontSize: 14, lineHeight: 1.5, color: palette.mutedText }}
          >
            {redemption.hadToken
              ? 'You’re already signed in, so this reset link wasn’t used. To reset a password, sign out first and request a new link.'
              : 'You’re already signed in. To reset your password, sign out first and request a new link.'}
          </p>
          <Link to="/" style={chrome.link}>
            Back to your board
          </Link>
        </main>
      </div>
    )
  }

  // 'done' with no form yet means the redemption resolved but PASSWORD_RECOVERY hasn't landed.
  // Holding the spinner beats falling through to the expired card and making a false claim about
  // a link that just worked. (The event ordering that makes this transient is pinned by
  // verifyOtpContract.test.ts.)
  if (redemption.status === 'redeeming' || redemption.status === 'done')
    return <Spinner label="Checking your reset link…" offerAppearance />

  // A link that could not be checked is not a link that expired — #131. Saying "expired" here
  // would send a user with a perfectly good link off to request another one.
  if (redemption.failure?.reason === 'offline') {
    return (
      <div style={chrome.page}>
        <AppearanceCorner />
        <main style={chrome.card}>
          <h1 style={{ margin: '0 0 6px' }}>
            <MagicAgendaLogo variant={palette.logo} height={AUTH_LOGO_HEIGHT} />
          </h1>
          <p
            style={{ margin: '0 0 18px', fontSize: 14, lineHeight: 1.5, color: palette.mutedText }}
          >
            Couldn’t reach the server to check your reset link. Check your connection and open the
            link again — it hasn’t been used.
          </p>
          <Link to="/login" style={chrome.link}>
            Back to sign in
          </Link>
        </main>
      </div>
    )
  }

  return (
    <div style={chrome.page}>
      <AppearanceCorner />
      <main style={chrome.card}>
        <h1 style={{ margin: '0 0 6px' }}>
          <MagicAgendaLogo variant={palette.logo} height={AUTH_LOGO_HEIGHT} />
        </h1>
        <p style={{ margin: '0 0 18px', fontSize: 14, lineHeight: 1.5, color: palette.mutedText }}>
          This password reset link is invalid or has expired. Request a new one from the sign-in
          page.
        </p>
        <Link to="/login" style={chrome.link}>
          Back to sign in
        </Link>
      </main>
    </div>
  )
}
