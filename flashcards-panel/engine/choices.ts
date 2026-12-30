import { seededRandom, shuffle } from "./random.ts";

export type CardPattern = { id: string; name: string; lookalikes: string[] };

/** The 4 pattern choices of a card: the right pattern and its 3 look-alikes, in an order that depends on the card. */
export function patternChoices(patternId: string, patterns: CardPattern[], seed: string | number): CardPattern[] {
  const right = patterns.find((p) => p.id === patternId);
  if (!right) return [];
  const ids = [right.id, ...right.lookalikes];
  const choices = ids.map((id) => patterns.find((p) => p.id === id)).filter((p): p is CardPattern => Boolean(p));
  return shuffle(choices, seededRandom(`choices-${seed}`));
}
