import { useCallback, useEffect, useRef, useState } from "react";
import { Button, MicroLabel } from "@infinitary/ui";
import type { PanelProps } from "@infinitary/contracts";
import { type Item, OneCard, RATINGS, type Rated } from "./card.tsx";
import type { DecisionTree } from "./engine/content/types.ts";
import styles from "./panel.css";

type Deck = { id: string; name: string; due: number; fresh: number; limit: number };
type Start = { decks: Deck[]; trouble: string | null; last: { card: string; rating: number } | null };
type Session = { items: Item[]; patterns: { id: string; name: string }[]; tree: DecisionTree; seen: { card: number; pattern: string }[]; more: number[]; nextDue: string | null };
type Reply = { kept: number; order: number[]; more: number[]; nextDue: string | null };
/** Today's cards as the panel holds them. `turn` gives each showing of a card its own rating id. */
type Today = Omit<Session, "items"> & { items: Map<number, Item>; order: number[]; extra: number[]; turn: number };

// Sooner than the app gives up.
const ANSWER_WITHIN = 5000;
const offset = () => -new Date().getTimezoneOffset();
const NO_SIGNAL = "No connection. Check your signal.";
class NoSignal extends Error {
  constructor() { super(NO_SIGNAL); }
}

export default function Flashcards({ invoke, rail }: PanelProps) {
  const [start, setStart] = useState<Start | null>(null);
  const [day, setDay] = useState<Today | null>(null);
  const [said, setSaid] = useState<string | null>(null);
  const [wrong, setWrong] = useState<string | null>(null);
  const busy = useRef(false);

  /** The server's answer, its own fault in words, or NoSignal. */
  const call = async <T,>(action: string, input: object): Promise<T> => {
    let timer: ReturnType<typeof setTimeout> | undefined;
    const reply = await Promise.race([
      invoke<{ ok: T } | { failed: string }>(action, input).catch(() => { throw new NoSignal(); }),
      new Promise<never>((_, no) => { timer = setTimeout(() => no(new NoSignal()), ANSWER_WITHIN); }),
    ]).finally(() => clearTimeout(timer));
    if ("failed" in reply) throw new Error(reply.failed);
    return reply.ok;
  };
  const left = (n: number) => rail?.summarize(n ? [{ text: `${n} left` }] : null);
  /** Runs one tap's work, shows what went wrong, and ignores a second tap while it runs. */
  const act = async (work: () => Promise<void>) => {
    if (busy.current) return;
    busy.current = true;
    setWrong(null);
    try { await work(); }
    catch (e) { setWrong((e as Error).message); }
    finally { busy.current = false; }
  };
  const look = useCallback(() => void act(async () => {
    const s = await call<Start>("start", { offset: offset() });
    setStart(s);
    const d = s.decks[0]!;
    left(d.due + d.fresh);
    if (s.last) setSaid(`Last saved: ${s.last.card.split("/")[1]}, ${RATINGS[s.last.rating - 1]}`);
  }), []);
  useEffect(look, []);

  const load = async (extra: number[], turn = 0): Promise<Today> => {
    const s = await call<Session>("session", { offset: offset(), extra });
    return { ...s, items: new Map(s.items.map((i) => [i.card.number, i])), order: s.items.map((i) => i.card.number), extra, turn };
  };
  const open = (extra: number[]) => void act(async () => setDay(await load(extra)));
  const setLimit = (cards: number) => void act(async () => {
    await call("setNewCards", { cards });
    setStart(await call<Start>("start", { offset: offset() }));
  });

  const rate = async (now: Item, today: Today, r: Rated) => {
    const reply = await call<Reply>("rate", { rating: r, offset: offset(), extra: today.extra });
    const n = now.card.number;
    setSaid(reply.kept === r.rating ? `Last saved: ${n}, ${RATINGS[r.rating - 1]}` : `${n} stays ${RATINGS[reply.kept - 1]}. Your first tap had arrived.`);
    let next: Today = { ...today, order: reply.order, more: reply.more, nextDue: reply.nextDue, seen: [...today.seen, { card: n, pattern: now.card.pattern }], turn: today.turn + 1 };
    // A card that was not loaded means the day has moved on, so the cards are asked for again.
    if (reply.order.some((x) => !today.items.has(x))) next = await load(today.extra, next.turn).catch(() => next);
    setDay(next);
    left(next.order.length);
  };

  const shell = (body: unknown) => <div className="fc"><style>{styles}</style>{body as never}</div>;
  const alert = (text: string | null) => text && <p role="alert" className="unsent">{text}</p>;
  if (!start) return shell(wrong ? <>{alert(wrong)}<Button variant="primary" onClick={look}>Try again</Button></> : <p>Getting your cards</p>);
  if (!day) {
    return shell(<>
      {alert(wrong ?? start.trouble)}
      {start.decks.map((d) => <section key={d.id} className="deck">
        <h3>{d.name}</h3>
        <p>{`${d.due} due, ${d.fresh} new`}</p>
        <p className="limit">
          <span>New cards a day</span>
          <Button variant="secondary" aria-label="Fewer new cards" disabled={d.limit <= 1} onClick={() => setLimit(d.limit - 1)}>-</Button>
          <b>{d.limit}</b>
          <Button variant="secondary" aria-label="More new cards" disabled={d.limit >= 20} onClick={() => setLimit(d.limit + 1)}>+</Button>
        </p>
        <Button variant="primary" onClick={() => open([])}>Start</Button>
      </section>)}
      {said && <p className="last">{said}</p>}
    </>);
  }
  const back = () => { setDay(null); look(); };
  const now = day.order.length ? day.items.get(day.order[0]!) : undefined;
  if (!now) {
    return shell(<>
      {alert(wrong)}
      {day.order.length === 0 ? <>
        <h3>All done for today</h3>
        {day.nextDue && <p>{`Next card: ${new Date(day.nextDue).toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short" })}`}</p>}
        {day.more.length > 0 && <Button variant="primary" onClick={() => open([...day.extra, ...day.more])}>5 more cards</Button>}
      </> : <Button variant="primary" onClick={() => open(day.extra)}>Get the next card</Button>}
      <Button variant="secondary" onClick={back}>Back to decks</Button>
      {said && <p className="last">{said}</p>}
    </>);
  }
  return shell(<>
    <div className="bar"><MicroLabel>{`${day.order.length} left`}</MicroLabel>{said && <span className="last">{said}</span>}</div>
    {alert(start.trouble)}
    <OneCard key={`${now.card.number} ${day.turn}`} item={now} patterns={day.patterns} tree={day.tree}
      blanks={day.seen.some((s) => s.card !== now.card.number && s.pattern === now.card.pattern)}
      rate={(r) => rate(now, day, r)} noSignal={(e) => e instanceof NoSignal} />
  </>);
}
