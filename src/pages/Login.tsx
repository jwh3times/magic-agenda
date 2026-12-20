import { useCallback, useEffect, useRef, useState, type FormEvent } from 'react'
import { Link, useLocation, useNavigate } from 'react-router'
import { useAuth } from '../auth/AuthProvider'
import { throwawayPassword } from '../auth/passwordPolicy'
import { TurnstileWidget, type TurnstileWidgetHandle } from '../auth/TurnstileWidget'
import { AppearanceCorner } from '../components/AppearanceMenu'
import { MagicAgendaLogo } from '../components/MagicAgendaLogo'
import { ContinueWithGoogle } from '../components/GoogleBrand'
import { usePublicPalette } from '../theme/publicPalette'
import { AUTH_LOGO_HEIGHT, authChrome } from './authChrome'

type Mode = 'signin' | 'signup' | 'forgot'

export function Login() {
  const palette = usePublicPalette()
  const chrome = authChrome(palette)
  const { session, signIn, signUp, sendPasswordReset, startGoogleSignIn } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  // One-shot: capture the flag at mount, then scrub it from history.state so a
  // later reload of /login can't resurrect the "account deleted" notice.
  const [accountDeleted] = useState(() =>
    Boolean((location.state as { accountDeleted?: boolean } | null)?.accountDeleted),
  )
  const noticeCleared = useRef(false)
  useEffect(() => {
    if (accountDeleted && !noticeCleared.current) {
      noticeCleared.current = true
      void navigate(location.pathname, { replace: true, state: null })
    }
  }, [accountDeleted, navigate, location.pathname])
  const [mode, setMode] = useState<Mode>('signin')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [notice, setNotice] = useState<string | null>(null)
  const [captchaToken, setCaptchaToken] = useState<string | null>(null)
  const [captchaError, setCaptchaError] = useState<string | null>(null)
  const captchaRef = useRef<TurnstileWidgetHandle>(null)

  const captchaTokenChanged = useCallback((token: string | null) => {
    setCaptchaToken(token)
    if (token) setCaptchaError(null)
  }, [])
  const captchaFailed = useCallback(() => {
    setCaptchaError('Security verification could not load. Refresh the page and try again.')
  }, [])
  const submitDisabled = busy || !captchaToken

  const changeMode = (next: Mode) => {
    captchaRef.current?.reset()
    setMode(next)
    setError(null)
    setNotice(null)
    setCaptchaToken(null)
    setCaptchaError(null)
  }

  useEffect(() => {
    if (session) void navigate('/', { replace: true })
  }, [session, navigate])

  // No try/catch anywhere below: every auth action resolves an outcome and never rejects
  // (see AuthGateway), so a failure is a value to render rather than a control-flow event.
  const submit = async (e: FormEvent) => {
    e.preventDefault()
    setBusy(true)
    setError(null)
    setNotice(null)

    if (!captchaToken) {
      setBusy(false)
      return
    }

    if (mode === 'forgot') {
      const outcome = await sendPasswordReset(email, captchaToken)
      // Deliberately the same notice whether or not an account exists — this form must not
      // become an account-enumeration oracle.
      if (outcome.ok)
        setNotice('If an account exists for that email, a password reset link is on its way.')
      else setError(outcome.failure.message)
    } else if (mode === 'signup') {
      // No password is asked for at sign-up: it is chosen after the address is confirmed.
      const outcome = await signUp(email, throwawayPassword(), captchaToken)
      if (!outcome.ok) setError(outcome.failure.message)
      else if (outcome.confirmationRequired) setNotice('Check your email to confirm your account.')
    } else {
      const outcome = await signIn(email, password, captchaToken)
      if (!outcome.ok) setError(outcome.failure.message)
    }

    captchaRef.current?.reset()
    setCaptchaToken(null)

    setBusy(false)
  }

  const google = async () => {
    setError(null)
    const outcome = await startGoogleSignIn()
    if (!outcome.ok) setError(outcome.failure.message)
  }

  return (
    <div style={chrome.page}>
      <AppearanceCorner />
      <main style={chrome.card}>
        <h1 style={{ margin: '0 0 6px' }}>
          <MagicAgendaLogo variant={palette.logo} height={AUTH_LOGO_HEIGHT} />
        </h1>
        <p style={{ margin: '0 0 22px', color: palette.mutedText, fontSize: 14 }}>
          {mode === 'signin'
            ? 'Welcome back — sign in to your board.'
            : mode === 'signup'
              ? 'Create your account.'
              : 'Enter your email and we’ll send you a reset link.'}
        </p>

        {mode !== 'forgot' && (
          <>
            <ContinueWithGoogle borderColor={palette.controlBorder} onClick={() => void google()} />

            <div style={{ display: 'flex', alignItems: 'center', gap: 10, margin: '18px 0' }}>
              <div style={{ flex: 1, height: 1, background: palette.divider }} />
              <span style={{ fontSize: 12, color: palette.mutedText }}>or</span>
              <div style={{ flex: 1, height: 1, background: palette.divider }} />
            </div>
          </>
        )}

        <form
          onSubmit={(event) => void submit(event)}
          style={{ display: 'flex', flexDirection: 'column', gap: 11 }}
        >
          <input
            type="email"
            required
            placeholder="you@example.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            style={chrome.field}
          />
          {mode === 'signin' && (
            <input
              type="password"
              required
              placeholder="Password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              style={chrome.field}
            />
          )}
          {mode === 'signup' && (
            <div style={{ fontSize: 12, color: palette.mutedText, lineHeight: 1.4 }}>
              We’ll email you a confirmation link. You’ll choose your password after you open it.
            </div>
          )}

          {mode === 'signin' && (
            <button
              type="button"
              onClick={() => {
                changeMode('forgot')
              }}
              style={{ ...chrome.linkBtn, alignSelf: 'flex-end', fontSize: 12 }}
            >
              Forgot password?
            </button>
          )}

          {accountDeleted && (
            <div style={{ color: palette.successFg, fontSize: 13, lineHeight: 1.4 }}>
              Your account and all of its data have been deleted. Thanks for trying Magic Agenda.
            </div>
          )}
          <TurnstileWidget ref={captchaRef} onToken={captchaTokenChanged} onError={captchaFailed} />
          {captchaError && (
            <div style={{ color: palette.errorFg, fontSize: 13, lineHeight: 1.4 }}>
              {captchaError}
            </div>
          )}
          {error && (
            <div style={{ color: palette.errorFg, fontSize: 13, lineHeight: 1.4 }}>{error}</div>
          )}
          {notice && (
            <div style={{ color: palette.successFg, fontSize: 13, lineHeight: 1.4 }}>{notice}</div>
          )}

          <button
            type="submit"
            disabled={submitDisabled}
            style={{
              ...chrome.submit,
              cursor: submitDisabled ? 'default' : 'pointer',
              opacity: submitDisabled ? 0.6 : 1,
            }}
          >
            {busy
              ? 'Please wait…'
              : mode === 'signin'
                ? 'Sign in'
                : mode === 'signup'
                  ? 'Create account'
                  : 'Send reset link'}
          </button>
        </form>

        <div style={{ marginTop: 18, fontSize: 13, color: palette.mutedText, textAlign: 'center' }}>
          {mode === 'forgot' ? (
            <button
              type="button"
              onClick={() => {
                changeMode('signin')
              }}
              style={chrome.linkBtn}
            >
              Back to sign in
            </button>
          ) : (
            <>
              {mode === 'signin' ? "Don't have an account? " : 'Already have an account? '}
              <button
                type="button"
                onClick={() => {
                  changeMode(mode === 'signin' ? 'signup' : 'signin')
                }}
                style={chrome.linkBtn}
              >
                {mode === 'signin' ? 'Sign up' : 'Sign in'}
              </button>
            </>
          )}
        </div>

        <div style={{ marginTop: 14, fontSize: 12, color: palette.mutedText, textAlign: 'center' }}>
          <Link to="/privacy" style={{ color: 'inherit' }}>
            Privacy
          </Link>{' '}
          ·{' '}
          <Link to="/terms" style={{ color: 'inherit' }}>
            Terms
          </Link>
        </div>
      </main>
    </div>
  )
}
