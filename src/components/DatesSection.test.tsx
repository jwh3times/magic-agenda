import { render, screen, fireEvent } from '@testing-library/react'
import { beforeEach, expect, test, vi } from 'vitest'

const h = vi.hoisted(() => ({
  saveWeekStart: vi.fn(),
  saveTimezone: vi.fn(),
  settings: {} as Record<string, unknown>,
}))

const BASE = {
  theme: 'cork',
  weekStart: 1,
  timezone: 'Europe/London',
  keyboardShortcuts: true,
  reminderLeadMinutes: null,
  dailyAgendaHour: null,
}

beforeEach(() => {
  h.settings = { ...BASE }
})

vi.mock('../data/SettingsProvider', () => ({
  useSettingsContext: () => ({
    settings: h.settings,
    loading: false,
    saveTheme: vi.fn(),
    saveView: vi.fn(),
    saveWeekStart: h.saveWeekStart,
    saveTimezone: h.saveTimezone,
  }),
}))

import { DatesSection } from './DatesSection'

test('shows the current week start and timezone', () => {
  render(<DatesSection />)
  expect(screen.getByLabelText('Week starts on')).toHaveValue('1')
  expect(screen.getByLabelText('Timezone')).toHaveValue('Europe/London')
})

test('saves a new week start', () => {
  render(<DatesSection />)
  fireEvent.change(screen.getByLabelText('Week starts on'), { target: { value: '6' } })
  expect(h.saveWeekStart).toHaveBeenCalledWith(6)
})

test('saves a new timezone, and "Automatic" stores null', () => {
  render(<DatesSection />)
  const tz = screen.getByLabelText('Timezone')
  fireEvent.change(tz, { target: { value: 'Asia/Tokyo' } })
  expect(h.saveTimezone).toHaveBeenCalledWith('Asia/Tokyo')

  // The empty option means "follow the browser" — it must persist as NULL, not as ''.
  fireEvent.change(tz, { target: { value: '' } })
  expect(h.saveTimezone).toHaveBeenLastCalledWith(null)
})

// ——— #773: the sender cannot follow a browser, so Automatic waits until both are off ———

test('Automatic cannot be chosen while Reminders are on, and the Timezone says why', () => {
  h.settings = { ...BASE, reminderLeadMinutes: 30 }
  render(<DatesSection />)
  expect(screen.getByRole('option', { name: /^Automatic/ })).toBeDisabled()
  expect(screen.getByLabelText('Timezone')).toHaveAccessibleDescription(/Notifications/)
})

test('Automatic cannot be chosen while the Daily Agenda is on', () => {
  h.settings = { ...BASE, dailyAgendaHour: 7 }
  render(<DatesSection />)
  expect(screen.getByRole('option', { name: /^Automatic/ })).toBeDisabled()
  expect(screen.getByLabelText('Timezone')).toHaveAccessibleDescription(/Notifications/)
})

test('with Reminders and the Daily Agenda off, Automatic can be chosen', () => {
  render(<DatesSection />)
  expect(screen.getByRole('option', { name: /^Automatic/ })).toBeEnabled()
  expect(screen.getByLabelText('Timezone')).not.toHaveAccessibleDescription(/Notifications/)
})

test('an Account already on Automatic can still choose a concrete Timezone', () => {
  // Only reachable from an offline save or an older snapshot, since the database refuses it.
  h.settings = { ...BASE, timezone: null, reminderLeadMinutes: 30 }
  render(<DatesSection />)
  const tz = screen.getByLabelText('Timezone')
  expect(tz).toHaveValue('')
  fireEvent.change(tz, { target: { value: 'Asia/Tokyo' } })
  expect(h.saveTimezone).toHaveBeenLastCalledWith('Asia/Tokyo')
})
