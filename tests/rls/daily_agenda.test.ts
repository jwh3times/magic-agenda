import { randomUUID } from 'node:crypto'
import { afterAll, beforeAll, describe, expect, test } from 'vitest'
import {
  anonClient,
  boardTaskInsert,
  createTestUser,
  currentBoardId,
  deleteTestUser,
  serviceClient,
  withPg,
  type TestUser,
} from './helpers'

/**
 * The Daily Agenda's database half (#770): the Account preference, the server-only delivery
 * ledger, and `daily_agenda_candidate_rows()`, which offers each opted-in Account the Tasks that
 * would remind it. Who a Task concerns is the Reminder rule (#441), now one shared predicate; the
 * Reminder side of it stays covered by `reminder_targeting.test.ts`, unchanged.
 */

let owner: TestUser
let editor: TestUser
let solo: TestUser
let unconfirmedId: string
let boardId: string
let soloBoardId: string
let editorMembershipId: string
const taskIds: Record<string, string> = {}

async function turnOn(u: TestUser, hour = 7) {
  const { error } = await u.client
    .from('user_settings')
    .update({ timezone: 'America/New_York', daily_agenda_hour: hour })
    .eq('user_id', u.id)
  if (error) throw new Error(error.message)
}

interface CandidateRow {
  account_id: string
  email: string
  timezone: string
  agenda_hour: number
  board_name: string | null
  task_id: string | null
}

async function rowsFor(accountId: string): Promise<CandidateRow[]> {
  const { data, error } = await serviceClient()
    .rpc('daily_agenda_candidate_rows')
    .eq('account_id', accountId)
  if (error) throw new Error(error.message)
  // The generated type calls the Task columns non-null; they are null on an Account's lone row.
  return data
}

/** The Task names offered to one Account, among this file's Tasks. */
async function offeredTo(accountId: string): Promise<string[]> {
  const byId = new Map(Object.entries(taskIds).map(([name, id]) => [id, name]))
  return (await rowsFor(accountId))
    .map((row) => (row.task_id ? byId.get(row.task_id) : undefined))
    .filter((name): name is string => name !== undefined)
    .sort()
}

beforeAll(async () => {
  owner = await createTestUser()
  editor = await createTestUser()
  solo = await createTestUser()
  boardId = await currentBoardId(owner.id)
  soloBoardId = await currentBoardId(solo.id)
  const { rows } = await withPg((pg) =>
    pg.query<{ id: string }>(
      `insert into public.board_memberships (board_id, account_id, role)
       values ($1, $2, 'editor') returning id`,
      [boardId, editor.id],
    ),
  )
  editorMembershipId = rows[0].id

  const add = async (
    name: string,
    as: TestUser,
    board: string,
    values: { assignee?: string | null; day?: string | null; status?: string } = {},
  ) => {
    const { data, error } = await as.client
      .from('tasks')
      .insert(
        boardTaskInsert(board, {
          title: name,
          day: values.day === undefined ? '2026-10-01' : values.day,
          assignee_account_id: values.assignee ?? null,
          status: values.status ?? 'todo',
        }),
      )
      .select('id')
      .single()
    if (error) throw new Error(error.message)
    taskIds[name] = data.id
  }
  await add('ownerTask', owner, boardId, { assignee: owner.id })
  await add('editorTask', owner, boardId, { assignee: editor.id })
  await add('unassigned', owner, boardId)
  await add('soloTask', solo, soloBoardId)
  await add('soloInbox', solo, soloBoardId, { day: null })
  await add('soloCompleted', solo, soloBoardId, { status: 'done' })
  await add('soloFarFuture', solo, soloBoardId, { day: '2999-01-01' })

  const admin = serviceClient()
  const { data, error } = await admin.auth.admin.createUser({
    email: `rls-unconfirmed-${randomUUID()}@example.test`,
    password: `Aa1!${randomUUID().replace(/-/g, '').slice(0, 16)}`,
    email_confirm: false,
  })
  if (error || !data.user) throw new Error(`unconfirmed user: ${error?.message}`)
  unconfirmedId = data.user.id
  await withPg((pg) =>
    pg.query(
      `update public.user_settings set timezone = 'UTC', daily_agenda_hour = 7
        where user_id = $1`,
      [unconfirmedId],
    ),
  )

  for (const u of [owner, editor, solo]) await turnOn(u)
})

