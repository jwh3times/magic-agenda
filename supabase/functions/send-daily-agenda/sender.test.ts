import {
  assert,
  assertEquals,
  assertRejects,
  assertStringIncludes,
} from "jsr:@std/assert@1";
import type { AgendaLine, AgendaPlan } from "./domain.ts";
import {
  type AgendaClaim,
  type AgendaMessage,
  type AgendaStore,
  type Mailer,
  MailFailure,
  type Replan,
  runDailyAgendaSender,
  type SkipReason,
  type UnsubscribeLinks,
} from "./sender.ts";

const NOW = Date.parse("2026-12-09T12:00:00Z");

const line = (overrides: Partial<AgendaLine> = {}): AgendaLine => ({
  taskId: "t1",
  boardId: "b1",
  boardName: "Home",
  title: "Report",
  day: "2026-12-09",
  atTime: null,
  ...overrides,
});

const plan = (overrides: Partial<AgendaPlan> = {}): AgendaPlan => ({
  accountId: "a1",
  email: "a1@example.test",
  timezone: "America/New_York",
  localDate: "2026-12-09",
  windowOpensMs: NOW,
  windowClosesMs: NOW + 3 * 60 * 60_000,
  today: [line()],
  overdue: [],
  ...overrides,
});

interface Row {
  claimToken: string | null;
  attemptCount: number;
  nextAttemptMs: number;
  outcome: "pending" | "sent" | SkipReason;
  lastStatus: number | null;
}

/** One delivery row per Account × local date, as the ledger's unique key keeps it. */
class MemoryStore implements AgendaStore {
  rows = new Map<string, Row>();
  planned: AgendaPlan[];
  current: Replan | null = null;
  lateCount = 0;

  constructor(plans: AgendaPlan[] = [plan()]) {
    this.planned = plans;
  }

  private key(accountId: string, localDate: string) {
    return `${accountId}|${localDate}`;
  }

  row(accountId = "a1", localDate = "2026-12-09"): Row | undefined {
    return this.rows.get(this.key(accountId, localDate));
  }

  plans(): Promise<AgendaPlan[]> {
    return Promise.resolve(this.planned);
  }

  expireLate(): Promise<number> {
    return Promise.resolve(this.lateCount);
  }

  claim(value: AgendaPlan, token: string, nowMs: number) {
    const key = this.key(value.accountId, value.localDate);
    const row = this.rows.get(key) ?? {
      claimToken: null,
      attemptCount: 0,
      nextAttemptMs: 0,
      outcome: "pending" as const,
      lastStatus: null,
    };
    this.rows.set(key, row);
    if (
      row.outcome !== "pending" || row.claimToken !== null ||
      nowMs < row.nextAttemptMs
    ) return Promise.resolve(null);
    row.claimToken = token;
    const claim: AgendaClaim = {
      id: `delivery-${key}`,
      plan: value,
      attemptCount: row.attemptCount,
    };
    return Promise.resolve(claim);
  }

  replan(claim: AgendaClaim): Promise<Replan> {
    return Promise.resolve(this.current ?? { plan: claim.plan });
  }

  private owned(claim: AgendaClaim, token: string): Row {
    const row = this.row(claim.plan.accountId, claim.plan.localDate);
    if (!row || row.claimToken !== token) throw new Error("claim lost");
    return row;
  }

  sent(claim: AgendaClaim, token: string) {
    const row = this.owned(claim, token);
    row.outcome = "sent";
    row.claimToken = null;
    return Promise.resolve();
  }

  skip(
    claim: AgendaClaim,
    token: string,
    reason: SkipReason,
    status: number | null,
  ) {
    const row = this.owned(claim, token);
    row.outcome = reason;
    row.lastStatus = status;
    row.claimToken = null;
    return Promise.resolve();
  }

  retry(
    claim: AgendaClaim,
    token: string,
    status: number | null,
    nextAttemptMs: number,
  ) {
    const row = this.owned(claim, token);
    row.attemptCount++;
    row.nextAttemptMs = nextAttemptMs;
    row.lastStatus = status;
    row.claimToken = null;
    return Promise.resolve();
  }

  release(claim: AgendaClaim, token: string) {
    this.owned(claim, token).claimToken = null;
    return Promise.resolve();
  }
}

class FakeMailer implements Mailer {
  configured = true;
  messages: AgendaMessage[] = [];
  failures: (number | null)[] = [];

  send(message: AgendaMessage): Promise<void> {
    if (this.failures.length > 0) {
      const status = this.failures.shift()!;
      return Promise.reject(new MailFailure("provider refused", status));
    }
    this.messages.push(message);
    return Promise.resolve();
  }
}

const links: UnsubscribeLinks = {
  configured: true,
  links: (accountId) =>
    Promise.resolve({
      page: `https://magicagenda.app/unsubscribe?token=page-${accountId}`,
      oneClick:
        `https://fn.example.test/daily-agenda-unsubscribe?token=${accountId}`,
    }),
};

