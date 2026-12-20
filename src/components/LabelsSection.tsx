import { useCallback, useEffect, useRef, useState, type CSSProperties } from 'react'
import { useBoardSession } from '../board/BoardDirectoryProvider'
import { useLabelDirectoryContext } from '../labels/LabelDirectoryProvider'
import { explainProblem, NAME_MAX_LENGTH, type LabelProblem } from '../labels/labelIntent'
import { useIsMobile } from '../lib/useMediaQuery'
import { useTheme } from '../theme/ThemeProvider'
import type { Label } from '../types/label'
import { Button, ColorInput, TextInput } from './controls'
import { Icon } from './Icon'
import { rowListStyle } from '../theme/controls'

const DEFAULT_NEW_COLOR = '#2563eb'

const textInput: CSSProperties = { flex: 1 }
const hintBase: CSSProperties = { fontSize: 12 }
const row: CSSProperties = { display: 'flex', alignItems: 'center', gap: 8 }

/**
 * Owner-only management of the selected Board's shared Label vocabulary.
 *
 * Two things are deliberately *not* decided here. Whether a change is legal is
 * `labels/labelIntent.ts`, so the same refusal reads identically whether the client caught it or
 * PostgREST did. Whether the caller may manage at all is `board/role.ts` — and `can.manageLabels`
 * only hides controls: the Owner-only policies and column grants on `labels` are the boundary,
 * and this component renders read-only for everyone else rather than pretending to enforce it.
 */
