import { renderHook, act, waitFor } from '@testing-library/react'
import { beforeEach, expect, test, vi } from 'vitest'

// Supabase query builders are lazy thenables: the HTTP request only fires when
// `.then()` / `await` runs. We model that here — `upsertThen` records whether the
// builder was actually executed, not merely constructed.
const h = vi.hoisted(() => {
  const upsertThen = vi.fn()
  // What the next upserts resolve with. PostgREST resolves rather than rejects in both failure
  // modes: a refusal the database returned carries its HTTP status (400 for a check violation),
  // while a request that never reached the server resolves with `status: 0` (#773). An entry may
  // also be a promise, to answer later, or `{ reject }`, for a request whose promise rejects.
  type Result = { data: null; error: unknown; status: number }
  const upsertResults: (Result | Promise<Result> | { reject: Error })[] = []
  const upsert = vi.fn(() => ({
    then: (onFulfilled: (r: Result) => unknown, onRejected?: (e: unknown) => unknown) => {
      upsertThen()
      const next = upsertResults.shift() ?? { data: null, error: null, status: 201 }
      const answer = 'reject' in next ? Promise.reject(next.reject) : Promise.resolve(next)
      return answer.then(onFulfilled, onRejected)
    },
  }))
  const capture: {
    handler: ((p: unknown) => void) | null
    status: ((s: string) => void) | null
    result: { data: unknown; error: unknown }
  } = {
    handler: null,
    status: null,
    result: { data: { theme: 'cork', default_view: 'calendar' }, error: null },
  }
  const maybeSingle = vi.fn(() => Promise.resolve(capture.result))
  const channel: Record<string, unknown> = {}
  channel.on = vi.fn((_e: string, _f: unknown, cb: (p: unknown) => void) => {
    capture.handler = cb
    return channel
  })
  // Hands the status callback to the test rather than swallowing it: until useSettings was moved
  // onto useSyncedTable it passed no callback at all, which is how the missing reconnect path
  // (#130) stayed invisible.
  channel.subscribe = vi.fn((cb?: (s: string) => void) => {
    capture.status = cb ?? null
    return channel
  })
  const channelFn = vi.fn(() => channel)
  return {
    upsertThen,
    upsert,
    upsertResults,
    maybeSingle,
    capture,
    channel,
    channelFn,
    channelCount: () => channelFn.mock.calls.length,
  }
})

vi.mock('../lib/supabase', () => ({
  supabase: {
    from: vi.fn(() => ({
      // `.retry()` (#699) ends the chain, so the read fires there.
      select: vi.fn(() => ({
        eq: vi.fn(() => ({ maybeSingle: () => ({ retry: () => h.maybeSingle() }) })),
      })),
      upsert: h.upsert,
    })),
    channel: h.channelFn,
    removeChannel: vi.fn(),
  },
}))

import { useSettings } from './useSettings'
import { readSettingsSnapshot, writeSettingsSnapshot } from './snapshot'

beforeEach(() => {
  h.upsertThen.mockClear()
  h.upsert.mockClear()
  h.upsertResults.length = 0
  h.capture.result = { data: { theme: 'cork', default_view: 'calendar' }, error: null }
})

test('saveTheme fires the upsert request so the theme persists across reloads', async () => {
  const { result } = renderHook(() => useSettings('user-1', true))
  await waitFor(() => expect(result.current.loading).toBe(false))

  act(() => {
    result.current.saveTheme('brutal')
  })

  // The upsert must actually be executed (its `.then` invoked) — that is what sends
  // the request. `void <builder>` constructs the lazy thenable but never fires it.
  await waitFor(() => expect(h.upsertThen).toHaveBeenCalled())
  expect(h.upsert).toHaveBeenCalledWith(
    {
      user_id: 'user-1',
      theme: 'brutal',
      week_start: 0,
      timezone: null,
      keyboard_shortcuts: true,
      reminder_lead_minutes: null,
      daily_agenda_hour: null,
    },
    { onConflict: 'user_id' },
  )
})

