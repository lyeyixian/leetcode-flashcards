import type { Answer, DecisionTree, TreeQuestion } from "./content/types.ts";

export function questionById(tree: DecisionTree, id: string): TreeQuestion | undefined {
  return tree.questions.find((q) => q.id === id);
}

export function isQuestion(tree: DecisionTree, id: string): boolean {
  return tree.questions.some((q) => q.id === id);
}

/** The shortest list of answers from the root to a pattern, or null if no path leads there. */
export function pathTo(tree: DecisionTree, pattern: string): Answer[] | null {
  const queue: { node: string; path: Answer[] }[] = [{ node: tree.root, path: [] }];
  const visited = new Set<string>();
  while (queue.length > 0) {
    const { node, path } = queue.shift() as { node: string; path: Answer[] };
    if (node === pattern) return path;
    const q = questionById(tree, node);
    if (!q || visited.has(node)) continue;
    visited.add(node);
    queue.push({ node: q.yes, path: [...path, "yes"] }, { node: q.no, path: [...path, "no"] });
  }
  return null;
}

/** The questions on a path, each with the answer on that path. */
export function questionsOnPath(tree: DecisionTree, answers: Answer[]): { question: TreeQuestion; answer: Answer }[] {
  const out: { question: TreeQuestion; answer: Answer }[] = [];
  let node = tree.root;
  for (const a of answers) {
    const q = questionById(tree, node);
    if (!q) break;
    out.push({ question: q, answer: a });
    node = q[a];
  }
  return out;
}

/**
 * The first question where the answers of the person leave the right path.
 * Returns null if the answers follow the right path.
 */
export function firstWrongAnswer(
  tree: DecisionTree,
  given: Answer[],
  right: Answer[],
): { question: TreeQuestion; given: Answer; right: Answer } | null {
  const steps = questionsOnPath(tree, right);
  for (let i = 0; i < steps.length; i++) {
    const step = steps[i] as { question: TreeQuestion; answer: Answer };
    if (given[i] !== step.answer) {
      return { question: step.question, given: given[i] ?? (step.answer === "yes" ? "no" : "yes"), right: step.answer };
    }
  }
  return null;
}
