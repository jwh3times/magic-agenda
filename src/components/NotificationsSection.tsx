import { useCallback, useEffect, useRef, useState, type CSSProperties } from 'react'
import { useAuth } from '../auth/AuthProvider'
import { useSettingsContext } from '../data/SettingsProvider'
import { goToSection, sectionId } from '../lib/settingsSections'
import { browserPushGateway, type PushDevice, type PushState } from '../notifications/pushGateway'
import { rowListStyle } from '../theme/controls'
import { useThemeOrDefault } from '../theme/ThemeProvider'
import { Button, Checkbox, Select } from './controls'

const LEADS = [0, 5, 10, 15, 30, 60, 120, 1440]
/** The hour a Daily Agenda is first set to when it is turned on (#770). */
const DEFAULT_AGENDA_HOUR = 7
const HOURS = Array.from({ length: 24 }, (_, hour) => hour)
const select: CSSProperties = { maxWidth: 320 }
const hintBase: CSSProperties = { margin: 0, fontSize: 13, lineHeight: 1.45 }
const row: CSSProperties = { display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }

function leadLabel(minutes: number): string {
  if (minutes === 0) return 'At the Due Moment'
  if (minutes === 60) return '1 hour before'
  if (minutes === 120) return '2 hours before'
  if (minutes === 1440) return '1 day before'
  return `${minutes} minutes before`
}

function hourLabel(hour: number): string {
  return `${String(hour).padStart(2, '0')}:00`
}

interface NotificationsSectionProps {
  /** Whether the Daily Agenda control is shown: the `daily-agenda` rollout (#770). */
  dailyAgenda: boolean
}