test('a settings change from another device is applied', async () => {
  const { result } = renderHook(() => useSettings('user-1', true))
  await waitFor(() => expect(result.current.loading).toBe(false))

  act(() => {
    h.capture.handler!({
      eventType: 'UPDATE',
      new: { user_id: 'user-1', theme: 'glass', default_view: 'week' },
      old: {},
    })
  })
  expect(result.current.settings).toEqual({
    theme: 'glass',
    weekStart: 0,
    timezone: null,
    keyboardShortcuts: true,
    reminderLeadMinutes: null,
    dailyAgendaHour: null,
  })
})

test('a remote settings event arriving right after a local save is suppressed', async () => {
  const { result } = renderHook(() => useSettings('user-1', true))
  await waitFor(() => expect(result.current.loading).toBe(false))

  act(() => {
    result.current.saveTheme('brutal')
  })
  act(() => {
    h.capture.handler!({
      eventType: 'UPDATE',
      new: { user_id: 'user-1', theme: 'glass', default_view: 'week' },
      old: {},
    })
  })
  expect(result.current.settings).toEqual({
    theme: 'brutal',
    weekStart: 0,
    timezone: null,
    keyboardShortcuts: true,
    reminderLeadMinutes: null,
    dailyAgendaHour: null,
  })
})

test('a failed load falls back to the snapshot, not to DEFAULTS', async () => {
  // This snapshot predates keyboardShortcuts (#269), exactly as one written by the previous release
  // would, so it also pins that a missing field reads as the default (on) rather than undefined.
  localStorage.setItem(
    'ma-snapshot-settings',
    JSON.stringify({
      v: 9,
      userId: 'u1',
      settings: { theme: 'glass', weekStart: 1, timezone: 'Europe/London' },
    }),
  )
  h.capture.result = { data: null, error: { message: 'FetchError: Failed to fetch' } }
  const { result } = renderHook(() => useSettings('u1', true))
  await waitFor(() => expect(result.current.loading).toBe(false))
  expect(result.current.settings).toEqual({
    theme: 'glass',
    weekStart: 1,
    timezone: 'Europe/London',
    keyboardShortcuts: true,
    reminderLeadMinutes: null,
    dailyAgendaHour: null,
  })
})

test('a failed load with no snapshot falls back to DEFAULTS', async () => {
  h.capture.result = { data: null, error: { message: 'FetchError: Failed to fetch' } }
  const { result } = renderHook(() => useSettings('u1', true))
  await waitFor(() => expect(result.current.loading).toBe(false))
  expect(result.current.settings).toEqual({
    theme: 'cork',
    weekStart: 0,
    timezone: null,
    keyboardShortcuts: true,
    reminderLeadMinutes: null,
    dailyAgendaHour: null,
  })
})

test('a genuinely empty row still means DEFAULTS, and is snapshotted', async () => {
  h.capture.result = { data: null, error: null }
  const { result } = renderHook(() => useSettings('u1', true))
  await waitFor(() => expect(result.current.loading).toBe(false))
  expect(result.current.settings).toEqual({
    theme: 'cork',
    weekStart: 0,
    timezone: null,
    keyboardShortcuts: true,
    reminderLeadMinutes: null,
    dailyAgendaHour: null,
  })
  expect(readSettingsSnapshot('u1')?.settings.theme).toBe('cork')
})

test('saving a theme updates the snapshot', async () => {
  const { result } = renderHook(() => useSettings('u1', true))
  await waitFor(() => expect(result.current.loading).toBe(false))
  act(() => result.current.saveTheme('brutal'))
  expect(readSettingsSnapshot('u1')?.settings.theme).toBe('brutal')
})

