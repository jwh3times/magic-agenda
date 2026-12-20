import { act, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router'
import { beforeEach, expect, test, vi } from 'vitest'
import { AuthProvider } from '../auth/AuthProvider'
import { fakeAuthGateway, type FakeAuth } from '../auth/fakeAuthGateway'
import { Login } from './Login'

// Driven through the real AuthProvider with the fake adapter. The previous version stubbed
// `useAuth` with 3 of its 6 members while the sibling suites stubbed 6 — drift that nothing
// caught, because a `vi.mock` factory is untyped. There is nothing left here to drift from.
let fake: FakeAuth
let challenge: {
  callback: (token: string) => void
  'expired-callback': () => void
  'error-callback': () => void
}
const renderChallenge = vi.fn(
  (
    _container: HTMLElement,
    options: {
      callback: (token: string) => void
      'expired-callback': () => void
      'error-callback': () => void
    },
  ) => {
    challenge = options
    return 'challenge-1'
  },
)
const resetChallenge = vi.fn()
const removeChallenge = vi.fn()

beforeEach(() => {
  sessionStorage.clear()
  localStorage.clear()
  fake = fakeAuthGateway()
  renderChallenge.mockClear()
  resetChallenge.mockClear()
  removeChallenge.mockClear()
  Object.defineProperty(window, 'turnstile', {
    configurable: true,
    value: {
      render: renderChallenge,
      reset: resetChallenge,
      remove: removeChallenge,
    },
  })
})

function renderLogin(
  initialEntries: Parameters<typeof MemoryRouter>[0]['initialEntries'] = ['/login'],
) {
  return render(
    <MemoryRouter initialEntries={initialEntries}>
      <AuthProvider gateway={fake.gateway}>
        <Login />
      </AuthProvider>
    </MemoryRouter>,
  )
}

async function solveChallenge(token: string) {
  await waitFor(() => expect(renderChallenge).toHaveBeenCalledTimes(1))
  act(() => challenge.callback(token))
}

test('forgot mode hides the password field and sends the reset email', async () => {
  renderLogin()
  await userEvent.click(screen.getByRole('button', { name: 'Forgot password?' }))
  expect(screen.queryByPlaceholderText('Password')).not.toBeInTheDocument()
  const submit = screen.getByRole('button', { name: 'Send reset link' })
  expect(submit).toBeDisabled()
  await waitFor(() => expect(renderChallenge).toHaveBeenCalledTimes(1))
  act(() => challenge.callback('reset-challenge-token'))

  await userEvent.type(screen.getByPlaceholderText('you@example.com'), 'a@b.co')
  await userEvent.click(submit)

  expect(fake.calls.sendPasswordReset).toEqual([['a@b.co', 'reset-challenge-token']])
  expect(resetChallenge).toHaveBeenCalledWith('challenge-1')
  // Same notice whether or not the account exists — never leak existence.
  expect(await screen.findByText(/If an account exists for that email/)).toBeInTheDocument()
})

test('back link returns from forgot mode to sign in', async () => {
  renderLogin()
  await userEvent.click(screen.getByRole('button', { name: 'Forgot password?' }))
  await userEvent.click(screen.getByRole('button', { name: 'Back to sign in' }))
  expect(screen.getByPlaceholderText('Password')).toBeInTheDocument()
})

test('shows the account-deleted goodbye notice when arriving from deletion', () => {
  renderLogin([{ pathname: '/login', state: { accountDeleted: true } }])
  expect(screen.getByText(/Your account and all of its data have been deleted/)).toBeInTheDocument()
})

test('a failed Google sign-in surfaces the message', async () => {
  fake.next.startGoogleSignIn = {
    ok: false,
    failure: { reason: 'unknown', message: 'oauth popup blocked' },
  }
  renderLogin()
  await userEvent.click(screen.getByRole('button', { name: /Continue with Google/ }))
  expect(await screen.findByText('oauth popup blocked')).toBeInTheDocument()
})

test('signup asks the user to check their email when confirmation is pending', async () => {
  fake.next.signUp = { ok: true, confirmationRequired: true }
  renderLogin()
  await userEvent.click(screen.getByRole('button', { name: 'Sign up' }))
  const submit = screen.getByRole('button', { name: 'Create account' })
  expect(submit).toBeDisabled()
  await waitFor(() => expect(renderChallenge).toHaveBeenCalledTimes(1))
  expect(renderChallenge).toHaveBeenCalledWith(
    expect.any(HTMLElement),
    expect.objectContaining({
      // The theme follows the Appearance, which src/pages/Appearance.test.tsx covers (#803).
      sitekey: 'test-turnstile-site-key',
      action: 'turnstile-spin-v1',
    }),
  )
  act(() => challenge.callback('signup-challenge-token'))
  expect(submit).toBeEnabled()
  // Sign-up asks for no password: it is chosen after the address is confirmed, because the
  // database discards anything stored before that.
  expect(screen.queryByPlaceholderText('Password')).not.toBeInTheDocument()
  expect(screen.getByText(/choose your password after you open it/)).toBeInTheDocument()
  await userEvent.type(screen.getByPlaceholderText('you@example.com'), 'a@b.co')
  await userEvent.click(submit)

  expect(fake.calls.signUp).toHaveLength(1)
  const [sentEmail, sentPassword, sentToken] = fake.calls.signUp[0]
  expect(sentEmail).toBe('a@b.co')
  expect(sentToken).toBe('signup-challenge-token')
  // A throwaway that satisfies the server's policy and is not guessable.
  expect(sentPassword).toMatch(/^[0-9a-f]{64}aA1!$/)
  expect(resetChallenge).toHaveBeenCalledWith('challenge-1')
  // Confirmation now signs the user in — the old copy said "…, then sign in."
  expect(await screen.findByText('Check your email to confirm your account.')).toBeInTheDocument()
})

test('signup with an immediate session shows no check-your-email notice', async () => {
  fake.next.signUp = { ok: true, confirmationRequired: false }
  renderLogin()
  await userEvent.click(screen.getByRole('button', { name: 'Sign up' }))
  await waitFor(() => expect(renderChallenge).toHaveBeenCalledTimes(1))
  act(() => challenge.callback('signup-challenge-token'))
  await userEvent.type(screen.getByPlaceholderText('you@example.com'), 'a@b.co')
  await userEvent.click(screen.getByRole('button', { name: 'Create account' }))

  expect(fake.calls.signUp).toHaveLength(1)
  expect(screen.queryByText('Check your email to confirm your account.')).not.toBeInTheDocument()
})

test('an expired challenge blocks signup until Turnstile supplies another token', async () => {
  renderLogin()
  await userEvent.click(screen.getByRole('button', { name: 'Sign up' }))
  const submit = screen.getByRole('button', { name: 'Create account' })
  await waitFor(() => expect(renderChallenge).toHaveBeenCalledTimes(1))

  act(() => challenge.callback('short-lived-token'))
  expect(submit).toBeEnabled()
  act(() => challenge['expired-callback']())
  expect(submit).toBeDisabled()
})

test('a Turnstile load error keeps signup blocked and explains how to recover', async () => {
  renderLogin()
  await userEvent.click(screen.getByRole('button', { name: 'Sign up' }))
  await waitFor(() => expect(renderChallenge).toHaveBeenCalledTimes(1))

  act(() => challenge['error-callback']())
  expect(screen.getByRole('button', { name: 'Create account' })).toBeDisabled()
  expect(screen.getByText(/Security verification could not load/)).toBeInTheDocument()
})

test('a failed sign-in renders this app’s copy, not the GoTrue string', async () => {
  fake.next.signIn = {
    ok: false,
    failure: {
      reason: 'bad-credentials',
      message: 'That email and password don’t match an account.',
    },
  }
  renderLogin()
  await solveChallenge('signin-challenge-token')
  await userEvent.type(screen.getByPlaceholderText('you@example.com'), 'a@b.co')
  await userEvent.type(screen.getByPlaceholderText('Password'), 'wrongpassword')
  await userEvent.click(screen.getByRole('button', { name: 'Sign in' }))

  expect(
    await screen.findByText('That email and password don’t match an account.'),
  ).toBeInTheDocument()
  expect(fake.calls.signIn).toEqual([['a@b.co', 'wrongpassword', 'signin-challenge-token']])
  expect(screen.queryByText(/Invalid login credentials/)).not.toBeInTheDocument()
})

test('the submit button un-busies after a failure', async () => {
  fake.next.signIn = {
    ok: false,
    failure: { reason: 'offline', message: 'Couldn’t reach the server.' },
  }
  renderLogin()
  await solveChallenge('first-signin-challenge-token')
  await userEvent.type(screen.getByPlaceholderText('you@example.com'), 'a@b.co')
  await userEvent.type(screen.getByPlaceholderText('Password'), 'somepassword')
  const btn = screen.getByRole('button', { name: 'Sign in' })
  await userEvent.click(btn)
  expect(await screen.findByText('Couldn’t reach the server.')).toBeInTheDocument()
  act(() => challenge.callback('second-signin-challenge-token'))
  expect(screen.getByRole('button', { name: 'Sign in' })).toBeEnabled()
})

test('the sign-in card is a main landmark with the page heading', () => {
  renderLogin()
  expect(screen.getByRole('main')).toBeInTheDocument()
  expect(screen.getByRole('heading', { level: 1, name: 'Magic Agenda' })).toBeInTheDocument()
})

test('the logo is fluid so it cannot overflow the card', () => {
  renderLogin()
  const logo = screen.getByRole('img', { name: 'Magic Agenda' })
  // Asserted on the inline style, not getComputedStyle: jsdom has no layout engine, so this is a
  // shape test. It catches a call site missed during the edit, which is the realistic regression —
  // the actual overflow is measured by the 390px check in tests/e2e/smoke.spec.ts.
  expect(logo.style.maxWidth).toBe('100%')
  expect(logo.style.height).toBe('auto')
})

test('each sign-up sends a different throwaway password', async () => {
  fake.next.signUp = { ok: true, confirmationRequired: true }
  renderLogin()
  await userEvent.click(screen.getByRole('button', { name: 'Sign up' }))
  await waitFor(() => expect(renderChallenge).toHaveBeenCalledTimes(1))
  await userEvent.type(screen.getByPlaceholderText('you@example.com'), 'a@b.co')
  for (const token of ['first-token', 'second-token']) {
    act(() => challenge.callback(token))
    await userEvent.click(screen.getByRole('button', { name: 'Create account' }))
    await waitFor(() =>
      expect(screen.getByRole('button', { name: 'Create account' })).toBeDisabled(),
    )
  }
  expect(fake.calls.signUp).toHaveLength(2)
  expect(fake.calls.signUp[0][1]).not.toBe(fake.calls.signUp[1][1])
})
