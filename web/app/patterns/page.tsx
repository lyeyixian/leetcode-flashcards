import Link from "next/link";
import { getContent } from "@/lib/content";
import { attemptedProblems } from "@/lib/patterns";

export const metadata = { title: "Patterns" };

export default function PatternsPage() {
  const content = getContent();
  return (
    <div>
      <h1>Patterns</h1>
      <p>
        <Link href="/patterns/tree" className="button wide secondary">
          Decision tree
        </Link>
      </p>
      <ol className="pattern-list" aria-label="Patterns">
        {content.patterns.map((p) => {
          const n = attemptedProblems(content, p).length;
          return (
            <li key={p.id}>
              <Link href={`/patterns/${p.id}`}>
                <span className="title">{p.name}</span>
                <span className="sub">
                  {n} {n === 1 ? "problem" : "problems"}
                </span>
              </Link>
            </li>
          );
        })}
      </ol>
    </div>
  );
}
