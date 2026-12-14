import { randomUUID } from "node:crypto";
import type { Entry, EntryKind, SettingValue } from "@lf/shared";
import { test as base, expect, type Page } from "@playwright/test";
import { OWNER } from "../playwright.config";

/** Monday 14 Dec 2026, 09:00 in Singapore. Each test starts at this time unless it sets another. */
export const MONDAY = new Date("2026-12-14T09:00:00+08:00");

/** An ISO time in Singapore time, from a day of December 2026 and an hour. */
export const sgt = (day: number, hour = 8, minute = 0) =>
  `2026-12-${String(day).padStart(2, "0")}T${String(hour).padStart(2, "0")}:${String(minute).padStart(2, "0")}:00.000+08:00`;

export function entry(card: number, rating: number, time: string, kind: EntryKind = "session"): Entry {
  return { id: randomUUID(), card, rating, time, device: "seed", kind };
}

export type Api = {
  headers: Record<string, string>;
  seed: (entries: Entry[]) => Promise<void>;
  settings: (changes: Record<string, SettingValue>) => Promise<void>;
  state: () => Promise<{ entries: Entry[]; settings: Record<string, SettingValue> }>;
};

/** Each test gets its own in-memory database through the x-test-db header, so tests can run in parallel. */
export const test = base.extend<{ api: Api }>({
  api: async ({ playwright, baseURL }, use, info) => {
    const headers = { "Tailscale-User-Login": OWNER, "x-test-db": `${info.testId}-${info.project.name}-${info.retry}` };
    const req = await playwright.request.newContext({ baseURL, extraHTTPHeaders: headers });
    await use({
      headers,
      seed: async (entries) => {
        const r = await req.post("/api/entries", { data: { entries } });
        expect(r.ok()).toBe(true);
      },
      settings: async (changes) => {
        const r = await req.post("/api/settings", {
          data: { changes: Object.entries(changes).map(([key, value]) => ({ key, value })) },
        });
        expect(r.ok()).toBe(true);
      },
      state: async () => (await req.get("/api/state")).json(),
    });
    await req.dispose();
  },
  context: async ({ context, api }, use) => {
    await context.setExtraHTTPHeaders(api.headers);
    await use(context);
  },
  page: async ({ page }, use) => {
    await page.clock.setFixedTime(MONDAY);
    await use(page);
  },
});

export { expect };

/** The problem number of the card on the screen. */
export async function cardNumber(page: Page): Promise<number> {
  const label = await page.locator("article.flashcard").getAttribute("aria-label");
  return Number(label?.replace("Card ", ""));
}

/** Goes from the front to the end of a card: picks the first choice, opens each step, and taps a rating. */
export async function finishCard(page: Page, rating: "Again" | "Hard" | "Good" | "Easy" = "Good") {
  await page.getByRole("button", { name: "Continue" }).click();
  await page.locator(".choices button").first().click();
  await openAllSteps(page);
  await page.getByRole("button", { name: new RegExp(`^${rating}`) }).click();
}

export async function openAllSteps(page: Page) {
  const button = page.getByRole("button", { name: "I have it" });
  while (await button.count()) await button.click();
}

/** The attempted cards of the fixtures, in the order of the backlog. */

import path from "node:path";
import { readContent } from "../lib/content/read";
import { backlogOrder } from "../lib/plan";

export const fixture = readContent(path.resolve(import.meta.dirname, "..", "..", "fixtures", "content"));
/** The 12 attempted cards of the fixtures, in the order that they come as new cards. */
export const backlog = backlogOrder(fixture);
export const patternOf = (n: number) => fixture.cards.find((c) => c.number === n)?.pattern as string;
export const patternName = (id: string) => fixture.patterns.find((p) => p.id === id)?.name as string;

/** Seeds a rating today for the first `count` new cards, so the new cards of today are done. */
export function doneToday(count = 5): Entry[] {
  return backlog.slice(0, count).map((n) => entry(n, 3, sgt(14, 8)));
}

/** Seeds a Good rating on 1 Dec, so the card is due on 14 Dec. */
export function dueCard(card: number): Entry {
  return entry(card, 3, sgt(1, 8));
}