// FIX 1 bite-proof: an empty row with no error is what an unauthenticated `select` under RLS
// also looks like. `hasSession: false` models a resolved userId (e.g. from a stale `ma-last-user`)
// with no real session behind it — that must not be treated as "confirmed no settings row" and
// must not clobber whatever snapshot is already on disk.
test('an empty row with no session does not overwrite the existing snapshot', async () => {
  localStorage.setItem(
    'ma-snapshot-settings',
    JSON.stringify({
      v: 9,
      userId: 'u1',
      settings: { theme: 'brutal', weekStart: 1, timezone: 'Europe/London' },
    }),
  )
  h.capture.result = { data: null, error: null }
  const { result } = renderHook(() => useSettings('u1', false))
  await waitFor(() => expect(result.current.loading).toBe(false))
  // The hook still renders something sane locally (DEFAULTS) rather than hanging...
  expect(result.current.settings).toEqual({
    theme: 'cork',
    weekStart: 0,
    timezone: null,
    keyboardShortcuts: true,
    reminderLeadMinutes: null,
    dailyAgendaHour: null,
  })
  // ...but the on-disk snapshot, which the next offline boot reads, must be untouched.
  expect(readSettingsSnapshot('u1')?.settings).toEqual({
    theme: 'brutal',
    weekStart: 1,
    timezone: 'Europe/London',
  })
})

test('saveWeekStart and saveTimezone persist to the new columns', async () => {
  const { result } = renderHook(() => useSettings('user-1', true))
  await waitFor(() => expect(result.current.loading).toBe(false))

  act(() => {
    result.current.saveWeekStart(1)
  })
  expect(h.upsert).toHaveBeenLastCalledWith(
    expect.objectContaining({ user_id: 'user-1', week_start: 1 }),
    { onConflict: 'user_id' },
  )

  act(() => {
    result.current.saveTimezone('Europe/London')
  })
  // The second save must carry the first one forward — both come off the same `ref.current`.
  expect(h.upsert).toHaveBeenLastCalledWith(
    expect.objectContaining({ user_id: 'user-1', week_start: 1, timezone: 'Europe/London' }),
    { onConflict: 'user_id' },
  )
  expect(result.current.settings).toMatchObject({ weekStart: 1, timezone: 'Europe/London' })
})

test('a row missing the new columns loads as the defaults', async () => {
  // The deploy window: the Pages build can be live for a moment before the migration lands.
  h.capture.result = { data: { theme: 'brutal', default_view: 'week' }, error: null }
  const { result } = renderHook(() => useSettings('user-1', true))
  await waitFor(() => expect(result.current.loading).toBe(false))
  expect(result.current.settings).toEqual({
    theme: 'brutal',
    weekStart: 0,
    timezone: null,
    keyboardShortcuts: true,
    reminderLeadMinutes: null,
    dailyAgendaHour: null,
  })
})

test('a realtime change carries week start and timezone to other devices', async () => {
  const { result } = renderHook(() => useSettings('user-1', true))
  await waitFor(() => expect(result.current.loading).toBe(false))

  act(() => {
    h.capture.handler?.({
      new: {
        theme: 'cork',
        week_start: 6,
        timezone: 'Asia/Tokyo',
      },
    })
  })
  expect(result.current.settings).toMatchObject({ weekStart: 6, timezone: 'Asia/Tokyo' })
})

// ——— #130: the reconnect path useSettings never had ———

test('a settings channel error reloads and resubscribes instead of dying silently', async () => {
  // Before the shared sync module, useSettings' entire subscription tail was `.subscribe()` —
  // no status callback, no backoff, no catch-up. A channel that errored after a phone slept was
  // dead for the rest of the session while the board kept syncing, so cross-device theme and
  // week-start changes just stopped arriving with nothing on screen to say so.
  vi.useFakeTimers()
  try {
    const { result } = renderHook(() => useSettings('user-1', true))
    await vi.waitFor(() => expect(result.current.loading).toBe(false))
    const loadsBefore = h.maybeSingle.mock.calls.length

    expect(h.capture.status).not.toBeNull() // a status callback is now registered at all
    act(() => h.capture.status!('CHANNEL_ERROR'))

    expect(h.maybeSingle.mock.calls.length).toBe(loadsBefore + 1) // reloaded immediately
    act(() => void vi.advanceTimersByTime(1000))
    expect(h.channelCount()).toBeGreaterThan(1) // and resubscribed on a fresh channel
  } finally {
    vi.useRealTimers()
  }
})

