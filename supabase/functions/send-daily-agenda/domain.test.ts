import { assertEquals } from "jsr:@std/assert@1";
import {
  type AgendaAccount,
  type AgendaRow,
  type AgendaTask,
  planDailyAgendas,
} from "./domain.ts";

const ACCOUNT: AgendaAccount = {
  accountId: "a1",
  email: "a1@example.test",
  timezone: "America/New_York",
  hour: 7,
};

const TASK: AgendaTask = {
  id: "t1",
  boardId: "b1",
  boardName: "Home",
  title: "Report",
  day: "2026-12-09",
  atTime: null,
  status: "todo",
  recurFreq: "none",
  recurParentId: null,
  order: 0,
};

const rows = (
  tasks: AgendaTask[] = [TASK],
  account: AgendaAccount = ACCOUNT,
): AgendaRow[] =>
  tasks.length === 0
    ? [{ account, task: null }]
    : tasks.map((task) => ({ account, task }));

const task = (overrides: Partial<AgendaTask>): AgendaTask => ({
  ...TASK,
  ...overrides,
});

// 07:00 in New York on 2026-12-09 is 12:00 UTC (EST, UTC-5).
const SEVEN_AM = Date.parse("2026-12-09T12:00:00Z");

Deno.test("an Account is planned at its chosen local hour", () => {
  const [plan, ...rest] = planDailyAgendas(rows(), SEVEN_AM);
  assertEquals(rest, []);
  assertEquals(plan.accountId, "a1");
  assertEquals(plan.email, "a1@example.test");
  assertEquals(plan.localDate, "2026-12-09");
  assertEquals(plan.windowOpensMs, SEVEN_AM);
  assertEquals(plan.windowClosesMs, SEVEN_AM + 3 * 60 * 60_000);
  assertEquals(plan.today.map((line) => line.taskId), ["t1"]);
  assertEquals(plan.overdue, []);
});

const MINUTE = 60_000;

Deno.test("the window opens at the hour and stays open three hours", () => {
  assertEquals(planDailyAgendas(rows(), SEVEN_AM - MINUTE), []);
  assertEquals(planDailyAgendas(rows(), SEVEN_AM + 180 * MINUTE).length, 1);
  assertEquals(planDailyAgendas(rows(), SEVEN_AM + 181 * MINUTE), []);
});

Deno.test("a late-evening hour stays open past local midnight for its own day", () => {
  const late = { ...ACCOUNT, hour: 23 };
  // 00:30 on 2026-12-10 in New York: ninety minutes into the 2026-12-09 23:00 window.
  const halfPastMidnight = Date.parse("2026-12-10T05:30:00Z");
  const [plan] = planDailyAgendas(rows([TASK], late), halfPastMidnight);
  assertEquals(plan.localDate, "2026-12-09");
  assertEquals(plan.windowOpensMs, Date.parse("2026-12-10T04:00:00Z"));
});

Deno.test("the chosen hour follows the local clock across daylight saving", () => {
  // New York moves from EDT (UTC-4) to EST (UTC-5) on 2026-11-01.
  const before = planDailyAgendas(
    rows([task({ day: "2026-10-31" })]),
    Date.parse("2026-10-31T11:00:00Z"),
  );
  const after = planDailyAgendas(
    rows([task({ day: "2026-11-01" })]),
    Date.parse("2026-11-01T12:00:00Z"),
  );
  assertEquals(before[0].windowOpensMs, Date.parse("2026-10-31T11:00:00Z"));
  assertEquals(after[0].windowOpensMs, Date.parse("2026-11-01T12:00:00Z"));
});

Deno.test("an hour the spring-forward day skips opens at the first valid instant", () => {
  // 02:00 does not exist in New York on 2027-03-14; 03:00 EDT (07:00 UTC) follows 01:59 EST.
  const skipped = { ...ACCOUNT, hour: 2 };
  const [plan] = planDailyAgendas(
    rows([task({ day: "2027-03-14" })], skipped),
    Date.parse("2027-03-14T07:05:00Z"),
  );
  assertEquals(plan.localDate, "2027-03-14");
  assertEquals(plan.windowOpensMs, Date.parse("2027-03-14T07:00:00Z"));
});

const ids = (lines: { taskId: string }[]) => lines.map((l) => l.taskId);

Deno.test("Overdue holds earlier days and today's passed Due Times", () => {
  const [plan] = planDailyAgendas(
    rows([
      task({ id: "yesterday", day: "2026-12-08" }),
      task({ id: "earlyToday", atTime: "06:30" }),
      task({ id: "laterToday", atTime: "09:00" }),
      task({ id: "untimedToday" }),
    ]),
    SEVEN_AM,
  );
  assertEquals(ids(plan.overdue), ["yesterday", "earlyToday"]);
  assertEquals(ids(plan.today), ["laterToday", "untimedToday"]);
});

Deno.test("an untimed Task is Overdue from the first instant of the next day", () => {
  const late = { ...ACCOUNT, hour: 23 };
  // Local midnight in New York, inside the 2026-12-09 23:00 window.
  const midnight = Date.parse("2026-12-10T05:00:00Z");
  const [plan] = planDailyAgendas(rows([TASK], late), midnight);
  assertEquals(plan.localDate, "2026-12-09");
  assertEquals(ids(plan.overdue), ["t1"]);
  assertEquals(plan.today, []);
});

Deno.test("Completed Tasks, Series definitions and later days are never listed", () => {
  const [plan] = planDailyAgendas(
    rows([
      task({ id: "completed", status: "done" }),
      task({ id: "completedLate", status: "done", day: "2026-12-01" }),
      task({ id: "definition", recurFreq: "weekly", recurParentId: null }),
      task({ id: "occurrence", recurFreq: "weekly", recurParentId: "def" }),
      task({ id: "tomorrow", day: "2026-12-10" }),
    ]),
    SEVEN_AM,
  );
  assertEquals(ids(plan.today), ["occurrence"]);
  assertEquals(plan.overdue, []);
});

Deno.test("Today sorts by Due Time, untimed last; Overdue oldest first", () => {
  const [plan] = planDailyAgendas(
    rows([
      task({ id: "untimedB", order: 2 }),
      task({ id: "untimedA", order: 1 }),
      task({ id: "ten", atTime: "10:00" }),
      task({ id: "eight", atTime: "08:00" }),
      task({ id: "dec8", day: "2026-12-08" }),
      task({ id: "dec2late", day: "2026-12-02", atTime: "18:00" }),
      task({ id: "dec2early", day: "2026-12-02", atTime: "08:00" }),
    ]),
    SEVEN_AM,
  );
  assertEquals(ids(plan.today), ["eight", "ten", "untimedA", "untimedB"]);
  assertEquals(ids(plan.overdue), ["dec2early", "dec2late", "dec8"]);
});

Deno.test("an Account with no Task is still planned, so the empty day is recorded", () => {
  const [plan] = planDailyAgendas(rows([]), SEVEN_AM);
  assertEquals(plan.today, []);
  assertEquals(plan.overdue, []);
});

Deno.test("each Account is planned once, from its own rows", () => {
  const other = { ...ACCOUNT, accountId: "a2", timezone: "UTC", hour: 12 };
  const plans = planDailyAgendas(
    [...rows([task({ id: "mine" })]), ...rows([task({ id: "theirs" })], other)],
    SEVEN_AM,
  );
  assertEquals(
    plans.map((p) => [p.accountId, ids(p.today)]),
    [["a1", ["mine"]], ["a2", ["theirs"]]],
  );
});
