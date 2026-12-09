import {
  type AgendaStore,
  type Mailer,
  runDailyAgendaSender,
  type UnsubscribeLinks,
} from "./sender.ts";
import { bearerToken, sameSecret } from "../_shared/bearer.ts";

interface HandlerDependencies {
  secret: string;
  store: () => AgendaStore;
  mailer: () => Mailer;
  unsubscribe: () => UnsubscribeLinks;
  now: () => number;
}

export function createHandler(deps: HandlerDependencies) {
  return async (request: Request): Promise<Response> => {
    if (request.method !== "POST") {
      return new Response("Method Not Allowed", { status: 405 });
    }
    const token = bearerToken(request);
    if (!token || !(await sameSecret(token, deps.secret))) {
      return new Response("Unauthorized", { status: 401 });
    }
    try {
      const result = await runDailyAgendaSender(
        deps.store(),
        deps.mailer(),
        deps.unsubscribe(),
        deps.now(),
      );
      return Response.json(result);
    } catch (error) {
      // Never include addresses, Task titles, Board names, tokens or provider response bodies.
      console.error(
        "Daily Agenda sender failed",
        error instanceof Error ? error.message : "unknown error",
      );
      return new Response("Daily Agenda sender failed", { status: 500 });
    }
  };
}