test('settings catch up when the network returns', async () => {
  const { result } = renderHook(() => useSettings('user-1', true))
  await waitFor(() => expect(result.current.loading).toBe(false))
  const loadsBefore = h.maybeSingle.mock.calls.length

  act(() => void window.dispatchEvent(new Event('online')))

  await waitFor(() => expect(h.maybeSingle.mock.calls.length).toBe(loadsBefore + 1))
})

test('a signed-out visitor opens no settings channel and fires no query', () => {
  const before = h.maybeSingle.mock.calls.length
  renderHook(() => useSettings('', false))
  expect(h.maybeSingle.mock.calls.length).toBe(before)
  act(() => void window.dispatchEvent(new Event('online')))
  expect(h.maybeSingle.mock.calls.length).toBe(before)
})

test('a theme saved while offline still reaches the snapshot', async () => {
  // A load failure means the snapshot gate says "we learned nothing from the server" — but a
  // user's own save is not a load result. It is a deliberate choice, and it has to survive the
  // next boot even though the upsert behind it just failed. Nearly regressed while unifying the
  // gate: routing `persist` through canPersistSnapshot would silently drop this.
  localStorage.removeItem('ma-snapshot-settings')
  h.capture.result = { data: null, error: { message: 'FetchError: Failed to fetch' } }
  const { result } = renderHook(() => useSettings('u-offline', true))
  await waitFor(() => expect(result.current.loading).toBe(false))

  act(() => result.current.saveTheme('brutal'))

  expect(readSettingsSnapshot('u-offline')?.settings.theme).toBe('brutal')
})

// ——— #269: the keyboard_shortcuts Account Preference ———

test('a stored keyboard_shortcuts of false loads as off', async () => {
  h.capture.result = {
    data: { theme: 'cork', week_start: 0, timezone: null, keyboard_shortcuts: false },
    error: null,
  }
  const { result } = renderHook(() => useSettings('user-1', true))
  await waitFor(() => expect(result.current.loading).toBe(false))
  expect(result.current.settings?.keyboardShortcuts).toBe(false)
})

test('a row without the column loads with shortcuts on', async () => {
  // The deploy window between the migration and this client.
  h.capture.result = { data: { theme: 'cork', week_start: 0, timezone: null }, error: null }
  const { result } = renderHook(() => useSettings('user-1', true))
  await waitFor(() => expect(result.current.loading).toBe(false))
  expect(result.current.settings?.keyboardShortcuts).toBe(true)
})

test('saveKeyboardShortcuts persists the column and the snapshot', async () => {
  const { result } = renderHook(() => useSettings('u-keys', true))
  await waitFor(() => expect(result.current.loading).toBe(false))

  act(() => result.current.saveKeyboardShortcuts(false))

  await waitFor(() => expect(h.upsertThen).toHaveBeenCalled())
  expect(h.upsert).toHaveBeenCalledWith(
    expect.objectContaining({ user_id: 'u-keys', keyboard_shortcuts: false }),
    { onConflict: 'user_id' },
  )
  expect(result.current.settings?.keyboardShortcuts).toBe(false)
  expect(readSettingsSnapshot('u-keys')?.settings.keyboardShortcuts).toBe(false)
})

test('a realtime change carries keyboard_shortcuts to other devices', async () => {
  const { result } = renderHook(() => useSettings('user-1', true))
  await waitFor(() => expect(result.current.loading).toBe(false))

  act(() => {
    h.capture.handler?.({
      new: { theme: 'cork', week_start: 0, timezone: null, keyboard_shortcuts: false },
    })
  })
  expect(result.current.settings?.keyboardShortcuts).toBe(false)
})

// ——— #267: the reminder lead Account Preference ———

