import type { Card, Content, Pattern } from "./content/types";

/** The problems of a pattern that the owner attempted, in study order. New problem cards stay off the pattern pages. */
export function attemptedProblems(content: Pick<Content, "cards">, pattern: Pattern): Card[] {
  return pattern.problems
    .map((n) => content.cards.find((c) => c.number === n))
    .filter((c): c is Card => Boolean(c && c.source === "attempted"));
}
