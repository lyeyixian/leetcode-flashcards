import type { Card, Company, DecisionTree, Pattern, ProblemList } from "./types";

/** The part of a pattern that a card needs: no page sections. */
export type CardPattern = Pick<Pattern, "id" | "name" | "lookalikes" | "templates" | "problems">;

/** The content that the practice, quiz and card pages send to the browser. */
export type ClientContent = {
  cards: Card[];
  patterns: CardPattern[];
  popularLists: ProblemList[];
  companyLists: Record<string, ProblemList>;
  companies: Company[];
  tree: DecisionTree;
};
