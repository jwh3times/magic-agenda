import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes } from 'react-router'
import { beforeEach, expect, test, vi } from 'vitest'
import type { AdminResult, AdminStats, AdminUserPage } from '../admin/adminApi'
import { dimmedText } from '../test/dimmedText'

const h = vi.hoisted(() => ({
  role: { isAdmin: true, loading: false },
  flags: [] as { key: string; enabled: boolean; description: string }[],
  reloadFlags: vi.fn(),
  stats: vi.fn(),
  users: vi.fn(),
  saveFlag: vi.fn(),
  mobile: false,
  timezone: null as string | null,
}))

vi.mock('../access/useRole', () => ({ useRole: () => h.role }))
vi.mock('../access/useFlags', () => ({
  useFlags: () => ({ flags: h.flags, loading: false, reload: h.reloadFlags }),
}))
vi.mock('../admin/adminApi', () => ({
  loadAdminStats: h.stats,
  loadAdminUsers: h.users,
  saveFeatureFlag: h.saveFlag,
}))
vi.mock('../data/SettingsProvider', () => ({
  useSettingsContext: () => ({ settings: { theme: 'cork', timezone: h.timezone }, loading: false }),
}))
vi.mock('../lib/useMediaQuery', () => ({ useIsMobile: () => h.mobile }))

import { ADMIN_PAGE_SIZE, AdminPage } from './AdminPage'

const NEWEST_FIRST = { search: '', sortKey: 'joined', sortDesc: true }

const STATS: AdminStats = {
  accounts: 42,
  accountsWithMfa: 5,
  activeAccounts30d: 17,
  boards: 50,
  tasks: 900,
  completedTasks: 400,
  series: 12,
  daily: [
    { day: '2026-09-15', newAccounts: 2, newTasks: 30 },
    { day: '2026-09-16', newAccounts: 1, newTasks: 11 },
  ],
}

function usersPage(total: number, emails: (string | null)[]): AdminResult<AdminUserPage> {
  return {
    ok: true,
    data: {
      total,
      users: emails.map((email, i) => ({
        id: `u${i}`,
        email,
        createdAt: '2026-09-01T12:00:00Z',
        lastSignInAt: i === 0 ? null : '2026-09-16T08:00:00Z',
        hasMfa: i === 0,
        isAdmin: false,
        ownedBoards: 1,
        ownedTasks: 7,
      })),
    },
  }
}

beforeEach(() => {
  vi.resetAllMocks()
  h.role = { isAdmin: true, loading: false }
  h.flags = []
  h.mobile = false
  h.timezone = null
  h.stats.mockResolvedValue({ ok: true, data: STATS })
  h.users.mockResolvedValue(usersPage(2, ['first@example.test', 'second@example.test']))
})

function renderAdmin() {
  return render(
    <MemoryRouter initialEntries={['/admin']}>
      <Routes>
        <Route path="/admin" element={<AdminPage />} />
        <Route path="/" element={<p>board home</p>} />
      </Routes>
    </MemoryRouter>,
  )
}

test('a non-admin is sent home without any admin read', async () => {
  h.role = { isAdmin: false, loading: false }
  renderAdmin()
  expect(await screen.findByText('board home')).toBeInTheDocument()
  expect(h.stats).not.toHaveBeenCalled()
  expect(h.users).not.toHaveBeenCalled()
})

test('shows aggregate counts and the 30-day series, newest day first', async () => {
  renderAdmin()
  const overview = await screen.findByRole('region', { name: 'Overview' })
  await within(overview).findByText('900')
  expect(within(overview).getByText('Accounts').nextSibling).toHaveTextContent('42')
  const rows = within(overview).getAllByRole('row')
  expect(rows[1]).toHaveTextContent('2026-09-16')
  expect(rows[2]).toHaveTextContent('2026-09-15')
})

