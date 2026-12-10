import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { StrictMode } from 'react'
import { beforeEach, expect, test, vi } from 'vitest'

const h = vi.hoisted(() => ({
  state: vi.fn(),
  subscribe: vi.fn(),
  unsubscribe: vi.fn(),
  devices: vi.fn(),
  removeDevice: vi.fn(),
  saveLead: vi.fn(),
  saveHour: vi.fn(),
  timezone: 'America/New_York' as string | null,
  accountId: 'account-1',
  lead: null as number | null,
  hour: null as number | null,
}))

vi.mock('../notifications/pushGateway', () => ({
  browserPushGateway: {
    state: h.state,
    subscribe: h.subscribe,
    unsubscribe: h.unsubscribe,
    devices: h.devices,
    removeDevice: h.removeDevice,
  },
}))

vi.mock('../auth/AuthProvider', () => ({
  useAuth: () => ({ user: { id: h.accountId, email: 'someone@example.com' } }),
}))
vi.mock('../data/SettingsProvider', () => ({
  useSettingsContext: () => ({
    settings: {
      theme: 'cork',
      weekStart: 0,
      timezone: h.timezone,
      keyboardShortcuts: true,
      reminderLeadMinutes: h.lead,
      dailyAgendaHour: h.hour,
    },
    saveReminderLeadMinutes: h.saveLead,
    saveDailyAgendaHour: h.saveHour,
  }),
}))

import { NotificationsSection } from './NotificationsSection'

beforeEach(() => {
  h.timezone = 'America/New_York'
  h.accountId = 'account-1'
  h.lead = null
  h.hour = null
  h.state.mockReset().mockResolvedValue({
    availability: 'supported',
    permission: 'default',
    subscribed: false,
  })
  h.subscribe.mockReset().mockResolvedValue(undefined)
  h.unsubscribe.mockReset().mockResolvedValue(undefined)
  h.devices.mockReset().mockResolvedValue([])
  h.removeDevice.mockReset().mockResolvedValue(undefined)
  h.saveLead.mockReset()
  h.saveHour.mockReset()
})

test('Automatic timezone keeps reminders off and explains the requirement', async () => {
  h.timezone = null
  render(<NotificationsSection dailyAgenda={false} />)

  expect(await screen.findByText(/choose a specific timezone/i)).toBeInTheDocument()
  expect(screen.getByLabelText('Reminder timing')).toBeDisabled()
})

test('the Account lead can be enabled and disabled', async () => {
  render(<NotificationsSection dailyAgenda={false} />)
  const select = await screen.findByLabelText('Reminder timing')

  await userEvent.selectOptions(select, '15')
  expect(h.saveLead).toHaveBeenCalledWith(15)
  await userEvent.selectOptions(select, '')
  expect(h.saveLead).toHaveBeenCalledWith(null)
})

test('on iPhone or iPad, it points to the install section instead of explaining the install', async () => {
  h.state.mockResolvedValue({
    availability: 'ios-install-required',
    permission: 'default',
    subscribed: false,
  })
  const target = document.createElement('h2')
  target.id = 'settings-install'
  target.tabIndex = -1
  document.body.append(target)
  render(<NotificationsSection dailyAgenda={false} />)

  await userEvent.click(await screen.findByRole('link', { name: 'Install the app' }))

  expect(screen.getByText(/reminders need the installed app/i)).toBeInTheDocument()
  expect(screen.queryByText(/share menu/i)).not.toBeInTheDocument()
  expect(target).toHaveFocus()
  // The URL never carries a fragment here: `public/`'s auth bootstrap reads `location.hash`.
  expect(window.location.hash).toBe('')
  target.remove()
})

test.each(['supported', 'unsupported', 'unconfigured'] as const)(
  'no pointer to the install section when Push is %s',
  async (availability) => {
    h.state.mockResolvedValue({ availability, permission: 'default', subscribed: false })
    render(<NotificationsSection dailyAgenda={false} />)
    await screen.findByText('No devices receive reminders.')

    expect(screen.queryByRole('link', { name: 'Install the app' })).not.toBeInTheDocument()
  },
)

