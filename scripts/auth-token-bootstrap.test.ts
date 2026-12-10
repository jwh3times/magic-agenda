// @vitest-environment node
import { readFileSync } from 'node:fs'
import { runInNewContext } from 'node:vm'
import { expect, test } from 'vitest'

const source = readFileSync(new URL('../public/auth-token-bootstrap.js', import.meta.url), 'utf8')

interface Capture {
  read(): string | null
  consume(): void
}

function runBootstrap(pathname: string, search: string, state: unknown = null) {
  const replaceCalls: unknown[][] = []
  let storageReads = 0
  const location = { pathname, search }
  const history = {
    state,
    replaceState(...args: unknown[]) {
      replaceCalls.push(args)
      location.pathname = String(args[2])
      location.search = ''
    },
  }
  const browserWindow = { location, history }
  for (const name of ['localStorage', 'sessionStorage', 'indexedDB']) {
    Object.defineProperty(browserWindow, name, {
      get() {
        storageReads += 1
        throw new Error(`${name} must not be read`)
      },
    })
  }

  runInNewContext(source, { URLSearchParams, window: browserWindow })

  const captures = browserWindow as typeof browserWindow & {
    __magicAgendaAuthTokenCapture: Capture
    __magicAgendaInvitationCapture: Capture
    __magicAgendaUnsubscribeCapture: Pick<Capture, 'read'>
  }
  return {
    capture: captures.__magicAgendaAuthTokenCapture,
    invitation: captures.__magicAgendaInvitationCapture,
    unsubscribe: captures.__magicAgendaUnsubscribeCapture,
    location,
    replaceCalls,
    storageReads,
  }
}

test.each([
  ['/auth/reset', 'recovery-token'],
  ['/auth/confirm', 'signup-token'],
])('captures and scrubs an emailed token on %s', (pathname, tokenHash) => {
  const state = { navigation: 'kept' }
  const result = runBootstrap(pathname, `?token_hash=${tokenHash}&type=ignored`, state)

  expect(result.location).toEqual({ pathname, search: '' })
  expect(result.replaceCalls).toEqual([[state, '', pathname]])
  expect(result.capture.read()).toBe(tokenHash)
  expect(result.capture.read()).toBe(tokenHash)
})

test('leaves non-redemption routes untouched', () => {
  const result = runBootstrap('/login', '?token_hash=not-ours&type=recovery')

  expect(result.location).toEqual({
    pathname: '/login',
    search: '?token_hash=not-ours&type=recovery',
  })
  expect(result.replaceCalls).toEqual([])
  expect(result.capture.read()).toBeNull()
})

test('normalizes an empty token while still scrubbing the auth query', () => {
  const result = runBootstrap('/auth/reset', '?token_hash=&type=recovery')

  expect(result.location).toEqual({ pathname: '/auth/reset', search: '' })
  expect(result.capture.read()).toBeNull()
})

test('keeps the token in closure memory and forgets it only when consumed', () => {
  const result = runBootstrap('/auth/confirm', '?token_hash=single-use&type=signup')

  expect(result.storageReads).toBe(0)
  expect(result.capture.read()).toBe('single-use')
  result.capture.consume()
  expect(result.capture.read()).toBeNull()
})

// ——— Board Invitation links (#437) ———

test('captures and scrubs an invitation token on /invite, without touching storage', () => {
  const state = { navigation: 'kept' }
  const result = runBootstrap('/invite', '?token=abc_DEF-123', state)

  expect(result.location).toEqual({ pathname: '/invite', search: '' })
  expect(result.replaceCalls).toEqual([[state, '', '/invite']])
  expect(result.invitation.read()).toBe('abc_DEF-123')
  expect(result.invitation.read()).toBe('abc_DEF-123')
  expect(result.storageReads).toBe(0)
  // An invitation is not an auth token: the redemption capture stays empty.
  expect(result.capture.read()).toBeNull()
  result.invitation.consume()
  expect(result.invitation.read()).toBeNull()
})

test('an invitation token anywhere but /invite is left alone', () => {
  const result = runBootstrap('/login', '?token=not-ours')
  expect(result.location.search).toBe('?token=not-ours')
  expect(result.invitation.read()).toBeNull()
})

// ——— Daily Agenda unsubscribe links (#770) ———

test('captures and scrubs an unsubscribe token on /unsubscribe, without touching storage', () => {
  const state = { navigation: 'kept' }
  const token = '0b5f6c1e-2d3a-4b5c-8d9e-0f1a2b3c4d5e.mac_DEF-123'
  const result = runBootstrap('/unsubscribe', `?token=${token}`, state)

  expect(result.location).toEqual({ pathname: '/unsubscribe', search: '' })
  expect(result.replaceCalls).toEqual([[state, '', '/unsubscribe']])
  expect(result.unsubscribe.read()).toBe(token)
  expect(result.unsubscribe.read()).toBe(token)
  expect(result.storageReads).toBe(0)
  // Neither an auth token nor an invitation.
  expect(result.capture.read()).toBeNull()
  expect(result.invitation.read()).toBeNull()
})

test('an unsubscribe token anywhere but /unsubscribe is left alone', () => {
  // A path no other block scrubs, so only the /unsubscribe guard can keep this URL intact.
  const result = runBootstrap('/login', '?token=not-ours')
  expect(result.unsubscribe.read()).toBeNull()
  expect(result.location.search).toBe('?token=not-ours')
  expect(result.replaceCalls).toEqual([])
})

test('an invitation link is not taken for an unsubscribe link', () => {
  const result = runBootstrap('/invite', '?token=an-invitation')
  expect(result.unsubscribe.read()).toBeNull()
  expect(result.invitation.read()).toBe('an-invitation')
})

test('a bare /unsubscribe is still scrubbed and captures nothing', () => {
  const result = runBootstrap('/unsubscribe', '?token=')
  expect(result.location).toEqual({ pathname: '/unsubscribe', search: '' })
  expect(result.unsubscribe.read()).toBeNull()
})

test('a bare /invite is still scrubbed and captures nothing', () => {
  const result = runBootstrap('/invite', '?token=')
  expect(result.location).toEqual({ pathname: '/invite', search: '' })
  expect(result.invitation.read()).toBeNull()
})
