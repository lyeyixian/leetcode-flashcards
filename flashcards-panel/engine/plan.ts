import type { Entry, EntryKind } from "./shared.ts";
import type { Card, Pattern, ProblemList } from "./content/types.ts";
import { type CardState, cardStates } from "./fsrs.ts";
import { seededRandom, shuffle } from "./random.ts";
import { endOfDay, startOfDay, startOfWeek } from "./time.ts";

export type Settings = { newCardsPerDay: number; dailyNewProblem: boolean; companies: string[] };

export type PlanContent = {
  cards: Card[];
  patterns: Pick<Pattern, "id" | "problems">[];
  popularLists: ProblemList[];
  companyLists: Record<string, ProblemList>;
};

export type QueueItem = { card: number; kind: EntryKind };

export type DayPlan = {
  /** The cards still to do today, in order. */
  queue: QueueItem[];
  dueCount: number;
  newCount: number;
  /** The earliest due time after today, for the done screen. */
  nextDue: Date | null;
  /** The next 5 cards of the backlog, for `5 more cards`. Empty when the backlog is empty. */
  moreCards: number[];
  /** The card that `New problem` gives, or null when every list is finished. */
  newProblem: number | null;
  states: Map<number, CardState>;
};

const SHUFFLE_SEED = "leetcode-flashcards-v1";
export const MORE_CARDS = 5;

/**
 * The order of the new cards. A seeded shuffle mixes the patterns, and inside each
 * pattern the cards keep the study order of the pattern file, so the first problems
 * that teach the templates come first.
 */
export function backlogOrder(content: Pick<PlanContent, "cards" | "patterns">): number[] {
  const attempted = content.cards.filter((c) => c.source === "attempted");
  const byPattern = new Map<string, number[]>();
  for (const p of content.patterns) {
    const ordered = p.problems.filter((n) => attempted.some((c) => c.number === n));
    const rest = attempted.filter((c) => c.pattern === p.id && !ordered.includes(c.number)).map((c) => c.number);
    byPattern.set(p.id, [...ordered, ...rest]);
  }
  const slots = shuffle(
    attempted.map((c) => c.pattern),
    seededRandom(SHUFFLE_SEED),
  );
  const next = new Map<string, number>();
  return slots.map((pattern) => {
    const i = next.get(pattern) ?? 0;
    next.set(pattern, i + 1);
    return (byPattern.get(pattern) as number[])[i] as number;
  });
}

/** The lists in the order that New problem uses: the popular lists, then the companies in the order of the person. */
export function newProblemLists(content: PlanContent, companies: string[]): ProblemList[] {
  return [
    ...content.popularLists,
    ...companies.map((id) => content.companyLists[id]).filter((l): l is ProblemList => Boolean(l)),
  ];
}

/** The first problem on the lists that has a new card and no rating yet. */
export function nextNewProblem(
  content: PlanContent,
  companies: string[],
  rated: Set<number>,
  skip: Set<number> = new Set(),
): number | null {
  const newCards = new Set(content.cards.filter((c) => c.source === "new").map((c) => c.number));
  for (const list of newProblemLists(content, companies)) {
    for (const n of list.problems) {
      if (newCards.has(n) && !rated.has(n) && !skip.has(n)) return n;
    }
  }
  return null;
}

/** Works out the cards of today from the log, the settings and the content. Nothing here is stored. */
export function planDay(
  content: PlanContent,
  entries: readonly Entry[],
  settings: Settings,
  now: Date,
  extraCards: readonly number[] = [],
  offset = 0,
): DayPlan {
  const states = cardStates(entries);
  const dayStart = startOfDay(now, offset).getTime();
  const dayEnd = endOfDay(now, offset).getTime();
  const today = (e: Entry) => {
    const t = Date.parse(e.time);
    return t >= dayStart && t < dayEnd;
  };

  const known = new Set(content.cards.map((c) => c.number));
  const due: CardState[] = [];
  const again: CardState[] = [];
  let nextDue: Date | null = null;
  for (const s of states.values()) {
    if (!known.has(s.card)) continue;
    if (today(s.last) && s.last.rating === 1) again.push(s);
    else if (s.due.getTime() < dayEnd) due.push(s);
    else if (!nextDue || s.due < nextDue) nextDue = s.due;
  }
  due.sort((a, b) => a.due.getTime() - b.due.getTime() || a.card - b.card);
  again.sort((a, b) => Date.parse(a.last.time) - Date.parse(b.last.time));

  const backlog = backlogOrder(content).filter((n) => !states.has(n));
  const usedToday = [...states.values()].filter((s) => s.first.kind === "session" && today(s.first)).length;
  // A new card that was rated Again today is in `again`, and it still counts as used.
  const newToday = backlog.slice(0, Math.max(0, settings.newCardsPerDay - usedToday));

  const queue: QueueItem[] = [
    ...due.map((s) => ({ card: s.card, kind: "session" as const })),
    ...newToday.map((card) => ({ card, kind: "session" as const })),
  ];

  const rated = new Set(states.keys());
  let dailyCount = 0;
  if (settings.dailyNewProblem) {
    const dailyDone = [...states.values()].some((s) => s.first.kind === "daily" && today(s.first));
    const daily = dailyDone ? null : nextNewProblem(content, settings.companies, rated);
    if (daily !== null) {
      queue.push({ card: daily, kind: "daily" });
      dailyCount = 1;
    }
  }

  for (const n of extraCards) {
    if (!states.has(n) && !queue.some((q) => q.card === n)) queue.push({ card: n, kind: "extra" });
  }
  for (const s of again) queue.push({ card: s.card, kind: "session" });

  const inQueue = new Set(queue.map((q) => q.card));
  const moreCards = backlog.filter((n) => !inQueue.has(n)).slice(0, MORE_CARDS);

  return {
    queue,
    dueCount: due.length + again.length,
    newCount: newToday.length + dailyCount,
    nextDue,
    moreCards,
    newProblem: nextNewProblem(content, settings.companies, rated, inQueue),
    states,
  };
}

export type DeskItem = { card: number; worst: "Again" | "Hard" };

/** Each problem rated Again or Hard since Monday 00:00, the Again ones first. */
export function deskList(entries: readonly Entry[], now: Date): DeskItem[] {
  const from = startOfWeek(now).getTime();
  const worst = new Map<number, { rating: number; time: number }>();
  for (const e of entries) {
    const t = Date.parse(e.time);
    if (t < from || t > now.getTime() || e.rating > 2) continue;
    const w = worst.get(e.card);
    if (!w || e.rating < w.rating || (e.rating === w.rating && t < w.time))
      worst.set(e.card, { rating: e.rating, time: t });
  }
  return [...worst.entries()]
    .sort((a, b) => a[1].rating - b[1].rating || a[1].time - b[1].time)
    .map(([card, w]) => ({ card, worst: w.rating === 1 ? "Again" : "Hard" }));
}

/** The cards that the person saw in a practice session, for the pattern quiz. */
export function seenCards(entries: readonly Entry[]): number[] {
  return [...new Set(entries.map((e) => e.card))];
}
