import { useEffect, useId, useState } from 'react'
import { removesRule, type RecurScope, type SaveModifiers } from '../data/series'
import { intendDelete, intendSave } from '../data/editIntent'
import { TASK_LIMITS, taskLimitError } from '../data/taskLimits'
import { useTheme } from '../theme/ThemeProvider'
import { useIsMobile } from '../lib/useMediaQuery'
import { COLORS, PAPER, STATUS } from '../theme/constants'
import { newId } from '../lib/id'
import { isScheduled, parseDay, WEEKDAYS_LONG, WEEKDAYS_SHORT } from '../lib/dates'
import { editorChrome } from './editorChrome'
import { ScopePrompt } from './ScopePrompt'
import type { RecurFreq, TaskDraft } from '../types/task'
import { useLabelDirectoryContext } from '../labels/LabelDirectoryProvider'
import { AttachmentsSection } from './AttachmentsSection'
import { isShared, memberName, useBoardMembers } from '../board/boardMembersContext'
import { chevronSelect } from '../theme/selectChevron'
import { UNLABELED_DOT_COLOR } from '../labels/presentation'
import { Icon } from './Icon'

export interface TaskEditorProps {
  /**
   * The task to edit. **Not synced after mount** — `draft` is seeded from it once, so a caller
   * changing `initial` without remounting shows stale fields. `Board` keys the editor on
   * `task.id` for exactly this reason.
   */
  initial: TaskDraft
  isNew: boolean
  /** `scope` is definite for a recurring instance, and `undefined` only where it is meaningless. */
  onSave: (task: TaskDraft, scope?: RecurScope, modifiers?: SaveModifiers) => void
  /**
   * Receives only the task's id: the data layer resolves the row from its own state. See
   * `intendDelete` for why nothing more crosses this seam (#132).
   */
  onDelete: (id: string, scope?: RecurScope) => void
  onClose: () => void
  /** True while hydrated from an offline snapshot: every field is disabled and there is no way
   * to save or delete, since a write against a dead network would fail silently. */
  readOnly?: boolean
  /**
   * The Board this Task belongs to, needed to address its attachments.
   *
   * A prop rather than `useBoardDirectoryContext()`, deliberately: reaching for that context here
   * would make `TaskEditor` unrenderable without `BoardDirectoryProvider`, and neither
   * `Board.test.tsx` nor `TaskEditor.test.tsx` mounts one. Threading it from `BoardPage`, which
   * already holds `selectedBoardId`, keeps the editor a component you can render on its own.
   * Absent means the attachments section shows its hint instead.
   */
  boardId?: string | null
  /**
   * Whether this account may change content on this Board — `capabilitiesFor(...).editContent`.
   *
   * Distinct from `readOnly`, which means "hydrated from an offline snapshot". A Viewer is online
   * and can read fine; they simply may not write. Conflating the two offered a Viewer an "Add
   * attachment" button the database would refuse.
   */
  canEditContent?: boolean
  /** Board capability: Viewers may edit other fields only when separately allowed, never Labels. */
  canAssignLabels?: boolean
}

