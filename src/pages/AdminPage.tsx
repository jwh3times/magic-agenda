import {
  Fragment,
  useCallback,
  useEffect,
  useState,
  type CSSProperties,
  type ReactNode,
} from 'react'
import { Navigate } from 'react-router'
import { ThemeProvider, useTheme } from '../theme/ThemeProvider'
import { Spinner } from '../components/Spinner'
import { Button, Checkbox, LinkButton, Select, TextInput } from '../components/controls'
import { Icon } from '../components/Icon'
import { insetPanelStyle, rowListStyle } from '../theme/controls'
import { useSettingsContext } from '../data/SettingsProvider'
import { useIsMobile } from '../lib/useMediaQuery'
import { dateYmd } from '../lib/dates'
import { DailyChart } from '../admin/DailyChart'
import { useRole } from '../access/useRole'
import { useFlags, type FeatureFlag } from '../access/useFlags'
import {
  loadAdminStats,
  loadAdminUsers,
  saveFeatureFlag,
  type AdminResult,
  type AdminStats,
  type AdminUser,
  type AdminUserPage,
  type AdminUserSortKey,
} from '../admin/adminApi'

export const ADMIN_PAGE_SIZE = 25

const FORBIDDEN_MESSAGE =
  'Administration needs an admin role and a two-factor session. Turn on two-factor authentication in Settings, then sign out and sign in again.'

/**
 * The protected /admin route (#274): aggregate statistics, the account list, and flag toggles.
 *
 * The role check below only decides what to render. The database is the boundary: the RPCs refuse
 * anyone who is not a live admin on an `aal2` session, and this page shows that refusal rather
 * than working around it. By design there is no way from here to any Account's Task content.
 */
export function AdminPage() {
  const { isAdmin, loading } = useRole()
  const { settings, loading: settingsLoading } = useSettingsContext()
  if (loading && !isAdmin) return <Spinner />
  if (!isAdmin) return <Navigate to="/" replace />
  if (settingsLoading || !settings) return <Spinner />
  return (
    <ThemeProvider initial={settings.theme}>
      <AdminShell />
    </ThemeProvider>
  )
}

function AdminShell() {
  const { theme, conf } = useTheme()
  const isMobile = useIsMobile()
  // Both aggregate RPCs refuse for the same reason, so the refusal is stated once for the page
  // (#470) rather than once per section, which read as several failures instead of one missing step.
  const [forbidden, setForbidden] = useState(false)
  const onForbidden = useCallback(() => setForbidden(true), [])
  const card: CSSProperties = {
    background: conf.cellBg,
    border: conf.cellBorder,
    borderRadius: conf.cellRadius,
    padding: isMobile ? 14 : 20,
  }
  const section = (id: string, title: string, body: ReactNode) => (
    <section aria-labelledby={`admin-${id}`} style={card}>
      <h2
        id={`admin-${id}`}
        style={{
          margin: '0 0 14px',
          // Matches Settings: cork's hand-lettered face sets smaller than the other two at one size.
          fontSize: theme === 'cork' ? (isMobile ? 21 : 25) : isMobile ? 17 : 20,
          fontFamily: conf.title,
        }}
      >
        {title}
      </h2>
      {body}
    </section>
  )

  return (
    <div
      style={{
        minHeight: '100%',
        background: conf.pageBg,
        backgroundImage: conf.pageImg,
        backgroundSize: conf.pageSize,
        fontFamily: conf.ui,
        color: conf.numFg,
        padding: isMobile ? 14 : 28,
      }}
    >
      <div
        style={{
          // The same cap as Settings (#464, #467); 820px left a wide monitor mostly empty.
          maxWidth: isMobile ? 640 : 1480,
          margin: '0 auto',
          display: 'flex',
          flexDirection: 'column',
          gap: isMobile ? 16 : 22,
        }}
      >
        <header style={{ display: 'flex', alignItems: 'center', gap: isMobile ? 12 : 18 }}>
          <LinkButton to="/settings" size="sm">
            <Icon name="arrowLeft" size={14} />
            Settings
          </LinkButton>
          <h1 style={{ fontFamily: conf.title, fontSize: isMobile ? 26 : 34, margin: 0 }}>Admin</h1>
        </header>
        <p style={{ margin: 0, fontSize: 13, color: conf.mutedFg }}>
          Counts only. This page never shows what anyone has written in their Tasks.
        </p>
        {forbidden && (
          <div
            role="alert"
            style={{
              ...insetPanelStyle(theme),
              display: 'flex',
              flexDirection: isMobile ? 'column' : 'row',
              alignItems: isMobile ? 'flex-start' : 'center',
              gap: 12,
            }}
          >
            <p style={{ margin: 0, flex: 1 }}>{FORBIDDEN_MESSAGE}</p>
            <LinkButton to="/settings" size="sm" variant="primary" style={{ flexShrink: 0 }}>
              Open Settings
            </LinkButton>
          </div>
        )}
        <main style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          {section('overview', 'Overview', <StatsSection onForbidden={onForbidden} />)}
          {section('accounts', 'Accounts', <AccountsSection onForbidden={onForbidden} />)}
          {section('flags', 'Feature flags', <FlagsSection />)}
        </main>
      </div>
    </div>
  )
}

