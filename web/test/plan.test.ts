import path from "node:path";
import type { Entry, EntryKind } from "@lf/shared";
import { describe, expect, it } from "vitest";
import { blankCode } from "@/lib/blanks";
import { patternChoices } from "@/lib/choices";
import { readContent } from "@/lib/content/read";
import { cardStates } from "@/lib/fsrs";
import { backlogOrder, deskList, planDay, type Settings } from "@/lib/plan";
import { isoWithOffset, startOfWeek } from "@/lib/time";
import { firstWrongAnswer } from "@/lib/tree";

const content = readContent(path.resolve(import.meta.dirname, "..", "..", "fixtures", "content"));
const settings: Settings = {
  newCardsPerDay: 5,
  dailyNewProblem: false,
  companies: ["jane-street", "google", "stripe"],
};
let id = 0;
const entry = (card: number, rating: number, time: Date, kind: EntryKind = "session"): Entry => ({
  id: `e-${String(++id).padStart(6, "0")}`,
  card,
  rating,
  time: isoWithOffset(time),
  device: "test",
  kind,
});
const day = (d: number, h = 8) => new Date(2026, 11, d, h, 0, 0);

describe("backlog order", () => {
  const order = backlogOrder(content);
  const patternOf = (n: number) => content.cards.find((c) => c.number === n)?.pattern;

  it("holds each attempted card one time", () => {
    expect([...order].sort((a, b) => a - b)).toEqual(
      content.cards.filter((c) => c.source === "attempted").map((c) => c.number),
    );
  });

  it("keeps the study order inside each pattern", () => {
    for (const p of content.patterns) {
      expect(order.filter((n) => patternOf(n) === p.id)).toEqual(p.problems);
    }
  });

  it("mixes the patterns in the first 5", () => {
    const first = order.slice(0, 5);
    expect(new Set(first.map(patternOf)).size).toBeGreaterThan(1);
    const listOrder = content.patterns.flatMap((p) => p.problems).slice(0, 5);
    expect(first).not.toEqual(listOrder);
  });
});

describe("planDay", () => {
  it("gives 5 new cards on the first day, with no due cards", () => {
    const plan = planDay(content, [], settings, day(14));
    expect(plan.dueCount).toBe(0);
    expect(plan.newCount).toBe(5);
    expect(plan.queue.map((q) => q.card)).toEqual(backlogOrder(content).slice(0, 5));
  });

  it("puts all due cards before the new cards, with no limit", () => {
    const order = backlogOrder(content);
    const entries = order.slice(0, 8).map((n) => entry(n, 3, day(1)));
    const plan = planDay(content, entries, { ...settings, newCardsPerDay: 2 }, day(14));
    expect(plan.dueCount).toBe(8);
    expect(plan.newCount).toBe(2);
    expect(plan.queue.slice(0, 8).every((q) => order.slice(0, 8).includes(q.card))).toBe(true);
    expect(plan.queue.slice(8).map((q) => q.card)).toEqual(order.slice(8, 10));
  });

  it("brings an Again card back at the end of the same day", () => {
    const order = backlogOrder(content);
    const entries = [entry(order[0] as number, 1, day(14, 8))];
    const plan = planDay(content, entries, settings, day(14, 9));
    expect(plan.queue.at(-1)?.card).toBe(order[0]);
    expect(plan.newCount).toBe(4);
  });

  it("does not count a card from 5 more cards or New problem against the new cards", () => {
    const order = backlogOrder(content);
    const entries = [entry(order[0] as number, 3, day(14), "extra"), entry(901, 3, day(14), "new-problem")];
    const plan = planDay(content, entries, settings, day(14, 9));
    expect(plan.newCount).toBe(5);
  });

  it("starts the next day with the new cards that were not reached", () => {
    const order = backlogOrder(content);
    const entries = order.slice(0, 2).map((n) => entry(n, 3, day(14, 8)));
    const plan = planDay(content, entries, settings, day(15, 0));
    expect(plan.queue.filter((q) => !entries.some((e) => e.card === q.card)).map((q) => q.card)).toEqual(
      order.slice(2, 7),
    );
  });

  it("offers the next 5 cards of the backlog after the day is done", () => {
    const order = backlogOrder(content);
    const entries = order.slice(0, 5).map((n) => entry(n, 3, day(14, 8)));
    const plan = planDay(content, entries, settings, day(14, 9));
    expect(plan.queue).toEqual([]);
    expect(plan.moreCards).toEqual(order.slice(5, 10));
    const more = planDay(content, entries, settings, day(14, 9), plan.moreCards);
    expect(more.queue.map((q) => q.kind)).toEqual(["extra", "extra", "extra", "extra", "extra"]);
  });

  it("takes new problems from the popular lists first, then the companies in order", () => {
    let entries: Entry[] = [];
    const got: (number | null)[] = [];
    for (let i = 0; i < 5; i++) {
      const plan = planDay(content, entries, settings, day(14));
      got.push(plan.newProblem);
      if (plan.newProblem) entries = [...entries, entry(plan.newProblem, 3, day(14), "new-problem")];
    }
    // Blind 75 gives 901 and 902 (101 and 201 are attempted). NeetCode 150 gives 903. Google gives 906 and 904. 905 has no card.
    expect(got).toEqual([901, 902, 903, 906, 904]);
    const all = [901, 902, 903, 904, 906].map((n) => entry(n, 3, day(14), "new-problem"));
    expect(planDay(content, all, settings, day(14)).newProblem).toBeNull();
  });

  it("follows the order of the company list", () => {
    const entries = [901, 902, 903].map((n) => entry(n, 3, day(10)));
    expect(planDay(content, entries, settings, day(14)).newProblem).toBe(906);
    const plan = planDay(content, entries, { ...settings, companies: ["stripe", "google"] }, day(14));
    expect(plan.newProblem).toBe(904);
    const none = planDay(content, entries, { ...settings, companies: [] }, day(14));
    expect(none.newProblem).toBeNull();
  });

  it("adds one daily new problem when the setting is on", () => {
    const plan = planDay(content, [], { ...settings, dailyNewProblem: true }, day(14));
    expect(plan.queue.at(-1)).toEqual({ card: 901, kind: "daily" });
    const done = planDay(
      content,
      [entry(901, 3, day(14), "daily")],
      { ...settings, dailyNewProblem: true },
      day(14, 9),
    );
    expect(done.queue.some((q) => q.kind === "daily")).toBe(false);
  });

  it("gives the next due date when today is done", () => {
    const order = backlogOrder(content);
    const entries = order.map((n) => entry(n, 3, day(14)));
    const plan = planDay(content, entries, settings, day(14, 9));
    expect(plan.queue).toEqual([]);
    expect(plan.moreCards).toEqual([]);
    expect(plan.nextDue?.getTime()).toBeGreaterThan(day(15, 0).getTime());
  });
});

