import { renderHook, act } from '@testing-library/react'
import { afterEach, describe, it, expect, vi } from 'vitest'
import { useBoardDnd } from './useBoardDnd'
import { dropTargetId } from './resolveDrop'
import { LANE_ATTRIBUTE } from './laneScroll'
import { NO_RECUR, type Task } from '../types/task'
import type { DragEndEvent, DragOverEvent, DragStartEvent } from '@dnd-kit/core'

function inboxTask(): Task {
  return {
    id: 't1',
    title: 'T',
    description: '',
    labelId: null,
    assigneeId: null,
    color: 'yellow',
    checklist: [],
    status: 'todo',
    completedAt: null,
    reopenStatus: 'todo',
    archivedAt: null,
    day: 'inbox',
    atTime: null,
    pinned: false,
    order: 0,
    korder: 0,
    ...NO_RECUR,
  }
}

const rect = (top: number) => ({
  top,
  left: 0,
  right: 100,
  bottom: top + 20,
  width: 100,
  height: 20,
})
const startEvt = {
  active: { id: 't1', rect: { current: { initial: { width: 100 }, translated: null } } },
} as unknown as DragStartEvent
const overEvt = (overId: string) =>
  ({
    active: { id: 't1', rect: { current: { translated: rect(100) } } },
    over: { id: overId, rect: rect(0) },
  }) as unknown as DragOverEvent
const endEvt = (overId: string) =>
  ({
    active: { id: 't1', rect: { current: { translated: rect(100) } } },
    over: { id: overId, rect: rect(0) },
  }) as unknown as DragEndEvent

describe('useBoardDnd persistence', () => {
  it('persists a cross-lane move even when the drop target is the dragged item itself', () => {
    let tasks: Task[] = [inboxTask()]
    const setTasks = vi.fn((u: Task[] | ((p: Task[]) => Task[])) => {
      tasks = typeof u === 'function' ? u(tasks) : u
    })
    const persistReorder = vi.fn()

    const { result, rerender } = renderHook(
      ({ tasks }: { tasks: Task[] }) =>
        useBoardDnd('calendar', tasks, {
          previewReorder: setTasks,
          persistReorder,
          cancelReorder: vi.fn(),
        }),
      { initialProps: { tasks } },
    )

    act(() => result.current.onDragStart(startEvt))
    act(() => result.current.onDragOver(overEvt('2026-07-02'))) // moves t1 to July 2
    rerender({ tasks }) // parent re-renders with t1 now on July 2
    act(() => result.current.onDragEnd(endEvt('t1'))) // dropped on its own slot

    expect(persistReorder).toHaveBeenCalledTimes(1)
    const [next, containers] = persistReorder.mock.calls[0] as [Task[], string[], string]
    expect(next.find((t) => t.id === 't1')?.day).toBe('2026-07-02')
    expect(containers).toContain('2026-07-02')
  })
})

describe('useBoardDnd cancelling (#583)', () => {
  function renderBoardDnd() {
    const reorder = { previewReorder: vi.fn(), persistReorder: vi.fn(), cancelReorder: vi.fn() }
    const hook = renderHook(() => useBoardDnd('calendar', [inboxTask()], reorder))
    act(() => hook.result.current.onDragStart(startEvt))
    return { ...hook, reorder }
  }

  it('undoes a move the drag previewed on hover', () => {
    const { result, reorder } = renderBoardDnd()
    act(() => result.current.onDragOver(overEvt('2026-07-02')))
    expect(reorder.previewReorder).toHaveBeenCalledTimes(1)

    act(() => result.current.onDragCancel())
    expect(reorder.cancelReorder).toHaveBeenCalledTimes(1)
    expect(reorder.persistReorder).not.toHaveBeenCalled()
  })

  it('has nothing to undo when the drag moved nothing', () => {
    const { result, reorder } = renderBoardDnd()
    act(() => result.current.onDragCancel())
    expect(reorder.cancelReorder).not.toHaveBeenCalled()
  })

  it('leaves a finished drop alone', () => {
    const { result, reorder } = renderBoardDnd()
    act(() => result.current.onDragOver(overEvt('2026-07-02')))
    act(() => result.current.onDragEnd(endEvt('t1')))
    act(() => result.current.onDragCancel())
    expect(reorder.persistReorder).toHaveBeenCalledTimes(1)
    expect(reorder.cancelReorder).not.toHaveBeenCalled()
  })
})

