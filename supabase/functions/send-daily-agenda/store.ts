import {
  createClient,
  type SupabaseClient,
} from "npm:@supabase/supabase-js@2.116.0";
import type { Database } from "../../../src/types/database.types.ts";
import { type AgendaPlan, type AgendaRow, planDailyAgendas } from "./domain.ts";
import type { AgendaClaim, AgendaStore, Replan, SkipReason } from "./sender.ts";

type Client = SupabaseClient<Database>;
const CLAIM_MS = 4 * 60_000;
const PAGE_SIZE = 1000;

/**
 * A row of `daily_agenda_candidate_rows()`. The generated type calls every column non-null, but
 * the Task columns are null on the one row offered for an Account with no Task.
 */
interface CandidateRow {
  account_id: string;
  email: string;
  timezone: string;
  agenda_hour: number;
  board_id: string | null;
  board_name: string | null;
  task_id: string | null;
  task_title: string | null;
  task_day: string | null;
  task_at_time: string | null;
  task_status: string | null;
  recur_freq: string | null;
  recur_parent_id: string | null;
  task_order: number | null;
}

function toRow(row: CandidateRow): AgendaRow {
  const account = {
    accountId: row.account_id,
    email: row.email,
    timezone: row.timezone,
    hour: row.agenda_hour,
  };
  if (row.task_id === null || row.task_day === null) {
    return { account, task: null };
  }
  return {
    account,
    task: {
      id: row.task_id,
      boardId: row.board_id ?? "",
      boardName: row.board_name ?? "",
      title: row.task_title ?? "",
      day: row.task_day,
      atTime: row.task_at_time,
      status: row.task_status ?? "todo",
      recurFreq: row.recur_freq ?? "none",
      recurParentId: row.recur_parent_id,
      order: row.task_order ?? 0,
    },
  };
}

export class SupabaseAgendaStore implements AgendaStore {
  constructor(private readonly client: Client) {}

  /**
   * Every candidate row or an error, never a partial answer: PostgREST caps a response at
   * `max_rows` without saying so, and a truncated answer would send an Account an agenda missing
   * Tasks. Same paging discipline as the Reminder sender's candidates.
   */
  private async rows(accountId?: string): Promise<AgendaRow[]> {
    const incomplete = () =>
      new Error("load Daily Agenda candidates: incomplete answer");
    const rows: AgendaRow[] = [];
    const seen = new Set<string>();
    let expected: number | null = null;
    for (;;) {
      let query = this.client
        .rpc("daily_agenda_candidate_rows", undefined, { count: "exact" });
      if (accountId) query = query.eq("account_id", accountId);
      const result = await query
        .order("account_id", { ascending: true })
        .order("task_id", { ascending: true })
        .range(rows.length, rows.length + PAGE_SIZE - 1)
        .returns<CandidateRow[]>();
      if (result.error) {
        throw new Error(
          `load Daily Agenda candidates: ${result.error.message}`,
        );
      }
      if (result.count === null || result.data === null) throw incomplete();
      expected ??= result.count;
      if (result.count !== expected) throw incomplete();
      for (const row of result.data) {
        const key = `${row.account_id}|${row.task_id ?? ""}`;
        if (seen.has(key)) throw incomplete();
        seen.add(key);
        rows.push(toRow(row));
      }
      if (rows.length === expected) return rows;
      if (rows.length > expected || result.data.length === 0) {
        throw incomplete();
      }
    }
  }

  async plans(nowMs: number): Promise<AgendaPlan[]> {
    return planDailyAgendas(await this.rows(), nowMs);
  }

  async expireLate(nowMs: number): Promise<number> {
    const now = new Date(nowMs).toISOString();
    const result = await this.client
      .from("daily_agenda_deliveries")
      .update({ skipped_at: now, skip_reason: "late" })
      .is("sent_at", null)
      .is("skipped_at", null)
      .lt("window_closes_at", now)
      .or(`claim_expires_at.is.null,claim_expires_at.lt.${now}`)
      .select("id");
    if (result.error) {
      throw new Error(`expire late deliveries: ${result.error.message}`);
    }
    return result.data?.length ?? 0;
  }

