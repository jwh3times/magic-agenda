import { assertEquals } from "jsr:@std/assert@1";
import { signUnsubscribeToken } from "../_shared/agendaUnsubscribe.ts";
import { createHandler } from "./handler.ts";

const SECRET = "test-unsubscribe-secret";
const ACCOUNT = "6f1c1b7e-2f6a-4d8e-9b3a-0c2d4e6f8a10";
const URL_BASE =
  "https://fn.example.test/functions/v1/daily-agenda-unsubscribe";

function setup(secret = SECRET) {
  const turnedOff: string[] = [];
  const handler = createHandler({
    secret,
    pageUrl: "https://magicagenda.app/unsubscribe",
    turnOff: (accountId) => {
      turnedOff.push(accountId);
      return Promise.resolve();
    },
  });
  return { handler, turnedOff };
}

const oneClick = (token: string) =>
  new Request(`${URL_BASE}?token=${encodeURIComponent(token)}`, {
    method: "POST",
    headers: { "content-type": "application/x-www-form-urlencoded" },
    body: "List-Unsubscribe=One-Click",
  });

Deno.test("a valid one-click POST turns the Daily Agenda off, and repeats safely", async () => {
  const { handler, turnedOff } = setup();
  const token = await signUnsubscribeToken(ACCOUNT, SECRET);

  assertEquals((await handler(oneClick(token))).status, 200);
  assertEquals((await handler(oneClick(token))).status, 200);
  assertEquals(turnedOff, [ACCOUNT, ACCOUNT]);
});

Deno.test("opening the link changes nothing and shows the confirm page", async () => {
  const { handler, turnedOff } = setup();
  const token = await signUnsubscribeToken(ACCOUNT, SECRET);
  const response = await handler(
    new Request(`${URL_BASE}?token=${encodeURIComponent(token)}`),
  );

  assertEquals(response.status, 303);
  assertEquals(
    response.headers.get("location"),
    `https://magicagenda.app/unsubscribe?token=${encodeURIComponent(token)}`,
  );
  assertEquals(turnedOff, []);
});

Deno.test("a tampered, foreign or malformed token is refused and reveals nothing", async () => {
  const { handler, turnedOff } = setup();
  const valid = await signUnsubscribeToken(ACCOUNT, SECRET);
  const other = "0a1b2c3d-4e5f-4a6b-8c7d-9e0f1a2b3c4d";
  const foreign = await signUnsubscribeToken(ACCOUNT, "another-secret");
  const swapped = `${other}.${valid.split(".")[1]}`;
  // Correctly signed, but it names no Account: only an Account id may ever be turned off.
  const notAnAccount = await signUnsubscribeToken("not-a-uuid", SECRET);

  const bodies = new Set<string>();
  for (
    const token of [
      foreign,
      swapped,
      notAnAccount,
      "garbage",
      "",
      `${ACCOUNT}.`,
    ]
  ) {
    const response = await handler(oneClick(token));
    assertEquals(response.status, 400);
    bodies.add(await response.text());
  }
  assertEquals(bodies.size, 1);
  assertEquals(turnedOff, []);
});

Deno.test("without its secret the endpoint refuses every token", async () => {
  const { handler, turnedOff } = setup("");
  // A token signed before the secret was unset must not pass an endpoint deployed without it.
  const token = await signUnsubscribeToken(ACCOUNT, SECRET);
  assertEquals((await handler(oneClick(token))).status, 400);
  assertEquals(turnedOff, []);
});

Deno.test("other methods are refused; the page's preflight is answered", async () => {
  const { handler, turnedOff } = setup();
  const put = await handler(new Request(URL_BASE, { method: "PUT" }));
  assertEquals(put.status, 405);
  await put.body?.cancel();

  const preflight = await handler(new Request(URL_BASE, { method: "OPTIONS" }));
  assertEquals(preflight.status, 204);
  assertEquals(preflight.headers.get("access-control-allow-origin"), "*");
  assertEquals(turnedOff, []);
});
