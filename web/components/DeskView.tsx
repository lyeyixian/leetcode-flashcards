"use client";

import { deskTickKey } from "@lf/shared";
import type { Card, Pattern } from "@/lib/content/types";
import { deskList } from "@/lib/plan";
import { dateKey, startOfWeek } from "@/lib/time";
import { useApp } from "./AppProvider";

type Props = { cards: Pick<Card, "number" | "title" | "url" | "pattern">[]; patterns: Pick<Pattern, "id" | "name">[] };

export function DeskView({ cards, patterns }: Props) {
  const { entries, rawSettings, setSetting } = useApp();
  const now = new Date();
  const week = dateKey(startOfWeek(now));
  const items = deskList(entries, now);

  return (
    <div>
      <h1>Desk list</h1>
      {items.length === 0 ? (
        <p className="empty">Nothing to code this week</p>
      ) : (
        <ul className="desk-list">
          {items.map((item) => {
            const card = cards.find((c) => c.number === item.card);
            if (!card) return null;
            const key = deskTickKey(week, card.number);
            const done = rawSettings[key] === true;
            return (
              <li key={card.number} className={done ? "done" : undefined}>
                <input
                  type="checkbox"
                  className="tick"
                  checked={done}
                  aria-label={`Coded ${card.title}`}
                  onChange={() => setSetting(key, !done)}
                />
                <a href={card.url} target="_blank" rel="noopener noreferrer">
                  <span className="num">{card.number}</span> <span className="title">{card.title}</span>
                  <span className="sub">
                    {patterns.find((p) => p.id === card.pattern)?.name} · {item.worst}
                  </span>
                </a>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