test('a stored reminder lead loads and a missing value remains off', async () => {
  h.capture.result = {
    data: {
      theme: 'cork',
      week_start: 0,
      timezone: 'America/New_York',
      reminder_lead_minutes: 30,
    },
    error: null,
  }
  const enabled = renderHook(() => useSettings('user-1', true))
  await waitFor(() => expect(enabled.result.current.loading).toBe(false))
  expect(enabled.result.current.settings?.reminderLeadMinutes).toBe(30)
  enabled.unmount()

  h.capture.result = { data: { theme: 'cork', week_start: 0, timezone: null }, error: null }
  const disabled = renderHook(() => useSettings('user-2', true))
  await waitFor(() => expect(disabled.result.current.loading).toBe(false))
  expect(disabled.result.current.settings?.reminderLeadMinutes).toBeNull()
})

test('saveReminderLeadMinutes persists the column and carries the timezone', async () => {
  h.capture.result = {
    data: { theme: 'cork', week_start: 0, timezone: 'America/New_York' },
    error: null,
  }
  const { result } = renderHook(() => useSettings('u-reminders', true))
  await waitFor(() => expect(result.current.loading).toBe(false))

  act(() => result.current.saveReminderLeadMinutes(15))

  expect(h.upsert).toHaveBeenLastCalledWith(
    expect.objectContaining({
      user_id: 'u-reminders',
      timezone: 'America/New_York',
      reminder_lead_minutes: 15,
    }),
    { onConflict: 'user_id' },
  )
  expect(result.current.settings?.reminderLeadMinutes).toBe(15)
})

// ——— #770: the Daily Agenda hour Account Preference ———

test('a stored Daily Agenda hour loads, and a row without the column reads as off', async () => {
  h.capture.result = {
    data: { theme: 'cork', week_start: 0, timezone: 'America/New_York', daily_agenda_hour: 6 },
    error: null,
  }
  const enabled = renderHook(() => useSettings('user-1', true))
  await waitFor(() => expect(enabled.result.current.loading).toBe(false))
  expect(enabled.result.current.settings?.dailyAgendaHour).toBe(6)
  enabled.unmount()

  h.capture.result = { data: { theme: 'cork', week_start: 0, timezone: null }, error: null }
  const disabled = renderHook(() => useSettings('user-2', true))
  await waitFor(() => expect(disabled.result.current.loading).toBe(false))
  expect(disabled.result.current.settings?.dailyAgendaHour).toBeNull()
})

test('saveDailyAgendaHour persists the column and carries the other preferences', async () => {
  h.capture.result = {
    data: {
      theme: 'cork',
      week_start: 0,
      timezone: 'America/New_York',
      reminder_lead_minutes: 15,
    },
    error: null,
  }
  const { result } = renderHook(() => useSettings('u-agenda', true))
  await waitFor(() => expect(result.current.loading).toBe(false))

  act(() => result.current.saveDailyAgendaHour(7))
  expect(h.upsert).toHaveBeenLastCalledWith(
    expect.objectContaining({
      user_id: 'u-agenda',
      timezone: 'America/New_York',
      reminder_lead_minutes: 15,
      daily_agenda_hour: 7,
    }),
    { onConflict: 'user_id' },
  )
  expect(result.current.settings?.dailyAgendaHour).toBe(7)

  act(() => result.current.saveDailyAgendaHour(null))
  expect(h.upsert).toHaveBeenLastCalledWith(expect.objectContaining({ daily_agenda_hour: null }), {
    onConflict: 'user_id',
  })
})

test('an unsubscribe on the server reaches an open tab as the Daily Agenda turning off', async () => {
  h.capture.result = {
    data: { theme: 'cork', week_start: 0, timezone: 'America/New_York', daily_agenda_hour: 7 },
    error: null,
  }
  const { result } = renderHook(() => useSettings('user-1', true))
  await waitFor(() => expect(result.current.settings?.dailyAgendaHour).toBe(7))

  act(() => {
    h.capture.handler!({
      eventType: 'UPDATE',
      new: {
        user_id: 'user-1',
        theme: 'cork',
        week_start: 0,
        timezone: 'America/New_York',
        daily_agenda_hour: null,
      },
      old: {},
    })
  })
  expect(result.current.settings?.dailyAgendaHour).toBeNull()
})

