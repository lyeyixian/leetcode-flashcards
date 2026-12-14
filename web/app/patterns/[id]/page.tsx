import Link from "next/link";
import { notFound } from "next/navigation";
import { Html } from "@/components/Html";
import { getContent } from "@/lib/content";
import { attemptedProblems } from "@/lib/patterns";

export function generateStaticParams() {
  return getContent().patterns.map((p) => ({ id: p.id }));
}

export const dynamicParams = false;

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return { title: getContent().patterns.find((p) => p.id === id)?.name ?? "Pattern" };
}

export default async function PatternPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const content = getContent();
  const pattern = content.patterns.find((p) => p.id === id);
  if (!pattern) notFound();
  const problems = attemptedProblems(content, pattern);

  return (
    <div className="pattern-page">
      <p>
        <Link href="/patterns">Patterns</Link>
      </p>
      <h1>{pattern.name}</h1>
      {pattern.sections.map((s) => (
        <section key={s.title} aria-labelledby={`s-${slug(s.title)}`}>
          <h2 id={`s-${slug(s.title)}`}>{s.title}</h2>
          {s.title === "Problems" ? (
            problems.length === 0 ? (
              <p className="empty">No problems yet</p>
            ) : (
              <ul className="problem-list">
                {problems.map((c) => (
                  <li key={c.number}>
                    <Link href={`/cards/${c.number}`}>
                      <span className="title">
                        {c.number}. {c.title}
                      </span>
                      <span className="sub">{c.template}</span>
                      <span className="sub key">{c.key}</span>
                    </Link>
                  </li>
                ))}
              </ul>
            )
          ) : (
            <Html className="prose" html={s.html} />
          )}
        </section>
      ))}
    </div>
  );
}

const slug = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, "-");