/** The task editor modal — ported from the prototype's buildEditor + markup. */
export function TaskEditor({
  initial,
  isNew,
  onSave,
  onDelete,
  onClose,
  readOnly,
  canAssignLabels = true,
  boardId = null,
  canEditContent = true,
}: TaskEditorProps) {
  const { theme, conf } = useTheme()
  const isMobile = useIsMobile()
  const { labels } = useLabelDirectoryContext()
  const boardMembers = useBoardMembers()
  const [draft, setDraft] = useState<TaskDraft>(initial)
  const [newItem, setNewItem] = useState('')
  const [scopePrompt, setScopePrompt] = useState<null | 'save' | 'delete'>(null)
  const [inboxForcedDueTimeClear, setInboxForcedDueTimeClear] = useState(false)
  const isRecurringInstance = !isNew && !!draft.recurParentId

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [onClose])

  const patch = (p: Partial<TaskDraft>) => setDraft((d) => ({ ...d, ...p }))
  const titleOk = draft.title.trim().length > 0
  /**
   * A Recurrence Rule with no Scheduled Day produces no Occurrence Dates at all, so saving one
   * files the Task away as a template that materializes nothing and the card leaves the board with
   * no error (#209). The warning below the Repeat field has always said so; only now does it bind.
   */
  // An Occurrence draft carries its Series' Rule solely so the controls can edit it. The
  // Occurrence itself may move to Inbox; only a standalone Task/definition needs a day for a Rule.
  const recurNeedsDay =
    draft.recurFreq !== 'none' && draft.recurParentId === null && !isScheduled(draft.day)
  const dueNeedsDay = draft.atTime !== null && !isScheduled(draft.day)
  const intervalInvalid =
    !Number.isInteger(draft.recurInterval) ||
    draft.recurInterval < 1 ||
    draft.recurInterval > TASK_LIMITS.recurInterval
  const limitError = taskLimitError(draft)
  const canSave = titleOk && !recurNeedsDay && !dueNeedsDay && !limitError

  const chrome = editorChrome(theme, conf, isMobile)
  const { dark, panelBg, fg, sub, fieldBg, border, ctlFont, inputBase, fieldLabel, btn } = chrome
  // The Schedule and Repeat headings are the visible labels of their controls (#486). Linked by id
  // rather than duplicated as aria-label, so the spoken name cannot drift from the text on screen.
  const dialogTitleId = useId()
  const scheduleLabelId = useId()
  const repeatLabelId = useId()

  // Read-only arrives when the board falls back to an offline snapshot. CLEAR the prompt rather
  // than hiding it: hiding left `scopePrompt` set, so flipping back re-opened a stale prompt.
  // A render-phase update, which is React's documented way to derive state from a prop change.
  if (readOnly && scopePrompt !== null) setScopePrompt(null)

  const addChecklistItem = () => {
    const text = newItem.trim()
    if (!text || draft.checklist.length >= TASK_LIMITS.checklistItems) return
    patch({ checklist: [...draft.checklist, { id: newId(), text, done: false }] })
    setNewItem('')
  }

  const saveModifiers = (task: TaskDraft): SaveModifiers | undefined =>
    isRecurringInstance && inboxForcedDueTimeClear && task.day === 'inbox' && task.atTime === null
      ? { occurrenceOnlyDueTimeClear: true }
      : undefined

  const emitSave = (task: TaskDraft, scope?: RecurScope) => {
    const modifiers = saveModifiers(task)
    if (modifiers) onSave(task, scope, modifiers)
    else if (scope) onSave(task, scope)
    else onSave(task)
  }

  const attemptSave = () => {
    const intent = intendSave(
      initial,
      draft,
      isNew,
      new Date().toISOString(),
      undefined,
      saveModifiers(draft),
    )
    if (intent.kind === 'blocked') return
    if (intent.kind === 'ask') setScopePrompt('save')
    // Called with one argument when there is no scope, rather than an explicit `undefined`:
    // `onSave(task)` and `onSave(task, undefined)` are the same to the callee but not to a spy.
    else emitSave(intent.task, intent.scope)
  }

  const attemptDelete = () => {
    const intent = intendDelete(initial, isNew)
    if (intent.kind === 'ask') setScopePrompt('delete')
    else onDelete(intent.id)
  }

  const chooseScope = (scope: RecurScope) => {
    if (scopePrompt === 'save') {
      const intent = intendSave(
        initial,
        draft,
        isNew,
        new Date().toISOString(),
        scope,
        saveModifiers(draft),
      )
      if (intent.kind === 'save') emitSave(intent.task, scope)
    } else onDelete(initial.id, scope)
  }

  const recurUnit =
    draft.recurFreq === 'daily' ? 'day(s)' : draft.recurFreq === 'weekly' ? 'week(s)' : 'month(s)'

  /**
   * The Scheduled Day's weekday, which a weekly Rule always repeats on whether or not the user
   * ticks it. Its chip is shown on and locked rather than merely defaulted on: the Series' first
   * Occurrence *is* this row, so a Rule that omitted its own start day would leave that Occurrence
   * Date unfilled forever. `effectiveWeekdays` enforces the same thing for imports and API writes,
   * so the lock is a truthful picture of the Rule rather than a UI-only convention.
   */
  const anchorDow = isScheduled(draft.day) ? parseDay(draft.day).getDay() : null

  // The anchor's chip is `disabled`, which is the whole guard: a disabled button fires no click,
  // and it is the only caller. An `if (dow === anchorDow) return` here as well read as belt and
  // braces but was unreachable — no test could make it fail, which is how it was found.
  const toggleWeekday = (dow: number) => {
    const on = draft.recurWeekdays.includes(dow)
    patch({
      recurWeekdays: on
        ? draft.recurWeekdays.filter((d) => d !== dow)
        : [...draft.recurWeekdays, dow].sort((a, b) => a - b),
    })
  }

  /**
   * Which way the Rule ends, held in state rather than derived on every render.
   *
   * Derived, it would flip back to Never the moment a user chose On and cleared the date field --
   * the radio would move under their cursor while they were still typing. The draft stays the
   * source of truth for what is *saved*; this only remembers which control the user is aiming at.
   * The data permits both ends at once (a file may carry them); this picks one, and every write
   * below clears the other, which is what keeps the editor offering a genuine choice.
   */
  const [endsMode, setEndsMode] = useState<'never' | 'on' | 'after'>(
    initial.recurCount !== null ? 'after' : initial.recurUntil !== null ? 'on' : 'never',
  )

  const chooseEndsMode = (mode: 'never' | 'on' | 'after') => {
    setEndsMode(mode)
    if (mode === 'never') patch({ recurUntil: null, recurCount: null })
    if (mode === 'on') patch({ recurCount: null })
    if (mode === 'after') patch({ recurUntil: null, recurCount: draft.recurCount ?? 10 })
  }

  return (
    <>
      <div
        style={{
          position: 'fixed',
          inset: 0,
          background: 'rgba(10,8,4,.55)',
          backdropFilter: 'blur(3px)',
          WebkitBackdropFilter: 'blur(3px)',
          display: 'grid',
          placeItems: isMobile ? 'end stretch' : 'center', // bottom sheet on phones
          zIndex: 9000,
          padding: isMobile ? 0 : '20px',
          animation: 'fadeIn .15s ease',
        }}
        onClick={onClose}
      >
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby={dialogTitleId}
          style={{
            width: isMobile ? '100%' : 'min(520px,100%)',
            maxHeight: '90vh',
            overflow: 'auto',
            background: panelBg,
            color: fg,
            borderRadius: isMobile ? '18px 18px 0 0' : '18px',
            padding: isMobile ? '18px 16px 26px' : '22px',
            boxShadow: '0 40px 100px rgba(0,0,0,.5)',
            border: `1px solid ${border}`,
            fontFamily: conf.ui,
            animation: 'modalIn .2s cubic-bezier(.2,.8,.2,1)',
          }}
          onClick={(e) => e.stopPropagation()}
        >
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              marginBottom: '14px',
            }}
          >
            <div
              id={dialogTitleId}
              style={{
                fontSize: '12px',
                fontWeight: 800,
                letterSpacing: '.5px',
                textTransform: 'uppercase',
                color: sub,
              }}
            >
              {isNew ? 'New task' : 'Edit task'}
            </div>
            <button
              type="button"
              aria-label="Close"
              title="Close"
              onClick={onClose}
              style={{
                width: '30px',
                height: '30px',
                border: 'none',
                borderRadius: '8px',
                cursor: 'pointer',
                background: fieldBg,
                color: fg,
                display: 'grid',
                placeItems: 'center',
                padding: 0,
              }}
            >
              <Icon name="close" size={14} />
            </button>
          </div>

          {limitError && (
            <p role="alert" style={{ color: '#e0524a' }}>
              {limitError}
            </p>
          )}
          {/* Native maxLength counts UTF-16 units; handlers enforce PostgreSQL code points. */}
          <input
            aria-label="Title"
            maxLength={TASK_LIMITS.title * 2}
            value={draft.title}
            onChange={(e) =>
              patch({ title: Array.from(e.target.value).slice(0, TASK_LIMITS.title).join('') })
            }
            placeholder="Task title…"
            autoFocus
            disabled={readOnly}
            style={{ ...inputBase, fontSize: '17px', fontWeight: 700, marginBottom: '10px' }}
          />
          <textarea
            aria-label="Description"
            maxLength={TASK_LIMITS.description * 2}
            value={draft.description}
            onChange={(e) =>
              patch({
                description: Array.from(e.target.value).slice(0, TASK_LIMITS.description).join(''),
              })
            }
            placeholder="Add a short description…"
            disabled={readOnly}
            style={{ ...inputBase, minHeight: '62px', resize: 'vertical', lineHeight: 1.45 }}
          />

          <div style={fieldLabel}>Note color</div>
          <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
            {COLORS.map((k) => {
              const P = PAPER[theme][k]
              const active = draft.color === k
              const swatch = dark ? (P.edge ?? P.bg).replace(/[\d.]+\)$/, '.9)') : P.bg
              return (
                <button
                  key={k}
                  type="button"
                  aria-label={k}
                  onClick={() => patch({ color: k })}
                  style={{
                    width: '34px',
                    height: '34px',
                    borderRadius: '9px',
                    cursor: 'pointer',
                    background: swatch,
                    border: active ? `3px solid ${conf.accent}` : `1px solid ${border}`,
                    boxShadow: active ? `0 0 0 2px ${panelBg} inset` : 'none',
                    padding: 0,
                  }}
                />
              )
            })}
          </div>

          <div style={fieldLabel}>Label</div>
          <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
            {[{ id: null, name: 'Unlabeled', dotColor: UNLABELED_DOT_COLOR }, ...labels].map(
              (label) => {
                const active = draft.labelId === label.id
                return (
                  <button
                    key={label.id ?? 'unlabeled'}
                    type="button"
                    aria-pressed={active}
                    disabled={readOnly || !canAssignLabels}
                    onClick={() => patch({ labelId: label.id })}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: '7px',
                      padding: '7px 12px',
                      borderRadius: '20px',
                      cursor: readOnly || !canAssignLabels ? 'not-allowed' : 'pointer',
                      fontFamily: conf.ui,
                      fontSize: '12.5px',
                      fontWeight: 700,
                      border: `1px solid ${active ? label.dotColor : border}`,
                      background: active ? `${label.dotColor}22` : 'transparent',
                      color: fg,
                      opacity: readOnly || !canAssignLabels ? 0.55 : 1,
                    }}
                  >
                    <span
                      style={{
                        width: '8px',
                        height: '8px',
                        borderRadius: '50%',
                        background: label.dotColor,
                        flex: 'none',
                      }}
                    />
                    {label.name}
                  </button>
                )
              },
            )}
          </div>

          {isShared(boardMembers) && (
            <>
              {/* Assignee (#440): only on a Board more than one person is on. */}
              <div style={fieldLabel}>Assignee</div>
              <select
                aria-label="Assignee"
                value={draft.assigneeId ?? ''}
                onChange={(e) => patch({ assigneeId: e.target.value || null })}
                disabled={readOnly || !canEditContent}
                style={{
                  borderRadius: '9px',
                  border: `1px solid ${border}`,
                  color: fg,
                  fontFamily: conf.ui,
                  fontSize: isMobile ? 16 : 13.5,
                  maxWidth: 280,
                  colorScheme: dark ? 'dark' : 'light',
                  ...chevronSelect(fieldBg, fg, { y: 9, x: 12 }),
                }}
              >
                <option value="">Unassigned</option>
                {boardMembers.members.map((member) => (
                  <option key={member.accountId} value={member.accountId}>
                    {memberName(member)}
                    {member.accountId === boardMembers.me ? ' (you)' : ''}
                  </option>
                ))}
              </select>
            </>
          )}

          {/* #508: a Board that went private keeps an assignment to its remaining member, hidden
              from the card (#506) and with no picker to change it. Say so, but only for a task
              that has one, and only with sharing on — exactly one member listed — so a Board that
              was never shared looks as it always did. No link: leaving for Settings from here
              would discard an unsaved draft. */}
          {boardMembers.members.length === 1 && draft.assigneeId && (
            <div style={{ fontSize: 12, color: sub, marginTop: 6 }}>
              Assigned while this board was shared. Share it again from Settings → Boards → Members
              to see or change the assignee.
            </div>
          )}

          <div style={fieldLabel}>Checklist</div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '7px' }}>
            {draft.checklist.map((it, i) => (
              <div key={it.id} style={{ display: 'flex', alignItems: 'center', gap: '9px' }}>
                <button
                  type="button"
                  aria-label={it.done ? 'Uncheck item' : 'Check item'}
                  title={it.done ? 'Uncheck item' : 'Check item'}
                  onClick={() =>
                    patch({
                      checklist: draft.checklist.map((x, j) =>
                        j === i ? { ...x, done: !x.done } : x,
                      ),
                    })
                  }
                  style={{
                    width: '22px',
                    height: '22px',
                    flex: 'none',
                    display: 'grid',
                    placeItems: 'center',
                    borderRadius: '6px',
                    cursor: 'pointer',
                    border: `1.5px solid ${border}`,
                    background: it.done ? conf.accent : 'transparent',
                    color: '#fff',
                    padding: 0,
                  }}
                >
                  {it.done && <Icon name="done" size={13} />}
                </button>
                <input
                  aria-label={`Checklist step ${i + 1}`}
                  value={it.text}
                  onChange={(e) =>
                    patch({
                      checklist: draft.checklist.map((x, j) =>
                        j === i ? { ...x, text: e.target.value } : x,
                      ),
                    })
                  }
                  disabled={readOnly}
                  style={{
                    flex: 1,
                    padding: '8px 10px',
                    borderRadius: '8px',
                    border: `1px solid ${border}`,
                    background: fieldBg,
                    color: fg,
                    fontFamily: conf.ui,
                    fontSize: ctlFont,
                    textDecoration: it.done ? 'line-through' : 'none',
                    opacity: it.done ? 0.65 : 1,
                  }}
                />
                <button
                  type="button"
                  aria-label="Remove item"
                  title="Remove item"
                  onClick={() => patch({ checklist: draft.checklist.filter((_, j) => j !== i) })}
                  style={{
                    width: '26px',
                    height: '26px',
                    flex: 'none',
                    border: 'none',
                    borderRadius: '7px',
                    cursor: 'pointer',
                    background: 'transparent',
                    color: sub,
                    display: 'grid',
                    placeItems: 'center',
                    padding: 0,
                  }}
                >
                  <Icon name="close" size={13} />
                </button>
              </div>
            ))}
            <div style={{ display: 'flex', alignItems: 'center', gap: '9px' }}>
              <span
                style={{
                  width: '22px',
                  height: '22px',
                  flex: 'none',
                  display: 'grid',
                  placeItems: 'center',
                  borderRadius: '6px',
                  border: `1px dashed ${border}`,
                  color: sub,
                }}
              >
                <Icon name="add" size={13} />
              </span>
              <input
                aria-label="New checklist step"
                value={newItem}
                onChange={(e) => setNewItem(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault()
                    addChecklistItem()
                  }
                }}
                placeholder={
                  draft.checklist.length >= TASK_LIMITS.checklistItems
                    ? 'Checklist limit reached (200 items)'
                    : 'Add a subtask and press Enter…'
                }
                disabled={readOnly || draft.checklist.length >= TASK_LIMITS.checklistItems}
                style={{
                  flex: 1,
                  padding: '8px 10px',
                  borderRadius: '8px',
                  border: `1px solid ${border}`,
                  background: fieldBg,
                  color: fg,
                  fontFamily: conf.ui,
                  fontSize: ctlFont,
                }}
              />
            </div>
          </div>

          <div style={fieldLabel}>Attachments</div>
          {/* The section renders the format/size hint and the list; this fieldLabel is the only
              heading, matching every other section in this panel. */}
          {isNew || !boardId ? (
            /*
             * A new Task has no row yet, and `task_attachments` carries a composite foreign key to
             * `tasks (board_id, id)` -- so there is nothing to attach to until the first save.
             * Saying so is better than a disabled control with no explanation.
             */
            <span style={{ font: ctlFont, color: sub }}>
              Save this task first, then you can attach files to it.
            </span>
          ) : (
            <AttachmentsSection
              boardId={boardId}
              taskId={draft.id}
              canEdit={canEditContent && readOnly !== true}
              offline={readOnly === true}
              chrome={{ fg, sub, fieldBg, border, ctlFont, btn }}
            />
          )}

          <div style={fieldLabel}>Workflow Status</div>
          <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
            {STATUS.map((st) => {
              const active = draft.status === st.key
              return (
                <button
                  key={st.key}
                  type="button"
                  onClick={() => patch({ status: st.key })}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '7px',
                    padding: '7px 13px',
                    borderRadius: '20px',
                    cursor: 'pointer',
                    fontFamily: conf.ui,
                    fontSize: '12.5px',
                    fontWeight: 700,
                    border: `1px solid ${active ? st.accent : border}`,
                    background: active ? `${st.accent}22` : 'transparent',
                    color: fg,
                  }}
                >
                  <span
                    style={{
                      width: '8px',
                      height: '8px',
                      borderRadius: '50%',
                      background: st.accent,
                      flex: 'none',
                    }}
                  />
                  {st.label}
                </button>
              )
            })}
          </div>

          <div style={fieldLabel}>Pin</div>
          <button
            type="button"
            onClick={() => patch({ pinned: !draft.pinned })}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '7px',
              padding: '7px 13px',
              borderRadius: '20px',
              cursor: 'pointer',
              fontFamily: conf.ui,
              fontSize: '12.5px',
              fontWeight: 700,
              border: `1px solid ${draft.pinned ? conf.accent : border}`,
              background: draft.pinned ? `${conf.accent}22` : 'transparent',
              color: fg,
            }}
          >
            <Icon name="pin" size={14} />
            {draft.pinned ? 'Pinned' : 'Pin this note'}
          </button>

          <div id={scheduleLabelId} style={fieldLabel}>
            Schedule
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
            <input
              type="date"
              aria-labelledby={scheduleLabelId}
              value={isScheduled(draft.day) ? draft.day : ''}
              onChange={(e) => {
                if (e.target.value) patch({ day: e.target.value })
                else {
                  if (draft.atTime !== null) setInboxForcedDueTimeClear(true)
                  patch({ day: 'inbox', atTime: null })
                }
              }}
              disabled={readOnly}
              style={{
                padding: '9px 12px',
                borderRadius: '9px',
                border: `1px solid ${border}`,
                background: fieldBg,
                color: fg,
                fontFamily: conf.ui,
                fontSize: ctlFont,
                fontWeight: 600,
                colorScheme: dark ? 'dark' : 'light',
              }}
            />
            <input
              type="time"
              aria-label="Due time"
              value={draft.atTime ?? ''}
              onChange={(e) => {
                if (!e.target.value) setInboxForcedDueTimeClear(false)
                patch({ atTime: e.target.value || null })
              }}
              disabled={readOnly || !isScheduled(draft.day)}
              style={{
                padding: '9px 12px',
                borderRadius: '9px',
                border: `1px solid ${border}`,
                background: fieldBg,
                color: fg,
                fontFamily: conf.ui,
                fontSize: ctlFont,
                fontWeight: 600,
                colorScheme: dark ? 'dark' : 'light',
              }}
            />
            {draft.atTime && (
              <button
                type="button"
                aria-label="Clear time"
                onClick={() => {
                  setInboxForcedDueTimeClear(false)
                  patch({ atTime: null })
                }}
                style={{
                  padding: '9px 12px',
                  borderRadius: '9px',
                  cursor: 'pointer',
                  fontFamily: conf.ui,
                  fontSize: '12.5px',
                  fontWeight: 700,
                  border: `1px solid ${border}`,
                  background: 'transparent',
                  color: fg,
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '5px',
                }}
              >
                <Icon name="close" size={12} />
                time
              </button>
            )}
            <button
              type="button"
              onClick={() => {
                if (draft.atTime !== null) setInboxForcedDueTimeClear(true)
                patch({ day: 'inbox', atTime: null })
              }}
              style={{
                padding: '9px 14px',
                borderRadius: '9px',
                cursor: 'pointer',
                fontFamily: conf.ui,
                fontSize: '12.5px',
                fontWeight: 700,
                border: `1px solid ${draft.day === 'inbox' ? conf.accent : border}`,
                background: draft.day === 'inbox' ? `${conf.accent}22` : 'transparent',
                color: fg,
                display: 'inline-flex',
                alignItems: 'center',
                gap: '5px',
              }}
            >
              {draft.day === 'inbox' ? (
                <>
                  <Icon name="done" size={12} />
                  Inbox
                </>
              ) : (
                <>
                  <Icon name="inbox" size={12} />
                  Send to inbox
                </>
              )}
            </button>
          </div>

          {dueNeedsDay && (
            <div style={{ color: '#e0524a', fontSize: 12.5, fontWeight: 700 }}>
              Due Time needs a Scheduled Day. Choose a day or clear the time.
            </div>
          )}

          <div id={repeatLabelId} style={fieldLabel}>
            Repeat
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
            <select
              aria-labelledby={repeatLabelId}
              value={draft.recurFreq}
              onChange={(e) => {
                const recurFreq = e.target.value as RecurFreq
                // A weekday set is legal only on a weekly Rule and a count only on a Rule at all —
                // both are CHECK constraints, so carrying either across a frequency change would
                // produce a row the database refuses on save rather than a field that is merely
                // ignored. Cleared here, where the user can see it happen.
                patch({
                  recurFreq,
                  recurWeekdays: recurFreq === 'weekly' ? draft.recurWeekdays : [],
                  ...(recurFreq === 'none' ? { recurUntil: null, recurCount: null } : {}),
                })
              }}
              disabled={readOnly}
              style={{
                borderRadius: '9px',
                border: `1px solid ${border}`,
                color: fg,
                fontFamily: conf.ui,
                fontSize: ctlFont,
                fontWeight: 600,
                colorScheme: dark ? 'dark' : 'light',
                ...chevronSelect(fieldBg, fg, { y: 9, x: 12 }),
              }}
            >
              <option value="none">Does not repeat</option>
              <option value="daily">Daily</option>
              <option value="weekly">Weekly</option>
              <option value="monthly">Monthly</option>
            </select>
            {(draft.recurFreq !== 'none' || intervalInvalid) && (
              <>
                <span style={{ fontSize: 13, color: sub }}>every</span>
                <input
                  type="number"
                  min={1}
                  max={TASK_LIMITS.recurInterval}
                  step={1}
                  aria-label="Repeat interval"
                  value={draft.recurInterval}
                  onChange={(e) =>
                    patch({
                      recurInterval: Math.min(
                        TASK_LIMITS.recurInterval,
                        Math.max(1, Math.trunc(Number(e.target.value)) || 1),
                      ),
                    })
                  }
                  disabled={readOnly}
                  style={{ ...inputBase, width: 60, padding: '8px 10px' }}
                />
                <span style={{ fontSize: 13, color: sub }}>{recurUnit}</span>
              </>
            )}
          </div>

          {draft.recurFreq === 'weekly' && (
            <div style={{ marginTop: 10 }}>
              <div
                role="group"
                aria-label="Repeat on"
                style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}
              >
                {WEEKDAYS_SHORT.map((label, dow) => {
                  const isAnchor = dow === anchorDow
                  const on = isAnchor || draft.recurWeekdays.includes(dow)
                  return (
                    <button
                      key={label}
                      type="button"
                      aria-pressed={on}
                      aria-label={
                        isAnchor
                          ? `${WEEKDAYS_LONG[dow]} — the start day, always included`
                          : WEEKDAYS_LONG[dow]
                      }
                      onClick={() => toggleWeekday(dow)}
                      disabled={readOnly || isAnchor}
                      style={{
                        minWidth: 44,
                        padding: '8px 6px',
                        borderRadius: 9,
                        border: `1px solid ${on ? conf.accent : border}`,
                        background: on ? `${conf.accent}22` : 'transparent',
                        color: on ? fg : sub,
                        fontFamily: conf.ui,
                        fontSize: 13,
                        fontWeight: 700,
                        cursor: readOnly || isAnchor ? 'default' : 'pointer',
                      }}
                    >
                      {label}
                    </button>
                  )
                })}
              </div>
              <div style={{ fontSize: 12, color: sub, marginTop: 6 }}>
                {anchorDow === null
                  ? 'Pick a start date above to choose which days it repeats on.'
                  : `Always repeats on its start day (${WEEKDAYS_LONG[anchorDow]}). Add any others.`}
              </div>
            </div>
          )}

          {draft.recurFreq !== 'none' && (
            <div style={{ marginTop: 12 }}>
              <div style={{ ...fieldLabel, marginTop: 0 }}>Ends</div>
              <div
                role="radiogroup"
                aria-label="Ends"
                style={{ display: 'flex', gap: 14, flexWrap: 'wrap', alignItems: 'center' }}
              >
                <label
                  style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 13, color: fg }}
                >
                  <input
                    type="radio"
                    name="repeat-ends"
                    checked={endsMode === 'never'}
                    onChange={() => chooseEndsMode('never')}
                    disabled={readOnly}
                  />
                  Never
                </label>
                <label
                  style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 13, color: fg }}
                >
                  <input
                    type="radio"
                    name="repeat-ends"
                    checked={endsMode === 'on'}
                    onChange={() => chooseEndsMode('on')}
                    disabled={readOnly}
                  />
                  On
                </label>
                <input
                  type="date"
                  aria-label="Repeat until"
                  value={draft.recurUntil ?? ''}
                  onChange={(e) => {
                    setEndsMode('on')
                    patch({ recurUntil: e.target.value || null, recurCount: null })
                  }}
                  disabled={readOnly || endsMode !== 'on'}
                  style={{
                    padding: '9px 12px',
                    borderRadius: '9px',
                    border: `1px solid ${border}`,
                    background: fieldBg,
                    color: fg,
                    fontFamily: conf.ui,
                    fontSize: ctlFont,
                    fontWeight: 600,
                    colorScheme: dark ? 'dark' : 'light',
                    opacity: endsMode === 'on' ? 1 : 0.5,
                  }}
                />
                <label
                  style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 13, color: fg }}
                >
                  <input
                    type="radio"
                    name="repeat-ends"
                    checked={endsMode === 'after'}
                    onChange={() => chooseEndsMode('after')}
                    disabled={readOnly}
                  />
                  After
                </label>
                <input
                  type="number"
                  min={1}
                  max={TASK_LIMITS.recurCount}
                  step={1}
                  aria-label="Number of repeats"
                  value={draft.recurCount ?? ''}
                  onChange={(e) => {
                    setEndsMode('after')
                    patch({
                      recurCount: Math.min(
                        TASK_LIMITS.recurCount,
                        Math.max(1, Math.trunc(Number(e.target.value)) || 1),
                      ),
                      recurUntil: null,
                    })
                  }}
                  disabled={readOnly || endsMode !== 'after'}
                  style={{
                    ...inputBase,
                    width: 76,
                    padding: '8px 10px',
                    opacity: endsMode === 'after' ? 1 : 0.5,
                  }}
                />
                <span style={{ fontSize: 13, color: sub }}>times</span>
              </div>
            </div>
          )}

          {draft.recurFreq !== 'none' && !isScheduled(draft.day) && (
            <div style={{ fontSize: 12, color: '#d98c3a', marginTop: 8 }}>
              Pick a start date above — repeats need a scheduled day to generate occurrences.
            </div>
          )}
          {isRecurringInstance && (
            <div style={{ fontSize: 12, color: sub, marginTop: 8 }}>
              Part of a repeating series — saving or deleting may ask about this occurrence vs. all
              future.
            </div>
          )}

          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '10px',
              marginTop: '22px',
              paddingTop: '16px',
              borderTop: `1px solid ${border}`,
            }}
          >
            {!isNew && !readOnly && (
              <button
                type="button"
                onClick={attemptDelete}
                style={btn('transparent', '#e0524a', { border: `1px solid ${border}` })}
              >
                Delete
              </button>
            )}
            <div style={{ flex: 1 }} />
            <button type="button" onClick={onClose} style={btn(fieldBg, fg)}>
              Cancel
            </button>
            {!readOnly && (
              <button
                type="button"
                onClick={attemptSave}
                disabled={!canSave}
                style={btn(conf.accent, conf.accentFg, { opacity: canSave ? 1 : 0.5 })}
              >
                {isNew ? 'Add task' : 'Save'}
              </button>
            )}
          </div>
        </div>
      </div>

      {scopePrompt && (
        <ScopePrompt
          mode={scopePrompt}
          // Only the save path can end the Series; the delete prompt's heading already says so.
          endsSeries={scopePrompt === 'save' && removesRule(initial, draft)}
          chrome={chrome}
          onChoose={chooseScope}
          onCancel={() => setScopePrompt(null)}
        />
      )}
    </>
  )
}
