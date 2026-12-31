// The screens of the second deck: its flashcards, the list to look back at, and explaining an idea from memory.
import { useEffect, useRef, useState } from "react";
import { Button, Disclosure, Input, MicroLabel, TextArea } from "@infinitary/ui";
import type { PanelProps } from "@infinitary/contracts";
import { RATINGS } from "./card.tsx";
import { isoWithOffset } from "./engine/time.ts";
import type { Check, Point } from "./learned.ts";

export type Call = <T>(action: string, input: object) => Promise<T>;
type Item = { name: string; title: string; topic: string; q: string; a: string; box: string; first: boolean; kind: "session" | "extra" };
type Session = { items: Item[]; order: string[]; more: string[]; nextDue: string | null };
type Reply = Omit<Session, "items"> & { kept: number; offer: boolean };
type Row = { name: string; title: string; topic: string; explained: string; state: string; why: string; turn: number | null };
type Idea = { name: string; title: string; topic: string; explained: string; met: string[]; box: string; can: boolean; state: string; words: { words: string } | null; check: Check | null };
type Which = { name: string; title: string; topic: string };
type NoSignal = (e: unknown) => boolean;
type Store = PanelProps["store"];

const RULES = ["No idea, or wrong.", "Part of it.", "All of it, with some thought.", "All of it, at once."];
const AFTER_SAVE = "Your words are saved. The key points come after tonight's check.";
const offset = () => -new Date().getTimezoneOffset();
const device = () => (/iPhone/.test(navigator.userAgent) ? "iPhone" : "computer");

/**
 * The box's look inside its shadow root: the panel's type and colours and no frame of its own, then what the app
 * gives every card, such as the size and colour of the words in a drawing. The card's own styles come before it.
 */
const LOOK = `:host{display:block;color:var(--fg-2);font-family:var(--font-ui);font-size:var(--text-base);line-height:var(--leading-body);overflow-wrap:anywhere}
*{box-sizing:border-box;max-width:100%}h3{display:none}h4{margin:var(--space-3) 0 var(--space-1);color:var(--fg-1);font-size:inherit}p{margin:0 0 var(--space-2)}strong{color:var(--fg-1)}
ul,ol{margin:0 0 var(--space-2);padding-left:1.3em}figure{margin:var(--space-3) 0}figcaption{color:var(--fg-3);font-size:var(--text-sm)}
:where(svg){height:auto;color:var(--fg-2);fill:currentColor;font-family:var(--font-ui);font-size:var(--text-sm)}:where(figure>svg){display:block}
:where(svg :is(path,polyline,line):not([fill]):not([style*="fill"])){fill:none}
mark{color:var(--fg-1);background:var(--accent-dim)}:where(.inf-mono){font-family:var(--font-mono)}:where(.inf-muted){color:var(--fg-3)}:where(.inf-row){display:flex;gap:var(--space-2);align-items:center}:where(.inf-grid){display:grid;gap:var(--space-2)}:where(.inf-panel){padding:var(--space-3);border:1px solid var(--line-1);border-radius:var(--radius-m)}
code,pre{font-family:var(--font-mono);font-size:var(--text-sm)}pre{white-space:pre-wrap;background:var(--bg-2);padding:var(--space-2);border-radius:var(--radius-s)}
details{border:1px solid var(--line-2);border-radius:var(--radius-s);padding:var(--space-2) var(--space-3);margin:0 0 var(--space-2)}summary{color:var(--fg-1)}
table{width:100%;border-collapse:collapse;table-layout:fixed}td,th{text-align:left;padding:var(--space-1);border-top:1px solid var(--line-1);vertical-align:top}
section,aside,.learn{border:0!important;background:none!important;padding:0!important;margin:0!important;box-shadow:none!important}`;

/** A card's box as the card drew it. Its styles stay inside, so they cannot change the panel. */
function Box({ html }: { html: string }) {
  const at = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const root = at.current!.shadowRoot ?? at.current!.attachShadow({ mode: "open" });
    root.innerHTML = `${html}<style>${LOOK}</style>`;
  }, [html]);
  return <div ref={at} className="box" />;
}

