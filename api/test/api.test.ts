import { AddEntriesResult, ChangeSettingsResult, type Entry, State } from "@lf/shared";
import { beforeEach, describe, expect, it } from "vitest";
import { createApp, OWNER_HEADER } from "../src/app";
import { type Db, openDb } from "../src/db";

const OWNER = "owner@example.com";
let db: Db;
let app: ReturnType<typeof createApp>;

beforeEach(() => {
  db = openDb(":memory:");
  app = createApp({ ownerLogin: OWNER, dbFor: () => db });
});

function req(path: string, init: RequestInit = {}, login: string | null = OWNER) {
  const headers = new Headers(init.headers);
  if (login) headers.set(OWNER_HEADER, login);
  if (init.body) headers.set("content-type", "application/json");
  return app.request(`/api${path}`, { ...init, headers });
}

const entry = (over: Partial<Entry> = {}): Entry => ({
  id: "entry-0001",
  card: 3,
  rating: 3,
  time: "2026-12-14T08:15:00.000+08:00",
  device: "iphone",
  kind: "session",
  ...over,
});

describe("owner check", () => {
  it("returns 403 with no Tailscale login", async () => {
    const res = await req("/state", {}, null);
    expect(res.status).toBe(403);
  });

  it("returns 403 for a different login", async () => {
    const res = await req("/state", {}, "someone@example.com");
    expect(res.status).toBe(403);
  });

  it("protects the docs too", async () => {
    expect((await req("/docs", {}, null)).status).toBe(403);
    expect((await req("/openapi.json", {}, null)).status).toBe(403);
  });

  it("refuses all requests when OWNER_LOGIN is empty", async () => {
    const open = createApp({ ownerLogin: "", dbFor: () => db });
    const res = await open.request("/api/state", { headers: { [OWNER_HEADER]: "" } });
    expect(res.status).toBe(403);
  });
});

describe("DEV_LOGIN", () => {
  it("lets a request with no header in as the dev login", async () => {
    const dev = createApp({ ownerLogin: OWNER, devLogin: OWNER, dbFor: () => db });
    expect((await dev.request("/api/state")).status).toBe(200);
  });

  it("still refuses a header with a different login", async () => {
    const dev = createApp({ ownerLogin: OWNER, devLogin: OWNER, dbFor: () => db });
    expect((await dev.request("/api/state", { headers: { [OWNER_HEADER]: "x@example.com" } })).status).toBe(403);
  });
});

describe("GET /state", () => {
  it("returns an empty log and no settings at first", async () => {
    const res = await req("/state");
    expect(res.status).toBe(200);
    const body = State.parse(await res.json());
    expect(body).toEqual({ entries: [], settings: {} });
  });
});

describe("POST /entries", () => {
  it("adds new entries and skips known IDs", async () => {
    const send = (entries: Entry[]) => req("/entries", { method: "POST", body: JSON.stringify({ entries }) });
    let res = await send([entry(), entry({ id: "entry-0002", rating: 1 })]);
    expect(res.status).toBe(200);
    expect(AddEntriesResult.parse(await res.json()).added).toBe(2);

    res = await send([entry(), entry({ id: "entry-0003" })]);
    expect(AddEntriesResult.parse(await res.json()).added).toBe(1);

    const state = State.parse(await (await req("/state")).json());
    expect(state.entries.map((e) => e.id).sort()).toEqual(["entry-0001", "entry-0002", "entry-0003"]);
    expect(state.entries[0]).toEqual(entry());
  });

  it("rejects an entry that breaks the schema", async () => {
    const res = await req("/entries", {
      method: "POST",
      body: JSON.stringify({ entries: [{ ...entry(), rating: 5 }] }),
    });
    expect(res.status).toBe(400);
  });

  it("rejects a time with no UTC offset", async () => {
    const res = await req("/entries", {
      method: "POST",
      body: JSON.stringify({ entries: [{ ...entry(), time: "2026-12-14T08:15:00" }] }),
    });
    expect(res.status).toBe(400);
  });
});

describe("POST /settings", () => {
  it("keeps the last change to arrive", async () => {
    const change = (value: unknown) =>
      req("/settings", { method: "POST", body: JSON.stringify({ changes: [{ key: "newCardsPerDay", value }] }) });
    let res = await change(7);
    expect(ChangeSettingsResult.parse(await res.json()).changed).toBe(1);
    res = await change(3);
    expect(res.status).toBe(200);
    await req("/settings", {
      method: "POST",
      body: JSON.stringify({ changes: [{ key: "companies", value: ["google", "stripe"] }] }),
    });
    const state = State.parse(await (await req("/state")).json());
    expect(state.settings).toEqual({ newCardsPerDay: 3, companies: ["google", "stripe"] });
  });

  it("rejects a value of the wrong type", async () => {
    const res = await req("/settings", {
      method: "POST",
      body: JSON.stringify({ changes: [{ key: "x", value: { a: 1 } }] }),
    });
    expect(res.status).toBe(400);
  });
});

describe("docs", () => {
  it("serves the OpenAPI document with each route", async () => {
    const res = await req("/openapi.json");
    expect(res.status).toBe(200);
    const doc = (await res.json()) as { openapi: string; paths: Record<string, unknown> };
    expect(doc.openapi).toBe("3.1.0");
    expect(Object.keys(doc.paths).sort()).toEqual(["/api/entries", "/api/settings", "/api/state"]);
  });

  it("serves the docs page", async () => {
    const res = await req("/docs");
    expect(res.status).toBe(200);
    expect(res.headers.get("content-type")).toContain("text/html");
  });
});
