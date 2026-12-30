// Shared by the tests: made-up databases in temporary folders, never the real one.
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { DatabaseSync } from "node:sqlite";
import { flashcardsIn, type Rating } from "../flashcards.ts";

// CARDS comes from the environment where there is no places.ts with a real folder, such as on GitHub.
export const CARDS: string = process.env.CARDS ?? (await import("../places.ts")).CARDS;
export const KL = 480;
export const DAY = 86_400_000;
export const MONDAY = Date.parse("2027-01-04T00:00:00Z"); // 8 AM in Kuala Lumpur

export const folder = () => join(mkdtempSync(join(tmpdir(), "flashcards-")), "data");
export const rows = (dir: string, file = "flashcards.sqlite") => {
  const db = new DatabaseSync(join(dir, file), { readOnly: true });
  const all = db.prepare("select * from ratings order by rowid").all() as Record<string, unknown>[];
  db.close();
  return all;
};

/** A flashcards store with a clock the test moves, and a short way to practise. */
export function practice(dir = folder(), cards = CARDS) {
  const clock = { now: MONDAY };
  const f = flashcardsIn(dir, cards, () => clock.now);
  let id = 0;
  const rate = (card: number, rating: number, more: Partial<Rating> = {}, extra: number[] = []) =>
    f.rate({ id: `r${clock.now}-${id++}`, card: `leetcode/${card}`, rating, time: new Date(clock.now).toISOString(), device: "iPhone", kind: "session", ...more }, { offset: KL, extra });
  const today = async (extra: number[] = []) => (await f.session({ offset: KL, extra })).items.map((i) => i.card.number);
  const deck = async () => (await f.start({ offset: KL })).decks[0]!;
  const later = (days: number) => void (clock.now += days * DAY);
  return { dir, f, clock, rate, today, deck, later };
}