export function NotificationsSection({ dailyAgenda }: NotificationsSectionProps) {
  const { user } = useAuth()
  const { settings, saveReminderLeadMinutes, saveDailyAgendaHour } = useSettingsContext()
  const { conf } = useThemeOrDefault()
  const hint = { ...hintBase, color: conf.mutedFg }
  // Kept with the Account it was read for, like the device list below.
  const [pushRead, setPushRead] = useState<{ accountId: string | null; state: PushState } | null>(
    null,
  )
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  // null while loading, 'failed' when the read failed: neither is "no devices". Kept with the
  // Account it was read for, so another Account signing in on this tab never sees it.
  const [read, setRead] = useState<{
    accountId: string
    devices: PushDevice[] | 'failed'
  } | null>(null)
  // Only the newest read may land: one sent before a change can answer after the one sent after.
  // The same holds for this device's push state, which has a counter of its own.
  const latestRead = useRef(0)
  const latestPush = useRef(0)

  // Keyed by the Account: "subscribed" means this Account's subscription, not the browser's.
  const accountId = user?.id ?? null
  const readPush = useCallback(
    async (read: () => Promise<PushState>) => {
      const sequence = ++latestPush.current
      const state = await read()
      if (sequence === latestPush.current) setPushRead({ accountId, state })
    },
    [accountId],
  )
  useEffect(() => {
    void readPush(() =>
      browserPushGateway.state(accountId).catch((): PushState => ({
        availability: 'unsupported',
        permission: 'default',
        subscribed: false,
      })),
    )
  }, [accountId, readPush])
  const push = pushRead && pushRead.accountId === accountId ? pushRead.state : null

  const readDevices = useCallback(async () => {
    if (!accountId) return
    const sequence = ++latestRead.current
    const devices = await browserPushGateway.devices(accountId).catch(() => 'failed' as const)
    if (sequence === latestRead.current) setRead({ accountId, devices })
  }, [accountId])
  useEffect(() => {
    void readDevices()
  }, [readDevices])
  const devices = read && read.accountId === accountId ? read.devices : null

  if (!settings) return null
  const hasConcreteTimezone = settings.timezone !== null

  const changeDevice = async () => {
    if (!user) return
    setBusy(true)
    setError('')
    try {
      if (push?.subscribed) await browserPushGateway.unsubscribe(user.id)
      else await browserPushGateway.subscribe(user.id)
      await readPush(() => browserPushGateway.state(user.id))
      await readDevices()
    } catch (e) {
      const message = e instanceof Error ? e.message : 'Could not update this device.'
      setError(
        /denied/i.test(message)
          ? 'Notifications are blocked. Allow them for Magic Agenda in your browser or system settings, then try again.'
          : message,
      )
    } finally {
      setBusy(false)
    }
  }

  const removeDevice = async (device: PushDevice) => {
    if (!user) return
    setBusy(true)
    setError('')
    try {
      await browserPushGateway.removeDevice(user.id, device.id)
      await readDevices()
    } catch {
      setError(`Could not remove ${device.label}.`)
    } finally {
      setBusy(false)
    }
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
      <p style={hint}>
        Reminders are an Account preference, while each browser or installed app subscribes as a
        separate device. Only scheduled, active Tasks are eligible.
      </p>

      <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
        <label htmlFor="settings-reminder-lead" style={{ fontSize: 13, color: conf.mutedFg }}>
          Reminder timing
        </label>
        <Select
          id="settings-reminder-lead"
          value={settings.reminderLeadMinutes ?? ''}
          disabled={!hasConcreteTimezone}
          onChange={(event) =>
            saveReminderLeadMinutes(event.target.value === '' ? null : Number(event.target.value))
          }
          style={select}
        >
          <option value="">Off</option>
          {LEADS.map((minutes) => (
            <option key={minutes} value={minutes}>
              {leadLabel(minutes)}
            </option>
          ))}
        </Select>
        {!hasConcreteTimezone && (
          <p style={hint}>
            Choose a specific timezone in Dates first. The sender cannot use Automatic because it
            has no browser timezone to follow.
          </p>
        )}
      </div>

      {push?.availability === 'ios-install-required' && (
        <p style={hint}>
          On iPhone and iPad, reminders need the installed app and iOS or iPadOS 16.4 or newer. See{' '}
          <a
            href={`#${sectionId('install')}`}
            onClick={(event) => {
              event.preventDefault()
              goToSection('install')
            }}
            style={{ color: 'inherit' }}
          >
            Install the app
          </a>
          .
        </p>
      )}
      {push?.availability === 'unsupported' && (
        <p style={hint}>This browser does not support Web Push notifications.</p>
      )}
      {push?.availability === 'unconfigured' && (
        <p style={hint}>Push delivery is not configured for this deployment yet.</p>
      )}
      {push?.availability === 'supported' && (
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-start', gap: 6 }}>
          <Button
            variant={push.subscribed ? 'secondary' : 'primary'}
            disabled={busy || !user}
            onClick={() => void changeDevice()}
          >
            {busy ? 'Updating…' : push.subscribed ? 'Remove this device' : 'Enable on this device'}
          </Button>
          <p style={hint}>
            {push.subscribed
              ? 'This device is subscribed.'
              : 'Permission is requested only when you press the button.'}
          </p>
        </div>
      )}
      <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
        <span style={{ fontSize: 13, color: conf.mutedFg }}>Your devices</span>
        {devices === 'failed' && <p style={hint}>Could not load your devices.</p>}
        {Array.isArray(devices) && devices.length === 0 && (
          <p style={hint}>No devices receive reminders.</p>
        )}
        {Array.isArray(devices) && devices.length > 0 && (
          <ul aria-label="Devices with reminders" style={rowListStyle(6)}>
            {devices.map((device) => (
              <li key={device.id} style={row}>
                <span>{device.label}</span>
                <span style={hint}>
                  {[
                    device.current && 'This device',
                    `added ${new Date(device.createdAt).toLocaleDateString()}`,
                  ]
                    .filter(Boolean)
                    .join(' · ')}
                </span>
                <div style={{ flex: 1 }} />
                {!device.current && (
                  <Button
                    size="sm"
                    variant="danger"
                    disabled={busy}
                    onClick={() => void removeDevice(device)}
                    aria-label={`Remove ${device.label}`}
                  >
                    Remove
                  </Button>
                )}
              </li>
            ))}
          </ul>
        )}
        <p style={hint}>
          Remove a device you no longer use to stop its reminders. This does not sign it out.
          Signing out with the Sign out button also removes the device you are on.
        </p>
      </div>

      {dailyAgenda && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
          <h3 style={{ margin: 0, fontSize: 14 }}>Daily Agenda</h3>
          <label style={{ ...row, fontWeight: 600 }}>
            <Checkbox
              checked={settings.dailyAgendaHour !== null}
              // Only turning it on needs a concrete Timezone. Turning it off never does, so an
              // hour left set beside an Automatic Timezone can still be cleared. A refused save is
              // rolled back now (#773), but an offline save or an older snapshot can still leave one.
              disabled={!hasConcreteTimezone && settings.dailyAgendaHour === null}
              onChange={(event) =>
                saveDailyAgendaHour(event.target.checked ? DEFAULT_AGENDA_HOUR : null)
              }
            />
            Email me a Daily Agenda
          </label>
          {settings.dailyAgendaHour !== null && (
            <>
              <label
                htmlFor="settings-daily-agenda-hour"
                style={{ fontSize: 13, color: conf.mutedFg }}
              >
                Daily Agenda time
              </label>
              <Select
                id="settings-daily-agenda-hour"
                value={settings.dailyAgendaHour}
                disabled={!hasConcreteTimezone}
                onChange={(event) => saveDailyAgendaHour(Number(event.target.value))}
                style={select}
              >
                {HOURS.map((hour) => (
                  <option key={hour} value={hour}>
                    {hourLabel(hour)}
                  </option>
                ))}
              </Select>
            </>
          )}
          <p style={hint}>
            Once a day, at this hour in your timezone, an email lists your open Tasks for that day
            and any that are Overdue, counting the same Tasks Reminders do. A day with nothing to
            list sends nothing. It goes to your sign-in email address
            {user?.email ? `, ${user.email}` : ''}, and every email has a link to turn it off.
          </p>
          {!hasConcreteTimezone && (
            <p style={hint}>
              Choose a specific timezone in Dates before turning on the Daily Agenda, so it knows
              when your day starts.
            </p>
          )}
        </div>
      )}

      {error && (
        <p role="alert" style={hintBase}>
          {error}
        </p>
      )}
    </div>
  )
}
