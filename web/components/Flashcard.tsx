"use client";

import { useState } from "react";
import { patternChoices } from "@/lib/choices";
import type { CardPattern } from "@/lib/content/client";
import type { Answer, Card, CardStep, DecisionTree } from "@/lib/content/types";
import { firstWrongAnswer } from "@/lib/tree";
import { CardFront } from "./CardFront";
import { Code } from "./Code";
import { Html } from "./Html";
import { TreeWalk } from "./TreeWalk";

export const RATING_BUTTONS = [
  { rating: 1, label: "Again", rule: "Wrong pattern, or no idea." },
  { rating: 2, label: "Hard", rule: "Right pattern, but stuck on the key step or the time and space." },
  { rating: 3, label: "Good", rule: "Right pattern, approach, and time and space, with some thought." },
  { rating: 4, label: "Easy", rule: "All of it, at once." },
] as const;

type Pick = { pattern: string; via: "choice" | "tree"; answers?: Answer[] };

type Props = {
  card: Card;
  patterns: CardPattern[];
  tree: DecisionTree;
  tags: string[];
  /** Hide parts of the Optimised pseudocode. */
  blanks?: boolean;
  /** Show every step at once, with no pick and no rating, as from a pattern page. */
  open?: boolean;
  onRate?: (rating: number) => void;
};

export function Flashcard({ card, patterns, tree, tags, blanks = false, open = false, onRate }: Props) {
  const [phase, setPhase] = useState<"front" | "pick" | "tree" | "steps">(open ? "steps" : "front");
  const [pick, setPick] = useState<Pick | null>(null);
  // The number of steps after Pattern that are open.
  const [revealed, setRevealed] = useState(open ? card.steps.length : 0);
  const [answerShown, setAnswerShown] = useState(open);

  const pattern = patterns.find((p) => p.id === card.pattern);
  const later = card.steps.filter((s) => s.name !== "Pattern");
  const allOpen = revealed >= later.length;

  const choose = (p: Pick) => {
    setPick(p);
    setPhase("steps");
  };

  return (
    <article className="flashcard" aria-label={`Card ${card.number}`}>
      <CardFront card={card} tags={tags} />

      {phase === "front" && (
        <button type="button" className="button wide" onClick={() => setPhase("pick")}>
          Continue
        </button>
      )}

      {phase === "pick" && (
        <section className="step" aria-label="Pick the pattern">
          <h3>Pattern</h3>
          <p>Which pattern is it?</p>
          <div className="choices">
            {patternChoices(card.pattern, patterns, card.number).map((p) => (
              <button
                key={p.id}
                type="button"
                className="button choice"
                onClick={() => choose({ pattern: p.id, via: "choice" })}
              >
                {p.name}
              </button>
            ))}
          </div>
          <button type="button" className="button secondary wide" onClick={() => setPhase("tree")}>
            Walk the decision tree
          </button>
        </section>
      )}

      {phase === "tree" && (
        <section className="step" aria-label="Pick the pattern">
          <h3>Pattern</h3>
          <TreeWalk
            tree={tree}
            onLand={(p, answers) => choose({ pattern: p, via: "tree", answers })}
            onCancel={() => setPhase("pick")}
          />
        </section>
      )}

      {phase === "steps" && (
        <>
          <PatternStep card={card} pattern={pattern} patterns={patterns} tree={tree} pick={pick} />
          {later.map((step, i) => {
            if (i < revealed) {
              return (
                <StepView
                  key={step.name}
                  step={step}
                  blanks={blanks && !open}
                  answerShown={answerShown}
                  onShowAnswer={() => setAnswerShown(true)}
                />
              );
            }
            if (i === revealed) {
              return (
                <section key={step.name} className="step hidden-step" aria-label={step.name}>
                  <h3>{step.name}</h3>
                  <p className="hint">Say this step in your head, then tap.</p>
                  <button type="button" className="button wide" onClick={() => setRevealed(revealed + 1)}>
                    I have it
                  </button>
                </section>
              );
            }
            return null;
          })}
          {allOpen && onRate && (
            <section className="ratings" aria-label="Rate the card">
              {RATING_BUTTONS.map((b) => (
                <button
                  key={b.rating}
                  type="button"
                  className={`rating rating-${b.label.toLowerCase()}`}
                  onClick={() => onRate(b.rating)}
                >
                  <span className="rating-label">{b.label}</span>
                  <span className="rating-rule">{b.rule}</span>
                </button>
              ))}
            </section>
          )}
        </>
      )}
    </article>
  );
}

function PatternStep({
  card,
  pattern,
  patterns,
  tree,
  pick,
}: {
  card: Card;
  pattern: CardPattern | undefined;
  patterns: CardPattern[];
  tree: DecisionTree;
  pick: Pick | null;
}) {
  const template = pattern?.templates.find((t) => t.name.toLowerCase() === card.template.toLowerCase());
  const right = pick ? pick.pattern === card.pattern : null;
  const pickedName = pick ? (patterns.find((p) => p.id === pick.pattern)?.name ?? pick.pattern) : "";
  const wrong =
    pick?.via === "tree" && pick.answers && !right ? firstWrongAnswer(tree, pick.answers, card.treePath) : null;
  return (
    <section className="step" aria-label="Pattern">
      <h3>Pattern</h3>
      {pick && (
        <p className={right ? "result right" : "result wrong"} role="status">
          {right ? "Right." : `Wrong. You picked ${pickedName}.`}
        </p>
      )}
      {wrong && (
        <div className="tree-miss">
          <p>
            First wrong answer: <strong>{wrong.question.text}</strong>
          </p>
          <p>
            You said {cap(wrong.given)}. For this problem the answer is {cap(wrong.right)}.
          </p>
        </div>
      )}
      <p className="pattern-name">{pattern?.name ?? card.pattern}</p>
      <p>
        <span className="label">Template</span> {card.template}
      </p>
      <p className="key">
        <span className="label">Key</span> {card.key}
      </p>
      {template && (
        <div className="template">
          <p className="label">{template.name} template</p>
          <Html className="prose" html={template.html} />
        </div>
      )}
    </section>
  );
}

const cap = (a: Answer) => (a === "yes" ? "Yes" : "No");

function StepView({
  step,
  blanks,
  answerShown,
  onShowAnswer,
}: {
  step: CardStep;
  blanks: boolean;
  answerShown: boolean;
  onShowAnswer: () => void;
}) {
  if (step.name === "Optimised") {
    return (
      <section className="step" aria-label={step.name}>
        <h3>{step.name}</h3>
        {step.notesHtml && <Html className="prose notes" html={step.notesHtml} />}
        <Code code={step.code ?? ""} blanks={blanks} />
      </section>
    );
  }
  if (step.name === "Variation") {
    return (
      <section className="step" aria-label={step.name}>
        <h3>{step.name}</h3>
        <p className="question">{step.question}</p>
        {answerShown ? (
          <Html className="prose answer" html={step.answerHtml ?? ""} />
        ) : (
          <button type="button" className="button secondary" onClick={onShowAnswer}>
            Show answer
          </button>
        )}
      </section>
    );
  }
  return (
    <section className="step" aria-label={step.name}>
      <h3>{step.name}</h3>
      <Html className="prose" html={step.html} />
    </section>
  );
}