afterAll(async () => {
  await withPg((pg) =>
    pg.query(
      `update public.board_memberships set ended_at = now(), end_reason = 'removed'
        where id = $1 and ended_at is null`,
      [editorMembershipId],
    ),
  )
  if (unconfirmedId) await serviceClient().auth.admin.deleteUser(unconfirmedId)
  for (const u of [editor, solo, owner]) if (u) await deleteTestUser(u)
})

describe('the preference', () => {
  test('is a whole hour, 0–23', async () => {
    for (const hour of [-1, 24]) {
      const { error } = await solo.client
        .from('user_settings')
        .update({ daily_agenda_hour: hour })
        .eq('user_id', solo.id)
      expect(error?.code).toBe('23514')
    }
  })

  test('cannot be on without a concrete Timezone', async () => {
    const { error } = await solo.client
      .from('user_settings')
      .update({ timezone: null })
      .eq('user_id', solo.id)
    expect(error?.code).toBe('23514')
    expect(error?.message).toContain('Daily Agenda')

    // Turning it off first leaves Automatic available, as for Reminders.
    const off = await solo.client
      .from('user_settings')
      .update({ daily_agenda_hour: null, timezone: null })
      .eq('user_id', solo.id)
    expect(off.error).toBeNull()
    await turnOn(solo)
  })
})

describe('the candidates', () => {
  test('carry the Account, its confirmed address, Timezone, hour and Board name', async () => {
    const rows = await rowsFor(solo.id)
    const row = rows.find((r) => r.task_id === taskIds.soloTask)
    expect(row).toMatchObject({
      account_id: solo.id,
      email: solo.email,
      timezone: 'America/New_York',
      agenda_hour: 7,
    })
    expect(row?.board_name).toEqual(expect.any(String))
  })

  test('leave out Inbox, Completed and far-future Tasks', async () => {
    expect(await offeredTo(solo.id)).toEqual(['soloTask'])
  })

  test('on a shared Board, follow the Reminder rule: assigned, or unassigned when opted in', async () => {
    expect(await offeredTo(owner.id)).toEqual(['ownerTask'])
    expect(await offeredTo(editor.id)).toEqual(['editorTask'])

    const { error } = await editor.client
      .from('board_memberships')
      .update({ remind_unassigned: true })
      .eq('id', editorMembershipId)
    expect(error).toBeNull()
    try {
      expect(await offeredTo(editor.id)).toEqual(['editorTask', 'unassigned'])
      expect(await offeredTo(owner.id)).toEqual(['ownerTask'])
    } finally {
      await editor.client
        .from('board_memberships')
        .update({ remind_unassigned: false })
        .eq('id', editorMembershipId)
    }
  })

  test('leave out a Series definition and keep its Occurrences', async () => {
    const insert = async (name: string, values: Record<string, string>) => {
      const { data, error } = await solo.client
        .from('tasks')
        .insert(boardTaskInsert(soloBoardId, { title: name, day: '2026-10-01', ...values }))
        .select('id')
        .single()
      if (error) throw new Error(error.message)
      taskIds[name] = data.id
      return data.id
    }
    const definition = await insert('soloDefinition', { recur_freq: 'weekly' })
    await insert('soloOccurrence', {
      recur_freq: 'none',
      recur_parent_id: definition,
      recur_origin_day: '2026-10-01',
    })
    expect(await offeredTo(solo.id)).toEqual(['soloOccurrence', 'soloTask'])
  })

  test('drop a Board the Account no longer belongs to', async () => {
    const extra = await createTestUser()
    try {
      await turnOn(extra)
      const { rows } = await withPg((pg) =>
        pg.query<{ id: string }>(
          `insert into public.board_memberships (board_id, account_id, role)
           values ($1, $2, 'editor') returning id`,
          [boardId, extra.id],
        ),
      )
      const { data, error } = await owner.client
        .from('tasks')
        .insert(
          boardTaskInsert(boardId, {
            title: 'extraTask',
            day: '2026-10-01',
            assignee_account_id: extra.id,
          }),
        )
        .select('id')
        .single()
      if (error) throw new Error(error.message)
      taskIds.extraTask = data.id
      expect(await offeredTo(extra.id)).toEqual(['extraTask'])

      await withPg((pg) =>
        pg.query(
          `update public.board_memberships set ended_at = now(), end_reason = 'removed'
            where id = $1`,
          [rows[0].id],
        ),
      )
      expect(await offeredTo(extra.id)).toEqual([])
    } finally {
      await deleteTestUser(extra)
    }
  })

  test('offer an opted-in Account with no Task as one row with no Task, so its empty day is recorded', async () => {
    const extra = await createTestUser()
    try {
      await turnOn(extra)
      const rows = await rowsFor(extra.id)
      expect(rows).toHaveLength(1)
      expect(rows[0]).toMatchObject({ account_id: extra.id, task_id: null, board_name: null })
    } finally {
      await deleteTestUser(extra)
    }
  })

  test('never offer an Account that has it off, or whose address is unconfirmed', async () => {
    expect(await rowsFor(unconfirmedId)).toEqual([])
    const extra = await createTestUser()
    try {
      expect(await rowsFor(extra.id)).toEqual([])
    } finally {
      await deleteTestUser(extra)
    }
  })

  test('are refused to every role but the service role', async () => {
    for (const client of [anonClient(), solo.client]) {
      const { error } = await client.rpc('daily_agenda_candidate_rows')
      expect(error?.code).toBe('42501')
    }
  })

  test('can be paged: an exact count, a stable order, and a range', async () => {
    const page = (from: number, to: number) =>
      serviceClient()
        .rpc('daily_agenda_candidate_rows', undefined, { count: 'exact' })
        .order('account_id', { ascending: true })
        .order('task_id', { ascending: true })
        .range(from, to)
    const first = await page(0, 0)
    const second = await page(1, 1)
    expect(first.error).toBeNull()
    expect(first.data).toHaveLength(1)
    expect(second.data).toHaveLength(1)
    expect(first.count).toBeGreaterThanOrEqual(2)
    expect(second.count).toBe(first.count)
    expect(first.data?.[0]).not.toEqual(second.data?.[0])
  })
})

