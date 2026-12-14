import type { DecisionTree } from "./content/types";

export type ChartNode = {
  key: string;
  kind: "question" | "pattern" | "link";
  /** The question id, or the pattern id. */
  id: string;
  text: string;
  answer?: "Yes" | "No";
  depth: number;
  /** The column, in leaf widths. A parent sits midway over its children. */
  x: number;
  parent?: string;
};

/**
 * Lays the decision tree out top down: Yes on the left and No on the right.
 * A question that two branches share is drawn once, and the later branch ends in a link to it.
 */
export function layoutTree(tree: DecisionTree, patternName: (id: string) => string | undefined): ChartNode[] {
  const nodes: ChartNode[] = [];
  const drawn = new Set<string>();
  let nextLeaf = 0;

  const visit = (id: string, depth: number, answer?: "Yes" | "No", parent?: string): ChartNode => {
    const key = `${parent ?? "root"}-${answer ?? ""}-${id}`;
    const name = patternName(id);
    const q = tree.questions.find((x) => x.id === id);
    if (name !== undefined || !q || drawn.has(id)) {
      const node: ChartNode = {
        key,
        kind: name !== undefined ? "pattern" : "link",
        id,
        text: name ?? q?.text ?? id,
        answer,
        depth,
        x: nextLeaf++,
        parent,
      };
      nodes.push(node);
      return node;
    }
    drawn.add(id);
    const node: ChartNode = { key, kind: "question", id, text: q.text, answer, depth, x: 0, parent };
    nodes.push(node);
    const yes = visit(q.yes, depth + 1, "Yes", key);
    const no = visit(q.no, depth + 1, "No", key);
    node.x = (yes.x + no.x) / 2;
    return node;
  };

  visit(tree.root, 0);
  return nodes;
}