/** Reports a `forbidden` result to the page-level notice; any other result passes through. */
function reportForbidden<T>(result: AdminResult<T>, onForbidden: () => void): AdminResult<T> {
  if (!result.ok && result.reason === 'forbidden') onForbidden()
  return result
}

/**
 * A section's own failure. A `forbidden` refusal is explained once by the page-level notice, so the
 * section only points at it; any other failure is this section's alone and says so here.
 */
function Refusal({ result }: { result: Extract<AdminResult<unknown>, { ok: false }> }) {
  const { conf } = useTheme()
  if (result.reason === 'forbidden') {
    return <p style={{ margin: 0, color: conf.mutedFg }}>Unavailable — see the notice above.</p>
  }
  return (
    <p role="alert" style={{ margin: 0 }}>
      Could not load this section: {result.message}
    </p>
  )
}

const cell: CSSProperties = { padding: '4px 8px', textAlign: 'left', whiteSpace: 'nowrap' }
const numeric: CSSProperties = { ...cell, textAlign: 'right', fontVariantNumeric: 'tabular-nums' }

function StatsSection({ onForbidden }: { onForbidden: () => void }) {
  const isMobile = useIsMobile()
  const { conf } = useTheme()
  const [result, setResult] = useState<AdminResult<AdminStats> | null>(null)
  useEffect(() => {
    let cancelled = false
    void loadAdminStats().then((next) => {
      if (!cancelled) setResult(reportForbidden(next, onForbidden))
    })
    return () => {
      cancelled = true
    }
  }, [onForbidden])

  if (!result) return <Spinner label="Loading statistics…" />
  if (!result.ok) return <Refusal result={result} />
  const stats = result.data
  const tiles: [string, number][] = [
    ['Accounts', stats.accounts],
    ['Signed in, last 30 days', stats.activeAccounts30d],
    ['With two-factor', stats.accountsWithMfa],
    ['Boards', stats.boards],
    ['Tasks', stats.tasks],
    ['Completed Tasks', stats.completedTasks],
    ['Recurring series', stats.series],
  ]
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
      <dl
        style={{
          margin: 0,
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fill, minmax(150px, 1fr))',
          gap: 12,
        }}
      >
        {tiles.map(([label, value]) => (
          <div key={label}>
            <dt style={{ fontSize: 13, color: conf.mutedFg }}>{label}</dt>
            <dd style={{ margin: 0, fontSize: 24, fontWeight: 700 }}>{value}</dd>
          </div>
        ))}
      </dl>
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: isMobile ? 'minmax(0, 1fr)' : 'repeat(2, minmax(0, 1fr))',
          gap: isMobile ? 18 : 28,
        }}
      >
        <DailyChart
          title="New accounts"
          points={stats.daily.map((d) => ({ day: d.day, count: d.newAccounts }))}
        />
        <DailyChart
          title="New Tasks"
          points={stats.daily.map((d) => ({ day: d.day, count: d.newTasks }))}
        />
      </div>
      <p style={{ margin: 0, fontSize: 12, color: conf.mutedFg }}>
        Last 30 days, by UTC day. Point at a bar for its count.
      </p>
      <details>
        <summary style={{ cursor: 'pointer' }}>Show as table</summary>
        <table style={{ borderCollapse: 'collapse', marginTop: 8, fontSize: 14 }}>
          <thead>
            <tr>
              <th style={cell}>Day</th>
              <th style={numeric}>New accounts</th>
              <th style={numeric}>New Tasks</th>
            </tr>
          </thead>
          <tbody>
            {[...stats.daily].reverse().map((d) => (
              <tr key={d.day}>
                <td style={cell}>{d.day}</td>
                <td style={numeric}>{d.newAccounts}</td>
                <td style={numeric}>{d.newTasks}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </details>
    </div>
  )
}

/** An instant's day in the admin's Account Timezone (#469); `dateYmd` survives an unknown zone. */
const localDay = (instant: string | null, timezone: string | null) =>
  instant ? dateYmd(new Date(instant), timezone) : 'Never'

/** The sort choices offered, each a key and direction the `admin_users` allow-list accepts (#471). */
const ACCOUNT_SORTS: { id: string; label: string; sortKey: AdminUserSortKey; sortDesc: boolean }[] =
  [
    { id: 'joined-desc', label: 'Newest first', sortKey: 'joined', sortDesc: true },
    { id: 'joined-asc', label: 'Oldest first', sortKey: 'joined', sortDesc: false },
    {
      id: 'last_sign_in-desc',
      label: 'Signed in most recently',
      sortKey: 'last_sign_in',
      sortDesc: true,
    },
    {
      id: 'last_sign_in-asc',
      label: 'Signed in least recently',
      sortKey: 'last_sign_in',
      sortDesc: false,
    },
    { id: 'tasks-desc', label: 'Most Tasks', sortKey: 'tasks', sortDesc: true },
    { id: 'boards-desc', label: 'Most Boards', sortKey: 'boards', sortDesc: true },
  ]

/** How long typing must pause before a search is sent: one request per word, not per keystroke. */
export const ACCOUNT_SEARCH_DELAY_MS = 300

function AccountsSection({ onForbidden }: { onForbidden: () => void }) {
  const isMobile = useIsMobile()
  const timezone = useSettingsContext().settings?.timezone ?? null
  const [page, setPage] = useState(0)
  const [searchDraft, setSearchDraft] = useState('')
  const [search, setSearch] = useState('')
  const [sortId, setSortId] = useState(ACCOUNT_SORTS[0].id)
  const sort = ACCOUNT_SORTS.find((s) => s.id === sortId) ?? ACCOUNT_SORTS[0]
  // Everything that decides the answer, so a late response for an older query is never shown.
  const queryKey = JSON.stringify([page, search, sort.sortKey, sort.sortDesc])
  const [loaded, setLoaded] = useState<{
    key: string
    result: AdminResult<AdminUserPage>
  } | null>(null)

  useEffect(() => {
    const next = searchDraft.trim()
    if (next === search) return
    const timer = setTimeout(() => {
      setSearch(next)
      setPage(0)
    }, ACCOUNT_SEARCH_DELAY_MS)
    return () => clearTimeout(timer)
  }, [searchDraft, search])

  useEffect(() => {
    // A field, not a reassigned `let`: oxlint 1.91's react/immutability rejects the latter (#654).
    const request = { cancelled: false }
    const query = { search, sortKey: sort.sortKey, sortDesc: sort.sortDesc }
    void loadAdminUsers(page, ADMIN_PAGE_SIZE, query).then((result) => {
      if (!request.cancelled)
        setLoaded({ key: queryKey, result: reportForbidden(result, onForbidden) })
    })
    return () => {
      request.cancelled = true
    }
  }, [queryKey, page, search, sort.sortKey, sort.sortDesc, onForbidden])

  // A refusal is about the caller, not the query, so there is nothing to search or sort.
  if (loaded && !loaded.result.ok && loaded.result.reason === 'forbidden') {
    return <Refusal result={loaded.result} />
  }

  const current = loaded?.key === queryKey ? loaded.result : null
  let body: ReactNode
  if (!current) {
    body = <Spinner label="Loading accounts…" />
  } else if (!current.ok) {
    body = <Refusal result={current} />
  } else if (current.data.users.length === 0) {
    // `total` rides on the rows, so an empty page cannot say how many there are.
    body =
      page > 0 ? (
        <p style={{ margin: 0 }}>
          No accounts on this page.{' '}
          <Button size="sm" onClick={() => setPage(0)}>
            First page
          </Button>
        </p>
      ) : (
        <p style={{ margin: 0 }}>
          {search ? <>No accounts match &ldquo;{search}&rdquo;.</> : 'No accounts.'}
        </p>
      )
  } else {
    const { users, total } = current.data
    const pages = Math.max(1, Math.ceil(total / ADMIN_PAGE_SIZE))
    body = (
      <>
        {isMobile ? (
          <AccountList users={users} timezone={timezone} />
        ) : (
          <AccountTable users={users} timezone={timezone} />
        )}
        <nav
          aria-label="Account pages"
          style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}
        >
          <Button size="sm" disabled={page === 0} onClick={() => setPage(page - 1)}>
            Previous
          </Button>
          <span>
            Page {page + 1} of {pages} · {total} {search ? 'matching ' : ''}
            {total === 1 ? 'account' : 'accounts'}
          </span>
          <Button size="sm" disabled={page + 1 >= pages} onClick={() => setPage(page + 1)}>
            Next
          </Button>
        </nav>
      </>
    )
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
      <div
        role="search"
        style={{
          display: 'flex',
          flexDirection: isMobile ? 'column' : 'row',
          gap: 8,
          alignItems: isMobile ? 'stretch' : 'center',
        }}
      >
        <TextInput
          type="search"
          aria-label="Search accounts by email"
          placeholder="Search by email"
          value={searchDraft}
          maxLength={320}
          onChange={(e) => setSearchDraft(e.target.value)}
          style={{ flex: isMobile ? undefined : '0 1 320px', minWidth: 0 }}
        />
        <Select
          aria-label="Sort accounts"
          value={sort.id}
          onChange={(e) => {
            setSortId(e.target.value)
            setPage(0)
          }}
          style={{ flex: isMobile ? undefined : '0 0 auto' }}
        >
          {ACCOUNT_SORTS.map((option) => (
            <option key={option.id} value={option.id}>
              {option.label}
            </option>
          ))}
        </Select>
      </div>
      {body}
    </div>
  )
}

