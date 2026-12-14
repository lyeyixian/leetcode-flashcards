import Link from "next/link";
import { TreeChart } from "@/components/TreeChart";
import { getContent } from "@/lib/content";
import { layoutTree } from "@/lib/treeLayout";

export const metadata = { title: "Decision tree" };

const BOX_W = 168;
const BOX_H = 92;
const COL = 184;
const ROW = 140;
const PAD = 12;

export default function TreePage() {
  const { tree, patterns } = getContent();
  const nodes = layoutTree(tree, (id) => patterns.find((p) => p.id === id)?.name);
  const left = (x: number) => PAD + x * COL;
  const top = (depth: number) => PAD + depth * ROW;
  const width = PAD * 2 + (Math.max(...nodes.map((n) => n.x)) + 1) * COL - (COL - BOX_W);
  const height = PAD * 2 + (Math.max(...nodes.map((n) => n.depth)) + 1) * ROW - (ROW - BOX_H);
  const byKey = new Map(nodes.map((n) => [n.key, n]));
  const root = nodes[0] as (typeof nodes)[number];

  return (
    <div>
      <p>
        <Link href="/patterns">Patterns</Link>
      </p>
      <h1>Decision tree</h1>
      <p>
        Start at the top. Yes goes left and No goes right. Drag the chart to see all of it, or zoom out to see its
        shape.
      </p>
      <TreeChart width={width} height={height} rootX={left(root.x) + BOX_W / 2}>
        <svg width={width} height={height} aria-hidden="true">
          {nodes.map((n) => {
            const p = n.parent ? byKey.get(n.parent) : undefined;
            if (!p) return null;
            const x1 = left(p.x) + BOX_W / 2;
            const y1 = top(p.depth) + BOX_H;
            const x2 = left(n.x) + BOX_W / 2;
            const y2 = top(n.depth);
            const mid = (y1 + y2) / 2;
            return (
              <path
                key={n.key}
                d={`M${x1},${y1} C${x1},${mid} ${x2},${mid} ${x2},${y2}`}
                className={n.answer === "Yes" ? "edge-yes" : "edge-no"}
              />
            );
          })}
        </svg>
        {nodes.map((n) => (
          <div
            key={n.key}
            id={n.kind === "question" ? `q-${n.id}` : undefined}
            className={`tree-box tree-${n.kind}`}
            style={{ left: left(n.x), top: top(n.depth), width: BOX_W, height: BOX_H }}
          >
            {n.answer && <span className={`answer answer-${n.answer.toLowerCase()}`}>{n.answer}</span>}
            {n.kind === "question" && <p className="question">{n.text}</p>}
            {n.kind === "pattern" && <Link href={`/patterns/${n.id}`}>{n.text}</Link>}
            {n.kind === "link" && <a href={`#q-${n.id}`}>Go to: {n.text}</a>}
          </div>
        ))}
      </TreeChart>
    </div>
  );
}
