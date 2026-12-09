/**
 * The Daily Agenda's unsubscribe token (#770), shared by `send-daily-agenda`, which puts it in
 * every email, and `daily-agenda-unsubscribe`, which redeems it.
 *
 * `<accountId>.<HMAC-SHA256(secret, purpose + accountId)>`, base64url. It never expires and grants
 * exactly one thing: turning that Account's Daily Agenda off. A leaked token can therefore do no
 * more than an unsubscribe the owner can undo in Settings. Rotating the secret revokes every
 * outstanding link at once. An empty secret signs and verifies nothing.
 */

/** The app's confirm page: the link every email shows, and where a plain GET is redirected. */
export const UNSUBSCRIBE_PAGE_URL = "https://magicagenda.app/unsubscribe";

const PURPOSE = "magic-agenda/daily-agenda-unsubscribe/v1:";
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/u;

function key(secret: string, usage: KeyUsage): Promise<CryptoKey> {
  return crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    [usage],
  );
}

function toBase64Url(bytes: Uint8Array): string {
  let binary = "";
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(
    /=+$/u,
    "",
  );
}

function fromBase64Url(value: string): Uint8Array<ArrayBuffer> | null {
  if (!/^[A-Za-z0-9_-]+$/u.test(value)) return null;
  try {
    const binary = atob(value.replace(/-/g, "+").replace(/_/g, "/"));
    return Uint8Array.from(binary, (char) => char.charCodeAt(0));
  } catch {
    return null;
  }
}

export async function signUnsubscribeToken(
  accountId: string,
  secret: string,
): Promise<string> {
  if (!secret) throw new Error("unsubscribe secret is not set");
  const mac = await crypto.subtle.sign(
    "HMAC",
    await key(secret, "sign"),
    new TextEncoder().encode(PURPOSE + accountId),
  );
  return `${accountId}.${toBase64Url(new Uint8Array(mac))}`;
}

/** The Account a token names, or null for anything this secret did not sign. */
export async function verifyUnsubscribeToken(
  token: string,
  secret: string,
): Promise<string | null> {
  if (!secret) return null;
  const [accountId, mac, ...rest] = token.split(".");
  if (rest.length > 0 || !accountId || !mac || !UUID.test(accountId)) {
    return null;
  }
  const signature = fromBase64Url(mac);
  if (!signature) return null;
  // `verify` compares in constant time.
  const valid = await crypto.subtle.verify(
    "HMAC",
    await key(secret, "verify"),
    signature,
    new TextEncoder().encode(PURPOSE + accountId),
  );
  return valid ? accountId : null;
}
