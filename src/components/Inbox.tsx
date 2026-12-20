import { useState, type KeyboardEvent } from 'react'
import { Icon } from './Icon'
import { useTheme } from '../theme/ThemeProvider'
import { inboxChrome } from '../theme/chrome'
import { useIsMobile } from '../lib/useMediaQuery'
import { notesForDay } from '../data/selectors'
import { DropLane } from '../dnd/DropLane'
import { SortableCard } from '../dnd/SortableCard'
import { INBOX, type Task } from '../types/task'
import { useBoardActions } from './boardActionContext'
import { BoardLegalLinks } from './BoardLegalLinks'

export interface InboxProps {
  tasks: Task[]
}

export function Inbox({ tasks }: InboxProps) {
  const actions = useBoardActions()
  const { theme, conf } = useTheme()
  const isMobile = useIsMobile()
  const [collapsed, setCollapsed] = useState(false)
  const c = inboxChrome(theme, conf)
  const notes = notesForDay(tasks, INBOX)

  // Phones: the inbox docks full-width under the week (Board stacks the two) and its header becomes
  // a collapse toggle so the week can take the whole screen when wanted. The phone Calendar has no
  // docked Inbox: it is a tab of that view's panel.
  const showBody = !isMobile || !collapsed
  const toggle = () => setCollapsed((v) => !v)
  // The chevron is decorative, so on a phone the header is a toggle that reports whether the Inbox
  // is open, and the keyboard works it as it would a button (#805).
  const toggleProps = isMobile
    ? {
        role: 'button',
        tabIndex: 0,
        'aria-expanded': !collapsed,
        onClick: toggle,
        onKeyDown: (e: KeyboardEvent<HTMLDivElement>) => {
          if (e.key !== 'Enter' && e.key !== ' ') return
          e.preventDefault()
          toggle()
        },
      }
    : {}

  return (
    <aside
      aria-label="Inbox"
      style={{
        ...c.inbox,
        ...(isMobile && { width: '100%', flex: 'none', maxHeight: collapsed ? undefined : '34vh' }),
      }}
    >
      <div
        style={{ ...c.inboxHead, ...(isMobile && { cursor: 'pointer', paddingBottom: 10 }) }}
        {...toggleProps}
      >
        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
          <Icon name="inbox" size={15} />
          Inbox
          {isMobile && (
            <span style={{ display: 'inline-flex', marginLeft: 2, opacity: 0.6 }}>
              <Icon name={collapsed ? 'chevronRight' : 'chevronDown'} size={12} />
            </span>
          )}
        </span>
        <span style={c.inboxCount}>{notes.length}</span>
      </div>
      {showBody && (
        <>
          {!isMobile && <div style={c.inboxHint}>Unscheduled · drag onto a day</div>}
          <DropLane id={INBOX} itemIds={notes.map((n) => n.id)} style={c.inboxList}>
            {notes.map((t) => (
              <SortableCard key={t.id} task={t} variant="inbox" />
            ))}
            {notes.length === 0 && (
              <div style={c.inboxEmpty}>
                Nothing here. Drag a note in to park it, or hit “+ New task”.
              </div>
            )}
          </DropLane>
          <button type="button" style={c.inboxAdd} onClick={actions?.onAddInbox}>
            + Add to inbox
          </button>
          <BoardLegalLinks />
        </>
      )}
    </aside>
  )
}
