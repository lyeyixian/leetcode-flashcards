import Link from "next/link";
import { getContent } from "@/lib/content";

export const metadata = { title: "Decision tree" };

export default function TreePage() {
  const { tree, patterns } = getContent();
  const target = (id: string) => {
    const p = patterns.find((x) => x.id === id);
    if (p) return <Link href={`/patterns/${p.id}`}>{p.name}</Link>;
    const q = tree.questions.find((x) => x.id === id);
    return <a href={`#q-${id}`}>{q?.text}</a>;
  };
  // Show the questions in the order that a walk from the root meets them.
  const order: string[] = [];
  const visit = (id: string) => {
    const q = tree.questions.find((x) => x.id === id);
    if (!q || order.includes(id)) return;
    order.push(id);
    visit(q.yes);
    visit(q.no);
  };
  visit(tree.root);

  return (
    <div>
      <p>
        <Link href="/patterns">Patterns</Link>
      </p>
      <h1>Decision tree</h1>
      <p>Start at question 1. Each answer leads to the next question or to a pattern.</p>
      <ol className="tree" aria-label="Decision tree questions">
        {order.map((id) => {
          const q = tree.questions.find((x) => x.id === id);
          if (!q) return null;
          return (
            <li key={id} id={`q-${id}`}>
              <p className="question">{q.text}</p>
              <p>Yes: {target(q.yes)}</p>
              <p>No: {target(q.no)}</p>
            </li>
          );
        })}
      </ol>
    </div>
  );
}