  async claim(
    plan: AgendaPlan,
    token: string,
    nowMs: number,
  ): Promise<AgendaClaim | null> {
    const window = {
      window_opens_at: new Date(plan.windowOpensMs).toISOString(),
      window_closes_at: new Date(plan.windowClosesMs).toISOString(),
    };
    const now = new Date(nowMs).toISOString();
    // `next_attempt_at` comes from the sender's clock, not the column default: the database's
    // `now()` runs later than `nowMs`, and the claim below would refuse its own new row.
    const inserted = await this.client.from("daily_agenda_deliveries").upsert(
      {
        account_id: plan.accountId,
        local_date: plan.localDate,
        next_attempt_at: now,
        ...window,
      },
      { onConflict: "account_id,local_date", ignoreDuplicates: true },
    );
    if (inserted.error) {
      throw new Error(`ensure delivery: ${inserted.error.message}`);
    }
    // The window is rewritten on every claim: an hour changed before anything went moves it.
    const claimed = await this.client
      .from("daily_agenda_deliveries")
      .update({
        ...window,
        claim_token: token,
        claimed_at: now,
        claim_expires_at: new Date(nowMs + CLAIM_MS).toISOString(),
      })
      .eq("account_id", plan.accountId)
      .eq("local_date", plan.localDate)
      .is("sent_at", null)
      .is("skipped_at", null)
      .lte("next_attempt_at", now)
      .or(`claim_expires_at.is.null,claim_expires_at.lt.${now}`)
      .select("id, attempt_count")
      .maybeSingle();
    if (claimed.error) {
      throw new Error(`claim delivery: ${claimed.error.message}`);
    }
    return claimed.data
      ? { id: claimed.data.id, plan, attemptCount: claimed.data.attempt_count }
      : null;
  }

  async replan(claim: AgendaClaim, nowMs: number): Promise<Replan> {
    const rows = await this.rows(claim.plan.accountId);
    if (rows.length === 0) return "ineligible";
    const current = planDailyAgendas(rows, nowMs).find((plan) =>
      plan.localDate === claim.plan.localDate
    );
    return current ? { plan: current } : "elsewhere";
  }

  /** Every write after the claim names the claim's token, so a lost lease writes nothing. */
  private async settle(
    claim: AgendaClaim,
    token: string,
    values: Database["public"]["Tables"]["daily_agenda_deliveries"]["Update"],
    operation: string,
  ): Promise<void> {
    const result = await this.client
      .from("daily_agenda_deliveries")
      .update({
        ...values,
        claim_token: null,
        claimed_at: null,
        claim_expires_at: null,
      })
      .eq("id", claim.id)
      .eq("claim_token", token)
      .select("id")
      .maybeSingle();
    if (result.error) throw new Error(`${operation}: ${result.error.message}`);
    if (!result.data) throw new Error(`${operation}: claim lost`);
  }

  sent(claim: AgendaClaim, token: string, nowMs: number): Promise<void> {
    return this.settle(
      claim,
      token,
      { sent_at: new Date(nowMs).toISOString() },
      "record sent",
    );
  }

  skip(
    claim: AgendaClaim,
    token: string,
    reason: SkipReason,
    status: number | null,
    nowMs: number,
  ): Promise<void> {
    return this.settle(claim, token, {
      skipped_at: new Date(nowMs).toISOString(),
      skip_reason: reason,
      last_status_code: status,
    }, "record skip");
  }

  retry(
    claim: AgendaClaim,
    token: string,
    status: number | null,
    nextAttemptMs: number,
    _nowMs: number,
  ): Promise<void> {
    return this.settle(claim, token, {
      attempt_count: claim.attemptCount + 1,
      next_attempt_at: new Date(nextAttemptMs).toISOString(),
      last_status_code: status,
    }, "record retry");
  }

  release(claim: AgendaClaim, token: string): Promise<void> {
    return this.settle(claim, token, {}, "release delivery");
  }
}

export function productionStore(): SupabaseAgendaStore {
  const url = Deno.env.get("SUPABASE_URL");
  const key = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  if (!url || !key) {
    throw new Error("Supabase service configuration is missing.");
  }
  return new SupabaseAgendaStore(
    createClient<Database>(url, key, {
      auth: { persistSession: false, autoRefreshToken: false },
    }),
  );
}
