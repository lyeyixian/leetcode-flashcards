import { flashcardsIn, type Day, type Rating } from "./flashcards.ts";
import type { Said } from "./learned.ts";
import { CARDS, LEARNED, RATINGS } from "./places.ts";

type LearnedDay = { offset: number; extra?: string[] };
let open: ReturnType<typeof flashcardsIn> | null = null;
/** Opened on first use, so a missing or damaged database is told on the screen, and a copy put back is picked up. */
const store = () => {
  if (open && !open.there()) { open.close(); open = null; }
  return (open ??= flashcardsIn(RATINGS, CARDS, Date.now, LEARNED));
};
/** A fault here is an answer. The panel then knows a call that throws is the signal. */
const answer = <I, T>(run: (input: I) => Promise<T>) => async (input: unknown) => {
  try { return { ok: await run(input as I) }; }
  catch (e) { return { failed: (e as Error).message }; }
};

export const actions = {
  start: answer((day: Day) => store().start(day)),
  session: answer((day: Day) => store().session(day)),
  rate: answer(({ rating, ...day }: Day & { rating: Rating }) => store().rate(rating, day)),
  setNewCards: answer((input: { cards: number }) => store().setNewCards(input)),
  learnedSession: answer((day: LearnedDay) => store().learned.session(day)),
  learnedRate: answer(({ rating, ...day }: LearnedDay & { rating: Rating }) => store().learned.rate(rating, day)),
  setCards: answer((input: { cards: number }) => store().learned.setCards(input)),
  ideas: answer(() => store().learned.list()),
  idea: answer((input: { name: string }) => store().learned.idea(input)),
  choose: answer((input: { id: string; name: string; choice: "in" | "out" }) => store().learned.choose(input)),
  explain: answer((input: Said) => store().learned.explain(input)),
  tick: answer((input: Omit<Said, "words"> & { said: number[] }) => store().learned.tick(input)),
};
export const background = {
  copy: { everyMs: 3_600_000, runOnStart: true, run: async () => { console.log(await store().copyToday(-new Date().getTimezoneOffset())); } },
};
