import type { CSSProperties, Ref } from 'react'
import { useTheme } from '../theme/ThemeProvider'
import { useIsMobile } from '../lib/useMediaQuery'
import { STATUS } from '../theme/constants'
import { EMPTY_FILTER, isFilterActive, type FilterQuery } from '../data/filters'
import type { WorkflowStatus } from '../types/task'
import { isShared, useBoardMembers } from '../board/boardMembersContext'
import { chevronSelect } from '../theme/selectChevron'
import { filterBarChrome } from '../theme/chrome'
import { useLabelDirectoryContext } from '../labels/LabelDirectoryProvider'
import { Icon } from './Icon'

export interface SearchFilterBarProps {
  /** Lets the phone's controls button point at this bar with `aria-controls` (#564). */
  id?: string
  query: FilterQuery
  onChange: (q: FilterQuery) => void
  /** Lets the board focus the search field from the `/` keyboard shortcut (#269). */
  searchInputRef?: Ref<HTMLInputElement>
  /** Selection mode (#270). The toggle is omitted when no handler is given (a read-only board). */
  selecting?: boolean
  onToggleSelect?: () => void
}

export function SearchFilterBar({
  id,
  query,
  onChange,
  searchInputRef,
  selecting = false,
  onToggleSelect,
}: SearchFilterBarProps) {
  const { theme, conf } = useTheme()
  const { labels } = useLabelDirectoryContext()
  const boardMembers = useBoardMembers()
  const mine = isShared(boardMembers) ? boardMembers.me : null
  const isMobile = useIsMobile()
  const chrome = filterBarChrome(theme, conf)
  const { background: bg, color: fg } = chrome.control
  const control: CSSProperties = {
    ...chrome.control,
    padding: '8px 11px',
    borderRadius: 8,
    fontFamily: conf.ui,
    fontSize: isMobile ? 16 : 13, // <16px makes iOS Safari zoom in on focus
  }
  const active = isFilterActive(query)

  return (
    <search
      id={id}
      style={{
        display: 'flex',
        alignItems: 'center',
        gap: isMobile ? 8 : 10,
        padding: isMobile ? '10px 10px 0' : '10px 22px 0',
        flexWrap: 'wrap',
        position: 'relative',
        zIndex: 1,
      }}
    >
      <input
        ref={searchInputRef}
        aria-label="Search tasks"
        value={query.text}
        onChange={(e) => onChange({ ...query, text: e.target.value })}
        placeholder="Search tasks…"
        style={{ ...control, flex: '1 1 220px', minWidth: 160 }}
      />
      <select
        aria-label="Filter by label"
        value={query.labelId}
        onChange={(e) => onChange({ ...query, labelId: e.target.value })}
        style={{
          ...control,
          ...chevronSelect(bg, fg, { y: 8, x: 11 }),
          ...(isMobile && { flex: '1 1 40%', minWidth: 0 }),
        }}
      >
        <option value="all">All labels</option>
        <option value="unlabeled">Unlabeled</option>
        {labels.map((label) => (
          <option key={label.id} value={label.id}>
            {label.name}
          </option>
        ))}
      </select>
      <select
        aria-label="Filter by status"
        value={query.status}
        onChange={(e) => onChange({ ...query, status: e.target.value as WorkflowStatus | 'all' })}
        style={{
          ...control,
          ...chevronSelect(bg, fg, { y: 8, x: 11 }),
          ...(isMobile && { flex: '1 1 40%', minWidth: 0 }),
        }}
      >
        <option value="all">All statuses</option>
        {STATUS.map((s) => (
          <option key={s.key} value={s.key}>
            {s.label}
          </option>
        ))}
      </select>
      <button
        type="button"
        aria-label={query.pinned ? 'Show all tasks' : 'Show pinned only'}
        onClick={() => onChange({ ...query, pinned: !query.pinned })}
        style={{
          ...control,
          cursor: 'pointer',
          fontWeight: 700,
          display: 'inline-flex',
          alignItems: 'center',
          gap: 5,
          ...(query.pinned ? chrome.toggledOn : {}),
        }}
      >
        <Icon name="pin" size={14} />
        Pinned
      </button>
      {mine && (
        // "Assigned to me" (#440): only on a Board more than one person is on.
        <button
          type="button"
          aria-pressed={query.assignedTo !== null}
          onClick={() =>
            onChange({ ...query, assignedTo: query.assignedTo === null ? mine : null })
          }
          style={{
            ...control,
            cursor: 'pointer',
            fontWeight: 700,
            display: 'inline-flex',
            alignItems: 'center',
            gap: 5,
            ...(query.assignedTo !== null ? chrome.toggledOn : {}),
          }}
        >
          <Icon name="person" size={14} />
          Assigned to me
        </button>
      )}
      {onToggleSelect && (
        <button
          type="button"
          aria-pressed={selecting}
          onClick={onToggleSelect}
          style={{
            ...control,
            cursor: 'pointer',
            fontWeight: 700,
            display: 'inline-flex',
            alignItems: 'center',
            gap: 5,
            ...(selecting ? chrome.toggledOn : {}),
          }}
        >
          <Icon name="select" size={14} />
          Select
        </button>
      )}
      {active && (
        <button
          type="button"
          onClick={() => onChange(EMPTY_FILTER)}
          style={{
            ...control,
            cursor: 'pointer',
            fontWeight: 700,
            ...chrome.toggledOn,
          }}
        >
          Clear
        </button>
      )}
    </search>
  )
}
