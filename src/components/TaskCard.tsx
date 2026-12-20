import type { CSSProperties } from 'react'
import { isOccurrence, type Task } from '../types/task'
import { cardStyles, type CardVariant } from '../theme/cardStyles'
import { useTheme } from '../theme/ThemeProvider'
import { isOverdue } from '../data/selectors'
import { chipLabel, formatTime } from '../lib/dates'
import { useDueClock } from '../data/dueClockContext'
import { useBoardActions } from './boardActionContext'
import { useLabel } from '../labels/LabelDirectoryProvider'
import { initialsOf, isShared, memberName, useBoardMembers } from '../board/boardMembersContext'
import { labelPresentation } from '../labels/presentation'
import { Icon } from './Icon'

// Theme-neutral, like the bulk action bar: a selected card must read as selected on every paper.
const SELECTED_STYLE: CSSProperties = {
  outline: '3px solid #2f80ed',
  outlineOffset: 2,
  position: 'relative',
}
const SELECTED_BADGE: CSSProperties = {
  position: 'absolute',
  top: -8,
  left: -8,
  width: 20,
  height: 20,
  borderRadius: '50%',
  background: '#2f80ed',
  color: '#fff',
  display: 'grid',
  placeItems: 'center',
  zIndex: 2,
}

// The repeat badge takes the meta row's own text colour, so it reads in every Theme (#804).
const REPEAT_BADGE: CSSProperties = { display: 'inline-flex', alignItems: 'center', flex: 'none' }
const VISUALLY_HIDDEN: CSSProperties = {
  position: 'absolute',
  width: 1,
  height: 1,
  overflow: 'hidden',
  clip: 'rect(0 0 0 0)',
  whiteSpace: 'nowrap',
  margin: -1,
}

export interface TaskCardProps {
  task: Task
  variant: CardVariant
  dragging?: boolean
  /** Extra style merged onto the card wrapper (e.g. dnd-kit transform in Phase 4). */
  wrapStyle?: CSSProperties
  /**
   * Prefix for the ids `cardNameIds` / `cardDetailIds` (`cardA11y.ts`) name. Set by the interactive wrapper that
   * labels the card (`SortableCard`); a decorative card renders no ids.
   */
  a11yId?: string
}

/**
 * Presentational task card. The view half of the prototype's note markup; styling comes
 * entirely from cardStyles(). Reused by calendar cells, the inbox, kanban columns and
 * (Phase 4) the drag overlay.
 */
