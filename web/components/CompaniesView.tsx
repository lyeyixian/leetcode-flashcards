"use client";

import { SETTING_KEYS } from "@lf/shared";
import Link from "next/link";
import { useState } from "react";
import type { Company } from "@/lib/content/types";
import { useApp } from "./AppProvider";

export function CompaniesView({ companies }: { companies: Company[] }) {
  const { settings, setSetting } = useApp();
  const [adding, setAdding] = useState(false);
  const mine = settings.companies;
  const save = (list: string[]) => setSetting(SETTING_KEYS.companies, list);
  const byId = (id: string) => companies.find((c) => c.id === id);
  const move = (i: number, by: number) => {
    const list = [...mine];
    const [item] = list.splice(i, 1);
    list.splice(i + by, 0, item as string);
    save(list);
  };

  if (adding) {
    const options = companies.filter((c) => !mine.includes(c.id));
    return (
      <div>
        <h1>Add company</h1>
        <ul className="pick-list" aria-label="Companies on LeetCode">
          {options.map((c) => (
            <li key={c.id}>
              <button
                type="button"
                className="button wide secondary"
                onClick={() => {
                  save([...mine, c.id]);
                  setAdding(false);
                }}
              >
                {c.name}
              </button>
            </li>
          ))}
        </ul>
        <button type="button" className="button wide" onClick={() => setAdding(false)}>
          Cancel
        </button>
      </div>
    );
  }

  return (
    <div>
      <p>
        <Link href="/settings">Settings</Link>
      </p>
      <h1>Company lists</h1>
      {mine.length === 0 && <p className="empty">No companies yet</p>}
      <ol className="company-list" aria-label="My company list">
        {mine.map((id, i) => {
          const c = byId(id);
          const name = c?.name ?? id;
          return (
            <li key={id}>
              <span className="company-name">{name}</span>
              {!c?.hasCards && <span className="badge">Cards on the way</span>}
              <span className="row">
                <button
                  type="button"
                  className="icon-button"
                  aria-label={`Move ${name} up`}
                  disabled={i === 0}
                  onClick={() => move(i, -1)}
                >
                  ↑
                </button>
                <button
                  type="button"
                  className="icon-button"
                  aria-label={`Move ${name} down`}
                  disabled={i === mine.length - 1}
                  onClick={() => move(i, 1)}
                >
                  ↓
                </button>
                <button
                  type="button"
                  className="icon-button"
                  aria-label={`Remove ${name}`}
                  onClick={() => save(mine.filter((x) => x !== id))}
                >
                  ✕
                </button>
              </span>
            </li>
          );
        })}
      </ol>
      <button type="button" className="button wide" onClick={() => setAdding(true)}>
        Add company
      </button>
    </div>
  );
}