export function LabelsSection() {
  const { conf } = useTheme()
  const hint = { ...hintBase, color: conf.mutedFg }
  const isMobile = useIsMobile()
  const { can } = useBoardSession()
  const {
    labels,
    loading,
    error,
    offline,
    reload,
    createLabel,
    renameLabel,
    recolorLabel,
    reorderLabel,
    deleteLabel,
  } = useLabelDirectoryContext()

  const [draftName, setDraftName] = useState('')
  const [draftColor, setDraftColor] = useState(DEFAULT_NEW_COLOR)
  const [problem, setProblem] = useState<ScopedProblem | null>(null)
  const [pendingDelete, setPendingDelete] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  // Dirty name drafts, published by each row and keyed by Label id.
  const pendingRenames = useRef(new Map<string, string>())
  const setPendingRename = useCallback((id: string, name: string | null) => {
    if (name === null) pendingRenames.current.delete(id)
    else pendingRenames.current.set(id, name)
  }, [])

  const flush = useRef({ labels, renameLabel })
  useEffect(() => {
    flush.current = { labels, renameLabel }
  }, [labels, renameLabel])

  useEffect(
    () => () => {
      // Leaving Settings can unmount a focused name field before the browser delivers `blur`
      // — mobile Safari does not reliably send it during teardown — so the pending draft has to
      // be flushed by something on the way out (#235).
      //
      // That something is the **section**, not the row, and the difference is load-bearing. A row
      // also unmounts when its own Label is deleted, locally or by another surface, and a row
      // cannot tell the two apart: its props are frozen at its last render, so it would flush a
      // rename for a Label that no longer exists. `useLabels.renameLabel` guards on the list it
      // closed over, which still contains that Label, so the optimistic `commit` would put the
      // deleted row back on screen and `markWrites` would swallow its DELETE echo. Deciding here
      // fixes that by construction: `flush.current.labels` is the list as of the last render, and
      // a Label that went away is simply not in it.
      //
      // Safe under StrictMode's mount/unmount/mount: at mount no row has published a draft yet,
      // so the spurious cleanup iterates an empty map.
      //
      // A refusal here is unreportable and that is accepted, not overlooked (#237): this runs
      // outside `run()` because there is no `setProblem` left to render into — the section is on
      // its way out. Screening the draft with `checkName` first would change nothing observable,
      // since `renameLabel` already checks it before writing and the draft is discarded either
      // way; it would only add a second copy of the question. Refusals the user *can* act on are
      // the ones rendered per row, above.
      const { labels: listed, renameLabel: rename } = flush.current
      for (const [id, name] of pendingRenames.current) {
        if (listed.some((l) => l.id === id)) void rename(id, name)
      }
    },
    [],
  )

  /**
   * `labelId` is the Label the refusal belongs to, or `null` for the new-Label form. Every write
   * has to name one: a refusal rendered away from the control that caused it is the whole of #237.
   */
  const run = async (labelId: string | null, write: () => Promise<LabelProblem | null>) => {
    setBusy(true)
    const result = await write()
    setProblem(result ? { labelId, problem: result } : null)
    setBusy(false)
  }

  const onAdd = async () => {
    setBusy(true)
    const result = await createLabel(draftName, draftColor)
    setProblem(result ? { labelId: null, problem: result } : null)
    if (!result) {
      setDraftName('')
      setDraftColor(DEFAULT_NEW_COLOR)
    }
    setBusy(false)
  }

  if (loading) return <div style={hint}>Loading labels…</div>

  if (error) {
    return (
      <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
        <div role="alert" style={{ fontSize: 13 }}>
          Could not load labels. {error}
        </div>
        <Button size="sm" onClick={() => void reload()} style={{ alignSelf: 'flex-start' }}>
          Try again
        </Button>
      </div>
    )
  }

  const readOnly = !can.manageLabels

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
      <div style={hint}>
        Labels are shared by everyone on this board. A task has at most one, and tasks with none are
        Unlabeled.
      </div>

      {offline && (
        <div style={hint} role="status">
          Showing the last saved labels. Reconnect to make changes.
        </div>
      )}

      {labels.length === 0 ? (
        <div style={hint}>No labels yet. Every task on this board is Unlabeled.</div>
      ) : (
        <ul style={rowListStyle(8)}>
          {labels.map((label, index) => (
            <LabelRow
              key={label.id}
              label={label}
              isFirst={index === 0}
              isLast={index === labels.length - 1}
              readOnly={readOnly || offline}
              busy={busy}
              confirmingDelete={pendingDelete === label.id}
              onRename={(name) => void run(label.id, () => renameLabel(label.id, name))}
              onPendingRename={setPendingRename}
              problem={problem?.labelId === label.id ? problem.problem : null}
              onRecolor={(color) => void run(label.id, () => recolorLabel(label.id, color))}
              onMove={(delta) => void run(label.id, () => reorderLabel(label.id, delta))}
              onAskDelete={() => {
                setProblem(null)
                setPendingDelete(label.id)
              }}
              onCancelDelete={() => setPendingDelete(null)}
              onConfirmDelete={() => {
                setPendingDelete(null)
                void run(label.id, () => deleteLabel(label.id))
              }}
            />
          ))}
        </ul>
      )}

      {readOnly ? (
        <div style={hint}>Only the board owner can add, rename, reorder, or delete labels.</div>
      ) : (
        <div
          style={{
            display: 'flex',
            flexDirection: isMobile ? 'column' : 'row',
            alignItems: isMobile ? 'stretch' : 'flex-end',
            gap: 8,
            borderTop: `1px solid ${conf.cellBorder ? 'currentColor' : 'transparent'}`,
            paddingTop: 12,
          }}
        >
          <div style={{ display: 'flex', flexDirection: 'column', gap: 6, flex: 1 }}>
            <label htmlFor="settings-new-label" style={hint}>
              New label
            </label>
            <div style={row}>
              <TextInput
                id="settings-new-label"
                value={draftName}
                maxLength={NAME_MAX_LENGTH}
                placeholder="e.g. Deep work"
                disabled={busy || offline}
                onChange={(e) => setDraftName(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') void onAdd()
                }}
                style={textInput}
              />
              <ColorInput
                aria-label="Colour for the new label"
                value={draftColor}
                disabled={busy || offline}
                onChange={(e) => setDraftColor(e.target.value)}
              />
            </div>
          </div>
          <Button
            variant="primary"
            onClick={() => void onAdd()}
            disabled={busy || offline || draftName.trim() === ''}
          >
            Add label
          </Button>
        </div>
      )}

      {problem?.labelId === null && (
        <div role="alert" style={{ fontSize: 13 }}>
          {explainProblem(problem.problem)}
        </div>
      )}
    </div>
  )
}

/** A refusal plus the control it belongs to: a Label's row, or `null` for the new-Label form. */
interface ScopedProblem {
  labelId: string | null
  problem: LabelProblem
}

/**
 * Whether a draft is worth sending. Asked by the field's own commit and by what it publishes for
 * the section's flush — one wording, one place, per the #229 lesson about a second copy of a
 * question drifting from the first.
 */
