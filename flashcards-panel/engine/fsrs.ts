import type { Entry } from "./shared.ts";
import { createEmptyCard, type Card as FsrsCard, fsrs, type Grade, generatorParameters } from "../vendor/ts-fsrs.js";

/** FSRS with the default weights and 90% retention (ADR-0002). Short-term steps are off, so each gap is a day or more. */
export const scheduler = fsrs(generatorParameters({ request_retention: 0.9, enable_short_term: false }));

export type CardState = {
  card: number;
  due: Date;
  /** The days from the last rating to the due time. */
  gapDays: number;
  last: Entry;
  first: Entry;
  ratings: number;
};

/** Replays the log of each card through FSRS, in time order. */
export function cardStates(entries: readonly Entry[]): Map<number, CardState> {
  const byCard = new Map<number, Entry[]>();
  for (const e of entries) {
    const list = byCard.get(e.card);
    if (list) list.push(e);
    else byCard.set(e.card, [e]);
  }
  const out = new Map<number, CardState>();
  for (const [card, list] of byCard) {
    list.sort((a, b) => Date.parse(a.time) - Date.parse(b.time) || a.id.localeCompare(b.id));
    const first = list[0] as Entry;
    let state: FsrsCard = createEmptyCard(new Date(first.time));
    for (const e of list) {
      state = scheduler.next(state, new Date(e.time), e.rating as Grade).card;
    }
    const last = list[list.length - 1] as Entry;
    out.set(card, {
      card,
      due: state.due,
      gapDays: (state.due.getTime() - Date.parse(last.time)) / 86_400_000,
      last,
      first,
      ratings: list.length,
    });
  }
  return out;
}
