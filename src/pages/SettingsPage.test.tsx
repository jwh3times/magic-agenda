import { fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, useLocation } from 'react-router'
import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import { fakeBoardDirectory, fakeBoardSession } from '../board/fakeBoardDirectory'
import { fakeLabelDirectory } from '../labels/fakeLabelDirectory'
import { dimmedText } from '../test/dimmedText'

const h = vi.hoisted(() => {
  // What every upsert resolves with; a test that needs the database to refuse sets it (#773).
  const saved = { data: null, error: null, status: 201 }
  const upsertResult = { current: saved as { data: null; error: unknown; status: number } }
  const upsert = vi.fn(() => ({
    then: (onFulfilled: (r: { data: null; error: unknown; status: number }) => unknown) =>
      Promise.resolve(upsertResult.current).then(onFulfilled),
  }))
  const maybeSingle = vi.fn(() =>
    Promise.resolve({ data: { theme: 'cork', default_view: 'calendar' }, error: null }),
  )
  const channel: Record<string, unknown> = {}
  channel.on = vi.fn(() => channel)
  channel.subscribe = vi.fn(() => channel)
  const auth = {
    user: { id: 'user-1' } as { id: string } | null,
    session: {} as unknown,
    loading: false,
    signOut: vi.fn(),
    // The Two-factor section loads its factor list on mount. Only the read is stubbed here —
    // the write paths are exercised in TwoFactorSection.test.tsx against the real provider.
    listTotpFactors: vi.fn(() => Promise.resolve({ ok: true, data: [] })),
    enrollTotp: vi.fn(),
    verifyTotp: vi.fn(),
    unenrollFactor: vi.fn(),
  }
  const setDefaultView = vi.fn(() => Promise.resolve())
  return {
    upsert,
    upsertResult,
    saved,
    maybeSingle,
    channel,
    auth,
    setDefaultView,
    isAdmin: false,
    flags: [] as string[],
  }
})

vi.mock('../access/useRole', () => ({ useRole: () => ({ isAdmin: h.isAdmin }) }))
vi.mock('../access/useFlags', () => ({
  useFlags: () => ({ isEnabled: (key: string) => h.flags.includes(key) }),
}))

vi.mock('../lib/supabase', () => ({
  supabase: {
    from: vi.fn(() => ({
      // `.retry()` (#699) ends the chain, so the read fires there.
      select: vi.fn(() => ({
        eq: vi.fn(() => ({ maybeSingle: () => ({ retry: () => h.maybeSingle() }) })),
      })),
      upsert: h.upsert,
    })),
    channel: vi.fn(() => h.channel),
    removeChannel: vi.fn(),
  },
}))

vi.mock('../board/BoardDirectoryProvider', () => ({
  useBoardDirectoryContext: () => fakeBoardDirectory({ setDefaultView: h.setDefaultView }),
  useBoardSession: () => fakeBoardSession(),
}))
vi.mock('../labels/LabelDirectoryProvider', () => ({
  useLabelDirectoryContext: () => fakeLabelDirectory(),
}))
vi.mock('../auth/AuthProvider', () => ({ useAuth: () => h.auth }))

import { SettingsProvider } from '../data/SettingsProvider'
import { SettingsPage } from './SettingsPage'
import { SettingsSaveRefused } from '../components/SettingsSaveRefused'

beforeEach(() => {
  h.upsert.mockClear()
  h.upsertResult.current = h.saved
  h.isAdmin = false
  h.flags = []
  h.auth.user = { id: 'user-1' }
})

// Settings live in a provider above <Routes> (see SettingsProvider), so the page needs it in scope,
// and the refused-save alert sits beside the routes as App mounts it (#773).
function renderPage() {
  return render(
    <SettingsProvider>
      <MemoryRouter>
        <SettingsPage />
      </MemoryRouter>
      <SettingsSaveRefused />
    </SettingsProvider>,
  )
}

test('renders the Appearance section with theme and default-view controls', async () => {
  renderPage()
  expect(await screen.findByRole('heading', { name: 'Settings' })).toBeInTheDocument()
  expect(screen.getByRole('heading', { name: 'Appearance' })).toBeInTheDocument()
  expect(screen.getByLabelText('Default view')).toBeInTheDocument()
  // #805: the back link's arrow is an icon, so the link is named Board, not "← Board".
  const back = screen.getByRole('link', { name: 'Board' })
  expect(back).toHaveAttribute('href', '/')
  expect(back).toHaveTextContent(/^Board$/)
  expect(back.querySelector('svg[aria-hidden="true"]')).not.toBeNull()
})

test('the Theme switcher calls each Theme by its full name (#800)', async () => {
  renderPage()
  await screen.findByRole('heading', { name: 'Appearance' })
  for (const name of ['Cork', 'Neon-Brutalist', 'Aurora-Glass']) {
    expect(screen.getByRole('button', { name })).toBeInTheDocument()
  }
})