test('lists accounts with dates and counts, and pages through them', async () => {
  h.users
    .mockResolvedValueOnce(usersPage(ADMIN_PAGE_SIZE + 1, ['first@example.test']))
    .mockResolvedValueOnce(usersPage(ADMIN_PAGE_SIZE + 1, ['last@example.test']))
  renderAdmin()
  const accounts = await screen.findByRole('region', { name: 'Accounts' })
  const row = (await within(accounts).findByText('first@example.test')).closest('tr')!
  expect(row).toHaveTextContent('2026-09-01')
  expect(row).toHaveTextContent('Never')
  expect(within(accounts).getByText(/Page 1 of 2/)).toBeInTheDocument()
  expect(within(accounts).getByRole('button', { name: 'Previous' })).toBeDisabled()

  await userEvent.click(within(accounts).getByRole('button', { name: 'Next' }))
  expect(await within(accounts).findByText('last@example.test')).toBeInTheDocument()
  expect(h.users).toHaveBeenLastCalledWith(1, ADMIN_PAGE_SIZE, NEWEST_FIRST)
  expect(within(accounts).getByRole('button', { name: 'Next' })).toBeDisabled()
})

test('account dates are days in the Account Timezone, not UTC (#469)', async () => {
  // 23:30 UTC on the 1st is already the 2nd in Tokyo, and still the 1st in Los Angeles.
  const page = usersPage(1, ['tz@example.test'])
  if (page.ok) {
    page.data.users[0].createdAt = '2026-09-01T23:30:00Z'
    page.data.users[0].lastSignInAt = '2026-09-01T23:30:00Z'
  }
  h.users.mockResolvedValue(page)
  h.timezone = 'Asia/Tokyo'
  const { unmount } = renderAdmin()
  const row = (await screen.findByText('tz@example.test')).closest('tr')!
  expect(row).toHaveTextContent('2026-09-02')
  expect(row).not.toHaveTextContent('2026-09-01')
  expect(screen.queryByText(/(UTC)/, { selector: 'th' })).not.toBeInTheDocument()
  unmount()

  h.timezone = 'America/Los_Angeles'
  renderAdmin()
  const laRow = (await screen.findByText('tz@example.test')).closest('tr')!
  expect(laRow).toHaveTextContent('2026-09-01')
})

test('on a phone each account is a stacked entry, not a table row (#469)', async () => {
  h.mobile = true
  renderAdmin()
  const accounts = await screen.findByRole('region', { name: 'Accounts' })
  await within(accounts).findByText('first@example.test')
  expect(within(accounts).queryByRole('table')).not.toBeInTheDocument()
  const entries = within(accounts).getAllByRole('listitem')
  expect(entries).toHaveLength(2)
  const first = entries[0]
  expect(first).toHaveTextContent('first@example.test')
  expect(within(first).getByText('Last sign-in').nextSibling).toHaveTextContent('Never')
  expect(within(first).getByText('Two-factor').nextSibling).toHaveTextContent('On')
  expect(within(first).getByText('Tasks').nextSibling).toHaveTextContent('7')
  expect(within(accounts).getByRole('list').style.gridTemplateColumns).toBe('minmax(0px, 1fr)')
})

test('a database refusal explains the two-factor requirement once for the page (#470)', async () => {
  const refused = { ok: false, reason: 'forbidden', message: 'refused' } as const
  h.stats.mockResolvedValue(refused)
  h.users.mockResolvedValue(refused)
  renderAdmin()
  const overview = await screen.findByRole('region', { name: 'Overview' })
  const accounts = screen.getByRole('region', { name: 'Accounts' })
  await within(overview).findByText(/see the notice above/)
  await within(accounts).findByText(/see the notice above/)

  const alerts = screen.getAllByRole('alert')
  expect(alerts).toHaveLength(1)
  expect(alerts[0]).toHaveTextContent(/two-factor session/)
  expect(within(alerts[0]).getByRole('link', { name: 'Open Settings' })).toHaveAttribute(
    'href',
    '/settings',
  )
  expect(screen.queryByText('42')).not.toBeInTheDocument()
})

test('one section refused still gets the page notice, and the other section loads', async () => {
  h.users.mockResolvedValue({ ok: false, reason: 'forbidden', message: 'refused' })
  renderAdmin()
  expect(await screen.findByRole('alert')).toHaveTextContent(/two-factor session/)
  const overview = screen.getByRole('region', { name: 'Overview' })
  expect(await within(overview).findByText('900')).toBeInTheDocument()
})

test('a section that fails for another reason keeps its own error and raises no page notice', async () => {
  h.stats.mockResolvedValue({ ok: false, reason: 'failed', message: 'network down' })
  renderAdmin()
  const overview = await screen.findByRole('region', { name: 'Overview' })
  expect(await within(overview).findByRole('alert')).toHaveTextContent('network down')
  const accounts = screen.getByRole('region', { name: 'Accounts' })
  await within(accounts).findByText('first@example.test')
  expect(screen.getAllByRole('alert')).toHaveLength(1)
  expect(screen.queryByText(/two-factor session/)).not.toBeInTheDocument()
})

