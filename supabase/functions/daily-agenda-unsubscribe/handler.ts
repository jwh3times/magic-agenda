import { verifyUnsubscribeToken } from "../_shared/agendaUnsubscribe.ts";
import { corsHeaders } from "../_shared/cors.ts";

interface HandlerDependencies {
  /** The signing secret. Empty refuses every token. */
  secret: string;
  /** The app's confirm page, where a plain GET of the link is sent. */
  pageUrl: string;
  /** Turns the Account's Daily Agenda off. Idempotent; an unknown Account is not an error. */
  turnOff: (accountId: string) => Promise<void>;
}

const INVALID = "This link is not valid.";

/**
 * The Daily Agenda's unsubscribe endpoint (#770). Public: there is no session, so the signed token
 * is the whole capability, and it can only turn the Daily Agenda off.
 *
 * Only POST acts: the RFC 8058 one-click request a mail app sends, or the confirm page's button.
 * A GET, which mail scanners and link previewers issue on their own, is redirected to the confirm
 * page and changes nothing. The body is not read: the token in the URL is what authorizes, and a
 * refusal says the same thing for every bad token, so it cannot reveal whether an Account exists.
 */
export function createHandler(deps: HandlerDependencies) {
  return async (request: Request): Promise<Response> => {
    if (request.method === "OPTIONS") {
      return new Response(null, { status: 204, headers: corsHeaders });
    }
    const token = new URL(request.url).searchParams.get("token") ?? "";
    if (request.method === "GET") {
      const page = new URL(deps.pageUrl);
      if (token) page.searchParams.set("token", token);
      return new Response(null, {
        status: 303,
        headers: { location: page.toString() },
      });
    }
    if (request.method !== "POST") {
      return new Response("Method Not Allowed", {
        status: 405,
        headers: corsHeaders,
      });
    }
    const accountId = await verifyUnsubscribeToken(token, deps.secret);
    if (!accountId) {
      return new Response(INVALID, { status: 400, headers: corsHeaders });
    }
    try {
      await deps.turnOff(accountId);
    } catch (error) {
      // Never log the token or the Account id.
      console.error(
        "Daily Agenda unsubscribe failed",
        error instanceof Error ? error.message : "unknown error",
      );
      return new Response("Something went wrong. Try again.", {
        status: 500,
        headers: corsHeaders,
      });
    }
    return new Response("The Daily Agenda is off.", {
      status: 200,
      headers: corsHeaders,
    });
  };
}
