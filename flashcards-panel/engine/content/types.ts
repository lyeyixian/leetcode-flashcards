/** The content types that the panel gets. All of them are plain JSON, so the server half can pass them to the screen. */

export const STEP_NAMES = [
  "Pattern",
  "Clarify",
  "Brute force",
  "Bottleneck",
  "Optimised",
  "Invariant",
  "Time and space",
  "Variation",
] as const;
export type StepName = (typeof STEP_NAMES)[number];

/** Each step except Bottleneck must be on each card. */
export const REQUIRED_STEPS: StepName[] = STEP_NAMES.filter((s) => s !== "Bottleneck");

export type Answer = "yes" | "no";

export type CardStep = {
  name: StepName;
  /** The full step as HTML. */
  html: string;
  /** Optimised only: the text of the first code block. */
  code?: string;
  /** Optimised only: the lines outside the code block, as HTML. */
  notesHtml?: string;
  /** Variation only. */
  question?: string;
  answerHtml?: string;
};

export type Card = {
  number: number;
  title: string;
  difficulty: "Easy" | "Medium" | "Hard";
  url: string;
  pattern: string;
  template: string;
  /** attempted: a problem that the owner did before. new: a card for the New problem button. */
  source: "attempted" | "new";
  ask: string;
  example: string;
  constraints: string;
  /** The one-line key from the Pattern step. */
  key: string;
  /** The right answers through the decision tree for this problem. */
  treePath: Answer[];
  steps: CardStep[];
};

export type PatternSection = { title: string; html: string };

export type Pattern = {
  id: string;
  name: string;
  order: number;
  /** The attempted problems in study order. The first ones teach the templates. */
  problems: number[];
  /** Three patterns that look like this one, for the wrong choices. */
  lookalikes: string[];
  /** The sections of the page in file order. The Problems section has no HTML, because the page builds it. */
  sections: PatternSection[];
  templates: { name: string; html: string }[];
};

export type ProblemList = { id: string; name: string; problems: number[] };

export type Company = { id: string; name: string; hasCards: boolean };

export type TreeQuestion = { id: string; text: string; yes: string; no: string };
export type DecisionTree = { root: string; questions: TreeQuestion[] };

export type Content = {
  cards: Card[];
  patterns: Pattern[];
  /** The popular lists, in the order that New problem uses. A list with no file is not here. */
  popularLists: ProblemList[];
  /** The list of each company that has a file, by company ID. */
  companyLists: Record<string, ProblemList>;
  companies: Company[];
  tree: DecisionTree;
};

export const POPULAR_LIST_IDS = ["blind-75", "neetcode-150", "neetcode-250"] as const;
