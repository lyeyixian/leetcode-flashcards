import { useEffect, useRef, useState } from "react";
import { Button, MicroLabel } from "@infinitary/ui";
import { blankCode } from "./engine/blanks.ts";
import type { Answer, Card, CardStep, DecisionTree } from "./engine/content/types.ts";
import { isoWithOffset } from "./engine/time.ts";
import { firstWrongAnswer, questionById } from "./engine/tree.ts";

export type Item = { kind: "session" | "extra"; card: Card; choices: string[]; tags: string[] };
export type Rated = { id: string; card: string; rating: number; time: string; device: string; kind: string; picked: string | null; pickSeconds: number | null };
export const RATINGS = ["Again", "Hard", "Good", "Easy"];
const RULES = ["Wrong pattern, or no idea.", "Right pattern, but stuck on the key step or the time and space.", "Right pattern, approach, and time and space, with some thought.", "All of it, at once."];

/** Each code line of a step keeps its indent when it folds. */
const folded = (html: string) => html.replace(/<pre><code>([\s\S]*?)<\/code><\/pre>/g, (_, code: string) =>
  `<pre><code>${code.replace(/\n$/, "").split("\n").map((l) => `<span class="ln" style="--in:${l.length - l.trimStart().length}">${l.trimStart() || " "}</span>`).join("")}</code></pre>`);
const Html = ({ html }: { html: string }) => <div className="md" dangerouslySetInnerHTML={{ __html: folded(html) }} />;
/** The app's text font sets brackets very tight. */
const Words = ({ text }: { text: string }) => <p className={/[()[\]{}]/.test(text) ? "ask mono" : "ask"}>{text}</p>;

/** Pseudocode with its hidden parts. A tap shows one of them. */
function Gaps({ code }: { code: string }) {
  const [shown, setShown] = useState<number[]>([]);
  return <pre className="gaps"><code>{blankCode(code).map((parts, i) => {
    const text = parts.map((p) => p.text).join(""), indent = text.length - text.trimStart().length;
    let cut = indent;
    return <span key={i} className="ln" style={{ "--in": indent } as never}>{parts.map((p, j) => {
      const skip = Math.min(cut, p.text.length), rest = p.text.slice(skip), blank = p.blank;
      cut -= skip;
      return blank === false || shown.includes(blank) ? <span key={j}>{rest}</span>
        : <button key={j} type="button" className="blank" aria-label="Show the hidden part" onClick={() => setShown([...shown, blank])}>...</button>;
    })}</span>;
  })}</code></pre>;
}

/** The second line of the Variation step, hidden until asked for. */
function Variation({ step }: { step: CardStep }) {
  const [shown, setShown] = useState(false);
  return <><Words text={step.question!} />{shown ? <Html html={step.answerHtml!} /> : <Button variant="secondary" onClick={() => setShown(true)}>Show answer</Button>}</>;
}

function Step({ step, blanks }: { step: CardStep; blanks: boolean }) {
  return <section className="step">
    <MicroLabel>{step.name}</MicroLabel>
    {step.name === "Variation" ? <Variation step={step} />
      : step.name === "Optimised" && blanks ? <><Gaps code={step.code!} /><Html html={step.notesHtml!} /></>
      : <Html html={step.html} />}
  </section>;
}

type Props = {
  item: Item;
  patterns: { id: string; name: string }[];
  tree: DecisionTree;
  blanks: boolean;
  rate: (r: Rated) => Promise<void>;
  noSignal: (e: unknown) => boolean;
};