const Alert = ({ text }: { text: string | null }) => (text ? <p role="alert" className="unsent">{text}</p> : null);

/** Reads from the server, with the fault in words and a way to try again. */
function useRead<T>(call: Call, action: string, input: () => object) {
  const [value, setValue] = useState<T | null>(null), [wrong, setWrong] = useState<string | null>(null);
  const read = () => {
    setWrong(null);
    void call<T>(action, input()).then(setValue, (e: Error) => setWrong(e.message));
  };
  useEffect(read, []);
  return { value, wrong, read };
}

function Flashcard({ item, rate, noSignal }: { item: Item; rate: (r: object & { rating: number }) => Promise<void>; noSignal: NoSignal }) {
  const id = useRef(crypto.randomUUID());
  const [step, setStep] = useState(item.first ? 0 : 1), [sending, setSending] = useState<number | null>(null), [failed, setFailed] = useState<string | null>(null);
  const tap = async (rating: number) => {
    setSending(rating);
    setFailed(null);
    try {
      await rate({ id: id.current, card: `learned/${item.name}`, rating, time: isoWithOffset(new Date()), device: device(), kind: item.kind });
    } catch (e) {
      setSending(null);
      setFailed(`"${RATINGS[rating - 1]}" was not ${noSignal(e) ? "sent. There is no signal." : "saved. Your server could not write it."} Tap your rating again.`);
    }
  };
  if (step === 0) return <>
    <MicroLabel>New idea</MicroLabel>
    <h3>{item.title}</h3>
    <Box html={item.box} />
    <Button variant="primary" onClick={() => setStep(1)}>Ask me</Button>
  </>;
  return <>
    <MicroLabel>{item.topic}</MicroLabel>
    <p className="question">{item.q}</p>
    {step === 1 && <Button variant="primary" onClick={() => setStep(2)}>Show the answer</Button>}
    {step === 2 && <>
      <p className="answer">{item.a}</p>
      <Disclosure label="The whole explanation"><Box html={item.box} /></Disclosure>
      <Alert text={failed} />
      <div className="rate">{RATINGS.map((r, i) => <button key={r} type="button" disabled={sending !== null} onClick={() => void tap(i + 1)}>
        <b>{r}</b><span>{sending === i + 1 ? "Sending" : RULES[i]}</span>
      </button>)}</div>
    </>}
  </>;
}

type Today = Omit<Session, "items"> & { items: Map<string, Item>; extra: string[]; turn: number };