test('permission is requested only from the explicit device button', async () => {
  render(<NotificationsSection dailyAgenda={false} />)
  await screen.findByRole('button', { name: 'Enable on this device' })
  expect(h.subscribe).not.toHaveBeenCalled()

  await userEvent.click(screen.getByRole('button', { name: 'Enable on this device' }))
  expect(h.subscribe).toHaveBeenCalledWith('account-1')
})

test('a denied permission gets actionable browser-settings guidance', async () => {
  h.subscribe.mockRejectedValue(new Error('Notification permission was denied.'))
  render(<NotificationsSection dailyAgenda={false} />)
  await userEvent.click(await screen.findByRole('button', { name: 'Enable on this device' }))

  expect(await screen.findByText(/browser or system settings/i)).toBeInTheDocument()
})

test('iOS outside the installed app is not offered the device button', async () => {
  h.state.mockResolvedValue({
    availability: 'ios-install-required',
    permission: 'default',
    subscribed: false,
  })
  render(<NotificationsSection dailyAgenda={false} />)

  await screen.findByRole('link', { name: 'Install the app' })
  expect(screen.queryByRole('button', { name: 'Enable on this device' })).not.toBeInTheDocument()
})

test('an existing subscription can be removed from this device', async () => {
  h.state.mockResolvedValue({
    availability: 'supported',
    permission: 'granted',
    subscribed: true,
  })
  render(<NotificationsSection dailyAgenda={false} />)
  await userEvent.click(await screen.findByRole('button', { name: 'Remove this device' }))

  await waitFor(() => expect(h.unsubscribe).toHaveBeenCalledWith('account-1'))
})

test("another Account's slow read never shows its subscription as this one's", async () => {
  let finishFirst: (state: unknown) => void = () => {}
  h.state
    .mockReturnValueOnce(new Promise((resolve) => (finishFirst = resolve)))
    .mockResolvedValue({ availability: 'supported', permission: 'granted', subscribed: false })
  const { rerender } = render(<NotificationsSection dailyAgenda={false} />)
  h.accountId = 'account-2'
  rerender(<NotificationsSection dailyAgenda={false} />)
  expect(await screen.findByRole('button', { name: 'Enable on this device' })).toBeInTheDocument()

  finishFirst({ availability: 'supported', permission: 'granted', subscribed: true })
  await new Promise((resolve) => setTimeout(resolve, 0))
  expect(screen.getByRole('button', { name: 'Enable on this device' })).toBeInTheDocument()
  expect(screen.queryByText('This device is subscribed.')).not.toBeInTheDocument()
})

test("an Account's subscription is not shown while the next Account's state is read", async () => {
  h.state
    .mockResolvedValueOnce({ availability: 'supported', permission: 'granted', subscribed: true })
    .mockReturnValue(new Promise(() => {}))
  const { rerender } = render(<NotificationsSection dailyAgenda={false} />)
  expect(await screen.findByText('This device is subscribed.')).toBeInTheDocument()

  h.accountId = 'account-2'
  rerender(<NotificationsSection dailyAgenda={false} />)
  expect(screen.queryByText('This device is subscribed.')).not.toBeInTheDocument()
  expect(screen.queryByRole('button', { name: 'Remove this device' })).not.toBeInTheDocument()
})

test('a slow first read never replaces the state read after enabling this device', async () => {
  // Two reads for one Account: what React's development double-run of an effect does.
  let finishFirst: (state: unknown) => void = () => {}
  const unsubscribed = { availability: 'supported', permission: 'default', subscribed: false }
  h.state
    .mockReturnValueOnce(new Promise((resolve) => (finishFirst = resolve)))
    .mockResolvedValueOnce(unsubscribed)
    .mockResolvedValue({ availability: 'supported', permission: 'granted', subscribed: true })
  render(
    <StrictMode>
      <NotificationsSection dailyAgenda={false} />
    </StrictMode>,
  )
  await userEvent.click(await screen.findByRole('button', { name: 'Enable on this device' }))
  expect(await screen.findByText('This device is subscribed.')).toBeInTheDocument()

  finishFirst(unsubscribed)
  await new Promise((resolve) => setTimeout(resolve, 0))
  expect(screen.getByText('This device is subscribed.')).toBeInTheDocument()
})

