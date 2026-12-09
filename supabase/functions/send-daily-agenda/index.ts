import { createHandler } from "./handler.ts";
import { resendMailer, signedLinks } from "./resend.ts";
import { productionStore } from "./store.ts";

const supabaseUrl = Deno.env.get("SUPABASE_URL") ?? "";

const handler = createHandler({
  secret: Deno.env.get("REMINDER_CRON_SECRET") ?? "",
  store: productionStore,
  mailer: () => resendMailer(Deno.env.get("RESEND_API_KEY") ?? ""),
  unsubscribe: () =>
    signedLinks(
      Deno.env.get("DAILY_AGENDA_UNSUBSCRIBE_SECRET") ?? "",
      supabaseUrl ? `${supabaseUrl}/functions/v1` : "",
    ),
  now: Date.now,
});

Deno.serve(handler);