test('the default-view choice calls the kanban View "Kanban", and keeps its saved value (#800)', async () => {
  renderPage()
  const select = await screen.findByLabelText('Default view')
  expect(within(select).getByRole('option', { name: 'Kanban' })).toHaveValue('kanban')
  expect(within(select).queryByRole('option', { name: 'Board' })).not.toBeInTheDocument()
})

test('arriving from the Board for the install steps lands on that section, once', async () => {
  function HistoryState() {
    return <output aria-label="history state">{JSON.stringify(useLocation().state)}</output>
  }
  render(
    <SettingsProvider>
      <MemoryRouter initialEntries={[{ pathname: '/settings', state: { section: 'install' } }]}>
        <SettingsPage />
        <HistoryState />
      </MemoryRouter>
    </SettingsProvider>,
  )

  // Wait for focus, not just the heading. Focus moves in a passive effect, which React flushes in
  // a later task than the commit that puts the heading in the DOM. findByRole can resolve in
  // between: about 1 run in 100, and the flake in #706.
  const heading = await screen.findByRole('heading', { name: 'Install the app' })
  await waitFor(() => expect(heading).toHaveFocus())
  // Left in history, a reload or a Back to this entry would jump here again and take focus.
  await waitFor(() =>
    expect(screen.getByRole('status', { name: 'history state' })).toHaveTextContent('null'),
  )
})

test('arriving any other way takes focus nowhere', async () => {
  renderPage()

  await screen.findByRole('heading', { name: 'Install the app' })
  expect(document.body).toHaveFocus()
})

test('changing the default view writes the Membership, and only the Membership', async () => {
  renderPage()
  const select = await screen.findByLabelText('Default view')
  await userEvent.selectOptions(select, 'kanban')

  // Default View is a Membership Preference. It used to be written to `user_settings` as well so
  // the then-deployed client kept reading a value it understood; that dual write is gone, and this
  // asserts the absence rather than trusting it — two writers is how the two silently diverge.
  expect(h.setDefaultView).toHaveBeenCalledWith('b1', 'kanban')
  expect(h.upsert).not.toHaveBeenCalled()
})

test('only an admin sees the Admin link', async () => {
  const { unmount } = renderPage()
  await screen.findByRole('heading', { name: 'Settings' })
  expect(screen.queryByRole('link', { name: 'Admin' })).not.toBeInTheDocument()
  unmount()

  h.isAdmin = true
  renderPage()
  expect(await screen.findByRole('link', { name: 'Admin' })).toHaveAttribute('href', '/admin')
})

test('the Daily Agenda control follows its own flag, and admins see it while the flag is off (#770)', async () => {
  // Another rollout being on does not show it.
  h.flags = ['board-sharing']
  const first = renderPage()
  await screen.findByRole('heading', { name: 'Notifications' })
  expect(screen.queryByRole('checkbox', { name: 'Email me a Daily Agenda' })).toBeNull()
  first.unmount()

  h.flags = ['daily-agenda']
  const second = renderPage()
  expect(
    await screen.findByRole('checkbox', { name: 'Email me a Daily Agenda' }),
  ).toBeInTheDocument()
  second.unmount()

  h.flags = []
  h.isAdmin = true
  renderPage()
  expect(
    await screen.findByRole('checkbox', { name: 'Email me a Daily Agenda' }),
  ).toBeInTheDocument()
})

test('links to the legal pages from the footer', async () => {
  renderPage()
  expect(await screen.findByRole('link', { name: 'Privacy' })).toHaveAttribute('href', '/privacy')
  expect(screen.getByRole('link', { name: 'Terms' })).toHaveAttribute('href', '/terms')
})

test('the footer names the build this device is running', async () => {
  renderPage()
  await screen.findByRole('heading', { name: 'Settings' })
  // vite.config.ts pins the build info under Vitest; a real build resolves it from git.
  expect(within(screen.getByRole('contentinfo')).getByText('v0.0.0 · 0000000')).toBeVisible()
})

// Same defect class as BoardPage: ProtectedRoute now admits an offline sessionless visitor with
// a remembered id (no session, so `user` is null), and this page must not re-derive a stricter
// gate from `user` that spins forever instead of rendering.
test('a sessionless offline visitor with a remembered id still sees the page, not a spinner', async () => {
  localStorage.setItem('ma-last-user', 'user-1')
  h.auth.user = null
  renderPage()
  expect(await screen.findByRole('heading', { name: 'Settings' })).toBeInTheDocument()
})

test('the settings sections sit in a main landmark that preserves their spacing', async () => {
  renderPage()
  const main = await screen.findByRole('main')
  // Not decoration. The wrapper takes over as the flex item for all four cards, and `card` sets no
  // margin — without these the inter-card gaps collapse to zero and no role-based query notices.
  expect(main).toHaveStyle({ display: 'flex', flexDirection: 'column', gap: '16px' })
  expect(within(main).getByRole('heading', { level: 2, name: 'Appearance' })).toBeInTheDocument()
  // header and footer must stay OUTSIDE main: <header>/<footer> map to banner/contentinfo only
  // while not nested in sectioning content, and <main> is sectioning content.
  expect(screen.getByRole('banner')).toBeInTheDocument()
  expect(screen.getByRole('contentinfo')).toBeInTheDocument()
})