Deno.test("an Account due now receives one Daily Agenda, recorded as sent", async () => {
  const store = new MemoryStore();
  const mailer = new FakeMailer();
  const result = await runDailyAgendaSender(store, mailer, links, NOW);

  assertEquals(mailer.messages.length, 1);
  const [message] = mailer.messages;
  assertEquals(message.to, "a1@example.test");
  assertEquals(message.from, "Magic Agenda <no-reply@magicagenda.app>");
  assertEquals(message.subject, "Your agenda for Wednesday, December 9");
  assertEquals(store.row()?.outcome, "sent");
  assertEquals(result.sent, 1);
});

Deno.test("the email carries titles, Board names, times and Board links, escaped", async () => {
  const store = new MemoryStore([plan({
    today: [line({ title: "<b>Pay</b> & file", atTime: "09:30" })],
    overdue: [
      line({
        taskId: "t2",
        boardId: "b 2",
        boardName: "Work",
        day: "2026-12-02",
      }),
    ],
  })]);
  const mailer = new FakeMailer();
  await runDailyAgendaSender(store, mailer, links, NOW);

  const [{ html, text }] = mailer.messages;
  assertStringIncludes(html, "&lt;b&gt;Pay&lt;/b&gt; &amp; file");
  assert(!html.includes("<b>Pay</b>"));
  assertStringIncludes(html, "Home · 09:30");
  assertStringIncludes(html, "Work · Dec 2");
  assertStringIncludes(html, 'href="https://magicagenda.app/?board=b%202"');
  assertStringIncludes(text, "- <b>Pay</b> & file (Home, 09:30)");
  assertStringIncludes(text, "Overdue\n\n- Report (Work, Dec 2)");
  assert(html.indexOf("Today") < html.indexOf("Overdue"));
});

Deno.test("a section lists at most 25 Tasks and counts the rest", async () => {
  const many = Array.from(
    { length: 27 },
    (_, i) => line({ taskId: `t${i}`, title: `Task ${i}` }),
  );
  const mailer = new FakeMailer();
  await runDailyAgendaSender(
    new MemoryStore([plan({ today: many })]),
    mailer,
    links,
    NOW,
  );

  const [{ html, text }] = mailer.messages;
  assertStringIncludes(html, "Task 24");
  assert(!html.includes("Task 25"));
  assertStringIncludes(html, "and 2 more");
  assertStringIncludes(text, "and 2 more");
});

Deno.test("every email carries one-click unsubscribe and a stable idempotency key", async () => {
  const mailer = new FakeMailer();
  await runDailyAgendaSender(new MemoryStore(), mailer, links, NOW);

  const [message] = mailer.messages;
  assertEquals(message.headers, {
    "List-Unsubscribe":
      "<https://fn.example.test/daily-agenda-unsubscribe?token=a1>",
    "List-Unsubscribe-Post": "List-Unsubscribe=One-Click",
  });
  assertStringIncludes(
    message.html,
    "https://magicagenda.app/unsubscribe?token=page-a1",
  );
  assertStringIncludes(
    message.text,
    "https://magicagenda.app/unsubscribe?token=page-a1",
  );
  assertEquals(message.idempotencyKey, "daily-agenda/delivery-a1|2026-12-09");
});

Deno.test("an empty day sends nothing and is recorded as empty", async () => {
  const store = new MemoryStore([plan({ today: [], overdue: [] })]);
  const mailer = new FakeMailer();
  const result = await runDailyAgendaSender(store, mailer, links, NOW);

  assertEquals(mailer.messages, []);
  assertEquals(store.row()?.outcome, "empty");
  assertEquals(result.empty, 1);
});

Deno.test("a day with only Overdue Tasks is not empty", async () => {
  const store = new MemoryStore([plan({ today: [], overdue: [line()] })]);
  const mailer = new FakeMailer();
  await runDailyAgendaSender(store, mailer, links, NOW);

  assertEquals(mailer.messages.length, 1);
  assertEquals(store.row()?.outcome, "sent");
});

Deno.test("a second run on the same local day sends nothing more", async () => {
  const store = new MemoryStore();
  const mailer = new FakeMailer();
  await runDailyAgendaSender(store, mailer, links, NOW);
  // The hour changed after the send, so the Account is planned again the same day.
  store.planned = [plan({ windowOpensMs: NOW + 60 * 60_000 })];
  await runDailyAgendaSender(store, mailer, links, NOW + 60 * 60_000);

  assertEquals(mailer.messages.length, 1);
});

const MINUTE = 60_000;

