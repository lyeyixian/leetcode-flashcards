import { OpenAPIHono } from "@hono/zod-openapi";
import { type ApiHandlers, defineApi, type SettingValue } from "@lf/shared";
import { Scalar } from "@scalar/hono-api-reference";
import { asc, sql } from "drizzle-orm";
import type { Context, MiddlewareHandler } from "hono";
import type { Db } from "./db";
import { entries, settings } from "./db/schema";

export type AppOptions = {
  /** The Tailscale login that the API accepts. */
  ownerLogin: string;
  /**
   * Development only: the login to use when a request has no Tailscale header,
   * because `pnpm dev` runs with no Tailscale Serve in front.
   */
  devLogin?: string;
  /** Gives the database for a request. Tests use this to give each test its own database. */
  dbFor: (c: Context) => Db;
};

export const OWNER_HEADER = "Tailscale-User-Login";

/** Accepts a request only when Tailscale Serve says that the owner sent it (ADR-0010). */
export function ownerOnly(ownerLogin: string, devLogin?: string): MiddlewareHandler {
  return async (c, next) => {
    const login = c.req.header(OWNER_HEADER) ?? devLogin;
    if (!ownerLogin || login !== ownerLogin) {
      return c.json({ error: "This site accepts only its owner." }, 403);
    }
    await next();
  };
}

export function createApp({ ownerLogin, devLogin, dbFor }: AppOptions) {
  const handlers: ApiHandlers = {
    getState: (c) => {
      const db = dbFor(c);
      const rows = db.select().from(entries).orderBy(asc(entries.time), asc(entries.id)).all();
      const settingRows = db.select().from(settings).all();
      return c.json(
        {
          entries: rows.map(({ receivedAt: _r, ...e }) => ({ ...e, kind: e.kind as "session" })),
          settings: Object.fromEntries(settingRows.map((s) => [s.key, JSON.parse(s.value) as SettingValue])),
        },
        200,
      );
    },
    addEntries: (c) => {
      const db = dbFor(c);
      const body = c.req.valid("json");
      const now = new Date().toISOString();
      let added = 0;
      db.transaction((tx) => {
        for (const e of body.entries) {
          const r = tx
            .insert(entries)
            .values({ ...e, receivedAt: now })
            .onConflictDoNothing()
            .run();
          added += r.changes;
        }
      });
      return c.json({ added }, 200);
    },
    changeSettings: (c) => {
      const db = dbFor(c);
      const body = c.req.valid("json");
      const now = new Date().toISOString();
      db.transaction((tx) => {
        for (const ch of body.changes) {
          const value = JSON.stringify(ch.value);
          tx.insert(settings)
            .values({ key: ch.key, value, changedAt: now })
            .onConflictDoUpdate({ target: settings.key, set: { value, changedAt: sql`excluded.changed_at` } })
            .run();
        }
      });
      return c.json({ changed: body.changes.length }, 200);
    },
  };

  const auth = ownerOnly(ownerLogin, devLogin);
  const api = defineApi(handlers, [auth]);

  api.doc31("/openapi.json", {
    openapi: "3.1.0",
    info: { title: "LeetCode flashcards Sync API", version: "1.0.0" },
  });
  api.get("/docs", Scalar({ url: "/api/openapi.json", pageTitle: "Sync API" }));

  const app = new OpenAPIHono();
  app.route("/", api);
  app.notFound((c) => c.json({ error: "Not found" }, 404));
  return app;
}
