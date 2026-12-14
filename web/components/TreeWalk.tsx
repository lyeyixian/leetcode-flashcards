"use client";

import { useState } from "react";
import type { Answer, DecisionTree } from "@/lib/content/types";
import { questionById } from "@/lib/tree";

/** Walks the decision tree one question at a time. Calls onLand with the pattern and the answers. */
export function TreeWalk({
  tree,
  onLand,
  onCancel,
}: {
  tree: DecisionTree;
  onLand: (pattern: string, answers: Answer[]) => void;
  onCancel: () => void;
}) {
  const [answers, setAnswers] = useState<Answer[]>([]);
  let node = tree.root;
  for (const a of answers) node = questionById(tree, node)?.[a] ?? node;
  const q = questionById(tree, node);

  const answer = (a: Answer) => {
    if (!q) return;
    const next = [...answers, a];
    if (!questionById(tree, q[a])) onLand(q[a], next);
    else setAnswers(next);
  };

  if (!q) return null;
  return (
    <fieldset className="tree-walk" aria-label="Decision tree">
      <p className="step-label">Question {answers.length + 1}</p>
      <p className="question">{q.text}</p>
      <div className="row">
        <button type="button" className="button" onClick={() => answer("yes")}>
          Yes
        </button>
        <button type="button" className="button" onClick={() => answer("no")}>
          No
        </button>
      </div>
      <button
        type="button"
        className="button secondary"
        onClick={() => (answers.length > 0 ? setAnswers(answers.slice(0, -1)) : onCancel())}
      >
        Back
      </button>
    </fieldset>
  );
}
