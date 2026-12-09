import { dueMomentAtZone } from "../../../src/data/dueMomentCore.ts";

/** An Account that has turned the Daily Agenda on, with its confirmed sign-in address. */
export interface AgendaAccount {
  accountId: string;
  email: string;
  timezone: string;
  /** The chosen whole hour, 0–23, in `timezone`. */
  hour: number;
}

/** One Task that would remind the Account, as `daily_agenda_candidate_rows()` returns it. */
export interface AgendaTask {
  id: string;
  boardId: string;
  boardName: string;
  title: string;
  day: string;
  atTime: string | null;
  status: string;
  recurFreq: string;
  recurParentId: string | null;
  order: number;
}

/**
 * One row of the candidate query: an (Account, Task) pairing, or the Account alone when no Task
 * would remind it. The lone row is what lets an empty day be recorded as empty.
 */
export interface AgendaRow {
  account: AgendaAccount;
  task: AgendaTask | null;
}

export interface AgendaLine {
  taskId: string;
  boardId: string;
  boardName: string;
  title: string;
  day: string;
  atTime: string | null;
}

export interface AgendaPlan {
  accountId: string;
  email: string;
  timezone: string;
  /** The Account's local day the agenda is for; with the Account, the delivery's identity. */
  localDate: string;
  windowOpensMs: number;
  windowClosesMs: number;
  today: AgendaLine[];
  overdue: AgendaLine[];
}

const WINDOW_MS = 3 * 60 * 60_000;

function line(task: AgendaTask): AgendaLine {
  return {
    taskId: task.id,
    boardId: task.boardId,
    boardName: task.boardName,
    title: task.title,
    day: task.day,
    atTime: task.atTime,
  };
}

/** Earliest Scheduled Day first; within a day, Due Time first and untimed last; then manual order. */
function byScheduleThenOrder(a: AgendaTask, b: AgendaTask): number {
  if (a.day !== b.day) return a.day < b.day ? -1 : 1;
  if (a.atTime !== b.atTime) {
    if (a.atTime === null) return 1;
    if (b.atTime === null) return -1;
    return a.atTime < b.atTime ? -1 : 1;
  }
  return a.order - b.order;
}

function localDate(nowMs: number, timezone: string): string {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: timezone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(nowMs);
  const read = (type: string) =>
    parts.find((part) => part.type === type)?.value;
  return `${read("year")}-${read("month")}-${read("day")}`;
}

function hourText(hour: number): string {
  return `${String(hour).padStart(2, "0")}:00`;
}

function previousDay(day: string): string {
  const [year, month, date] = day.split("-").map(Number);
  return new Date(Date.UTC(year, month - 1, date - 1)).toISOString().slice(
    0,
    10,
  );
}

/**
 * The send window open at `nowMs`, if any. A window lasts three hours, so a late-evening hour's
 * window can still be open after local midnight: yesterday's window is checked as well as today's.
 */
function openWindow(
  account: AgendaAccount,
  nowMs: number,
): { date: string; windowOpensMs: number; windowClosesMs: number } | null {
  const today = localDate(nowMs, account.timezone);
  for (const date of [today, previousDay(today)]) {
    const opens = dueMomentAtZone(
      date,
      hourText(account.hour),
      account.timezone,
    );
    if (!opens || opens.kind !== "timed") continue;
    const windowOpensMs = opens.instantMs;
    const windowClosesMs = windowOpensMs + WINDOW_MS;
    if (nowMs >= windowOpensMs && nowMs <= windowClosesMs) {
      return { date, windowOpensMs, windowClosesMs };
    }
  }
  return null;
}

/** Every Account whose Daily Agenda send window is open at `nowMs`, with its Tasks sorted. */
export function planDailyAgendas(
  rows: readonly AgendaRow[],
  nowMs: number,
): AgendaPlan[] {
  const byAccount = new Map<string, AgendaRow[]>();
  for (const row of rows) {
    const list = byAccount.get(row.account.accountId) ?? [];
    list.push(row);
    byAccount.set(row.account.accountId, list);
  }
  const plans: AgendaPlan[] = [];
  for (const accountRows of byAccount.values()) {
    const { account } = accountRows[0];
    const window = openWindow(account, nowMs);
    if (!window) continue;
    const { date, windowOpensMs, windowClosesMs } = window;
    const today: AgendaTask[] = [];
    const overdue: AgendaTask[] = [];
    for (const { task } of accountRows) {
      if (!task || task.status === "done") continue;
      // A Series definition is hidden; its Occurrences are ordinary Tasks.
      if (task.recurFreq !== "none" && task.recurParentId === null) continue;
      // A later day is never Overdue and never `date`, so it falls through both branches.
      const due = dueMomentAtZone(task.day, task.atTime, account.timezone);
      if (!due) continue;
      if (nowMs >= due.overdueAtMs) overdue.push(task);
      else if (task.day === date) today.push(task);
    }
    plans.push({
      accountId: account.accountId,
      email: account.email,
      timezone: account.timezone,
      localDate: date,
      windowOpensMs,
      windowClosesMs,
      today: today.sort(byScheduleThenOrder).map(line),
      overdue: overdue.sort(byScheduleThenOrder).map(line),
    });
  }
  return plans;
}
