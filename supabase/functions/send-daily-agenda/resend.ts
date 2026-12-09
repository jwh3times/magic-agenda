import {
  signUnsubscribeToken,
  UNSUBSCRIBE_PAGE_URL,
} from "../_shared/agendaUnsubscribe.ts";
import {
  type AgendaMessage,
  type Mailer,
  MailFailure,
  type UnsubscribeLinks,
} from "./sender.ts";

const SEND_URL = "https://api.resend.com/emails";
const TIMEOUT_MS = 15_000;

/**
 * Resend's HTTP send API. The response body is never read: an error body can echo the request,
 * and the status is all the sender needs. A timeout or network failure is a failure with no
 * status, which the sender retries.
 */
export function resendMailer(
  apiKey: string,
  fetchImpl: typeof fetch = fetch,
): Mailer {
  return {
    configured: apiKey !== "",
    async send(message: AgendaMessage): Promise<void> {
      let response: Response;
      try {
        response = await fetchImpl(SEND_URL, {
          method: "POST",
          headers: {
            authorization: `Bearer ${apiKey}`,
            "content-type": "application/json",
            "idempotency-key": message.idempotencyKey,
          },
          body: JSON.stringify({
            from: message.from,
            to: [message.to],
            subject: message.subject,
            html: message.html,
            text: message.text,
            headers: message.headers,
          }),
          signal: AbortSignal.timeout(TIMEOUT_MS),
        });
      } catch {
        throw new MailFailure("no response from the provider", null);
      }
      await response.body?.cancel();
      if (!response.ok) {
        throw new MailFailure(
          `provider answered ${response.status}`,
          response.status,
        );
      }
    },
  };
}

/** Links built for every email: the app's confirm page, and the function mail apps POST to. */
export function signedLinks(
  secret: string,
  functionsUrl: string,
): UnsubscribeLinks {
  return {
    configured: secret !== "" && functionsUrl !== "",
    async links(accountId: string) {
      const token = encodeURIComponent(
        await signUnsubscribeToken(accountId, secret),
      );
      return {
        page: `${UNSUBSCRIBE_PAGE_URL}?token=${token}`,
        oneClick: `${functionsUrl}/daily-agenda-unsubscribe?token=${token}`,
      };
    },
  };
}