describe('useBoardDnd over a phone grid cell or the Inbox tab', () => {
  const DAY = '2026-11-12'

  function renderBoardDnd(tasks: Task[]) {
    const previewReorder = vi.fn()
    const persistReorder = vi.fn()
    const cancelReorder = vi.fn()
    const hook = renderHook(() =>
      useBoardDnd('calendar', tasks, { previewReorder, persistReorder, cancelReorder }, true),
    )
    act(() => hook.result.current.onDragStart(startEvt))
    return { ...hook, previewReorder, persistReorder }
  }

  it('reports the lane under the finger and moves nothing while hovering', () => {
    const { result, previewReorder, persistReorder } = renderBoardDnd([inboxTask()])
    act(() => result.current.onDragOver(overEvt(dropTargetId(DAY))))
    expect(result.current.overTargetLane).toBe(DAY)
    expect(previewReorder).not.toHaveBeenCalled()
    expect(persistReorder).not.toHaveBeenCalled()
  })

  it('stops reporting a lane once the finger leaves the target', () => {
    const { result } = renderBoardDnd([inboxTask()])
    act(() => result.current.onDragOver(overEvt(dropTargetId(DAY))))
    act(() => result.current.onDragOver(overEvt('inbox')))
    expect(result.current.overTargetLane).toBeNull()
  })

  it('persists both lanes on drop, addressed by plain lane ids', () => {
    const { result, persistReorder } = renderBoardDnd([inboxTask()])
    act(() => result.current.onDragOver(overEvt(dropTargetId(DAY))))
    act(() => result.current.onDragEnd(endEvt(dropTargetId(DAY))))

    expect(persistReorder).toHaveBeenCalledTimes(1)
    const [next, containers] = persistReorder.mock.calls[0] as [Task[], string[], string]
    expect(next.find((t) => t.id === 't1')?.day).toBe(DAY)
    expect([...containers].sort()).toEqual([DAY, 'inbox'].sort())
    expect(result.current.overTargetLane).toBeNull()
  })

  it('leaves the Task where it was when cancelled over a target', () => {
    const { result, persistReorder, previewReorder } = renderBoardDnd([inboxTask()])
    act(() => result.current.onDragOver(overEvt(dropTargetId(DAY))))
    act(() => result.current.onDragCancel())
    expect(persistReorder).not.toHaveBeenCalled()
    expect(previewReorder).not.toHaveBeenCalled()
    expect(result.current.overTargetLane).toBeNull()
  })

  it('leaves the Task where it was when released over nothing', () => {
    const { result, persistReorder } = renderBoardDnd([inboxTask()])
    act(() => result.current.onDragOver(overEvt(dropTargetId(DAY))))
    act(() =>
      result.current.onDragEnd({
        active: { id: 't1', rect: { current: { translated: rect(100) } } },
        over: null,
      } as unknown as DragEndEvent),
    )
    expect(persistReorder).not.toHaveBeenCalled()
  })

  it('arms Undo with the pre-drag board before persisting a drop', () => {
    const calls: string[] = []
    const previewReorder = vi.fn(() => calls.push('preview'))
    const persistReorder = vi.fn(() => {
      calls.push('persist')
    })
    const { result } = renderHook(() =>
      useBoardDnd(
        'calendar',
        [inboxTask()],
        { previewReorder, persistReorder, cancelReorder: vi.fn() },
        true,
      ),
    )
    act(() => result.current.onDragStart(startEvt))
    act(() => result.current.onDragEnd(endEvt(dropTargetId(DAY))))
    expect(calls).toEqual(['preview', 'persist'])
  })
})