// ——— #773: a save the database refuses is rolled back, not just logged ———

const REMINDERS_ON = {
  data: {
    theme: 'cork',
    week_start: 0,
    timezone: 'America/New_York',
    keyboard_shortcuts: true,
    reminder_lead_minutes: 30,
  },
  error: null,
}
const CHECK_VIOLATION = {
  data: null,
  error: {
    code: '23514',
    message: 'reminders and the Daily Agenda require a concrete IANA timezone',
  },
  status: 400,
}

test('a save the database refuses returns the tab and its snapshot to the server settings', async () => {
  h.capture.result = REMINDERS_ON
  h.upsertResults.push(CHECK_VIOLATION)
  const { result } = renderHook(() => useSettings('user-refused', true))
  await waitFor(() => expect(result.current.settings?.timezone).toBe('America/New_York'))

  act(() => result.current.saveTimezone(null))

  await waitFor(() => expect(result.current.settings?.timezone).toBe('America/New_York'))
  expect(readSettingsSnapshot('user-refused')?.settings.timezone).toBe('America/New_York')
})

test('a save that never reached the server stays applied and in the snapshot', async () => {
  // The offline case `apply` promises: a user's own save must survive a reload while the device
  // cannot reach the server, so only a refusal the database returned is rolled back.
  h.upsertResults.push({
    data: null,
    error: { code: '', message: 'TypeError: Failed to fetch' },
    status: 0,
  })
  const { result } = renderHook(() => useSettings('user-transport', true))
  await waitFor(() => expect(result.current.loading).toBe(false))

  act(() => result.current.saveTheme('brutal'))

  await waitFor(() => expect(h.upsertThen).toHaveBeenCalled())
  await act(async () => {})
  expect(result.current.settings?.theme).toBe('brutal')
  expect(readSettingsSnapshot('user-transport')?.settings.theme).toBe('brutal')
})

test('after a refused save, the next unrelated save carries the server settings', async () => {
  h.capture.result = REMINDERS_ON
  h.upsertResults.push(CHECK_VIOLATION)
  const { result } = renderHook(() => useSettings('user-next', true))
  await waitFor(() => expect(result.current.settings?.timezone).toBe('America/New_York'))

  act(() => result.current.saveTimezone(null))
  await waitFor(() => expect(result.current.settings?.timezone).toBe('America/New_York'))

  act(() => result.current.saveTheme('brutal'))
  expect(h.upsert).toHaveBeenLastCalledWith(
    expect.objectContaining({
      theme: 'brutal',
      timezone: 'America/New_York',
      reminder_lead_minutes: 30,
    }),
    { onConflict: 'user_id' },
  )
})

test('a refused save is reported until a later save is accepted', async () => {
  h.capture.result = REMINDERS_ON
  h.upsertResults.push(CHECK_VIOLATION)
  const { result } = renderHook(() => useSettings('user-report', true))
  await waitFor(() => expect(result.current.loading).toBe(false))
  expect(result.current.saveRefused).toBe(false)

  act(() => result.current.saveTimezone(null))
  await waitFor(() => expect(result.current.saveRefused).toBe(true))

  act(() => result.current.saveTheme('brutal'))
  await waitFor(() => expect(result.current.saveRefused).toBe(false))
})

test('a save that never reached the server is not reported as refused', async () => {
  h.upsertResults.push({
    data: null,
    error: { code: '', message: 'TypeError: Failed to fetch' },
    status: 0,
  })
  const { result } = renderHook(() => useSettings('user-offline-report', true))
  await waitFor(() => expect(result.current.loading).toBe(false))

  act(() => result.current.saveTheme('brutal'))
  await waitFor(() => expect(h.upsertThen).toHaveBeenCalled())
  await act(async () => {})
  expect(result.current.saveRefused).toBe(false)
})

// ——— #773 review: overlapping saves, status boundaries, and where `confirmed` comes from ———

