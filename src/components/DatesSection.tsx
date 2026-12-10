import { useMemo, type CSSProperties } from 'react'
import { useSettingsContext } from '../data/SettingsProvider'
import { browserTimezone, supportedTimezones, WEEKDAYS_LONG } from '../lib/dates'
import { Select } from './controls'
import { useThemeOrDefault } from '../theme/ThemeProvider'

// The three week starts that exist in practice: Sunday (US/Canada/Japan), Monday (ISO 8601),
// Saturday (much of the Middle East). The column accepts 0–6; this is only what we offer.
const WEEK_START_OPTIONS = [0, 1, 6]

/**
 * Region `<optgroup>`s from the IANA prefix. Single-segment ids (UTC, GMT, the legacy aliases)
 * would each become a one-entry group, so they collect into a trailing "Other" instead.
 *
 * Module-private on purpose: exporting a non-component from a `.tsx` file trips
 * `react-refresh/only-export-components`.
 */
function groupZones(zones: string[]): { region: string; zones: string[] }[] {
  const byRegion = new Map<string, string[]>()
  for (const z of zones) {
    const slash = z.indexOf('/')
    const region = slash === -1 ? 'Other' : z.slice(0, slash)
    const arr = byRegion.get(region) ?? []
    arr.push(z)
    byRegion.set(region, arr)
  }
  const regions = [...byRegion.keys()].filter((r) => r !== 'Other').sort()
  if (byRegion.has('Other')) regions.push('Other')
  return regions.map((region) => ({ region, zones: [...(byRegion.get(region) ?? [])].sort() }))
}

const select: CSSProperties = { maxWidth: 280 }
const labelBase: CSSProperties = { fontSize: 13 }
const field: CSSProperties = { display: 'flex', flexDirection: 'column', gap: 6 }

/** Week start + timezone. Reads the settings context directly, like DataSection and DangerZone. */
export function DatesSection() {
  const { settings, saveWeekStart, saveTimezone } = useSettingsContext()
  const groups = useMemo(() => groupZones(supportedTimezones()), [])
  const auto = browserTimezone()
  const { conf } = useThemeOrDefault()
  const label = { ...labelBase, color: conf.mutedFg }

  if (!settings) return null

  // The mirror of Notifications' note: Reminders and the Daily Agenda are sent by a server with no
  // browser timezone to follow, so the database refuses Automatic while either is on (#773).
  // Offering it would only produce a save that is refused.
  const automaticBlocked =
    settings.reminderLeadMinutes !== null || settings.dailyAgendaHour !== null

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      <div style={field}>
        <label htmlFor="settings-week-start" style={label}>
          Week starts on
        </label>
        <Select
          id="settings-week-start"
          value={String(settings.weekStart)}
          onChange={(e) => saveWeekStart(Number(e.target.value))}
          style={select}
        >
          {WEEK_START_OPTIONS.map((d) => (
            <option key={d} value={d}>
              {WEEKDAYS_LONG[d]}
            </option>
          ))}
        </Select>
      </div>

      <div style={field}>
        <label htmlFor="settings-timezone" style={label}>
          Timezone
        </label>
        <Select
          id="settings-timezone"
          value={settings.timezone ?? ''}
          onChange={(e) => saveTimezone(e.target.value === '' ? null : e.target.value)}
          aria-describedby={automaticBlocked ? 'settings-timezone-automatic' : undefined}
          style={select}
        >
          <option value="" disabled={automaticBlocked}>
            Automatic ({auto})
          </option>
          {groups.map((g) => (
            <optgroup key={g.region} label={g.region}>
              {g.zones.map((z) => (
                <option key={z} value={z}>
                  {z}
                </option>
              ))}
            </optgroup>
          ))}
        </Select>
        <div style={{ fontSize: 12, color: conf.mutedFg }}>
          Sets which day counts as “today” for the board and for overdue tasks.
        </div>
        {automaticBlocked && (
          <div id="settings-timezone-automatic" style={{ fontSize: 12, color: conf.mutedFg }}>
            Automatic isn’t available while Reminders or the Daily Agenda is on, because the sender
            has no browser timezone to follow. Turn them off in Notifications first.
          </div>
        )}
      </div>
    </div>
  )
}