// Secondary text is drawn in the theme's `mutedFg`, never dimmed with opacity: on cork's card the
// dimmed text read 3.6:1, and no accessibility scan reaches this page to notice (#642).
test('no text on the page is dimmed with opacity', async () => {
  renderAdmin()
  const accounts = await screen.findByRole('region', { name: 'Accounts' })
  await within(accounts).findByText('first@example.test')
  await screen.findByText('900')
  expect(dimmedText(document.body)).toEqual([])
})

test('on a phone, account entries label their fields without dimming them', async () => {
  h.mobile = true
  renderAdmin()
  const accounts = await screen.findByRole('region', { name: 'Accounts' })
  await within(accounts).findByText('first@example.test')
  await screen.findByText('900')
  expect(dimmedText(document.body)).toEqual([])
})

test('a refused section points at the page notice without dimming it', async () => {
  const refused = { ok: false, reason: 'forbidden', message: 'refused' } as const
  h.stats.mockResolvedValue(refused)
  h.users.mockResolvedValue(refused)
  renderAdmin()
  await waitFor(() => expect(screen.getAllByText(/see the notice above/)).toHaveLength(2))
  expect(dimmedText(document.body)).toEqual([])
})

test('every control is themed rather than a browser default (#467)', async () => {
  h.flags = [{ key: 'beta_board', enabled: false, description: 'old' }]
  renderAdmin()
  await screen.findByText('first@example.test')
  const controls = [
    ...screen.getAllByRole('link'),
    ...screen.getAllByRole('button'),
    ...screen.getAllByRole('checkbox'),
    ...screen.getAllByRole('textbox'),
  ]
  // #805: the back link's arrow is an icon, so the link is named Settings, not "← Settings".
  const back = screen.getByRole('link', { name: 'Settings' })
  expect(back).toHaveAttribute('href', '/settings')
  expect(back).toHaveTextContent(/^Settings$/)
  expect(back.querySelector('svg[aria-hidden="true"]')).not.toBeNull()
  // A raw control carries no inline style at all; the themed wrappers always set one.
  for (const control of controls) expect(control).toHaveAttribute('style')
  // The flag list's column must be able to shrink below a text field's min-content (#464).
  const list = within(screen.getByRole('region', { name: 'Feature flags' })).getByRole('list')
  expect(list.style.gridTemplateColumns).toBe('minmax(0px, 1fr)')
})

test('toggles a flag and saves its description, then refreshes the flag list', async () => {
  h.flags = [{ key: 'beta_board', enabled: false, description: 'old' }]
  h.saveFlag.mockResolvedValue({
    ok: true,
    data: { key: 'beta_board', enabled: true, description: 'old' },
  })
  renderAdmin()
  const flags = screen.getByRole('region', { name: 'Feature flags' })

  await userEvent.click(within(flags).getByRole('checkbox', { name: 'beta_board' }))
  expect(h.saveFlag).toHaveBeenCalledWith('beta_board', { enabled: true })
  await waitFor(() => expect(h.reloadFlags).toHaveBeenCalledTimes(1))

  const save = within(flags).getByRole('button', { name: 'Save description' })
  expect(save).toBeDisabled()
  const input = within(flags).getByRole('textbox', { name: 'Description for beta_board' })
  await userEvent.clear(input)
  await userEvent.type(input, 'new rollout')
  await userEvent.click(save)
  expect(h.saveFlag).toHaveBeenLastCalledWith('beta_board', { description: 'new rollout' })
})

test('a failed flag write is shown, and the list is not refreshed as if it saved', async () => {
  h.flags = [{ key: 'beta_board', enabled: false, description: '' }]
  h.saveFlag.mockResolvedValue({ ok: false, reason: 'failed', message: 'It may have been deleted' })
  renderAdmin()
  const flags = screen.getByRole('region', { name: 'Feature flags' })
  await userEvent.click(within(flags).getByRole('checkbox', { name: 'beta_board' }))
  const alert = await within(flags).findByRole('alert')
  expect(alert).toHaveTextContent('It may have been deleted')
  expect(alert).not.toHaveTextContent(/two-factor/)
  expect(h.reloadFlags).not.toHaveBeenCalled()
})

