import { integer, sqliteTable, text } from "drizzle-orm/sqlite-core";

/** The rating log. Rows are only added, never changed. */
export const entries = sqliteTable("entries", {
  id: text("id").primaryKey(),
  card: integer("card").notNull(),
  rating: integer("rating").notNull(),
  time: text("time").notNull(),
  device: text("device").notNull(),
  kind: text("kind").notNull(),
  receivedAt: text("received_at").notNull(),
});

/** The synced state. One row for each key, and each change replaces the value. */
export const settings = sqliteTable("settings", {
  key: text("key").primaryKey(),
  value: text("value").notNull(),
  changedAt: text("changed_at").notNull(),
});
