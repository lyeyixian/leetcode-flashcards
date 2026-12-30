import type { Card, ProblemList } from "./content/types.ts";

/** The list tags of a card: each popular list and each company in the list of the person that has the problem. */
export function listTags(
  card: Card,
  popularLists: ProblemList[],
  companyLists: Record<string, ProblemList>,
  companies: string[],
): string[] {
  const tags = popularLists.filter((l) => l.problems.includes(card.number)).map((l) => l.name);
  for (const id of companies) {
    const l = companyLists[id];
    if (l?.problems.includes(card.number)) tags.push(l.name);
  }
  if (card.source === "new") tags.push("new");
  return tags;
}
