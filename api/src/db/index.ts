import { fileURLToPath } from "node:url";
import Database from "better-sqlite3";
import { type BetterSQLite3Database, drizzle } from "drizzle-orm/better-sqlite3";
import { migrate } from "drizzle-orm/better-sqlite3/migrator";
import * as schema from "./schema";

export type Db = BetterSQLite3Database<typeof schema>;

const defaultMigrations = fileURLToPath(new URL("../../drizzle", import.meta.url));

/** Opens the SQLite file, or an in-memory database for ":memory:", and runs the migrations. */
export function openDb(path: string, migrationsFolder = process.env.MIGRATIONS_PATH ?? defaultMigrations): Db {
  const sqlite = new Database(path);
  sqlite.pragma("journal_mode = WAL");
  sqlite.pragma("busy_timeout = 5000");
  const db = drizzle(sqlite, { schema });
  migrate(db, { migrationsFolder });
  return db;
}

export { schema };
