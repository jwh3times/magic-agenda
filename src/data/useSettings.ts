import { useCallback, useEffect, useRef, useState } from 'react'
import { supabase } from '../lib/supabase'
import { canPersistSnapshot, readSettingsSnapshot, writeSettingsSnapshot } from './snapshot'
import { SNAPSHOT_READ_RETRY } from './snapshotFallback'
import { useOwnWrites, useSyncedTable, type ChangePayload } from './useSyncedTable'
import type { ThemeName } from '../types/task'

/**
 * Account Preferences — the ones that genuinely describe the Account rather than one Board.
 *
 * Default View is deliberately absent. It is a **Membership** Preference: it describes how this
 * Account experiences ONE Board, and lives on `board_memberships.default_view`. `user_settings`
 * carried a second copy through the Board cutover so the then-deployed client kept working, and
 * both were written on every change — which is exactly the two-sources-of-truth arrangement that
 * only stays honest while someone remembers to write both.
 */
export interface Settings {
  theme: ThemeName
  /** 0=Sunday … 6=Saturday. */
  weekStart: number
  /** IANA id; null means "follow the browser". */
  timezone: string | null
  /**
   * Whether the board's single-letter keyboard shortcuts are on (#269). WCAG 2.1.4 requires that
   * character-key shortcuts can be turned off, because they collide with screen-reader and speech
   * commands. Ctrl/Cmd+K is not a character-key shortcut, so the command palette ignores this.
   */
  keyboardShortcuts: boolean
  /** Minutes before the Account-specific Due Moment; null disables reminders. */
  reminderLeadMinutes: number | null
  /**
   * The whole hour (0–23, in the Account Timezone) the Daily Agenda email is sent at (#770); null
   * is off. Like the reminder lead, the database refuses it without a concrete Timezone.
   */
  dailyAgendaHour: number | null
}

/** How one settings save ended. 'pending' is the newest save before it has answered. */
type SaveOutcome = 'pending' | 'accepted' | 'refused' | 'unsent'

/**
 * Whether a failed upsert was the database refusing the row (#773), from the status PostgREST
 * resolved with. A refusal is a 4xx the request earned: a check violation (400), a conflict, or an
 * RLS denial (403). Everything else says nothing about the row, so the change is kept like an
 * offline save: status 0 is a request that never reached the server, 401 an expired session, and
 * a 5xx a gateway or a server that could not answer.
 */
function saveFailure(status: number): 'refused' | 'unsent' {
  return status >= 400 && status < 500 && status !== 401 ? 'refused' : 'unsent'
}

const DEFAULTS: Settings = {
  theme: 'cork',
  weekStart: 0,
  timezone: null,
  keyboardShortcuts: true,
  reminderLeadMinutes: null,
  dailyAgendaHour: null,
}

export interface UseSettings {
  settings: Settings | null
  loading: boolean
  /**
   * True once the database has refused a settings save, until a later save is accepted (#773).
   * The refused change has already been rolled back; this is what tells the user it was not
   * saved. A save that could not reach the server is not a refusal and never sets it.
   */
  saveRefused: boolean
  /** Clears `saveRefused` once the user has read it. */
  dismissSaveRefused: () => void
  saveTheme: (theme: ThemeName) => void
  saveWeekStart: (weekStart: number) => void
  saveTimezone: (timezone: string | null) => void
  saveKeyboardShortcuts: (on: boolean) => void
  saveReminderLeadMinutes: (minutes: number | null) => void
  saveDailyAgendaHour: (hour: number | null) => void
}

/**
 * Loads + persists the user's theme and default view. A signup trigger seeds the row.
 *
 * `userId` is only a resolved id for *reading* — it is fine to be the last-known id from
 * `readLastUserId()` with no live session behind it (that's what lets an offline boot look up
 * its snapshot). `hasSession` is the separate, stricter signal for *writing*: true only when
 * there is an actual authenticated session. The two diverge for a signed-out visitor whose
 * session vanished without a `SIGNED_OUT` event — `userId` stays non-empty (from the stale
 * `ma-last-user`) while `hasSession` is false. See the `data === null` branch below.
 */
