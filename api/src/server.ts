import { serve } from "@hono/node-server";
import type { Context } from "hono";
import { createApp } from "./app";
import { type Db, openDb } from "./db";

const ownerLogin = process.env.OWNER_LOGIN ?? "";
if (!ownerLogin) {
  console.error("OWNER_LOGIN is not set. The API refuses all requests.");
}

// DEV_LOGIN lets `pnpm dev` work with no Tailscale Serve. A production build never reads it.
const devLogin = process.env.NODE_ENV === "production" ? undefined : process.env.DEV_LOGIN || undefined;
if (devLogin) console.warn(`DEV_LOGIN is on. A request with no Tailscale login counts as ${devLogin}.`);

const port = Number(process.env.API_PORT ?? 8787);
const hostname = process.env.API_HOST ?? "127.0.0.1";

let dbFor: (c: Context) => Db;
if (process.env.TEST_MODE === "1") {
  // Each value of the x-test-db header gets its own in-memory database, so browser tests can run in parallel.
  const dbs = new Map<string, Db>();
  dbFor = (c) => {
    const key = c.req.header("x-test-db") ?? "default";
    let db = dbs.get(key);
    if (!db) {
      db = openDb(":memory:");
      dbs.set(key, db);
    }
    return db;
  };
  console.warn("TEST_MODE is on. The API keeps its data in memory.");
} else {
  const db = openDb(process.env.DATABASE_PATH ?? "./data/progress.db");
  dbFor = () => db;
}

const app = createApp({ ownerLogin, devLogin, dbFor });
const server = serve({ fetch: app.fetch, port, hostname }, (info) => {
  console.log(`Sync API on http://${info.address}:${info.port}`);
});

// Stop at once on Ctrl+C or a stop signal, so `pnpm dev` and `docker stop` do not wait.
for (const signal of ["SIGINT", "SIGTERM"] as const) {
  process.on(signal, () => {
    server.close();
    process.exit(0);
  });
}
