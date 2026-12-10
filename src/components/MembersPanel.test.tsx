import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, expect, test, vi } from 'vitest'
import type { BoardMember } from '../board/boardMembers'
import { fakeBoardSummary } from '../board/fakeBoardDirectory'
import { boardFailed, type BoardOutcome } from '../board/outcome'
import { dimmedText } from '../test/dimmedText'

const h = vi.hoisted(() => ({
  members: [] as BoardMember[],
  list: vi.fn(),
  changeMemberRole: vi.fn(),
  removeMember: vi.fn(),
  leaveBoard: vi.fn(),
  setLabel: vi.fn(),
  remind: false,
  writeRemind: vi.fn((_id: string, _value: boolean) => Promise.resolve(null as string | null)),
  pending: vi.fn(() => Promise.resolve({ ok: true, value: [] })),
}))

vi.mock('../board/boardMembers', () => ({ listBoardMembers: h.list }))
vi.mock('../board/reminderOptIn', () => ({
  readRemindUnassigned: () => Promise.resolve(h.remind),
  writeRemindUnassigned: h.writeRemind,
}))
vi.mock('../invite/invitations', () => ({
  listPendingInvitations: h.pending,
  createInvitation: vi.fn(),
  revokeInvitation: vi.fn(),
}))
vi.mock('../board/memberAdmin', () => ({
  changeMemberRole: h.changeMemberRole,
  removeMember: h.removeMember,
  leaveBoard: h.leaveBoard,
  setMemberLabel: h.setLabel,
  MEMBER_LABEL_MAX: 80,
}))

import { MembersPanel } from './MembersPanel'

const ok: BoardOutcome = { ok: true, value: undefined }

const member = (over: Partial<BoardMember>): BoardMember => ({
  membershipId: 'm1',
  accountId: 'a1',
  role: 'owner',
  displayName: 'Ada',
  joinedAt: '2026-09-26T10:00:00Z',
  email: null,
  nickname: null,
  ...over,
})

beforeEach(() => {
  vi.clearAllMocks()
  h.members = [
    member({ email: 'ada@example.test' }),
    member({
      membershipId: 'm2',
      accountId: 'a2',
      role: 'editor',
      displayName: 'Bo',
      email: 'bo@example.test',
    }),
    member({ membershipId: 'm3', accountId: 'a3', role: 'viewer', displayName: '' }),
  ]
  h.list.mockImplementation(() => Promise.resolve({ ok: true, value: h.members }))
  for (const command of [h.changeMemberRole, h.removeMember, h.leaveBoard, h.setLabel])
    command.mockResolvedValue(ok)
})

function renderPanel(role: 'owner' | 'editor' | 'viewer' = 'owner', membershipId = 'm1') {
  const onOwnMembershipChanged = vi.fn()
  render(
    <MembersPanel
      board={fakeBoardSummary({ role, membershipId, name: 'Team' })}
      onClose={() => {}}
      onOwnMembershipChanged={onOwnMembershipChanged}
    />,
  )
  return { onOwnMembershipChanged }
}

test('lists members with names, marks the caller, and falls back for a blank Display Name', async () => {
  renderPanel()
  expect(await screen.findByText('Bo')).toBeInTheDocument()
  expect(screen.getByText('(you)')).toBeInTheDocument()
  expect(screen.getByText('Unnamed member')).toBeInTheDocument()
  expect(screen.getByText('bo@example.test')).toBeInTheDocument()
})

test('an Owner gets role selects and Remove for others, never for themselves', async () => {
  renderPanel('owner')
  await screen.findByText('Bo')
  // One role select per member; the invitation form's own role select is not a member's.
  expect(screen.getAllByLabelText(/^Role for (Ada|Bo|Unnamed member)$/)).toHaveLength(3)
  // Two others, so two Remove buttons: the caller leaves rather than removing themselves.
  expect(screen.getAllByRole('button', { name: 'Remove…' })).toHaveLength(2)
})

test('an Editor sees roles as text and no administration controls', async () => {
  renderPanel('editor', 'm2')
  await screen.findByText('Ada')
  expect(screen.queryByRole('combobox')).toBeNull()
  expect(screen.queryByRole('button', { name: 'Remove…' })).toBeNull()
  expect(screen.getByText('Owner')).toBeInTheDocument()
  // Leaving is every member's.
  expect(screen.getByRole('button', { name: 'Leave board…' })).toBeInTheDocument()
})

