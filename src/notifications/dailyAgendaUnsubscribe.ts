/**
 * The `/unsubscribe` page's seam to the `daily-agenda-unsubscribe` Edge Function (#770).
 *
 * The token reaches the page only through `/auth-token-bootstrap.js`, which captured it into
 * closure memory and scrubbed it from the address bar before any other script could read the URL.
 * It is never stored: a reload of the page has nothing to send, and the email's link is the way
 * back.
 *
 * The request carries no session and no API key. The signed token is the whole authorization, the
 * function's gateway JWT check is off, and it can do exactly one thing with a valid token: turn that
 * Account's Daily Agenda off. It is the same POST a mail app sends for RFC 8058 one-click
 * unsubscribe, which is why the function never reads the body.
 */

interface UnsubscribeCapture {
  read(): string | null
}

declare global {
  interface Window {
    __magicAgendaUnsubscribeCapture?: UnsubscribeCapture
  }
}

const FUNCTION_PATH = '/functions/v1/daily-agenda-unsubscribe'

/** The token the bootstrap captured from this page load's `/unsubscribe?token=`, if any. */
export function capturedUnsubscribeToken(): string | null {
  return window.__magicAgendaUnsubscribeCapture?.read() ?? null
}

/** `off` is done (and repeats safely); `invalid` will never work; `failed` is worth a retry. */
export type UnsubscribeOutcome = 'off' | 'invalid' | 'failed'

export async function turnOffDailyAgenda(
  token: string,
  base: string = import.meta.env.VITE_SUPABASE_URL,
): Promise<UnsubscribeOutcome> {
  const url = `${base.replace(/\/+$/, '')}${FUNCTION_PATH}?token=${encodeURIComponent(token)}`
  try {
    // No custom headers, so the browser sends it without a CORS preflight.
    const response = await fetch(url, { method: 'POST', credentials: 'omit' })
    if (response.ok) return 'off'
    // The function answers 400 for every token it cannot verify, saying nothing else.
    return response.status === 400 ? 'invalid' : 'failed'
  } catch {
    return 'failed'
  }
}
