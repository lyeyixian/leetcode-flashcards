import type { Pattern } from "./content/types";
import { seededRandom, shuffle } from "./random";

/** The 4 pattern choices of a card: the right pattern and its 3 look-alikes, in an order that depends on the card. */
export function patternChoices(patternId: string, patterns: Pattern[], seed: string | number): Pattern[] {
  const right = patterns.find((p) => p.id === patternId);
  if (!right) return [];
  const ids = [right.id, ...right.lookalikes];
  const choices = ids.map((id) => patterns.find((p) => p.id === id)).filter((p): p is Pattern => Boolean(p));
  return shuffle(choices, seededRandom(`choices-${seed}`));
}