describe('the delivery ledger', () => {
  const insertRow = (accountId: string) =>
    withPg((pg) =>
      pg.query(
        `insert into public.daily_agenda_deliveries
           (account_id, local_date, window_opens_at, window_closes_at)
         values ($1, '2026-12-09', '2026-12-09T12:00:00Z', '2026-12-09T15:00:00Z')`,
        [accountId],
      ),
    )

  test('holds one row per Account and local date', async () => {
    await insertRow(solo.id)
    await expect(insertRow(solo.id)).rejects.toMatchObject({ code: '23505' })
  })

  test('is invisible to every Account and writable by none', async () => {
    const { data, error } = await solo.client
      .from('daily_agenda_deliveries')
      .select('id')
      .eq('account_id', solo.id)
    expect(error).toBeNull()
    expect(data).toEqual([])

    const anon = await anonClient().from('daily_agenda_deliveries').select('id')
    expect(anon.data ?? []).toEqual([])

    const write = await solo.client.from('daily_agenda_deliveries').insert({
      account_id: solo.id,
      local_date: '2026-12-10',
      window_opens_at: '2026-12-10T12:00:00Z',
      window_closes_at: '2026-12-10T15:00:00Z',
    })
    expect(write.error?.code).toBe('42501')
  })

  test('goes with the Account when it is deleted', async () => {
    const extra = await createTestUser()
    await insertRow(extra.id)
    await deleteTestUser(extra)
    const { rows } = await withPg((pg) =>
      pg.query(`select 1 from public.daily_agenda_deliveries where account_id = $1`, [extra.id]),
    )
    expect(rows).toEqual([])
  })
})

describe('the schedule', () => {
  test('runs the sender every five minutes, through the shared Vault entries only', async () => {
    const { rows } = await withPg((pg) =>
      pg.query<{ schedule: string; command: string }>(
        `select schedule, command from cron.job where jobname = 'send-daily-agenda'`,
      ),
    )

    expect(rows).toHaveLength(1)
    expect(rows[0].schedule).toBe('*/5 * * * *')
    expect(rows[0].command).toContain("'/send-daily-agenda'")
    expect(rows[0].command).toContain("name = 'reminder_function_url'")
    expect(rows[0].command).toContain("name = 'reminder_cron_secret'")
    expect(rows[0].command).not.toMatch(/https:\/\//)
    expect(rows[0].command).not.toMatch(/Bearer [A-Za-z0-9_-]{20,}/)
  })
})