export function LearnedSession({ call, store, back, noSignal, left }: { call: Call; store: Store; back: () => void; noSignal: NoSignal; left: (n: number) => void }) {
  const [day, setDay] = useState<Today | null>(null), [said, setSaid] = useState<string | null>(null), [wrong, setWrong] = useState<string | null>(null);
  const [offer, setOffer] = useState<Which | null>(null), [explaining, setExplaining] = useState(false);
  const load = async (extra: string[], turn = 0): Promise<Today> => {
    const s = await call<Session>("learnedSession", { offset: offset(), extra });
    left(s.order.length);
    return { ...s, items: new Map(s.items.map((i) => [i.name, i])), extra, turn };
  };
  const open = (extra: string[]) => {
    setWrong(null);
    void load(extra).then(setDay, (e: Error) => setWrong(e.message));
  };
  useEffect(() => open([]), []);
  if (!day) return <><Alert text={wrong} />{wrong ? <Button variant="primary" onClick={() => open([])}>Try again</Button> : <p>Getting your cards</p>}<Button variant="secondary" onClick={back}>Back to decks</Button></>;

  const now = day.order.length ? day.items.get(day.order[0]!) : undefined;
  const rate = async (item: Item, r: object & { rating: number }) => {
    const reply = await call<Reply>("learnedRate", { rating: r, offset: offset(), extra: day.extra });
    setSaid(reply.kept === r.rating ? `Last saved: ${item.title}, ${RATINGS[r.rating - 1]}` : `${item.title} stays ${RATINGS[reply.kept - 1]}. Your first tap had arrived.`);
    let next: Today = { ...day, order: reply.order, more: reply.more, nextDue: reply.nextDue, turn: day.turn + 1 };
    // A card that was not loaded, or one that comes back and was new, means the cards are asked for again.
    if (reply.order.some((x) => !next.items.has(x) || next.items.get(x)!.first && x === item.name)) next = await load(day.extra, next.turn).catch(() => next);
    setDay(next);
    left(next.order.length);
    if (reply.offer) setOffer({ name: item.name, title: item.title, topic: item.topic });
  };

  if (offer) {
    if (explaining) return <Explain idea={offer} call={call} store={store} noSignal={noSignal} back={(saved) => { setOffer(null); setExplaining(false); if (saved) setSaid(AFTER_SAVE); }} />;
    return <>
      <MicroLabel>Third Good in a row</MicroLabel>
      <p className="question">{`Explain ${offer.title} in your own words?`}</p>
      <Button variant="primary" onClick={() => setExplaining(true)}>Explain it</Button>
      <Button variant="secondary" onClick={() => setOffer(null)}>Not now</Button>
    </>;
  }
  if (!now) return <>
    <Alert text={wrong} />
    {day.order.length === 0 ? <>
      <h3>All done for today</h3>
      {day.nextDue && <p>{`Next card: ${new Date(day.nextDue).toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short" })}`}</p>}
      {day.more.length > 0 && <Button variant="primary" onClick={() => open([...day.extra, ...day.more])}>{`${day.more.length} more ${day.more.length === 1 ? "card" : "cards"}`}</Button>}
    </> : <Button variant="primary" onClick={() => open(day.extra)}>Get the next card</Button>}
    <Button variant="secondary" onClick={back}>Back to decks</Button>
    {said && <p className="last">{said}</p>}
  </>;
  return <>
    <div className="bar"><MicroLabel>{`${day.order.length} left`}</MicroLabel><Button variant="secondary" onClick={back}>Back to decks</Button></div>
    {said && <p className="last">{said}</p>}
    <Flashcard key={`${now.name} ${day.turn}`} item={now} rate={(r) => rate(now, r)} noSignal={noSignal} />
  </>;
}

/**
 * A half-written explanation, kept in the panel's own saved values and never in the database. It is written
 * after a short pause in the typing, and on leaving. A write with no signal fails silently and is tried again
 * at the next of those two moments.
 */
function useDraft(store: Store, name: string) {
  const key = `draft/${name}`;
  const [words, setWords] = useState("");
  const held = useRef({ words: "", unwritten: false, typed: false, timer: undefined as ReturnType<typeof setTimeout> | undefined });
  const write = () => {
    const h = held.current;
    clearTimeout(h.timer);
    if (!h.unwritten) return;
    h.unwritten = false;
    const sent = h.words;
    void (sent.trim() ? store.set(key, sent) : store.delete(key)).catch(() => { if (h.words === sent) h.unwritten = true; });
  };
  const type = (next: string) => {
    const h = held.current;
    clearTimeout(h.timer);
    Object.assign(h, { words: next, unwritten: true, typed: true, timer: setTimeout(write, 800) });
    setWords(next);
  };
  /** The words are saved for good, so the draft goes. */
  const drop = () => {
    clearTimeout(held.current.timer);
    Object.assign(held.current, { words: "", unwritten: false });
    void store.delete(key).catch(() => {});
  };
  useEffect(() => {
    void store.get(key).then((kept) => {
      // Never over words typed while the draft was on its way.
      if (typeof kept !== "string" || held.current.typed) return;
      held.current.words = kept;
      setWords(kept);
    }, () => {});
    // The iPhone app can be put away at any moment.
    document.addEventListener("visibilitychange", write);
    return () => { document.removeEventListener("visibilitychange", write); write(); };
  }, []);
  return { words, type, drop };
}