describe('useBoardDnd putting lanes back where the drag found them (#595)', () => {
  function lane(id: string): HTMLElement {
    const el = document.createElement('div')
    el.setAttribute(LANE_ATTRIBUTE, id)
    document.body.append(el)
    return el
  }

  afterEach(() => {
    document.body.replaceChildren()
  })

  /** Carries t1 out of the Inbox across July 3 into July 2, scrolling all three on the way. */
  function carryAcrossTwoDays() {
    const lanes = { inbox: lane('inbox'), crossed: lane('2026-07-03'), dropped: lane('2026-07-02') }
    let tasks: Task[] = [inboxTask()]
    const previewReorder = vi.fn((u: Task[] | ((p: Task[]) => Task[])) => {
      tasks = typeof u === 'function' ? u(tasks) : u
    })
    const reorder = { previewReorder, persistReorder: vi.fn(), cancelReorder: vi.fn() }
    const hook = renderHook(
      ({ tasks }: { tasks: Task[] }) => useBoardDnd('calendar', tasks, reorder),
      {
        initialProps: { tasks },
      },
    )

    act(() => hook.result.current.onDragStart(startEvt))
    act(() => hook.result.current.onDragOver(overEvt('2026-07-03')))
    hook.rerender({ tasks })
    act(() => hook.result.current.onDragOver(overEvt('2026-07-02')))
    hook.rerender({ tasks })
    lanes.inbox.scrollTop = 15
    lanes.crossed.scrollTop = 30
    lanes.dropped.scrollTop = 20
    return { ...hook, lanes }
  }

  it('restores every lane but the one the card was dropped into', () => {
    const { result, lanes } = carryAcrossTwoDays()

    act(() => result.current.onDragEnd(endEvt('t1')))

    expect(lanes.inbox.scrollTop).toBe(0)
    expect(lanes.crossed.scrollTop).toBe(0)
    expect(lanes.dropped.scrollTop).toBe(20)
  })

  it('restores every lane on a cancel, the one the card started in included', () => {
    const { result, lanes } = carryAcrossTwoDays()

    act(() => result.current.onDragCancel())

    expect(lanes.inbox.scrollTop).toBe(0)
    expect(lanes.crossed.scrollTop).toBe(0)
    expect(lanes.dropped.scrollTop).toBe(0)
  })

  it('keeps the Kanban column the card was dropped into, by its Workflow Status', () => {
    const lanes = { from: lane('todo'), to: lane('doing') }
    let tasks: Task[] = [inboxTask()]
    const previewReorder = vi.fn((u: Task[] | ((p: Task[]) => Task[])) => {
      tasks = typeof u === 'function' ? u(tasks) : u
    })
    const reorder = { previewReorder, persistReorder: vi.fn(), cancelReorder: vi.fn() }
    const { result, rerender } = renderHook(
      ({ tasks }: { tasks: Task[] }) => useBoardDnd('kanban', tasks, reorder),
      { initialProps: { tasks } },
    )

    act(() => result.current.onDragStart(startEvt))
    act(() => result.current.onDragOver(overEvt('doing')))
    rerender({ tasks })
    lanes.from.scrollTop = 15
    lanes.to.scrollTop = 20
    act(() => result.current.onDragEnd(endEvt('t1')))

    expect(lanes.from.scrollTop).toBe(0)
    expect(lanes.to.scrollTop).toBe(20)
  })

  it('keeps the lane a drop-only move settles in, which no hover reached first', () => {
    const lanes = { inbox: lane('inbox'), dropped: lane('2026-07-02') }
    const reorder = { previewReorder: vi.fn(), persistReorder: vi.fn(), cancelReorder: vi.fn() }
    // The phone grid: a cell only reports itself, and the move happens at the drop.
    const { result } = renderHook(() => useBoardDnd('calendar', [inboxTask()], reorder, true))

    act(() => result.current.onDragStart(startEvt))
    lanes.inbox.scrollTop = 15
    lanes.dropped.scrollTop = 20
    act(() => result.current.onDragEnd(endEvt(dropTargetId('2026-07-02'))))

    expect(lanes.inbox.scrollTop).toBe(0)
    expect(lanes.dropped.scrollTop).toBe(20)
  })

  it('puts lanes back after every drag, not only the first', () => {
    const lanes = { inbox: lane('inbox'), day: lane('2026-07-02') }
    const reorder = { previewReorder: vi.fn(), persistReorder: vi.fn(), cancelReorder: vi.fn() }
    const { result } = renderHook(() => useBoardDnd('calendar', [inboxTask()], reorder))

    act(() => result.current.onDragStart(startEvt))
    act(() => result.current.onDragCancel())

    act(() => result.current.onDragStart(startEvt))
    lanes.inbox.scrollTop = 15
    lanes.day.scrollTop = 30
    act(() => result.current.onDragCancel())

    expect(lanes.inbox.scrollTop).toBe(0)
    expect(lanes.day.scrollTop).toBe(0)
  })
})