test('changing a role calls the command and re-reads the list', async () => {
  renderPanel()
  await userEvent.selectOptions(await screen.findByLabelText('Role for Bo'), 'viewer')
  expect(h.changeMemberRole).toHaveBeenCalledWith('m2', 'viewer')
  await waitFor(() => expect(h.list).toHaveBeenCalledTimes(2))
})

test('changing your own role reloads the directory, since capabilities derive from it', async () => {
  const { onOwnMembershipChanged } = renderPanel()
  await userEvent.selectOptions(await screen.findByLabelText('Role for Ada'), 'editor')
  await waitFor(() => expect(onOwnMembershipChanged).toHaveBeenCalled())
})

test('a last-owner refusal is shown in the server’s words and changes nothing locally', async () => {
  h.changeMemberRole.mockResolvedValueOnce(boardFailed('last-owner'))
  const { onOwnMembershipChanged } = renderPanel()
  await userEvent.selectOptions(await screen.findByLabelText('Role for Ada'), 'editor')
  expect(await screen.findByRole('alert')).toHaveTextContent(/at least one owner/)
  expect(onOwnMembershipChanged).not.toHaveBeenCalled()
})

test('removing asks first, then removes', async () => {
  renderPanel()
  const [removeBo] = await screen.findAllByRole('button', { name: 'Remove…' })
  await userEvent.click(removeBo)
  expect(h.removeMember).not.toHaveBeenCalled()
  await userEvent.click(screen.getByRole('button', { name: 'Remove' }))
  expect(h.removeMember).toHaveBeenCalledWith('m2')
})

test('leaving asks first, then hands off to the directory', async () => {
  const { onOwnMembershipChanged } = renderPanel('viewer', 'm3')
  await userEvent.click(await screen.findByRole('button', { name: 'Leave board…' }))
  await userEvent.click(screen.getByRole('button', { name: 'Leave' }))
  expect(h.leaveBoard).toHaveBeenCalledWith('b1')
  expect(onOwnMembershipChanged).toHaveBeenCalled()
})

test('a refused leave says why and stays', async () => {
  h.leaveBoard.mockResolvedValueOnce(boardFailed('last-owner'))
  const { onOwnMembershipChanged } = renderPanel()
  await userEvent.click(await screen.findByRole('button', { name: 'Leave board…' }))
  await userEvent.click(screen.getByRole('button', { name: 'Leave' }))
  expect(await screen.findByRole('alert')).toHaveTextContent(/at least one owner/)
  expect(onOwnMembershipChanged).not.toHaveBeenCalled()
})

test('an Owner gets the invitation form; an Editor does not', async () => {
  renderPanel('owner')
  expect(await screen.findByRole('group', { name: 'Invite people to Team' })).toBeInTheDocument()
})

test('an Editor sees no invitation form', async () => {
  renderPanel('editor', 'm2')
  await screen.findByText('Ada')
  expect(screen.queryByRole('group', { name: 'Invite people to Team' })).toBeNull()
})

test('the unassigned-Task opt-in, for Reminders and the Daily Agenda, shows on a shared Board and saves (#441, #770)', async () => {
  renderPanel('viewer', 'm3')
  const box = await screen.findByRole('checkbox', {
    name: 'Include unassigned tasks on this board in my Reminders and Daily Agenda',
  })
  expect(box).not.toBeChecked()
  await userEvent.click(box)
  expect(h.writeRemind).toHaveBeenCalledWith('m3', true)
  expect(box).toBeChecked()
})

test('a failed opt-in write reverts the box and says why', async () => {
  h.writeRemind.mockResolvedValueOnce('permission denied')
  renderPanel()
  const box = await screen.findByRole('checkbox', {
    name: 'Include unassigned tasks on this board in my Reminders and Daily Agenda',
  })
  await userEvent.click(box)
  expect(await screen.findByRole('alert')).toHaveTextContent('permission denied')
  expect(box).not.toBeChecked()
})

