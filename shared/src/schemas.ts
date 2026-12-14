import { z } from "@hono/zod-openapi";

/** The four ratings, as FSRS numbers them. */
export const RATINGS = { Again: 1, Hard: 2, Good: 3, Easy: 4 } as const;
export type RatingName = keyof typeof RATINGS;

/**
 * Where a card came from when it got its rating.
 * - session: a due card or one of the new cards of the day.
 * - extra: a card from `5 more cards`.
 * - new-problem: a card from the `New problem` button.
 * - daily: the card from `Daily new problem`.
 */
export const EntryKind = z.enum(["session", "extra", "new-problem", "daily"]);
export type EntryKind = z.infer<typeof EntryKind>;

/** An ISO 8601 time that keeps the UTC offset of the device, such as 2026-12-14T08:15:00.000+08:00. */
const timeWithOffset = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(\.\d{1,3})?([+-]\d{2}:\d{2}|Z)$/, "an ISO time with a UTC offset");

export const Entry = z
  .object({
    id: z.string().min(8).max(64).openapi({ description: "A random ID that the device makes" }),
    card: z.number().int().positive().openapi({ description: "The LeetCode problem number of the card" }),
    rating: z.number().int().min(1).max(4).openapi({ description: "1 Again, 2 Hard, 3 Good, 4 Easy" }),
    time: timeWithOffset.openapi({ example: "2026-12-14T08:15:00.000+08:00" }),
    device: z.string().min(1).max(64),
    kind: EntryKind,
  })
  .openapi("Entry");
export type Entry = z.infer<typeof Entry>;

/** The synced state: one value for each key. The last change to arrive wins. */
export const SettingValue = z.union([z.string(), z.number(), z.boolean(), z.array(z.string()), z.null()]);
export type SettingValue = z.infer<typeof SettingValue>;

export const SettingChange = z
  .object({ key: z.string().min(1).max(128), value: SettingValue })
  .openapi("SettingChange");
export type SettingChange = z.infer<typeof SettingChange>;

export const State = z
  .object({
    entries: z.array(Entry),
    settings: z.record(z.string(), SettingValue),
  })
  .openapi("State");
export type State = z.infer<typeof State>;

export const AddEntriesBody = z.object({ entries: z.array(Entry).max(1000) }).openapi("AddEntries");
export const AddEntriesResult = z.object({ added: z.number().int() }).openapi("AddEntriesResult");
export const ChangeSettingsBody = z.object({ changes: z.array(SettingChange).max(200) }).openapi("ChangeSettings");
export const ChangeSettingsResult = z.object({ changed: z.number().int() }).openapi("ChangeSettingsResult");
export const ErrorBody = z.object({ error: z.string() }).openapi("Error");