function Explain({ idea, call, store, noSignal, back }: { idea: Which; call: Call; store: Store; noSignal: NoSignal; back: (saved?: boolean) => void }) {
  const id = useRef(crypto.randomUUID()), ticks = useRef(crypto.randomUUID());
  const { words, type, drop } = useDraft(store, idea.name);
  const [points, setPoints] = useState<string[] | null>(null), [said, setSaid] = useState<number[]>([]);
  const [busy, setBusy] = useState(false), [failed, setFailed] = useState<string | null>(null);
  const run = async (work: () => Promise<void>, signal: string, other: string) => {
    if (busy) return;
    setBusy(true);
    setFailed(null);
    try { await work(); }
    catch (e) { setFailed(noSignal(e) ? signal : `${other} ${(e as Error).message}.`); }
    finally { setBusy(false); }
  };
  const save = () => void run(async () => {
    if (!words.trim()) return;
    const reply = await call<{ points: string[]; ticks: boolean }>("explain", { id: id.current, name: idea.name, words, time: isoWithOffset(new Date()), device: device() });
    drop();
    if (reply.ticks) setPoints(reply.points);
    else back(true);
  }, "Your words were not sent. There is no signal. They are still here, so press Save again.", "Your words were not saved.");
  const done = () => void run(async () => {
    await call("tick", { id: ticks.current, name: idea.name, said, time: isoWithOffset(new Date()), device: device() });
    back(true);
  }, "Your ticks were not sent. There is no signal. Press Done again.", "Your ticks were not saved.");

  if (points) return <>
    <h3>Test the agent</h3>
    <p>Your words are saved, and only they count. Tick the key points you think you said. In the morning you see if the agent agrees.</p>
    <p className="mine">{words}</p>
    {points.map((p, i) => <label key={p} className="point">
      <input type="checkbox" checked={said.includes(i)} onChange={() => setSaid(said.includes(i) ? said.filter((x) => x !== i) : [...said, i])} />
      <span>{p}</span>
    </label>)}
    <Alert text={failed} />
    <Button variant="primary" disabled={busy} onClick={done}>Done</Button>
  </>;
  return <>
    <MicroLabel>{idea.topic}</MicroLabel>
    <h3>{idea.title}</h3>
    <p>Explain it from memory, as if a new colleague asked you. The key points are hidden until you save.</p>
    <TextArea value={words} onChange={(e) => type((e.target as HTMLTextAreaElement).value)} rows={8} maxLength={5000} aria-label="Your explanation" onSend={save} />
    <Alert text={failed} />
    <Button variant="primary" disabled={busy || !words.trim()} onClick={save}>Save</Button>
    <Button variant="secondary" onClick={() => back()}>Back</Button>
  </>;
}

const ticked = (p: Point) => (p.ticked === null ? null : <p className="quiet">{p.ticked ? "You ticked it" : "You did not tick it"}</p>);

