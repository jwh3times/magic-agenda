import { act, render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router'
import { describe, afterEach, beforeEach, expect, test, vi } from 'vitest'
import { AuthProvider } from '../auth/AuthProvider'
import { fakeAuthGateway, type FakeAuth } from '../auth/fakeAuthGateway'
import { installAppearance, uninstallAppearance } from '../test/appearance'
import { Landing } from './Landing'
import { Login } from './Login'

// Appearance on the pages outside a Board (#803), observed the way a visitor and a screen reader
// observe it: the control's name and what the document root resolves to. The real pre-paint
// script runs first, as in `index.html`, with this device's storage and preference stubbed.

let fake: FakeAuth

beforeEach(() => {
  fake = fakeAuthGateway()
  Object.defineProperty(window, 'turnstile', {
    configurable: true,
    value: { render: vi.fn(() => 'challenge-1'), reset: vi.fn(), remove: vi.fn() },
  })
})

afterEach(() => uninstallAppearance())

function renderLogin() {
  return render(
    <MemoryRouter initialEntries={['/login']}>
      <AuthProvider gateway={fake.gateway}>
        <Login />
      </AuthProvider>
    </MemoryRouter>,
  )
}

function renderLanding() {
  return render(
    <MemoryRouter>
      <Landing />
    </MemoryRouter>,
  )
}

const PAGES = [
  ['Login', renderLogin],
  ['Landing', renderLanding],
] as const

/** The colour scheme the page declares for its content, which native controls follow too. */
function pageScheme(): string {
  const main = screen.getByRole('main')
  const page = main.closest<HTMLElement>('[style*="color-scheme"]')
  return page?.style.colorScheme ?? '(none)'
}

/** The theme Login asked Cloudflare Turnstile to draw its challenge in. */
function turnstileTheme(): unknown {
  const render = (window as unknown as { turnstile: { render: ReturnType<typeof vi.fn> } })
    .turnstile.render
  const calls = render.mock.calls
  return (calls[calls.length - 1]?.[1] as { theme?: string } | undefined)?.theme
}

/** Answers the latest challenge, as Turnstile does when the visitor passes it. */
function solveTurnstile(token: string): void {
  const render = (window as unknown as { turnstile: { render: ReturnType<typeof vi.fn> } })
    .turnstile.render
  const calls = render.mock.calls
  const options = calls[calls.length - 1]?.[1] as { callback(token: string): void }
  options.callback(token)
}

const RESOLUTIONS = [
  [null, false, 'light'],
  [null, true, 'dark'],
  ['system', false, 'light'],
  ['system', true, 'dark'],
  ['light', true, 'light'],
  ['dark', false, 'dark'],
] as const

test.each(RESOLUTIONS)(
  'with %s stored on a device that prefers dark: %s, Login is %s',
  async (stored, prefersDark, resolved) => {
    installAppearance({ stored, prefersDark })
    renderLogin()
    expect(pageScheme()).toBe(resolved)
    await waitFor(() => expect(turnstileTheme()).toBe(resolved))
  },
)

test.each(RESOLUTIONS)(
  'with %s stored on a device that prefers dark: %s, Landing is %s',
  (stored, prefersDark, resolved) => {
    installAppearance({ stored, prefersDark })
    renderLanding()
    expect(pageScheme()).toBe(resolved)
  },
)

test('the control is a menu of the three values that works with the keyboard alone', async () => {
  const user = userEvent.setup()
  installAppearance({ prefersDark: true })
  renderLogin()
  const button = screen.getByRole('button', { name: 'Appearance: System' })
  expect(button).toHaveAttribute('aria-haspopup', 'menu')
  expect(button).toHaveAttribute('aria-expanded', 'false')

  button.focus()
  await user.keyboard('{Enter}')
  const menu = screen.getByRole('menu', { name: 'Appearance' })
  expect(button).toHaveAttribute('aria-expanded', 'true')
  const items = within(menu).getAllByRole('menuitemradio')
  expect(items.map((item) => item.textContent)).toEqual(['System', 'Light', 'Dark'])
  expect(within(menu).getByRole('menuitemradio', { name: 'System' })).toHaveAttribute(
    'aria-checked',
    'true',
  )
  // Focus lands on the value in effect, and the arrow keys move through the rest.
  expect(items[0]).toHaveFocus()
  await user.keyboard('{ArrowDown}')
  expect(items[1]).toHaveFocus()

  await user.keyboard('{Enter}')
  expect(screen.queryByRole('menu')).not.toBeInTheDocument()
  expect(screen.getByRole('button', { name: 'Appearance: Light' })).toHaveFocus()
  expect(localStorage.getItem('ma-appearance')).toBe('light')
  expect(document.documentElement).toHaveAttribute('data-appearance', 'light')
  expect(pageScheme()).toBe('light')
})

test('Escape closes the menu without changing the Appearance', async () => {
  const user = userEvent.setup()
  installAppearance({ stored: 'dark' })
  renderLogin()
  const button = screen.getByRole('button', { name: 'Appearance: Dark' })
  button.focus()
  await user.keyboard('{ArrowDown}')
  expect(screen.getByRole('menuitemradio', { name: 'Dark' })).toHaveFocus()
  await user.keyboard('{ArrowUp}{Escape}')
  expect(screen.queryByRole('menu')).not.toBeInTheDocument()
  expect(button).toHaveFocus()
  expect(localStorage.getItem('ma-appearance')).toBe('dark')
  expect(pageScheme()).toBe('dark')
})

// However focus leaves (Tab, a screen reader's cursor, a script), an open menu must not stay
// behind it.
test('the menu closes when focus leaves it', async () => {
  const user = userEvent.setup()
  installAppearance({ stored: 'dark' })
  renderLogin()
  screen.getByRole('button', { name: 'Appearance: Dark' }).focus()
  await user.keyboard('{ArrowDown}')
  expect(screen.getByRole('menu')).toBeInTheDocument()
  act(() => screen.getByPlaceholderText('you@example.com').focus())
  expect(screen.queryByRole('menu')).not.toBeInTheDocument()
  expect(localStorage.getItem('ma-appearance')).toBe('dark')
})

test('choosing System hands the page back to the device, which it then follows live', async () => {
  const user = userEvent.setup()
  const device = installAppearance({ stored: 'light', prefersDark: true })
  renderLogin()
  await user.click(screen.getByRole('button', { name: 'Appearance: Light' }))
  await user.click(screen.getByRole('menuitemradio', { name: 'System' }))
  expect(localStorage.getItem('ma-appearance')).toBe('system')
  expect(pageScheme()).toBe('dark')

  act(() => device.setDevice(false))
  expect(pageScheme()).toBe('light')
  expect(document.documentElement).toHaveAttribute('data-appearance', 'light')
  await waitFor(() => expect(turnstileTheme()).toBe('light'))
})

test('a new Appearance redraws the security check in it', async () => {
  const user = userEvent.setup()
  installAppearance({ stored: 'light', prefersDark: false })
  renderLogin()
  await waitFor(() => expect(turnstileTheme()).toBe('light'))
  await user.click(screen.getByRole('button', { name: 'Appearance: Light' }))
  await user.click(screen.getByRole('menuitemradio', { name: 'Dark' }))
  await waitFor(() => expect(turnstileTheme()).toBe('dark'))
})

// The old challenge's token belongs to a widget that no longer exists, so it cannot sign in.
test('a redrawn security check drops the old token until the new one answers', async () => {
  const user = userEvent.setup()
  installAppearance({ stored: 'light', prefersDark: false })
  renderLogin()
  await waitFor(() => expect(turnstileTheme()).toBe('light'))
  act(() => solveTurnstile('tok-1'))
  const signIn = screen.getByRole('button', { name: 'Sign in' })
  expect(signIn).toBeEnabled()

  await user.click(screen.getByRole('button', { name: 'Appearance: Light' }))
  await user.click(screen.getByRole('menuitemradio', { name: 'Dark' }))
  await waitFor(() => expect(turnstileTheme()).toBe('dark'))
  expect(signIn).toBeDisabled()

  act(() => solveTurnstile('tok-2'))
  expect(signIn).toBeEnabled()
})

// Offline the service worker does not serve the script, so the page falls back to the device, as
// the stylesheet's page fill does, and the control has nothing to change.
test.each([
  [false, 'light'],
  [true, 'dark'],
])(
  'without the script, a device preferring dark=%s gets %s and a disabled control',
  (prefersDark, scheme) => {
    installAppearance({ prefersDark, script: false })
    renderLogin()
    expect(pageScheme()).toBe(scheme)
    const control = screen.getByRole('button', { name: 'Appearance: System' })
    expect(control).toBeDisabled()
    expect(control).toHaveStyle({ cursor: 'default' })
  },
)

test('with storage blocked, the page follows the device and a choice still holds for the visit', async () => {
  const user = userEvent.setup()
  installAppearance({ storage: 'blocked', prefersDark: false })
  renderLogin()
  expect(pageScheme()).toBe('light')
  await user.click(screen.getByRole('button', { name: 'Appearance: System' }))
  await user.click(screen.getByRole('menuitemradio', { name: 'Dark' }))
  expect(screen.getByRole('button', { name: 'Appearance: Dark' })).toBeInTheDocument()
  expect(pageScheme()).toBe('dark')
})

test('Landing puts the control in its header, beside Sign in, and follows the Appearance', async () => {
  const user = userEvent.setup()
  installAppearance({ prefersDark: false })
  renderLanding()
  const header = screen.getByRole('banner')
  const control = within(header).getByRole('button', { name: 'Appearance: System' })
  expect(within(header).getByRole('link', { name: 'Sign in' })).toBeInTheDocument()
  expect(pageScheme()).toBe('light')

  await user.click(control)
  await user.click(screen.getByRole('menuitemradio', { name: 'Dark' }))
  expect(pageScheme()).toBe('dark')
  expect(localStorage.getItem('ma-appearance')).toBe('dark')
})

describe.each(PAGES)('%s', (_page, renderPage) => {
  test.each([
    ['system', 'Appearance: System'],
    ['light', 'Appearance: Light'],
    ['dark', 'Appearance: Dark'],
  ])('with %s stored, names its Appearance control for it', (stored, name) => {
    installAppearance({ stored })
    renderPage()
    expect(screen.getByRole('button', { name })).toBeInTheDocument()
  })
})