export function OneCard({ item, patterns, tree, blanks, rate, noSignal }: Props) {
  const c = item.card, later = c.steps.filter((s) => s.name !== "Pattern");
  const id = useRef(crypto.randomUUID()), clock = useRef({ ms: 0, since: Date.now() }), took = useRef<number | null>(null);
  const [asked, setAsked] = useState(false);
  const [walk, setWalk] = useState<Answer[] | null>(null);
  const [pick, setPick] = useState<{ pattern: string; answers: Answer[] | null } | null>(null);
  const [opened, setOpened] = useState(0);
  const [sending, setSending] = useState<number | null>(null);
  const [failed, setFailed] = useState<string | null>(null);

  const pause = () => { const k = clock.current; if (k.since) { k.ms += Date.now() - k.since; k.since = 0; } };
  useEffect(() => {
    const seen = () => { if (document.hidden) pause(); else clock.current.since = Date.now(); };
    document.addEventListener("visibilitychange", seen);
    return () => document.removeEventListener("visibilitychange", seen);
  }, []);
  /** The timer stops at the first pick of a pattern. */
  const choose = (pattern: string, answers: Answer[] | null) => {
    pause();
    took.current = Math.round(clock.current.ms / 100) / 10;
    setPick({ pattern, answers });
  };
  /** The node that the answers lead to. */
  const at = (answers: Answer[]) => answers.reduce((node, a) => questionById(tree, node)?.[a] ?? node, tree.root);
  const answerTree = (a: Answer) => {
    const answers = [...walk!, a], node = at(answers);
    if (questionById(tree, node)) setWalk(answers);
    else choose(node, answers);
  };
  const name = (pattern: string) => patterns.find((p) => p.id === pattern)?.name ?? pattern;
  const tap = async (rating: number) => {
    setSending(rating);
    setFailed(null);
    try {
      await rate({ id: id.current, card: `leetcode/${c.number}`, rating, time: isoWithOffset(new Date()), device: /iPhone/.test(navigator.userAgent) ? "iPhone" : "computer", kind: item.kind, picked: pick!.pattern, pickSeconds: took.current });
    } catch (e) {
      setSending(null);
      setFailed(`"${RATINGS[rating - 1]}" was not ${noSignal(e) ? "sent. There is no signal." : "saved. Your server could not write it."} Tap your rating again.`);
    }
  };

  const wrong = pick?.answers && pick.pattern !== c.pattern ? firstWrongAnswer(tree, pick.answers, c.treePath) : null;
  return <>
    <h3>{c.number}. {c.title}</h3>
    <p className="tags">{[c.difficulty, ...item.tags].map((t) => <span key={t}>{t}</span>)}</p>
    <Words text={c.ask} />
    <p className="mono">{c.example}</p>
    <p className="mono quiet">{c.constraints}</p>

    {!asked && <Button variant="primary" onClick={() => setAsked(true)}>Continue</Button>}
    {asked && !pick && !walk && <>
      <MicroLabel>Which pattern is it?</MicroLabel>
      <div className="picks">{item.choices.map((p) => <button key={p} type="button" onClick={() => choose(p, null)}>{name(p)}</button>)}</div>
      <Button variant="secondary" onClick={() => setWalk([])}>Walk the tree</Button>
    </>}
    {!pick && walk && <section>
      <MicroLabel>Decision tree</MicroLabel>
      <Words text={questionById(tree, at(walk))!.text} />
      <div className="picks two">
        <button type="button" onClick={() => answerTree("yes")}>Yes</button>
        <button type="button" onClick={() => answerTree("no")}>No</button>
      </div>
      <Button variant="secondary" onClick={() => setWalk(walk.length ? walk.slice(0, -1) : null)}>Back</Button>
    </section>}

    {pick && <section className="step">
      <MicroLabel>Pattern</MicroLabel>
      {pick.answers && <p>{`Your pick: ${name(pick.pattern)}`}</p>}
      <p><b className={pick.pattern === c.pattern ? "right" : "wrong"}>{pick.pattern === c.pattern ? "Right." : "Wrong."}</b>{` ${name(c.pattern)}, ${c.template}.`}</p>
      <Words text={c.key} />
      {wrong && <p className="wrong">{`First wrong question: ${wrong.question.text} The answer is ${wrong.right === "yes" ? "Yes" : "No"}.`}</p>}
    </section>}
    {pick && later.slice(0, opened).map((s) => <Step key={s.name} step={s} blanks={blanks} />)}
    {pick && opened < later.length && <div className="next">
      <MicroLabel>{`Next: ${later[opened]!.name}`}</MicroLabel>
      <Button variant="primary" onClick={() => setOpened(opened + 1)}>I have it</Button>
    </div>}
    {pick && opened >= later.length && <>
      {failed && <p role="alert" className="unsent">{failed}</p>}
      <div className="rate">{RATINGS.map((r, i) => <button key={r} type="button" disabled={sending !== null} onClick={() => void tap(i + 1)}>
        <b>{r}</b><span>{sending === i + 1 ? "Sending" : RULES[i]}</span>
      </button>)}</div>
    </>}
  </>;
}