function Found({ check }: { check: Check }) {
  return <section>
    <MicroLabel>What the agent found in your words</MicroLabel>
    <p className={check.explained ? "right" : "wrong"}>{`${check.explained ? "Explained" : "Not yet explained"}, saved ${check.saved}`}</p>
    {check.copied && <p className="wrong">Most of it is the card's own wording.</p>}
    {check.points.map((p) => <div key={p.point} className="found">
      <p>{p.point}</p>
      {p.said !== null ? <p className="mine">{`"${p.said}"`}</p> : <p className="wrong">{`Missing: ${p.missing ?? "nothing says it"}`}</p>}
      {ticked(p)}
    </div>)}
  </section>;
}

function Entry({ name, call, store, noSignal, back }: { name: string; call: Call; store: Store; noSignal: NoSignal; back: () => void }) {
  const { value: idea, wrong, read } = useRead<Idea>(call, "idea", () => ({ name }));
  const [talking, setTalking] = useState(false), [failed, setFailed] = useState<string | null>(null);
  const putIn = useRef(crypto.randomUUID());
  if (talking && idea) return <Explain idea={idea} call={call} store={store} noSignal={noSignal} back={(saved) => { setTalking(false); if (saved) read(); }} />;
  const practise = () => {
    setFailed(null);
    void call("choose", { id: putIn.current, name, choice: "in" }).then(read, (e: Error) => setFailed(e.message));
  };
  return <>
    <Button variant="secondary" onClick={back}>Back to the list</Button>
    {!idea ? <><Alert text={wrong} />{wrong ? <Button variant="primary" onClick={read}>Try again</Button> : <p>Getting the idea</p>}</> : <>
      <MicroLabel>{idea.topic}</MicroLabel>
      <h3>{idea.title}</h3>
      <p className="tags">
        <span>{idea.explained ? `Explained ${idea.explained}` : "Seen"}</span>
        {idea.state && <span>{idea.state === "waiting" ? "Waits for your deck" : "In your deck"}</span>}
      </p>
      {idea.check && <Found check={idea.check} />}
      {idea.words && !idea.check && <p className="answer">{AFTER_SAVE}</p>}
      <Box html={idea.box} />
      <p className="quiet">{`From: ${idea.met.join("; ")}`}</p>
      {idea.words && <><MicroLabel>In your words</MicroLabel><p className="mine">{idea.words.words}</p></>}
      <Alert text={wrong ?? failed} />
      {idea.can && <Button variant="primary" onClick={() => setTalking(true)}>Explain it in your own words</Button>}
      {idea.can && !idea.state && <Button variant="secondary" onClick={practise}>Practise this later</Button>}
    </>}
  </>;
}

/** Every saved idea by topic, or only what waits for the deck. */
export function LookBack({ call, store, noSignal, back, waiting }: { call: Call; store: Store; noSignal: NoSignal; back: () => void; waiting: boolean }) {
  const { value, wrong, read } = useRead<{ rows: Row[]; trouble: string | null }>(call, "ideas", () => ({}));
  const [find, setFind] = useState(""), [open, setOpen] = useState<string | null>(null), [failed, setFailed] = useState<string | null>(null);
  if (open) return <Entry name={open} call={call} store={store} noSignal={noSignal} back={() => { setOpen(null); read(); }} />;
  const out = (name: string) => {
    setFailed(null);
    void call("choose", { id: crypto.randomUUID(), name, choice: "out" }).then(read, (e: Error) => setFailed(e.message));
  };
  const words = find.trim().toLowerCase();
  const shown = (value?.rows ?? []).filter((r) => (waiting ? r.state === "waiting" : `${r.title} ${r.topic}`.toLowerCase().includes(words)));
  shown.sort((a, b) => (waiting ? a.turn! - b.turn! : a.title.localeCompare(b.title)));
  const row = (r: Row) => <div key={r.name} className="idea">
    <button type="button" onClick={() => setOpen(r.name)}>{r.title}{waiting && <span>{r.why}</span>}</button>
    {waiting && <Button variant="secondary" onClick={() => out(r.name)}>Not this one</Button>}
  </div>;
  const topics = [...new Set(shown.map((r) => r.topic))].sort((a, b) => a.localeCompare(b));
  return <>
    <Button variant="secondary" onClick={back}>Back to decks</Button>
    <Alert text={wrong ?? failed ?? value?.trouble ?? null} />
    {!value ? (wrong ? <Button variant="primary" onClick={read}>Try again</Button> : <p>Getting your list</p>) : waiting ? <section>
      <MicroLabel count={shown.length}>Waits for your deck</MicroLabel>
      {shown.length ? shown.map(row) : <p>Nothing waits for your deck</p>}
    </section> : <>
      <Input value={find} onChange={(e) => setFind((e.target as HTMLInputElement).value)} placeholder="Find an idea" aria-label="Find an idea" />
      {!shown.length && <p>No idea matches</p>}
      {topics.map((topic) => {
        const mine = shown.filter((r) => r.topic === topic);
        return words ? <section key={topic}><MicroLabel>{topic}</MicroLabel>{mine.map(row)}</section>
          : <Disclosure key={topic} label={topic} count={mine.length}>{mine.map(row)}</Disclosure>;
      })}
    </>}
  </>;
}
