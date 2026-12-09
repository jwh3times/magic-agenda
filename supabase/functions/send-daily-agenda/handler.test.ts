import { assertEquals } from "jsr:@std/assert@1";
import { createHandler } from "./handler.ts";
import type { AgendaStore, Mailer, UnsubscribeLinks } from "./sender.ts";

const unused = () => {
  throw new Error("dependency should not be created");
};

Deno.test("the sender requires POST and the cron bearer secret", async () => {
  const handler = createHandler({
    secret: "expected",
    store: unused,
    mailer: unused,
    unsubscribe: unused,
    now: () => 0,
  });
  const status = async (init: RequestInit) =>
    (await handler(new Request("http://localhost/", init))).status;

  assertEquals(await status({ method: "GET" }), 405);
  assertEquals(await status({ method: "POST" }), 401);
  assertEquals(
    await status({
      method: "POST",
      headers: { authorization: "Bearer wrong" },
    }),
    401,
  );
});

Deno.test("an unset secret refuses even an empty bearer", async () => {
  const handler = createHandler({
    secret: "",
    store: unused,
    mailer: unused,
    unsubscribe: unused,
    now: () => 0,
  });
  const response = await handler(
    new Request("http://localhost/", {
      method: "POST",
      headers: { authorization: "Bearer " },
    }),
  );
  assertEquals(response.status, 401);
});

Deno.test("an authenticated run answers with aggregate counts only", async () => {
  const store = {
    expireLate: () => Promise.resolve(0),
    plans: () => Promise.resolve([]),
  } as unknown as AgendaStore;
  const mailer: Mailer = { configured: true, send: () => Promise.resolve() };
  const links: UnsubscribeLinks = {
    configured: true,
    links: () => Promise.resolve({ page: "", oneClick: "" }),
  };
  const handler = createHandler({
    secret: "expected",
    store: () => store,
    mailer: () => mailer,
    unsubscribe: () => links,
    now: () => 0,
  });
  const response = await handler(
    new Request("http://localhost/", {
      method: "POST",
      headers: { authorization: "Bearer expected" },
    }),
  );
  assertEquals(response.status, 200);
  assertEquals(await response.json(), {
    planned: 0,
    sent: 0,
    empty: 0,
    ineligible: 0,
    retried: 0,
    failed: 0,
    late: 0,
  });
});

Deno.test("a failed run answers 500 without detail", async () => {
  const store = {
    expireLate: () => Promise.reject(new Error("expire late deliveries: boom")),
  } as unknown as AgendaStore;
  const mailer: Mailer = { configured: true, send: () => Promise.resolve() };
  const links: UnsubscribeLinks = {
    configured: true,
    links: () => Promise.resolve({ page: "", oneClick: "" }),
  };
  const errors: unknown[][] = [];
  const original = console.error;
  console.error = (...args: unknown[]) => errors.push(args);
  try {
    const handler = createHandler({
      secret: "expected",
      store: () => store,
      mailer: () => mailer,
      unsubscribe: () => links,
      now: () => 0,
    });
    const response = await handler(
      new Request("http://localhost/", {
        method: "POST",
        headers: { authorization: "Bearer expected" },
      }),
    );
    assertEquals(response.status, 500);
    assertEquals(await response.text(), "Daily Agenda sender failed");
  } finally {
    console.error = original;
  }
  assertEquals(errors.length, 1);
});