type UpsertResult = { data: null; error: unknown; status: number }
function deferred() {
  let settle!: (r: UpsertResult) => void
  const promise = new Promise<UpsertResult>((resolve) => (settle = resolve))
  return { promise, settle }
}
const ACCEPTED: UpsertResult = { data: null, error: null, status: 201 }

test('an older save accepted after a newer refusal leaves the tab on what the server holds', async () => {
  h.capture.result = REMINDERS_ON
  const first = deferred()
  h.upsertResults.push(first.promise, CHECK_VIOLATION)
  const { result } = renderHook(() => useSettings('user-order', true))
  await waitFor(() => expect(result.current.settings?.timezone).toBe('America/New_York'))

  act(() => result.current.saveTheme('brutal'))
  act(() => result.current.saveTimezone(null))
  // The newer save is refused while the older one is still in flight: nothing settles yet.
  await act(async () => {})
  expect(result.current.saveRefused).toBe(false)

  await act(async () => {
    first.settle(ACCEPTED)
    await first.promise
  })
  expect(result.current.settings?.theme).toBe('brutal')
  expect(result.current.settings?.timezone).toBe('America/New_York')
  expect(result.current.saveRefused).toBe(true)
  expect(readSettingsSnapshot('user-order')?.settings.theme).toBe('brutal')
})

test('a refused save overtaken by an accepted one is neither rolled back nor reported', async () => {
  h.capture.result = REMINDERS_ON
  const first = deferred()
  h.upsertResults.push(first.promise, ACCEPTED)
  const { result } = renderHook(() => useSettings('user-overtaken', true))
  await waitFor(() => expect(result.current.settings?.timezone).toBe('America/New_York'))

  // Automatic is refused while Reminders are on, but the next save turns Reminders off, and the
  // server accepts that one: it now holds Automatic with Reminders off.
  act(() => result.current.saveTimezone(null))
  act(() => result.current.saveReminderLeadMinutes(null))
  await act(async () => {})
  await act(async () => {
    first.settle(CHECK_VIOLATION)
    await first.promise
  })

  expect(result.current.settings?.timezone).toBeNull()
  expect(result.current.settings?.reminderLeadMinutes).toBeNull()
  expect(result.current.saveRefused).toBe(false)
})

test('an RLS denial (403) is a refusal and is rolled back', async () => {
  h.upsertResults.push({ data: null, error: { code: '42501', message: 'denied' }, status: 403 })
  const { result } = renderHook(() => useSettings('user-403', true))
  await waitFor(() => expect(result.current.loading).toBe(false))

  act(() => result.current.saveTheme('brutal'))

  await waitFor(() => expect(result.current.saveRefused).toBe(true))
  expect(result.current.settings?.theme).toBe('cork')
})

test.each([
  [401, 'an expired session'],
  [500, 'the edge of the server errors'],
  [503, 'a server that could not answer'],
])('a %i (%s) says nothing about the row, so the change is kept', async (status) => {
  h.upsertResults.push({ data: null, error: { code: '', message: 'unavailable' }, status })
  const { result } = renderHook(() => useSettings(`user-${status}`, true))
  await waitFor(() => expect(result.current.loading).toBe(false))

  act(() => result.current.saveTheme('brutal'))

  await waitFor(() => expect(h.upsertThen).toHaveBeenCalled())
  await act(async () => {})
  expect(result.current.settings?.theme).toBe('brutal')
  expect(result.current.saveRefused).toBe(false)
  expect(readSettingsSnapshot(`user-${status}`)?.settings.theme).toBe('brutal')
})

test('a refusal after an offline boot returns to the snapshot, not to the defaults', async () => {
  writeSettingsSnapshot('user-boot', {
    theme: 'glass',
    weekStart: 1,
    timezone: 'Asia/Tokyo',
    keyboardShortcuts: true,
    reminderLeadMinutes: 30,
    dailyAgendaHour: null,
  })
  h.capture.result = { data: null, error: { message: 'FetchError: Failed to fetch' } }
  h.upsertResults.push(CHECK_VIOLATION)
  const { result } = renderHook(() => useSettings('user-boot', true))
  await waitFor(() => expect(result.current.settings?.timezone).toBe('Asia/Tokyo'))

  act(() => result.current.saveTimezone(null))

  await waitFor(() => expect(result.current.saveRefused).toBe(true))
  expect(result.current.settings).toMatchObject({ theme: 'glass', timezone: 'Asia/Tokyo' })
})