// ——— the device list ———

const laptop = {
  id: 'laptop',
  label: 'Chrome on Linux',
  createdAt: '2026-09-01T10:00:00Z',
  current: false,
}
const phone = {
  id: 'phone',
  label: 'Safari on iPhone',
  createdAt: '2026-10-01T10:00:00Z',
  current: true,
}

test('lists every device with Reminders, and offers Remove for the others', async () => {
  h.devices.mockResolvedValue([phone, laptop])
  render(<NotificationsSection dailyAgenda={false} />)

  const list = await screen.findByRole('list', { name: 'Devices with reminders' })
  const items = within(list).getAllByRole('listitem')
  expect(items).toHaveLength(2)
  expect(items[0]).toHaveTextContent('Safari on iPhone')
  expect(items[0]).toHaveTextContent('This device')
  // This device is changed by the button above, which also retires the browser's subscription.
  expect(within(items[0]).queryByRole('button')).not.toBeInTheDocument()
  expect(items[1]).toHaveTextContent('Chrome on Linux')
  expect(within(items[1]).getByRole('button', { name: 'Remove Chrome on Linux' })).toBeEnabled()
  expect(h.devices).toHaveBeenCalledWith('account-1')
})

test('removing another device deletes it and rereads the list', async () => {
  h.devices.mockResolvedValueOnce([phone, laptop]).mockResolvedValue([phone])
  render(<NotificationsSection dailyAgenda={false} />)

  await userEvent.click(await screen.findByRole('button', { name: 'Remove Chrome on Linux' }))

  expect(h.removeDevice).toHaveBeenCalledWith('account-1', 'laptop')
  await waitFor(() => expect(screen.queryByText('Chrome on Linux')).not.toBeInTheDocument())
  expect(screen.getByText('Safari on iPhone')).toBeInTheDocument()
})

test('a removal that fails is reported and the device stays listed', async () => {
  h.devices.mockResolvedValue([laptop])
  h.removeDevice.mockRejectedValue(new Error('offline'))
  render(<NotificationsSection dailyAgenda={false} />)

  await userEvent.click(await screen.findByRole('button', { name: 'Remove Chrome on Linux' }))

  expect(await screen.findByRole('alert')).toHaveTextContent('Could not remove Chrome on Linux.')
  expect(screen.getByText('Chrome on Linux')).toBeInTheDocument()
})

test('a list that cannot be read says so instead of showing no devices', async () => {
  h.devices.mockRejectedValue(new Error('offline'))
  render(<NotificationsSection dailyAgenda={false} />)

  expect(await screen.findByText('Could not load your devices.')).toBeInTheDocument()
  expect(screen.queryByText('No devices receive reminders.')).not.toBeInTheDocument()
})

test('an Account with no devices is told so', async () => {
  render(<NotificationsSection dailyAgenda={false} />)
  expect(await screen.findByText('No devices receive reminders.')).toBeInTheDocument()
})

test('a device that cannot subscribe itself can still remove the others', async () => {
  h.state.mockResolvedValue({
    availability: 'ios-install-required',
    permission: 'default',
    subscribed: false,
  })
  h.devices.mockResolvedValue([laptop])
  render(<NotificationsSection dailyAgenda={false} />)

  expect(await screen.findByRole('button', { name: 'Remove Chrome on Linux' })).toBeEnabled()
})