test('a page emptied by deletions offers a way back instead of a wrong total', async () => {
  h.users
    .mockResolvedValueOnce(usersPage(ADMIN_PAGE_SIZE + 1, ['first@example.test']))
    .mockResolvedValueOnce(usersPage(0, []))
    .mockResolvedValueOnce(usersPage(1, [null]))
  renderAdmin()
  const accounts = await screen.findByRole('region', { name: 'Accounts' })
  await userEvent.click(await within(accounts).findByRole('button', { name: 'Next' }))
  expect(await within(accounts).findByText(/No accounts on this page/)).toBeInTheDocument()
  expect(within(accounts).queryByText(/0 accounts/)).not.toBeInTheDocument()

  await userEvent.click(within(accounts).getByRole('button', { name: 'First page' }))
  expect(await within(accounts).findByText('(no email)')).toBeInTheDocument()
  expect(h.users).toHaveBeenLastCalledWith(0, ADMIN_PAGE_SIZE, NEWEST_FIRST)
})

test('searching waits for typing to pause, starts from the first page, and keeps focus (#471)', async () => {
  h.users.mockResolvedValue(usersPage(ADMIN_PAGE_SIZE + 1, ['first@example.test']))
  renderAdmin()
  const accounts = await screen.findByRole('region', { name: 'Accounts' })
  await userEvent.click(await within(accounts).findByRole('button', { name: 'Next' }))
  await waitFor(() => expect(h.users).toHaveBeenLastCalledWith(1, ADMIN_PAGE_SIZE, NEWEST_FIRST))
  const calls = h.users.mock.calls.length

  h.users.mockResolvedValue(usersPage(1, ['ada@example.test']))
  const field = within(accounts).getByRole('searchbox', { name: 'Search accounts by email' })
  await userEvent.type(field, 'ada')
  // One request for the whole word, not one per keystroke.
  await waitFor(() =>
    expect(h.users).toHaveBeenLastCalledWith(0, ADMIN_PAGE_SIZE, {
      ...NEWEST_FIRST,
      search: 'ada',
    }),
  )
  expect(h.users.mock.calls.length).toBe(calls + 1)
  expect(await within(accounts).findByText('ada@example.test')).toBeInTheDocument()
  expect(within(accounts).getByText(/1 matching account$/)).toBeInTheDocument()
  // The field stayed mounted through the reload, so typing was never interrupted.
  expect(field).toHaveFocus()
})

test('a search with no match says so', async () => {
  renderAdmin()
  const accounts = await screen.findByRole('region', { name: 'Accounts' })
  await within(accounts).findByText('first@example.test')
  h.users.mockResolvedValue(usersPage(0, []))
  await userEvent.type(within(accounts).getByRole('searchbox'), 'nobody')
  expect(await within(accounts).findByText('No accounts match “nobody”.')).toBeInTheDocument()
})

test('choosing a sort reloads from the first page with that key and direction', async () => {
  renderAdmin()
  const accounts = await screen.findByRole('region', { name: 'Accounts' })
  await within(accounts).findByText('first@example.test')
  const sort = within(accounts).getByRole('combobox', { name: 'Sort accounts' })
  for (const [label, sortKey, sortDesc] of [
    ['Most Tasks', 'tasks', true],
    ['Signed in least recently', 'last_sign_in', false],
    ['Oldest first', 'joined', false],
    ['Most Boards', 'boards', true],
  ] as const) {
    await userEvent.selectOptions(sort, label)
    await waitFor(() =>
      expect(h.users).toHaveBeenLastCalledWith(0, ADMIN_PAGE_SIZE, {
        search: '',
        sortKey,
        sortDesc,
      }),
    )
  }
})

test('a refusal hides the search and sort controls, since there is nothing to query', async () => {
  h.users.mockResolvedValue({ ok: false, reason: 'forbidden', message: 'refused' })
  renderAdmin()
  const accounts = await screen.findByRole('region', { name: 'Accounts' })
  await within(accounts).findByText(/see the notice above/)
  expect(within(accounts).queryByRole('searchbox')).not.toBeInTheDocument()
  expect(within(accounts).queryByRole('combobox')).not.toBeInTheDocument()
})
