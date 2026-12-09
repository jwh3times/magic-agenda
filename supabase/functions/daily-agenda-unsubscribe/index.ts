import { createClient } from "npm:@supabase/supabase-js@2.116.0";
import type { Database } from "../../../src/types/database.types.ts";
import { UNSUBSCRIBE_PAGE_URL } from "../_shared/agendaUnsubscribe.ts";
import { createHandler } from "./handler.ts";

// Service role, because there is no session: the verified token is the whole authorization, and
// the only write this function can make is clearing one Account's Daily Agenda hour.
const admin = createClient<Database>(
  Deno.env.get("SUPABASE_URL") ?? "",
  Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "",
  { auth: { persistSession: false, autoRefreshToken: false } },
);

const handler = createHandler({
  secret: Deno.env.get("DAILY_AGENDA_UNSUBSCRIBE_SECRET") ?? "",
  pageUrl: UNSUBSCRIBE_PAGE_URL,
  turnOff: async (accountId) => {
    const { error } = await admin
      .from("user_settings")
      .update({ daily_agenda_hour: null })
      .eq("user_id", accountId);
    if (error) throw new Error(`turn off Daily Agenda: ${error.message}`);
  },
});

Deno.serve(handler);