export function TaskCard({ task, variant, dragging, wrapStyle, a11yId }: TaskCardProps) {
  const id = (part: string) => (a11yId ? `${a11yId}-${part}` : undefined)
  const actions = useBoardActions()
  const onOpen = actions?.onOpen
  const onToggleCompletion = actions?.onToggleCompletion
  const onTogglePin = actions?.onTogglePin
  const { theme } = useTheme()
  const label = labelPresentation(useLabel(task.labelId))
  const boardMembers = useBoardMembers()
  // Only on a shared Board, the same test as the editor's picker and "Assigned to me" (#506). A
  // Board that goes private can keep an assignment to its remaining member; it stays stored and
  // reappears if the Board is shared again, but showing it here would leave a badge nobody can
  // clear, since the picker is gone.
  const assignee =
    task.assigneeId && isShared(boardMembers)
      ? boardMembers.members.find((member) => member.accountId === task.assigneeId)
      : undefined
  const { nowMs, timezone } = useDueClock()
  const overdue = isOverdue(task, nowMs, timezone)
  const s = cardStyles(theme, task, variant, {
    dragging,
    pop: actions?.popId === task.id,
    overdue,
    labelColor: label.dotColor,
  })

  const completed = task.status === 'completed'
  const total = task.checklist.length
  const ck = task.checklist.filter((c) => c.done).length
  const hasList = total > 0
  const isInboxLike = variant === 'inbox' || variant === 'kanban'
  const isKanban = variant === 'kanban'
  const hasDesc = isInboxLike && task.description.trim().length > 0
  const selected = actions?.selectedIds?.has(task.id) ?? false
  // Each icon-only button's accessible name, which its tooltip repeats.
  const pinName = task.pinned ? 'Unpin' : 'Pin'
  const completionName = completed ? 'Reopen' : 'Complete'

  return (
    <div
      style={{ ...s.wrap, ...(selected && SELECTED_STYLE), ...wrapStyle }}
      onClick={(e) => onOpen?.(task, { additive: e.metaKey || e.ctrlKey })}
    >
      {selected && (
        <span aria-hidden="true" style={SELECTED_BADGE}>
          <Icon name="done" size={12} />
        </span>
      )}
      {s.showPin && <div style={s.pinStyle} />}
      {s.showStamp && (
        <div id={id('stamp')} style={s.stampStyle}>
          COMPLETED
        </div>
      )}

      <div id={id('title')} style={s.titleStyle}>
        {task.title || 'Untitled'}
      </div>
      {hasDesc && (
        <div id={id('desc')} style={s.descStyle}>
          {task.description}
        </div>
      )}

      <div style={s.meta}>
        <span style={s.dot} />
        <span id={id('label')} style={s.labelStyle}>
          {label.name}
        </span>
        {task.atTime && (
          <span id={id('time')} style={s.chipStyle}>
            {formatTime(task.atTime)}
          </span>
        )}
        {isKanban && !task.atTime && (
          <span id={id('day')} style={s.chipStyle}>
            {chipLabel(task.day)}
          </span>
        )}
        {isOccurrence(task) && (
          // The badge is decorative; its hidden text reaches assistive technology as part of
          // the card's description (`cardA11y.ts`), and the tooltip names it for pointer users.
          <span id={id('repeat')} title="Repeats" style={REPEAT_BADGE}>
            <Icon name="repeat" size={13} />
            <span style={VISUALLY_HIDDEN}>Repeats</span>
          </span>
        )}
        {assignee && (
          // Initials only on a shared Board (#440, #506): see `assignee` above.
          <span
            id={id('assignee')}
            style={s.chipStyle}
            title={`Assigned to ${memberName(assignee)}`}
            aria-label={`Assigned to ${memberName(assignee)}`}
          >
            {initialsOf(memberName(assignee))}
          </span>
        )}
        {hasList && (
          <span id={id('progress')} style={s.progStyle}>
            {ck}/{total}
          </span>
        )}
        {onTogglePin && (
          <button
            type="button"
            aria-label={pinName}
            title={pinName}
            onPointerDown={(e) => e.stopPropagation()}
            onClick={(e) => {
              e.stopPropagation()
              onTogglePin(task.id)
            }}
            style={s.pinBtn}
          >
            <Icon name="pin" size={13} />
          </button>
        )}
        {/* Without a handler this is a status indicator, not a control — so it renders as a span.
            A <button> that does nothing is still focusable and still announced as a button, which
            matters wherever cards are shown decoratively (the landing preview, the drag ghost). */}
        {onToggleCompletion ? (
          <button
            type="button"
            aria-label={completionName}
            title={completionName}
            onPointerDown={(e) => e.stopPropagation()}
            onClick={(e) => {
              e.stopPropagation()
              onToggleCompletion(task.id)
            }}
            style={onTogglePin ? { ...s.check, marginLeft: '0px' } : s.check}
          >
            {completed && <Icon name="done" size={13} />}
          </button>
        ) : (
          <span
            aria-hidden="true"
            style={onTogglePin ? { ...s.check, marginLeft: '0px' } : s.check}
          >
            {completed && <Icon name="done" size={13} />}
          </span>
        )}
      </div>

      {hasList && (
        <div style={s.barTrack}>
          <div style={s.barFill} />
        </div>
      )}
    </div>
  )
}