describe("FSRS", () => {
  it("makes a Hard card due before an Easy card", () => {
    const s = cardStates([entry(101, 2, day(14)), entry(102, 4, day(14))]);
    expect(s.get(101)?.due.getTime()).toBeLessThan(s.get(102)?.due.getTime() as number);
  });

  it("makes each gap longer after each Good or Easy", () => {
    const log: Entry[] = [entry(101, 3, day(1))];
    let gap = cardStates(log).get(101)?.gapDays as number;
    for (const rating of [3, 4, 3, 3]) {
      const due = cardStates(log).get(101)?.due as Date;
      log.push(entry(101, rating, due));
      const next = cardStates(log).get(101)?.gapDays as number;
      expect(next).toBeGreaterThan(gap);
      gap = next;
    }
  });
});

describe("desk list", () => {
  it("holds Again and Hard ratings since Monday, Again first", () => {
    const now = day(17); // Thursday 17 Dec 2026
    const monday = startOfWeek(now);
    expect(monday.getDate()).toBe(14);
    const entries = [
      entry(101, 2, day(14)),
      entry(102, 1, day(15)),
      entry(101, 2, day(16)),
      entry(103, 3, day(16)),
      entry(104, 1, day(13)), // Sunday, last week
    ];
    expect(deskList(entries, now)).toEqual([
      { card: 102, worst: "Again" },
      { card: 101, worst: "Hard" },
    ]);
  });
});

describe("blanks", () => {
  it("hides the loop condition and an update", () => {
    const parts = blankCode("best = 0\nfor x in nums:\n    while bad(x):\n        drop()\n    best = max(best, x)");
    const hidden = parts
      .flat()
      .filter((p) => p.blank)
      .map((p) => p.text);
    expect(hidden).toEqual(["bad(x)", "max(best, x)"]);
    expect(parts.map((l) => l.map((p) => p.text).join(""))).toEqual([
      "best = 0",
      "for x in nums:",
      "    while bad(x):",
      "        drop()",
      "    best = max(best, x)",
    ]);
  });
});

describe("pattern choices", () => {
  it("holds the right pattern and its 3 look-alikes", () => {
    const c = patternChoices("sliding-window", content.patterns, 301).map((p) => p.id);
    expect(c.sort()).toEqual(["arrays-and-hashing", "sliding-window", "stack", "two-pointers"]);
  });
});

describe("decision tree", () => {
  it("finds the first wrong answer", () => {
    const right = content.cards.find((c) => c.number === 401)?.treePath ?? [];
    expect(right).toEqual(["no", "no", "yes"]);
    expect(firstWrongAnswer(content.tree, ["no", "yes"], right)?.question.id).toBe("pairs");
    expect(firstWrongAnswer(content.tree, right, right)).toBeNull();
  });
});