export function useSettings(userId: string, hasSession: boolean): UseSettings {
  const [settings, setSettings] = useState<Settings | null>(null)
  const [loading, setLoading] = useState(true)
  const [saveRefused, setSaveRefused] = useState(false)
  const ref = useRef<Settings>(DEFAULTS)
  // The settings the server last stood behind: what a load returned (or the snapshot, when the
  // load could not reach it), a realtime change, or a save it accepted. A save the database
  // refuses returns the tab here (#773). Not "the settings before this save": two quick saves
  // that are both refused would then restore each other's values.
  const confirmed = useRef<Settings>(DEFAULTS)
  // Saves overlap, and their answers can arrive in any order. Nothing visible happens until the
  // last one in flight has answered; then the newest save alone decides whether the tab rolls
  // back, so an older answer can never undo a newer choice or leave the tab behind the server.
  const saves = useRef<{
    sent: number
    inFlight: number
    confirmedSeq: number
    newest: SaveOutcome
  }>({ sent: 0, inFlight: 0, confirmedSeq: 0, newest: 'pending' })
  const { markWrites, screenEcho } = useOwnWrites()

  // The one place settings become current: keeps the ref, React state, and the offline
  // snapshot in step, so no caller can update two of the three and forget the last.
  //
  // `persistSnapshot` is decided per call site, because the two kinds of caller answer different
  // questions. A **load** must consult `canPersistSnapshot` — what came back may be RLS answering
  // "nothing" rather than the server confirming anything. A **user's own save** always persists:
  // it is a deliberate choice, and it must survive a reload even when the upsert behind it failed
  // because the device is offline.
  const apply = useCallback(
    (next: Settings, persistSnapshot = true) => {
      ref.current = next
      setSettings(next)
      if (persistSnapshot) writeSettingsSnapshot(userId, next)
    },
    [userId],
  )

  const load = useCallback(() => {
    // Signed out. This hook runs from a provider mounted above <Routes>, so it also mounts on
    // the public landing page — without this guard every signed-out visitor would fire a
    // user_settings query for `user_id = ''`.
    if (!userId) {
      setSettings(null)
      setLoading(false)
      return
    }
    setLoading(true)
    void supabase
      .from('user_settings')
      .select('*')
      .eq('user_id', userId)
      .maybeSingle()
      .retry(SNAPSHOT_READ_RETRY)
      .then(({ data, error }) => {
        if (error) {
          // A failed request is NOT "no row yet" — postgrest resolves with { data: null, error }
          // rather than rejecting, so treating them alike would silently reset the user's theme
          // to DEFAULTS on every offline boot. Fall back to the last known settings instead, and
          // do not re-snapshot: nothing new was learned.
          // Spread over DEFAULTS rather than trusting the stored shape: a snapshot written before a
          // field existed (keyboardShortcuts, #269) lacks it, and it must read as the default rather
          // than as undefined.
          const fallback = { ...DEFAULTS, ...readSettingsSnapshot(userId)?.settings }
          confirmed.current = fallback
          apply(fallback, false)
          setLoading(false)
          return
        }
        // No error and no row: under RLS this is indistinguishable between "authenticated user
        // who genuinely has no settings row yet" and "no session at all" (an unauthenticated
        // select resolves `{ data: null, error: null }`, not an error). Only the former should
        // overwrite the settings snapshot with DEFAULTS — a signed-out visitor with a stale
        // `ma-last-user` must not clobber the real snapshot just because `userId` resolved to
        // something. That is `canPersistSnapshot`'s `hasSession` clause, inside `apply`.
        //
        // The row-present branch can legitimately see `hasSession === false` too: supabase-js
        // attaches the persisted access token independently of `AuthProvider`'s React state, and
        // `SettingsProvider` mounts above the auth-loading gate, so the first query here can fire
        // with `hasSession === false` and still come back with the user's real row — which this
        // then declines to persist. That's fine only because `hasSession` is in this effect's
        // dependency array below: when it flips to true the effect reruns and the second query
        // persists the snapshot. Do not drop it from the deps as a "redundant re-fetch".
        const loaded: Settings = data
          ? {
              theme: data.theme as ThemeName,
              // `??` rather than a plain read: during the deploy window between the migration
              // and the Pages build, a row can come back without these columns at all.
              weekStart: data.week_start ?? 0,
              timezone: data.timezone ?? null,
              keyboardShortcuts: data.keyboard_shortcuts ?? true,
              reminderLeadMinutes: data.reminder_lead_minutes ?? null,
              dailyAgendaHour: data.daily_agenda_hour ?? null,
            }
          : DEFAULTS
        confirmed.current = loaded
        apply(
          loaded,
          // `loadedFromServer: true` because reaching this branch *is* the server having answered
          // without error — unlike useTasks, there is no separate "loaded a real board" signal to
          // track. The ambiguity that matters here (a row-less answer from an unauthenticated
          // select looks identical to a genuinely empty row) is what `hasSession` disambiguates.
          canPersistSnapshot({
            userId,
            hasSession,
            offline: false,
            loading: false,
            loadedFromServer: true,
          }),
        )
        setLoading(false)
      })
  }, [userId, hasSession, apply])

  useEffect(() => {
    // `load()`'s synchronous prefix calls setLoading/setSettings. Safe for the same reason as the
    // equivalent disable in useTasks.ts: it fires once rather than in a loop, the initial values
    // are Object.is-identical to the useState defaults so React bails out of the re-render, and
    // `load` is stable across renders that don't change `userId`/`hasSession`, so calling it
    // cannot re-trigger this effect.
    // oxlint-disable-next-line react/set-state-in-effect
    load()
  }, [load])

  // Live settings changes from other devices. Echoes of our own upsert are filtered by
  // useSyncedTable (keyed on user_id, this table's primary key) before reaching this.
  const onRemoteChange = useCallback(
    (payload: ChangePayload) => {
      const row = payload.new as {
        theme?: string
        week_start?: number
        timezone?: string | null
        keyboard_shortcuts?: boolean
        reminder_lead_minutes?: number | null
        daily_agenda_hour?: number | null
      } | null
      // `theme` alone gates this now. It used to also require `default_view`, which stopped being
      // a signal of a well-formed row when Default View moved to the Membership — a payload
      // without it is normal, not partial.
      if (!row?.theme) return
      const next: Settings = {
        theme: row.theme as ThemeName,
        weekStart: row.week_start ?? 0,
        timezone: row.timezone ?? null,
        keyboardShortcuts: row.keyboard_shortcuts ?? true,
        reminderLeadMinutes: row.reminder_lead_minutes ?? null,
        dailyAgendaHour: row.daily_agenda_hour ?? null,
      }
      // Confirmed even when it matches what the tab shows: the tab may be showing a change that
      // only reached the snapshot while offline, and the server has now stood behind it.
      confirmed.current = next
      // Second line of defence behind the echo filter: an identical payload must not re-render
      // or re-snapshot. (useTasks' equivalent is `sameTask` inside the realtime reducer.)
      if (
        next.theme === ref.current.theme &&
        next.weekStart === ref.current.weekStart &&
        next.timezone === ref.current.timezone &&
        next.keyboardShortcuts === ref.current.keyboardShortcuts &&
        next.reminderLeadMinutes === ref.current.reminderLeadMinutes &&
        next.dailyAgendaHour === ref.current.dailyAgendaHour
      )
        return
      apply(next)
    },
    [apply],
  )

  const settle = useCallback(
    (seq: number, next: Settings, outcome: SaveOutcome, error: unknown) => {
      const s = saves.current
      s.inFlight -= 1
      if (outcome === 'accepted') {
        // An older acceptance arriving after a newer one must not move `confirmed` backwards.
        if (seq > s.confirmedSeq) {
          confirmed.current = next
          s.confirmedSeq = seq
        }
      } else {
        console.error('Failed to save settings', error)
      }
      if (seq === s.sent) s.newest = outcome
      if (s.inFlight > 0) return
      if (s.newest === 'refused') {
        // The database refused the newest save, so the tab goes back to what the server holds:
        // otherwise every later save carries the refused values and is refused too.
        apply(confirmed.current)
        setSaveRefused(true)
      } else if (s.newest === 'accepted') {
        setSaveRefused(false)
      }
      // 'unsent': the change stays applied and snapshotted, as `apply` promises a user's own save.
    },
    [apply],
  )

  useSyncedTable({
    userId,
    table: 'user_settings',
    // The settings row is keyed by the user, not by a synthetic id.
    primaryKey: 'user_id',
    // Account Preferences genuinely are account-scoped, so this one stays on `user_id`.
    filterColumn: 'user_id',
    filterValue: userId,
    reload: load,
    onChange: onRemoteChange,
    screenEcho,
  })

  const persist = useCallback(
    (next: Settings) => {
      markWrites([userId])
      apply(next)
      const s = saves.current
      const seq = ++s.sent
      s.inFlight += 1
      s.newest = 'pending'
      // Must call `.then()` — a Supabase builder is a lazy thenable that only sends
      // its request when awaited/then'd. `void <builder>` would never fire it.
      void supabase
        .from('user_settings')
        .upsert(
          {
            user_id: userId,
            theme: next.theme,
            week_start: next.weekStart,
            timezone: next.timezone,
            // Requires 20260913120000, which ships a release ahead of this client: sending a column
            // the database does not have answers every settings save with 400 PGRST204.
            keyboard_shortcuts: next.keyboardShortcuts,
            // The additive v1.12.8 migration shipped before this client.
            reminder_lead_minutes: next.reminderLeadMinutes,
            // 20261209120000 shipped a release ahead of this client (#770).
            daily_agenda_hour: next.dailyAgendaHour,
          },
          { onConflict: 'user_id' },
        )
        .then(
          ({ error, status }) => settle(seq, next, error ? saveFailure(status) : 'accepted', error),
          (e: unknown) => settle(seq, next, 'unsent', e),
        )
    },
    [userId, apply, markWrites, settle],
  )

  const dismissSaveRefused = useCallback(() => setSaveRefused(false), [])

  const saveTheme = useCallback((theme: ThemeName) => persist({ ...ref.current, theme }), [persist])
  const saveWeekStart = useCallback(
    (weekStart: number) => persist({ ...ref.current, weekStart }),
    [persist],
  )
  const saveTimezone = useCallback(
    (timezone: string | null) => persist({ ...ref.current, timezone }),
    [persist],
  )

  const saveKeyboardShortcuts = useCallback(
    (keyboardShortcuts: boolean) => persist({ ...ref.current, keyboardShortcuts }),
    [persist],
  )

  const saveReminderLeadMinutes = useCallback(
    (reminderLeadMinutes: number | null) => persist({ ...ref.current, reminderLeadMinutes }),
    [persist],
  )

  const saveDailyAgendaHour = useCallback(
    (dailyAgendaHour: number | null) => persist({ ...ref.current, dailyAgendaHour }),
    [persist],
  )

  return {
    settings,
    loading,
    saveRefused,
    dismissSaveRefused,
    saveTheme,
    saveWeekStart,
    saveTimezone,
    saveKeyboardShortcuts,
    saveReminderLeadMinutes,
    saveDailyAgendaHour,
  }
}
