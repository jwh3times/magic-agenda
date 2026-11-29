import { act, render, screen } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router'
import { afterEach, beforeEach, expect, test } from 'vitest'
import type { Session } from '@supabase/supabase-js'
import { AuthProvider } from './AuthProvider'
import { ProtectedRoute } from './ProtectedRoute'
import { fakeAuthGateway, fakeSession, type FakeAuth } from './fakeAuthGateway'

/**
 * An offline boot whose session read is still running (#740). GoTrue retries an expired token's
 * refresh for about 25 s with the network down, and `getSession()` resolves only once it gives up.
 * The real `AuthProvider` and `ProtectedRoute`, through the fake adapter with that read held open:
 * stubbing `useAuth` would let the route's order and the provider's `loading` drift apart unseen.
 */

let fake: FakeAuth
let settle: (session: Session | null) => void

function setOnLine(value: boolean) {
  Object.defineProperty(navigator, 'onLine', { value, configurable: true })
}

function storeSnapshot() {
  localStorage.setItem('ma-last-user', 'u1')
  localStorage.setItem(
    'ma-snapshot-board.b1',
    JSON.stringify({ v: 9, userId: 'u1', boardId: 'b1', savedAt: 1, tasks: [], templates: [] }),
  )
}

beforeEach(() => {
  sessionStorage.clear()
  localStorage.clear()
  fake = fakeAuthGateway()
  fake.next.getSession = new Promise<Session | null>((resolve) => {
    settle = resolve
  })
})

// Settles the held read too, so an unsettled one can't leak into the next test's provider.
afterEach(async () => {
  setOnLine(true)
  await act(async () => {
    settle(null)
    await fake.next.getSession
  })
})

function renderApp() {
  return render(
    <AuthProvider gateway={fake.gateway}>
      <MemoryRouter initialEntries={['/']}>
        <Routes>
          <Route
            path="/"
            element={
              <ProtectedRoute>
                <div>the board</div>
              </ProtectedRoute>
            }
          />
          <Route path="/login" element={<div>login page</div>} />
        </Routes>
      </MemoryRouter>
    </AuthProvider>,
  )
}

test('offline with a snapshot, the board renders while the session read is still running', () => {
  storeSnapshot()
  setOnLine(false)
  renderApp()
  expect(screen.getByText('the board')).toBeInTheDocument()
  expect(fake.calls.getSession).toBe(1)
})

// Each clause of the fallback still decides it while the read runs: without it, the wait is the
// spinner it always was, and never the board.
test.each([
  ['online', () => storeSnapshot(), true],
  ['offline with no snapshot', () => {}, false],
  [
    'offline while a password is owed',
    () => {
      storeSnapshot()
      sessionStorage.setItem('ma-password-recovery', '1')
    },
    false,
  ],
] as const)('%s, the running session read keeps the spinner', (_name, arrange, online) => {
  arrange()
  setOnLine(online)
  renderApp()
  expect(screen.getByText('Loading…')).toBeInTheDocument()
  expect(screen.queryByText('the board')).not.toBeInTheDocument()
})

test('a session read that ends with no session leaves the offline board', async () => {
  storeSnapshot()
  setOnLine(false)
  renderApp()
  expect(screen.getByText('the board')).toBeInTheDocument()
  await act(async () => {
    settle(null)
    await fake.next.getSession
  })
  expect(screen.getByText('the board')).toBeInTheDocument()
})

// The visible switch the brief accepts: a late session goes through the two-factor gate as any
// session does, so a code owed replaces the offline board rather than being skipped.
test('a session read that ends with a session owing a code replaces the offline board', async () => {
  storeSnapshot()
  setOnLine(false)
  fake.next.getAssuranceLevel = { ok: true, data: { current: 'aal1', next: 'aal2' } }
  fake.next.listTotpFactors = {
    ok: true,
    data: [{ id: 'factor-1', name: 'Authenticator', verified: true, createdAt: '2026-01-01' }],
  }
  renderApp()
  expect(screen.getByText('the board')).toBeInTheDocument()
  await act(async () => {
    settle(fakeSession())
    await fake.next.getSession
  })
  expect(await screen.findByLabelText('Six-digit code')).toBeInTheDocument()
  expect(screen.queryByText('the board')).not.toBeInTheDocument()
})

// A session can also arrive through onAuthStateChange while the read still runs. It ends the
// fallback at once, so a code it owes is never skipped by staying on the offline board.
test('a session that arrives by an auth event during the read goes through the code gate', async () => {
  storeSnapshot()
  setOnLine(false)
  fake.next.getAssuranceLevel = { ok: true, data: { current: 'aal1', next: 'aal2' } }
  fake.next.listTotpFactors = {
    ok: true,
    data: [{ id: 'factor-1', name: 'Authenticator', verified: true, createdAt: '2026-01-01' }],
  }
  renderApp()
  expect(screen.getByText('the board')).toBeInTheDocument()
  act(() => fake.emit('SIGNED_IN', fakeSession()))
  expect(screen.queryByText('the board')).not.toBeInTheDocument()
  await act(async () => {
    settle(fakeSession())
    await fake.next.getSession
  })
  expect(await screen.findByLabelText('Six-digit code')).toBeInTheDocument()
})