interface AccountsProps {
  users: AdminUser[]
  timezone: string | null
}

/** Desktop: one row per account. Scrolls inside its own box if a narrow window cannot fit it. */
function AccountTable({ users, timezone }: AccountsProps) {
  return (
    <div style={{ overflowX: 'auto' }}>
      <table style={{ borderCollapse: 'collapse', fontSize: 14, width: '100%' }}>
        <thead>
          <tr>
            <th style={cell}>Email</th>
            <th style={cell}>Joined</th>
            <th style={cell}>Last sign-in</th>
            <th style={cell}>Two-factor</th>
            <th style={cell}>Role</th>
            <th style={numeric}>Boards</th>
            <th style={numeric}>Tasks</th>
          </tr>
        </thead>
        <tbody>
          {users.map((user) => (
            <tr key={user.id}>
              <td style={cell}>{user.email ?? '(no email)'}</td>
              <td style={cell}>{localDay(user.createdAt, timezone)}</td>
              <td style={cell}>{localDay(user.lastSignInAt, timezone)}</td>
              <td style={cell}>{user.hasMfa ? 'On' : 'Off'}</td>
              <td style={cell}>{user.isAdmin ? 'Admin' : 'Member'}</td>
              <td style={numeric}>{user.ownedBoards}</td>
              <td style={numeric}>{user.ownedTasks}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

/**
 * Phone: a seven-column table cannot fit, and scrolling it sideways hid most columns (#469). Each
 * account is a stacked entry instead, with the email as its heading.
 */
function AccountList({ users, timezone }: AccountsProps) {
  const { theme, conf } = useTheme()
  const term: CSSProperties = { color: conf.mutedFg }
  const value: CSSProperties = { margin: 0, fontVariantNumeric: 'tabular-nums' }
  return (
    <ul style={rowListStyle(10)}>
      {users.map((user) => {
        const fields: [string, string | number][] = [
          ['Joined', localDay(user.createdAt, timezone)],
          ['Last sign-in', localDay(user.lastSignInAt, timezone)],
          ['Two-factor', user.hasMfa ? 'On' : 'Off'],
          ['Role', user.isAdmin ? 'Admin' : 'Member'],
          ['Boards', user.ownedBoards],
          ['Tasks', user.ownedTasks],
        ]
        return (
          <li key={user.id} style={{ ...insetPanelStyle(theme), minWidth: 0 }}>
            <div style={{ fontWeight: 700, overflowWrap: 'anywhere', marginBottom: 6 }}>
              {user.email ?? '(no email)'}
            </div>
            <dl
              style={{
                margin: 0,
                display: 'grid',
                gridTemplateColumns: 'auto minmax(0, 1fr)',
                columnGap: 12,
                rowGap: 2,
                fontSize: 14,
              }}
            >
              {fields.map(([label, v]) => (
                <Fragment key={label}>
                  <dt style={term}>{label}</dt>
                  <dd style={value}>{v}</dd>
                </Fragment>
              ))}
            </dl>
          </li>
        )
      })}
    </ul>
  )
}

function FlagsSection() {
  const { flags, loading, reload } = useFlags()
  if (loading && flags.length === 0) return <Spinner label="Loading flags…" />
  if (flags.length === 0) {
    return (
      <p style={{ margin: 0 }}>
        No flags are defined. Flags are created in SQL; see the roles and feature flags runbook.
      </p>
    )
  }
  return (
    <ul style={rowListStyle(12)}>
      {flags.map((flag) => (
        <FlagRow key={flag.key} flag={flag} onSaved={() => void reload()} />
      ))}
    </ul>
  )
}

function FlagRow({ flag, onSaved }: { flag: FeatureFlag; onSaved: () => void }) {
  const isMobile = useIsMobile()
  const [description, setDescription] = useState(flag.description)
  const [pending, setPending] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const save = async (patch: Partial<Pick<FeatureFlag, 'enabled' | 'description'>>) => {
    setPending(true)
    setError(null)
    const result = await saveFeatureFlag(flag.key, patch)
    setPending(false)
    if (!result.ok) {
      // Flag writes need the admin role but not two-factor, so FORBIDDEN_MESSAGE would mislead.
      setError(result.reason === 'forbidden' ? 'Only an admin can change flags.' : result.message)
      return
    }
    onSaved()
  }

  // One row on desktop: the toggle and key, then the description and its Save. A phone stacks the
  // toggle above them. `minWidth: 0` lets the field shrink instead of pushing Save off the card.
  return (
    <li style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
      <div
        style={{
          display: 'flex',
          flexDirection: isMobile ? 'column' : 'row',
          alignItems: isMobile ? 'stretch' : 'center',
          gap: isMobile ? 6 : 14,
        }}
      >
        <label
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 8,
            fontWeight: 700,
            flex: isMobile ? undefined : '0 0 220px',
            minWidth: 0,
            overflowWrap: 'anywhere',
          }}
        >
          <Checkbox
            checked={flag.enabled}
            disabled={pending}
            onChange={(e) => void save({ enabled: e.target.checked })}
          />
          <code>{flag.key}</code>
        </label>
        <div style={{ display: 'flex', gap: 8, flex: 1, minWidth: 0 }}>
          <TextInput
            aria-label={`Description for ${flag.key}`}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            style={{ flex: 1, minWidth: 0 }}
          />
          <Button
            size="sm"
            disabled={pending || description === flag.description}
            onClick={() => void save({ description })}
            style={{ flexShrink: 0 }}
          >
            Save description
          </Button>
        </div>
      </div>
      {error && (
        <p role="alert" style={{ margin: 0 }}>
          {error}
        </p>
      )}
    </li>
  )
}
