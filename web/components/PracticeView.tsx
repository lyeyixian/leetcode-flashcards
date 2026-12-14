"use client";

import type { EntryKind } from "@lf/shared";
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import type { ClientContent } from "@/lib/content/client";
import { planDay } from "@/lib/plan";
import { listTags } from "@/lib/tags";
import { dateKey, formatDay } from "@/lib/time";
import { useApp } from "./AppProvider";
import { Flashcard } from "./Flashcard";

const EXTRA_KEY = "lf.extraCards";

/** The cards from `5 more cards` of today. They stay on this device only, until each one gets a rating. */
function useExtraCards(): [number[], (cards: number[]) => void] {
  const [extra, setExtra] = useState<number[]>([]);
  useEffect(() => {
    try {
      const raw = JSON.parse(localStorage.getItem(EXTRA_KEY) ?? "null") as { date: string; cards: number[] } | null;
      if (raw && raw.date === dateKey(new Date())) setExtra(raw.cards);
    } catch {
      // Ignore a broken value.
    }
  }, []);
  const save = (cards: number[]) => {
    setExtra(cards);
    localStorage.setItem(EXTRA_KEY, JSON.stringify({ date: dateKey(new Date()), cards }));
  };
  return [extra, save];
}

export function PracticeView({ content }: { content: ClientContent }) {
  const { entries, settings, rate } = useApp();
  const [extra, setExtra] = useExtraCards();
  const [mode, setMode] = useState<"home" | "session">("home");
  const [newProblem, setNewProblem] = useState<number | null>(null);
  const [finishedLists, setFinishedLists] = useState(false);

  const plan = useMemo(
    () => planDay(content, entries, settings, new Date(), extra),
    [content, entries, settings, extra],
  );
  const cardBy = (n: number) => content.cards.find((c) => c.number === n);

  const show = (n: number, kind: EntryKind) => {
    const card = cardBy(n);
    if (!card) return null;
    const seenPattern = entries.some((e) => e.card !== n && cardBy(e.card)?.pattern === card.pattern);
    return (
      <Flashcard
        key={`${n}-${plan.states.get(n)?.ratings ?? 0}`}
        card={card}
        patterns={content.patterns}
        tree={content.tree}
        tags={listTags(card, content.popularLists, content.companyLists, settings.companies)}
        blanks={seenPattern}
        onRate={(rating) => {
          rate(n, rating, kind);
          if (kind === "new-problem") setNewProblem(null);
          window.scrollTo({ top: 0 });
        }}
      />
    );
  };

  if (newProblem !== null) return show(newProblem, "new-problem");

  const current = plan.queue[0];
  if (mode === "session" && current) return show(current.card, current.kind);

  const busy = plan.queue.length > 0;
  return (
    <div className="practice-home">
      <h1>Practice</h1>
      {busy ? (
        <>
          <dl className="counts">
            <div>
              <dt>Due cards</dt>
              <dd data-testid="due-count">{plan.dueCount}</dd>
            </div>
            <div>
              <dt>New cards</dt>
              <dd data-testid="new-count">{plan.newCount}</dd>
            </div>
          </dl>
          <button type="button" className="button wide" onClick={() => setMode("session")}>
            Start
          </button>
        </>
      ) : (
        <>
          <p className="done">All done for today</p>
          {plan.nextDue && (
            <p data-testid="next-due">
              Next card due on <time dateTime={plan.nextDue.toISOString()}>{formatDay(plan.nextDue)}</time>
            </p>
          )}
          {plan.moreCards.length > 0 && (
            <button
              type="button"
              className="button wide"
              onClick={() => {
                setExtra([...extra, ...plan.moreCards]);
                setMode("session");
              }}
            >
              5 more cards
            </button>
          )}
          <Link href="/quiz" className="button wide secondary">
            Pattern quiz
          </Link>
        </>
      )}
      <div className="new-problem">
        <button
          type="button"
          className="button wide secondary"
          disabled={busy}
          onClick={() => {
            if (plan.newProblem === null) setFinishedLists(true);
            else setNewProblem(plan.newProblem);
          }}
        >
          New problem
        </button>
        {busy && <p className="hint">Finish today's cards first</p>}
        {!busy && finishedLists && <p role="status">You finished every list</p>}
      </div>
    </div>
  );
}