test('a refusal keeps a change another device made', async () => {
  h.capture.result = REMINDERS_ON
  h.upsertResults.push(CHECK_VIOLATION)
  const { result } = renderHook(() => useSettings('user-remote', true))
  await waitFor(() => expect(result.current.settings?.timezone).toBe('America/New_York'))

  act(() => {
    h.capture.handler!({
      eventType: 'UPDATE',
      new: { ...REMINDERS_ON.data, user_id: 'user-remote', week_start: 6 },
      old: {},
    })
  })
  act(() => result.current.saveTimezone(null))

  await waitFor(() => expect(result.current.saveRefused).toBe(true))
  expect(result.current.settings).toMatchObject({ weekStart: 6, timezone: 'America/New_York' })
})

test('a refusal keeps an earlier save the server accepted', async () => {
  h.capture.result = REMINDERS_ON
  h.upsertResults.push(ACCEPTED, CHECK_VIOLATION)
  const { result } = renderHook(() => useSettings('user-earlier', true))
  await waitFor(() => expect(result.current.settings?.timezone).toBe('America/New_York'))

  act(() => result.current.saveWeekStart(6))
  await waitFor(() => expect(h.upsertThen).toHaveBeenCalledTimes(1))
  await act(async () => {})
  act(() => result.current.saveTimezone(null))

  await waitFor(() => expect(result.current.saveRefused).toBe(true))
  expect(result.current.settings).toMatchObject({ weekStart: 6, timezone: 'America/New_York' })
})

test('an older acceptance arriving late does not move the confirmed settings backwards', async () => {
  h.capture.result = REMINDERS_ON
  const first = deferred()
  h.upsertResults.push(first.promise, ACCEPTED, CHECK_VIOLATION)
  const { result } = renderHook(() => useSettings('user-late', true))
  await waitFor(() => expect(result.current.settings?.timezone).toBe('America/New_York'))

  act(() => result.current.saveWeekStart(6))
  act(() => result.current.saveWeekStart(3))
  await act(async () => {})
  await act(async () => {
    first.settle(ACCEPTED)
    await first.promise
  })
  act(() => result.current.saveTimezone(null))

  await waitFor(() => expect(result.current.saveRefused).toBe(true))
  expect(result.current.settings?.weekStart).toBe(3)
})

test('a save that never reached the server does not clear a refusal', async () => {
  h.capture.result = REMINDERS_ON
  h.upsertResults.push(CHECK_VIOLATION, {
    data: null,
    error: { code: '', message: 'TypeError: Failed to fetch' },
    status: 0,
  })
  const { result } = renderHook(() => useSettings('user-still-refused', true))
  await waitFor(() => expect(result.current.settings?.timezone).toBe('America/New_York'))

  act(() => result.current.saveTimezone(null))
  await waitFor(() => expect(result.current.saveRefused).toBe(true))
  act(() => result.current.saveTheme('brutal'))
  await waitFor(() => expect(h.upsertThen).toHaveBeenCalledTimes(2))
  await act(async () => {})

  expect(result.current.saveRefused).toBe(true)
})

test('a rejected save request keeps the change, like an offline one', async () => {
  h.upsertResults.push({ reject: new TypeError('Failed to fetch') })
  const { result } = renderHook(() => useSettings('user-rejected', true))
  await waitFor(() => expect(result.current.loading).toBe(false))

  act(() => result.current.saveTheme('brutal'))
  await waitFor(() => expect(h.upsertThen).toHaveBeenCalled())
  await act(async () => {})

  expect(result.current.settings?.theme).toBe('brutal')
  expect(result.current.saveRefused).toBe(false)
  expect(readSettingsSnapshot('user-rejected')?.settings.theme).toBe('brutal')
})
