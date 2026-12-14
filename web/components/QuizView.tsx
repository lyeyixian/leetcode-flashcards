"use client";

import { useMemo, useState } from "react";
import { patternChoices } from "@/lib/choices";
import type { ClientContent } from "@/lib/content/client";
import { seenCards } from "@/lib/plan";
import { listTags } from "@/lib/tags";
import { useApp } from "./AppProvider";
import { CardFront } from "./CardFront";

function pickCard(pool: number[], not: number | null): number | null {
  const options = pool.length > 1 ? pool.filter((n) => n !== not) : pool;
  if (options.length === 0) return null;
  return options[Math.floor(Math.random() * options.length)] as number;
}

/** The pattern quiz. It only reads the log, and a quiz answer is never sent to the Sync API. */
export function QuizView({ content }: { content: ClientContent }) {
  const { entries, settings } = useApp();
  const pool = useMemo(
    () => seenCards(entries).filter((n) => content.cards.some((c) => c.number === n)),
    [entries, content.cards],
  );
  const [current, setCurrent] = useState<number | null>(() => pickCard(pool, null));
  const [picked, setPicked] = useState<string | null>(null);
  const [score, setScore] = useState({ right: 0, tried: 0 });
  const [ended, setEnded] = useState(false);

  if (pool.length === 0) {
    return (
      <div>
        <h1>Pattern quiz</h1>
        <p className="empty">Practise some cards first</p>
      </div>
    );
  }

  if (ended) {
    return (
      <div>
        <h1>Pattern quiz</h1>
        <p className="score" role="status">
          You got {score.right} right out of {score.tried}
        </p>
        <button
          type="button"
          className="button wide"
          onClick={() => {
            setScore({ right: 0, tried: 0 });
            setPicked(null);
            setEnded(false);
            setCurrent(pickCard(pool, current));
          }}
        >
          Start again
        </button>
      </div>
    );
  }

  const card = content.cards.find((c) => c.number === (current ?? pool[0]));
  if (!card) return null;
  const right = content.patterns.find((p) => p.id === card.pattern);
  const choices = patternChoices(card.pattern, content.patterns, `quiz-${card.number}-${score.tried}`);

  return (
    <div className="quiz">
      <h1>Pattern quiz</h1>
      <CardFront card={card} tags={listTags(card, content.popularLists, content.companyLists, settings.companies)} />
      <fieldset className="choices" aria-label="Pattern choices">
        {choices.map((p) => (
          <button
            key={p.id}
            type="button"
            className={`button choice${picked && p.id === card.pattern ? " is-right" : ""}${picked === p.id && p.id !== card.pattern ? " is-wrong" : ""}`}
            disabled={picked !== null}
            onClick={() => {
              setPicked(p.id);
              setScore((s) => ({ right: s.right + (p.id === card.pattern ? 1 : 0), tried: s.tried + 1 }));
            }}
          >
            {p.name}
          </button>
        ))}
      </fieldset>
      {picked && (
        <section className="step" aria-label="Quiz answer">
          <p className={picked === card.pattern ? "result right" : "result wrong"} role="status">
            {picked === card.pattern ? "Right." : "Wrong."}
          </p>
          <p className="pattern-name">{right?.name}</p>
          <p className="key">
            <span className="label">Key</span> {card.key}
          </p>
          <button
            type="button"
            className="button wide"
            onClick={() => {
              setPicked(null);
              setCurrent(pickCard(pool, card.number));
            }}
          >
            Next
          </button>
        </section>
      )}
      {score.tried > 0 && (
        <button type="button" className="button secondary wide" onClick={() => setEnded(true)}>
          End quiz
        </button>
      )}
    </div>
  );
}