const SECTION_TITLES = [
  'Profile',
  'Appearance',
  'Dates',
  'Keyboard shortcuts',
  'Notifications',
  'Install the app',
  'Boards',
  'Labels',
  'History',
  'Data',
  'Two-factor authentication',
  'Danger zone',
]

test('on a wide screen, a section nav lists every section and jumps to the one chosen', async () => {
  renderPage()
  const nav = await screen.findByRole('navigation', { name: 'Settings sections' })
  const links = within(nav).getAllByRole('link')
  expect(links.map((l) => l.textContent)).toEqual(SECTION_TITLES)
  // Nothing has scrolled yet, so the first section is the current one.
  expect(links[0]).toHaveAttribute('aria-current', 'true')

  await userEvent.click(within(nav).getByRole('link', { name: 'Labels' }))
  expect(within(nav).getByRole('link', { name: 'Labels' })).toHaveAttribute('aria-current', 'true')
  expect(links[0]).not.toHaveAttribute('aria-current')
  // Focus follows the jump, so keyboard and screen-reader users land where the page scrolled to.
  expect(screen.getByRole('heading', { level: 2, name: 'Labels' })).toHaveFocus()
  // The fragment is never followed: `public/`'s auth bootstrap owns `location.hash`.
  expect(window.location.hash).toBe('')
})

test('a nav jump keeps its choice while the scroll it started is still moving', async () => {
  renderPage()
  const nav = await screen.findByRole('navigation', { name: 'Settings sections' })
  const keyboard = within(nav).getByRole('link', { name: 'Keyboard shortcuts' })
  await userEvent.click(keyboard)

  // jsdom lays nothing out, so every section's top is 0 and a measurement would pick the last
  // section. Scroll events inside the settle window must not measure at all (#464).
  fireEvent.scroll(window)
  await new Promise((resolve) => setTimeout(resolve, 60))
  fireEvent.scroll(window)
  expect(keyboard).toHaveAttribute('aria-current', 'true')

  // Once the scroll has been quiet, the next one is the user's own, and the spy decides again.
  await new Promise((resolve) => setTimeout(resolve, 250))
  fireEvent.scroll(window)
  await waitFor(() =>
    expect(within(nav).getByRole('link', { name: 'Danger zone' })).toHaveAttribute(
      'aria-current',
      'true',
    ),
  )
  expect(keyboard).not.toHaveAttribute('aria-current')
})

// jsdom's matchMedia answers against a 1024px viewport, so the tests above render the desktop
// layout; these stub a phone.
afterEach(() => vi.unstubAllGlobals())

test('on a phone, there is no section nav: the sections stay one column', async () => {
  vi.stubGlobal(
    'matchMedia',
    vi.fn(() => ({ matches: true, addEventListener: () => {}, removeEventListener: () => {} })),
  )
  renderPage()
  await screen.findByRole('heading', { name: 'Settings' })
  expect(screen.queryByRole('navigation')).not.toBeInTheDocument()
  expect(screen.getByRole('heading', { level: 2, name: 'Danger zone' })).toBeInTheDocument()
})

// Secondary text is drawn in the theme's `mutedFg`, never dimmed with opacity: cork's card cannot
// afford the dimming, and axe cannot judge text there to notice (#624).
test('no text on the page is dimmed with opacity', async () => {
  renderPage()
  await screen.findByRole('heading', { name: 'Install the app' })
  await waitFor(() => expect(h.auth.listTotpFactors).toHaveBeenCalled())
  expect(dimmedText(document.body)).toEqual([])
})

// ——— #773: a save the database refuses is shown, not only logged ———

test('a settings change the database refuses is announced as not saved, until dismissed', async () => {
  h.upsertResult.current = {
    data: null,
    error: { code: '23514', message: 'refused' },
    status: 400,
  }
  renderPage()
  fireEvent.change(await screen.findByLabelText('Week starts on'), { target: { value: '6' } })

  const message = await screen.findByText(/wasn.t saved/)
  expect(message.closest('[role="alert"]')).not.toBeNull()
  // Rolled back, so the control shows what the server holds rather than the refused choice.
  expect(screen.getByLabelText('Week starts on')).toHaveValue('0')

  fireEvent.click(screen.getByRole('button', { name: 'Dismiss' }))
  expect(screen.queryByText(/wasn.t saved/)).toBeNull()
})

test('an accepted settings change shows no alert', async () => {
  renderPage()
  fireEvent.change(await screen.findByLabelText('Week starts on'), { target: { value: '6' } })
  await waitFor(() => expect(h.upsert).toHaveBeenCalled())
  expect(screen.queryByText(/wasn.t saved/)).toBeNull()
})
