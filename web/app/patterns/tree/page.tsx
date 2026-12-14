import Link from "next/link";
import type { ReactNode } from "react";
import { getContent } from "@/lib/content";
import type { DecisionTree, Pattern } from "@/lib/content/types";

export const metadata = { title: "Decision tree" };

/**
 * Draws the tree with the No branch as the trunk, because most questions lead to a
 * pattern on Yes and to the next question on No. Each Yes branch hangs off to the
 * right. A question that two branches share is drawn once, and the second branch links to it.
 */
export default function TreePage() {
  const { tree, patterns } = getContent();
  // The trunk is the chain of No answers from the root. A Yes branch that leads back to it links there.
  const drawn = new Set<string>();
  for (let id: string | undefined = tree.root; id; id = tree.questions.find((q) => q.id === id)?.no) {
    if (drawn.has(id)) break;
    drawn.add(id);
  }
  const trunk = new Set(drawn);
  drawn.clear();
  return (
    <div>
      <p>
        <Link href="/patterns">Patterns</Link>
      </p>
      <h1>Decision tree</h1>
      <p>Start at the top. Each Yes leads to the right, and each No leads down.</p>
      <ul className="tree" aria-label="Decision tree">
        <Branch id={tree.root} tree={tree} patterns={patterns} drawn={drawn} trunk={trunk} onTrunk />
      </ul>
    </div>
  );
}

function Branch({
  id,
  tree,
  patterns,
  drawn,
  trunk,
  onTrunk = false,
  answer,
}: {
  id: string;
  tree: DecisionTree;
  patterns: Pattern[];
  drawn: Set<string>;
  trunk: Set<string>;
  onTrunk?: boolean;
  answer?: "Yes" | "No";
}): ReactNode {
  const label = answer ? <span className={`answer answer-${answer.toLowerCase()}`}>{answer}</span> : null;
  const pattern = patterns.find((p) => p.id === id);
  if (pattern) {
    return (
      <li className="tree-leaf">
        {label}
        <Link href={`/patterns/${pattern.id}`} className="tree-pattern">
          {pattern.name}
        </Link>
      </li>
    );
  }
  const q = tree.questions.find((x) => x.id === id);
  if (!q) return null;
  if (drawn.has(id) || (trunk.has(id) && !onTrunk)) {
    return (
      <li className="tree-leaf">
        {label}
        <a href={`#q-${id}`} className="tree-ref">
          Go to: {q.text}
        </a>
      </li>
    );
  }
  drawn.add(id);
  return (
    <>
      <li className="tree-node" id={`q-${id}`}>
        {label}
        <p className="question">{q.text}</p>
        <ul className="tree-yes">
          <Branch id={q.yes} tree={tree} patterns={patterns} drawn={drawn} trunk={trunk} answer="Yes" />
        </ul>
      </li>
      <Branch id={q.no} tree={tree} patterns={patterns} drawn={drawn} trunk={trunk} onTrunk={onTrunk} answer="No" />
    </>
  );
}