test('an Owner can name others on this board, never themselves (#490)', async () => {
  renderPanel('owner')
  await screen.findByText('Bo')
  // Two others, so two Name buttons; none on the caller's own row.
  expect(screen.getAllByRole('button', { name: 'Name…' })).toHaveLength(2)
})

test('Editors and Viewers get no Name control', async () => {
  for (const [role, id] of [
    ['editor', 'm2'],
    ['viewer', 'm3'],
  ] as const) {
    const { unmount } = render(
      <MembersPanel
        board={fakeBoardSummary({ role, membershipId: id, name: 'Team' })}
        onClose={() => {}}
        onOwnMembershipChanged={() => {}}
      />,
    )
    await screen.findByText('Ada')
    expect(screen.queryByRole('button', { name: 'Name…' })).toBeNull()
    unmount()
  }
})

test('saving a name calls the command, re-reads, and shows the label with the own name beside it', async () => {
  renderPanel('owner')
  await screen.findByText('Bo')
  await userEvent.click(screen.getAllByRole('button', { name: 'Name…' })[0])
  const field = screen.getByRole('textbox', { name: 'Name on this board for Bo' })
  expect(screen.getByText(/Only this board’s owners see this name/)).toBeInTheDocument()
  await userEvent.type(field, 'Bo (ops)')

  h.members = h.members.map((m) => (m.membershipId === 'm2' ? { ...m, nickname: 'Bo (ops)' } : m))
  await userEvent.click(screen.getByRole('button', { name: 'Save' }))
  expect(h.setLabel).toHaveBeenCalledWith('m2', 'Bo (ops)')
  expect(await screen.findByText('Bo (ops)')).toBeInTheDocument()
  // The person's own Display Name stays visible beside the label.
  expect(screen.getByText('Bo')).toBeInTheDocument()
  expect(screen.getByLabelText('Role for Bo (ops)')).toBeInTheDocument()
})

test('an existing name can be cleared, and an over-long one is refused before any call', async () => {
  h.members = h.members.map((m) => (m.membershipId === 'm2' ? { ...m, nickname: 'Bo (ops)' } : m))
  renderPanel('owner')
  await screen.findByText('Bo (ops)')
  await userEvent.click(screen.getAllByRole('button', { name: 'Name…' })[0])
  const field = screen.getByRole('textbox', { name: 'Name on this board for Bo' })
  expect(field).toHaveValue('Bo (ops)')

  await userEvent.clear(field)
  await userEvent.click(field)
  await userEvent.paste('x'.repeat(81))
  expect(screen.getByRole('alert')).toHaveTextContent(/at most 80/)
  expect(screen.getByRole('button', { name: 'Save' })).toBeDisabled()

  await userEvent.click(screen.getByRole('button', { name: 'Clear name' }))
  expect(h.setLabel).toHaveBeenCalledWith('m2', '')
  expect(h.setLabel).toHaveBeenCalledTimes(1)
})

test('a refused name shows the server’s reason', async () => {
  h.setLabel.mockResolvedValue(boardFailed('member-ended'))
  renderPanel('owner')
  await screen.findByText('Bo')
  await userEvent.click(screen.getAllByRole('button', { name: 'Name…' })[0])
  await userEvent.type(screen.getByRole('textbox', { name: 'Name on this board for Bo' }), 'Bo')
  await userEvent.click(screen.getByRole('button', { name: 'Save' }))
  expect(await screen.findByRole('alert')).toHaveTextContent('no longer a member')
})

test('pending invitations still load when the member list cannot', async () => {
  // The invitation list waits for members so it can name who sent each one. A member list that
  // failed is not one still loading, and must not hide the invitations an Owner may need to revoke.
  h.list.mockResolvedValue(boardFailed('membership-ended'))
  renderPanel('owner')
  await waitFor(() => expect(h.pending).toHaveBeenCalled())
})

// Its hints are drawn in the theme's `mutedFg`, never dimmed with opacity (#624).
test('no text in the panel is dimmed with opacity', async () => {
  renderPanel('owner')
  await screen.findByText('Bo')
  await waitFor(() => expect(h.pending).toHaveBeenCalled())
  expect(dimmedText(document.body)).toEqual([])
})
