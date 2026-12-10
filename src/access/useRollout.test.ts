import { renderHook } from '@testing-library/react'
import { beforeEach, expect, test, vi } from 'vitest'

const h = vi.hoisted(() => ({ isAdmin: false, enabled: new Set<string>() }))

vi.mock('./useRole', () => ({ useRole: () => ({ isAdmin: h.isAdmin }) }))
vi.mock('./useFlags', () => ({
  useFlags: () => ({ isEnabled: (key: string) => h.enabled.has(key) }),
}))

const { useRollout } = await import('./useRollout')

beforeEach(() => {
  h.isAdmin = false
  h.enabled = new Set()
})

test('the Daily Agenda is hidden from an ordinary Account while its flag is off', () => {
  // Another feature's flag being on does not leak across.
  h.enabled.add('board-sharing')
  expect(renderHook(() => useRollout('daily-agenda')).result.current).toBe(false)
})

test('the Daily Agenda is shown to an administrator while its flag is off (#770)', () => {
  h.isAdmin = true
  expect(renderHook(() => useRollout('daily-agenda')).result.current).toBe(true)
})

test('the Daily Agenda is shown to everyone once its flag is enabled', () => {
  h.enabled.add('daily-agenda')
  expect(renderHook(() => useRollout('daily-agenda')).result.current).toBe(true)
})