const isDirty = (draft: string, name: string) => draft !== name

interface LabelRowProps {
  label: Label
  isFirst: boolean
  isLast: boolean
  readOnly: boolean
  busy: boolean
  confirmingDelete: boolean
  onRename: (name: string) => void
  /** Publish this row's dirty draft (or `null` once it is sent) for the section's flush. */
  onPendingRename: (id: string, name: string | null) => void
  /** This Label's own refusal, rendered under its controls rather than at the foot of the page. */
  problem: LabelProblem | null
  onRecolor: (color: string) => void
  onMove: (delta: number) => void
  onAskDelete: () => void
  onCancelDelete: () => void
  onConfirmDelete: () => void
}

/**
 * One Label. The name input holds a local draft and commits on blur or Enter, so a rename is one
 * write rather than one per keystroke; Escape restores the committed name.
 */
function LabelRow({
  label,
  isFirst,
  isLast,
  readOnly,
  busy,
  confirmingDelete,
  onRename,
  onPendingRename,
  problem,
  onRecolor,
  onMove,
  onAskDelete,
  onCancelDelete,
  onConfirmDelete,
}: LabelRowProps) {
  const [draft, setDraft] = useState(label.name)
  // A rename from elsewhere (catch-up, another tab) should win over an untouched draft.
  const [committed, setCommitted] = useState(label.name)
  if (committed !== label.name) {
    setCommitted(label.name)
    setDraft(label.name)
  }

  // Keep the section's flush map in step with the field. Clearing it in `commit` is what stops a
  // rename already sent by blur being sent a second time on the way out; the draft only becomes
  // pending again if the user edits it further.
  useEffect(() => {
    onPendingRename(label.id, isDirty(draft, label.name) ? draft : null)
  }, [label.id, draft, label.name, onPendingRename])

  const commit = () => {
    if (!isDirty(draft, label.name)) return
    onPendingRename(label.id, null)
    onRename(draft)
  }

  return (
    <li style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
      <div style={row}>
        <ColorInput
          aria-label={`Colour for ${label.name}`}
          value={label.dotColor}
          disabled={readOnly || busy}
          onChange={(e) => onRecolor(e.target.value)}
        />
        {readOnly ? (
          <span style={{ ...textInput, fontSize: 16, padding: '8px 0' }}>{label.name}</span>
        ) : (
          <TextInput
            aria-label={`Name for ${label.name}`}
            value={draft}
            maxLength={NAME_MAX_LENGTH}
            disabled={busy}
            onChange={(e) => setDraft(e.target.value)}
            onBlur={commit}
            onKeyDown={(e) => {
              if (e.key === 'Enter') e.currentTarget.blur()
              if (e.key === 'Escape') setDraft(label.name)
            }}
            style={textInput}
          />
        )}
        {!readOnly && (
          <>
            <Button
              size="sm"
              aria-label={`Move ${label.name} up`}
              title={`Move ${label.name} up`}
              disabled={isFirst || busy}
              onClick={() => onMove(-1)}
            >
              <Icon name="arrowUp" size={14} />
            </Button>
            <Button
              size="sm"
              aria-label={`Move ${label.name} down`}
              title={`Move ${label.name} down`}
              disabled={isLast || busy}
              onClick={() => onMove(1)}
            >
              <Icon name="arrowDown" size={14} />
            </Button>
            <Button
              size="sm"
              variant="danger"
              aria-label={`Delete ${label.name}`}
              disabled={busy}
              onClick={onAskDelete}
            >
              Delete
            </Button>
          </>
        )}
      </div>

      {problem && (
        <div role="alert" style={{ fontSize: 13 }}>
          {explainProblem(problem)}
        </div>
      )}

      {confirmingDelete && (
        <div style={{ ...row, flexWrap: 'wrap', fontSize: 13 }}>
          <span>
            Delete “{label.name}”? Tasks using it become Unlabeled — the tasks themselves are kept.
          </span>
          <Button size="sm" variant="destructive" onClick={onConfirmDelete} disabled={busy}>
            Delete label
          </Button>
          <Button size="sm" onClick={onCancelDelete} disabled={busy}>
            Cancel
          </Button>
        </div>
      )}
    </li>
  )
}