test('enabling this device rereads the list', async () => {
  h.devices.mockResolvedValueOnce([]).mockResolvedValue([phone])
  render(<NotificationsSection dailyAgenda={false} />)
  await userEvent.click(await screen.findByRole('button', { name: 'Enable on this device' }))

  expect(await screen.findByText('Safari on iPhone')).toBeInTheDocument()
})

test('a slow first read never replaces the list read after enabling this device', async () => {
  let finishFirst: (devices: unknown[]) => void = () => {}
  h.devices
    .mockReturnValueOnce(new Promise((resolve) => (finishFirst = resolve)))
    .mockResolvedValue([phone])
  render(<NotificationsSection dailyAgenda={false} />)
  await userEvent.click(await screen.findByRole('button', { name: 'Enable on this device' }))
  expect(await screen.findByText('Safari on iPhone')).toBeInTheDocument()

  finishFirst([])
  await new Promise((resolve) => setTimeout(resolve, 0))
  expect(screen.getByText('Safari on iPhone')).toBeInTheDocument()
  expect(screen.queryByText('No devices receive reminders.')).not.toBeInTheDocument()
})

// ——— #770: the Daily Agenda ———

const agendaSwitch = 'Email me a Daily Agenda'

test('the Daily Agenda control is absent outside its rollout', async () => {
  render(<NotificationsSection dailyAgenda={false} />)
  await screen.findByText('No devices receive reminders.')

  expect(screen.queryByRole('checkbox', { name: agendaSwitch })).not.toBeInTheDocument()
  expect(screen.queryByText(/sign-in email address/i)).not.toBeInTheDocument()
})

test('turning the Daily Agenda on saves 07:00, and it says where the email goes', async () => {
  render(<NotificationsSection dailyAgenda />)
  const toggle = await screen.findByRole('checkbox', { name: agendaSwitch })

  expect(toggle).not.toBeChecked()
  expect(screen.queryByLabelText('Daily Agenda time')).not.toBeInTheDocument()
  expect(screen.getByText(/sign-in email address, someone@example\.com/i)).toBeInTheDocument()

  await userEvent.click(toggle)
  expect(h.saveHour).toHaveBeenCalledWith(7)
})

test('a chosen hour is shown, can be changed, and the Daily Agenda can be turned off', async () => {
  h.hour = 6
  render(<NotificationsSection dailyAgenda />)
  const toggle = await screen.findByRole('checkbox', { name: agendaSwitch })
  const hour = screen.getByLabelText('Daily Agenda time')

  expect(toggle).toBeChecked()
  expect(hour).toHaveValue('6')
  expect(
    within(hour)
      .getAllByRole('option')
      .map((option) => option.textContent),
  ).toEqual(Array.from({ length: 24 }, (_, n) => `${String(n).padStart(2, '0')}:00`))

  await userEvent.selectOptions(hour, '23')
  expect(h.saveHour).toHaveBeenLastCalledWith(23)
  await userEvent.click(toggle)
  expect(h.saveHour).toHaveBeenLastCalledWith(null)
})

test('an Automatic timezone keeps the Daily Agenda off and explains why', async () => {
  h.timezone = null
  render(<NotificationsSection dailyAgenda />)
  const toggle = await screen.findByRole('checkbox', { name: agendaSwitch })

  expect(toggle).toBeDisabled()
  expect(
    screen.getByText(/choose a specific timezone in dates before turning on the daily agenda/i),
  ).toBeInTheDocument()
  await userEvent.click(toggle)
  expect(h.saveHour).not.toHaveBeenCalled()
})

test('a Daily Agenda left on under an Automatic timezone can still be turned off', async () => {
  // The database refuses this pair, but an optimistic local save can show it: the way out must
  // stay open, or every later settings save carries the refused pair again.
  h.timezone = null
  h.hour = 7
  render(<NotificationsSection dailyAgenda />)
  const toggle = await screen.findByRole('checkbox', { name: agendaSwitch })

  expect(toggle).toBeEnabled()
  await userEvent.click(toggle)
  expect(h.saveHour).toHaveBeenCalledWith(null)
})