Deno.test("a rate limit or server error is retried later with the same idempotency key", async () => {
  const store = new MemoryStore();
  const mailer = new FakeMailer();
  mailer.failures = [429, 503];
  const attempts: string[] = [];
  const recording: Mailer = {
    configured: true,
    send: (message) => {
      attempts.push(message.idempotencyKey);
      return mailer.send(message);
    },
  };

  const first = await runDailyAgendaSender(store, recording, links, NOW);
  assertEquals(first.retried, 1);
  assertEquals(store.row()?.nextAttemptMs, NOW + 5 * MINUTE);

  // Too early for the backoff: nothing is attempted.
  await runDailyAgendaSender(store, recording, links, NOW + 4 * MINUTE);
  assertEquals(attempts.length, 1);

  await runDailyAgendaSender(store, recording, links, NOW + 5 * MINUTE);
  assertEquals(store.row()?.nextAttemptMs, NOW + 15 * MINUTE);

  await runDailyAgendaSender(store, recording, links, NOW + 15 * MINUTE);
  assertEquals(store.row()?.outcome, "sent");
  assertEquals(new Set(attempts).size, 1);
  assertEquals(attempts.length, 3);
});

Deno.test("a 409 for the idempotency key means the Daily Agenda already went", async () => {
  const store = new MemoryStore();
  const mailer = new FakeMailer();
  mailer.failures = [409];
  const result = await runDailyAgendaSender(store, mailer, links, NOW);

  assertEquals(store.row()?.outcome, "sent");
  assertEquals(result.sent, 1);
});

Deno.test("a refusal that cannot succeed later fails the day at once", async () => {
  const store = new MemoryStore();
  const mailer = new FakeMailer();
  mailer.failures = [422];
  const result = await runDailyAgendaSender(store, mailer, links, NOW);

  assertEquals(store.row()?.outcome, "failed");
  assertEquals(store.row()?.lastStatus, 422);
  assertEquals(result.failed, 1);
});

Deno.test("retries stop at the attempt limit or when the window would close", async () => {
  const limited = new MemoryStore();
  const mailer = new FakeMailer();
  mailer.failures = [500, 500, 500, 500, 500];
  // Backoff of 5, 10, 20 and 40 minutes stays inside the three-hour window, so the limit decides.
  for (const at of [0, 5, 15, 35, 75]) {
    await runDailyAgendaSender(limited, mailer, links, NOW + at * MINUTE);
  }
  assertEquals(limited.row()?.attemptCount, 4);
  assertEquals(limited.row()?.outcome, "failed");

  const closing = new MemoryStore([plan({ windowClosesMs: NOW + 4 * MINUTE })]);
  mailer.failures = [500];
  await runDailyAgendaSender(closing, mailer, links, NOW);
  assertEquals(closing.row()?.outcome, "failed");
});

Deno.test("the Tasks sent are the ones current at claim time", async () => {
  const store = new MemoryStore();
  store.current = { plan: plan({ today: [line({ title: "Fresh" })] }) };
  const mailer = new FakeMailer();
  await runDailyAgendaSender(store, mailer, links, NOW);

  assertStringIncludes(mailer.messages[0].html, "Fresh");
  assert(!mailer.messages[0].html.includes("Report"));
});

Deno.test("an Account that turned the Daily Agenda off since planning is skipped", async () => {
  const store = new MemoryStore();
  store.current = "ineligible";
  const mailer = new FakeMailer();
  const result = await runDailyAgendaSender(store, mailer, links, NOW);

  assertEquals(mailer.messages, []);
  assertEquals(store.row()?.outcome, "ineligible");
  assertEquals(result.ineligible, 1);
});

Deno.test("an Account whose window moved is released for its new hour", async () => {
  const store = new MemoryStore();
  store.current = "elsewhere";
  const mailer = new FakeMailer();
  await runDailyAgendaSender(store, mailer, links, NOW);
  assertEquals(store.row()?.outcome, "pending");

  store.current = null;
  await runDailyAgendaSender(store, mailer, links, NOW + 120 * MINUTE);
  assertEquals(store.row()?.outcome, "sent");
});

Deno.test("an unconfigured sender refuses before claiming anything", async () => {
  const store = new MemoryStore();
  const mailer = new FakeMailer();
  mailer.configured = false;
  await assertRejects(
    () => runDailyAgendaSender(store, mailer, links, NOW),
    Error,
    "not configured",
  );
  assertEquals(store.rows.size, 0);

  mailer.configured = true;
  await assertRejects(
    () =>
      runDailyAgendaSender(store, mailer, { ...links, configured: false }, NOW),
    Error,
    "not configured",
  );
  assertEquals(store.rows.size, 0);
});

Deno.test("an unconfigured sender with nobody due does nothing and succeeds", async () => {
  const mailer = new FakeMailer();
  mailer.configured = false;
  const result = await runDailyAgendaSender(
    new MemoryStore([]),
    mailer,
    links,
    NOW,
  );
  assertEquals(result.planned, 0);
});

Deno.test("the result reports deliveries that went late, as counts only", async () => {
  const store = new MemoryStore([]);
  store.lateCount = 2;
  const result = await runDailyAgendaSender(
    store,
    new FakeMailer(),
    links,
    NOW,
  );
  assertEquals(result, {
    planned: 0,
    sent: 0,
    empty: 0,
    ineligible: 0,
    retried: 0,
    failed: 0,
    late: 2,
  });
});
