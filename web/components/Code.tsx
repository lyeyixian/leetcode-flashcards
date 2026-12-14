"use client";

import { useState } from "react";
import { blankCode } from "@/lib/blanks";

/** Pseudocode. With blanks on, some parts are hidden until the person taps them. */
export function Code({ code, blanks }: { code: string; blanks: boolean }) {
  const [shown, setShown] = useState<Set<string>>(new Set());
  if (!blanks) {
    return (
      <pre>
        <code>{code}</code>
      </pre>
    );
  }
  const lines = blankCode(code);
  return (
    <pre className="with-blanks">
      <code>
        {lines.map((parts, i) => (
          <span key={i} className="line">
            {parts.map((p, j) => {
              const id = `${i}-${j}`;
              if (!p.blank || shown.has(id)) return <span key={j}>{p.text}</span>;
              return (
                <button
                  key={j}
                  type="button"
                  className="blank"
                  aria-label="Show the hidden part"
                  onClick={() => setShown(new Set(shown).add(id))}
                >
                  {"_".repeat(Math.min(12, Math.max(4, p.text.length)))}
                </button>
              );
            })}
            {"\n"}
          </span>
        ))}
      </code>
    </pre>
  );
}
