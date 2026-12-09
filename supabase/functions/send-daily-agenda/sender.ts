import type { AgendaPlan } from "./domain.ts";
import { composeAgendaMessage } from "./message.ts";

export type SkipReason = "empty" | "ineligible" | "failed";

export interface AgendaClaim {
  id: string;
  plan: AgendaPlan;
  /** Send attempts already made for this Account × local date. */
  attemptCount: number;
}

/**
 * The plan as it stands at claim time. `ineligible` means the Account no longer has the Daily
 * Agenda on (or has no confirmed address); `elsewhere` means its window is no longer open for this
 * local date, for example because the hour changed before anything was sent.
 */
export type Replan = { plan: AgendaPlan } | "ineligible" | "elsewhere";

export interface AgendaStore {
  plans(nowMs: number): Promise<AgendaPlan[]>;
  /** Ends every pending delivery whose window has closed. Returns how many. */
  expireLate(nowMs: number): Promise<number>;
  claim(
    plan: AgendaPlan,
    token: string,
    nowMs: number,
  ): Promise<AgendaClaim | null>;
  replan(claim: AgendaClaim, nowMs: number): Promise<Replan>;
  sent(claim: AgendaClaim, token: string, nowMs: number): Promise<void>;
  skip(
    claim: AgendaClaim,
    token: string,
    reason: SkipReason,
    status: number | null,
    nowMs: number,
  ): Promise<void>;
  retry(
    claim: AgendaClaim,
    token: string,
    status: number | null,
    nextAttemptMs: number,
    nowMs: number,
  ): Promise<void>;
  release(claim: AgendaClaim, token: string): Promise<void>;
}

export interface AgendaMessage {
  from: string;
  to: string;
  subject: string;
  html: string;
  text: string;
  headers: Record<string, string>;
  /** Stable for one delivery, so a retry after a lost response cannot send twice. */
  idempotencyKey: string;
}

export interface Mailer {
  /** False when the provider's credential is missing: nothing may be claimed then. */
  readonly configured: boolean;
  send(message: AgendaMessage): Promise<void>;
}

export interface UnsubscribeLinks {
  readonly configured: boolean;
  links(accountId: string): Promise<{ page: string; oneClick: string }>;
}

export class MailFailure extends Error {
  constructor(
    message: string,
    /** The provider's HTTP status, or null when no response arrived. */
    readonly status: number | null,
  ) {
    super(message);
  }
}

export interface SenderResult {
  planned: number;
  sent: number;
  empty: number;
  ineligible: number;
  retried: number;
  failed: number;
  late: number;
}

export async function runDailyAgendaSender(
  store: AgendaStore,
  mailer: Mailer,
  unsubscribe: UnsubscribeLinks,
  nowMs = Date.now(),
): Promise<SenderResult> {
  const result: SenderResult = {
    planned: 0,
    sent: 0,
    empty: 0,
    ineligible: 0,
    retried: 0,
    failed: 0,
    late: 0,
  };
  result.late = await store.expireLate(nowMs);
  const plans = await store.plans(nowMs);
  result.planned = plans.length;
  if (plans.length === 0) return result;
  // Refuse before claiming anything: a claim made without a way to send would burn attempts.
  if (!mailer.configured || !unsubscribe.configured) {
    throw new Error("Daily Agenda sender is not configured");
  }
  for (const planned of plans) {
    const token = crypto.randomUUID();
    const claim = await store.claim(planned, token, nowMs);
    if (!claim) continue;
    const current = await store.replan(claim, nowMs);
    if (current === "elsewhere") {
      await store.release(claim, token);
      continue;
    }
    if (current === "ineligible") {
      await store.skip(claim, token, "ineligible", null, nowMs);
      result.ineligible++;
      continue;
    }
    const fresh = current.plan;
    if (fresh.today.length === 0 && fresh.overdue.length === 0) {
      await store.skip(claim, token, "empty", null, nowMs);
      result.empty++;
      continue;
    }
    const message = composeAgendaMessage(
      fresh,
      await unsubscribe.links(fresh.accountId),
      claim.id,
    );
    try {
      await mailer.send(message);
    } catch (error) {
      const failure = error instanceof MailFailure
        ? error
        : new MailFailure("send failed", null);
      const outcome = await settleFailure(store, claim, token, failure, nowMs);
      result[outcome]++;
      continue;
    }
    await store.sent(claim, token, nowMs);
    result.sent++;
  }
  return result;
}

const MAX_ATTEMPTS = 5;
const FIRST_BACKOFF_MS = 5 * 60_000;

/** No response, a rate limit or a server error may succeed later; anything else will not. */
function transient(status: number | null): boolean {
  return status === null || status === 429 || status >= 500;
}

async function settleFailure(
  store: AgendaStore,
  claim: AgendaClaim,
  token: string,
  failure: MailFailure,
  nowMs: number,
): Promise<"sent" | "retried" | "failed"> {
  // The idempotency key is per delivery. Resend answers 409 when the key was already used for a
  // request that succeeded (a failed request is not stored, and the claim lease rules out one still
  // running), so the Account already has this Daily Agenda.
  if (failure.status === 409) {
    await store.sent(claim, token, nowMs);
    return "sent";
  }
  const attempts = claim.attemptCount + 1;
  const nextAttemptMs = nowMs + FIRST_BACKOFF_MS * 2 ** (attempts - 1);
  if (
    !transient(failure.status) || attempts >= MAX_ATTEMPTS ||
    nextAttemptMs > claim.plan.windowClosesMs
  ) {
    await store.skip(claim, token, "failed", failure.status, nowMs);
    return "failed";
  }
  await store.retry(claim, token, failure.status, nextAttemptMs, nowMs);
  return "retried";
}
