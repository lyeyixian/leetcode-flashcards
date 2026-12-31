// The second deck, "What you learned". The ideas are the files the nightly job writes in the private
// repository's entries/ folder, which this only reads. The panel keeps its own ratings and words in the database.
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import type { DatabaseSync } from "node:sqlite";
import { cardStates } from "./engine/fsrs.ts";
import type { Entry } from "./engine/shared.ts";
import { endOfDay, startOfDay } from "./engine/time.ts";

export type Idea = { name: string; title: string; topic: string; learned: string; ticked: string; suggested: boolean; explained: string; q: string; a: string; points: string[]; words: string; met: string[] };
export type Said = { id: string; name: string; words: string; time: string; device: string };
export type Point = { point: string; said: string | null; missing: string | null; ticked: boolean | null };
export type Check = { saved: string; explained: boolean; copied: boolean; points: Point[] };
type Rating = { id: string; card: string; rating: number; time: string; device: string; kind: string };
type Day = { offset: number; extra?: string[] };

const DECK = "learned", LIMIT = { least: 1, usual: 5, most: 20 };
const MOST_WORDS = 5000, TICKED_EXPLANATIONS = 5, ASKS_A_WEEK = 2, MORE = 5;

/** What the panel keeps about an idea beside its ratings. A row is only ever added. */
export const TABLES = `
create table if not exists learned_log (
  id text primary key, card text not null check (card glob 'learned/?*'), what text not null check (what in ('explained', 'points', 'in', 'out')),
  value text not null check (length(value) <= ${MOST_WORDS}), time text not null, device text not null, received_at text not null) strict;
create trigger if not exists learned_log_no_update before update on learned_log begin select raise(abort, 'a saved row never changes'); end;
create trigger if not exists learned_log_no_delete before delete on learned_log begin select raise(abort, 'a saved row never changes'); end;
create trigger if not exists learned_log_no_replace before insert on learned_log when exists (select 1 from learned_log where id = new.id) begin select raise(abort, 'a saved row never changes'); end;`;

/** One file, as the nightly job writes it. The parts are found from the end, so a "## " line inside one stays in it. */
export function parseIdea(name: string, text: string): Idea {
  const file = /^---\n([\s\S]*?)\n---\n\n([\s\S]*)$/.exec(text);
  const meta = new Map(file?.[1]!.split("\n").map((line) => [line.slice(0, line.indexOf(": ")), line.slice(line.indexOf(": ") + 2)]));
  const cut = (all: string, mark: string, last: boolean): [string, string | null] => {
    const at = last ? all.lastIndexOf(mark) : all.indexOf(mark);
    return at < 0 ? [all, null] : [all.slice(0, at), all.slice(at + mark.length)];
  };
  const [rest, met] = cut(file?.[2]!.replace(/\n+$/, "") ?? "", "\n\n## Where you met it\n\n", true);
  const [head, body] = cut(`\n\n${rest}`, "\n\n## Explanation\n\n", false);
  if (!meta.get("title") || !meta.get("topic") || body === null || met === null) throw new Error(`${name}.md has a part missing`);
  const bullets = (part: string) => [...part.matchAll(/^- (.*)$/gm)].map((m) => m[1]!);
  return {
    name, title: meta.get("title")!, topic: meta.get("topic")!, learned: meta.get("learned") ?? "",
    ticked: meta.get("ticked") ?? "", suggested: meta.get("suggested") === "true", explained: meta.get("explained") ?? "",
    q: /^Q: (.*)$/m.exec(head)?.[1] ?? "", a: /^A: (.*)$/m.exec(head)?.[1] ?? "",
    points: bullets(cut(head, "## Key points\n\n", false)[1] ?? ""),
    words: cut(body, "\n\n## In your words\n\n", true)[1] ?? "", met: bullets(met),
  };
}

/** The entry's "In your words" part: what the night's run found in the words it quotes. */
function readCheck(section: string) {
  const head = /^Saved (\S+)\. (Explained|Not yet explained)\.(.*)$/m.exec(section);
  if (!head) return null;
  const words = section.split("\n").filter((l) => l === ">" || l.startsWith("> ")).map((l) => l.slice(2)).join("\n");
  const lines = [...section.matchAll(/^(\d+)\. (Said|Missing): (.*)$/gm)];
  return { words, saved: head[1]!, explained: head[2] === "Explained", copied: head[3]!.includes("card's own wording"), lines };
}
const sameWords = (a: string, b: string) => a.trim().split(/\r\n|\r|\n/).map((l) => l.trimEnd()).join("\n") === b.trim();

/** The card's own box without anything that runs, asks, loads or links. */
export const clean = (html: string) => html
  .replace(/<(script|iframe|object|form|button|select|textarea)\b[\s\S]*?<\/\1\s*>/gi, "")
  .replace(/<p>\s*<label\b[\s\S]*?<\/label>\s*<\/p>/gi, "").replace(/<label\b[\s\S]*?<\/label>/gi, "")
  .replace(/<\/?(input|iframe|object|embed|link|meta|form|img|image|base|script|source|video|audio)\b[^>]*>/gi, "")
  .replace(/<[^>]*>/g, (tag) => tag.replace(/[\s/](on\w+|(?:xlink:)?href|src|srcset|action|formaction)\s*=\s*("[^"]*"|'[^']*'|[^\s>]+)/gi, ""))
  .replace(/@import[^;]*;|url\(\s*['"]?(?!#)[^)]*\)/gi, "");

export function learnedIn(db: DatabaseSync, dir: string, clock: () => number, keep: (rating: Rating) => number) {
  const ideas = () => {
    const all: Idea[] = [], broken: string[] = [];
    // The folder is not there until the nightly job's first run.
    for (const f of existsSync(dir) ? readdirSync(dir).filter((f) => f.endsWith(".md")).sort() : []) {
      try { all.push(parseIdea(f.slice(0, -3), readFileSync(join(dir, f), "utf8"))); }
      catch { broken.push(f); }
    }
    return { all, trouble: broken.length ? `Could not read ${broken.join(", ")}. Tell your first mate.` : null };
  };
  const idea = (name: string) => {
    const found = ideas().all.find((i) => i.name === name);
    if (!found) throw new Error("That idea is no longer saved");
    return found;
  };
  const box = (name: string) => { const f = join(dir, `${name}.html`); return existsSync(f) ? clean(readFileSync(f, "utf8")) : ""; };

  const limit = () => Number((db.prepare("select value from settings where key = ?").get(`${DECK}/cards_per_day`) as { value: string } | undefined)?.value ?? LIMIT.usual);
  const ratings = () => (db.prepare("select id, card, rating, time, device, kind from ratings where card glob ? order by rowid").all(`${DECK}/*`) as unknown as (Omit<Entry, "card"> & { card: string })[])
    // The scheduler only groups by `card`, so an idea's name serves as well as a number.
    .map((e) => ({ ...e, card: e.card.slice(DECK.length + 1) }) as unknown as Entry);
  const rows = (what: string, name?: string) => (db.prepare(`select card, value, time from learned_log where what = ?${name ? " and card = ?" : ""} order by rowid`)
    .all(...(name ? [what, `${DECK}/${name}`] : [what])) as { card: string; value: string; time: string }[]);
  /** The latest of "Practise this later" and "Not this one" for each idea. */
  const choices = () => new Map((db.prepare("select card, what, received_at from learned_log where what in ('in', 'out') order by rowid").all() as { card: string; what: string; received_at: string }[])
    .map((c) => [c.card.slice(DECK.length + 1), c]));

  /** The ideas of the deck in the order they come: the owner's own first, then the suggestions. */
  const line = (all: Idea[]) => {
    const chosen = choices();
    const own = (i: Idea) => chosen.get(i.name)?.what === "in" || i.ticked !== "";
    const when = (i: Idea) => i.ticked || chosen.get(i.name)!.received_at;
    const inIt = all.filter((i) => chosen.get(i.name)?.what !== "out" && (own(i) || i.suggested));
    return [...inIt.filter(own).sort((a, b) => when(a).localeCompare(when(b))), ...inIt.filter((i) => !own(i))]
      .map((i) => ({ ...i, why: !i.q ? "No good question yet" : own(i) ? "You ticked it" : "Suggested" }))
      // A suggestion with no question only stays in the list.
      .filter((i) => i.q || i.why === "No good question yet" && own(i));
  };

  const plan = ({ offset, extra = [] }: Day, all = ideas().all) => {
    const states = cardStates(ratings()) as unknown as Map<string, { due: Date; last: Entry }>, now = new Date(clock());
    const from = startOfDay(now, offset).getTime(), to = endOfDay(now, offset).getTime();
    const today = (e: Entry) => Date.parse(e.time) >= from && Date.parse(e.time) < to;
    const known = new Set(all.filter((i) => i.q).map((i) => i.name)), mine = [...states].filter(([name]) => known.has(name));
    const due = mine.filter(([, s]) => !today(s.last) && s.due.getTime() < to).sort((a, b) => a[1].due.getTime() - b[1].due.getTime()).map(([name]) => name);
    const again = mine.filter(([, s]) => today(s.last) && s.last.rating === 1).map(([name]) => name);
    const done = mine.filter(([, s]) => today(s.last)).length;
    const waiting = line(all).filter((i) => !states.has(i.name));
    const askable = waiting.filter((i) => i.q).map((i) => i.name);
    const added = extra.filter((name) => askable.includes(name));
    const fresh = askable.filter((name) => !added.includes(name)).slice(0, Math.max(0, limit() - done - due.length));
    const more = askable.filter((name) => !fresh.includes(name) && !extra.includes(name)).slice(0, MORE);
    const order = [...due, ...fresh, ...added, ...again];
    // When the next card comes back, for a day with nothing left.
    const next = [...mine].map(([, s]) => s.due).filter((d) => d.getTime() >= to).sort((a, b) => a.getTime() - b.getTime())[0];
    return { order, due: due.length + again.length, fresh: fresh.length + added.length, waiting, more, states, nextDue: next?.toISOString() ?? null };
  };

  /**
   * Whether this rating is the moment to ask for the idea in the owner's words: the third Good or Easy in a row.
   * Asks are read from the ratings, so nothing extra is stored: two in any seven days at most.
   */
  const asks = (id: string) => {
    const run = new Map<string, number>(), asked: { id: string; at: number }[] = [];
    for (const e of ratings()) {
      const name = String(e.card), n = e.rating >= 3 ? (run.get(name) ?? 0) + 1 : 0;
      run.set(name, n);
      if (n !== 3) continue;
      const at = Date.parse(e.time);
      if (rows("explained", name).some((r) => Date.parse(r.time) <= at)) continue;
      if (asked.filter((a) => a.at > at - 7 * 86_400_000).length >= ASKS_A_WEEK) continue;
      asked.push({ id: e.id, at });
    }
    return asked.some((a) => a.id === id);
  };

  /** Adds one row. The same id again keeps the first. */
  const add = (id: string, name: string, what: string, value: string, time: string, device: string) => {
    db.exec("begin immediate");
    try {
      if (!db.prepare("select 1 from learned_log where id = ?").get(id)) db.prepare("insert into learned_log values (?,?,?,?,?,?,?)").run(id, `${DECK}/${name}`, what, value, time, device, new Date(clock()).toISOString());
      db.exec("commit");
    } catch (e) { db.exec("rollback"); throw e; }
  };

  /** What the night's run found in the latest words, or null while they wait for it. */
  const check = (i: Idea): Check | null => {
    const found = readCheck(i.words), latest = rows("explained", i.name).at(-1);
    if (!found || (latest && !sameWords(latest.value, found.words))) return null;
    // The ticks saved after that explanation. Rows are in the order they arrived, whatever clock each device had.
    const ticks = db.prepare("select value from learned_log where what = 'points' and card = ? and rowid > (select max(rowid) from learned_log where what = 'explained' and card = ?) order by rowid desc limit 1")
      .get(`${DECK}/${i.name}`, `${DECK}/${i.name}`) as { value: string } | undefined;
    const ticked: number[] | null = ticks ? JSON.parse(ticks.value) : null;
    return {
      saved: found.saved, explained: found.explained, copied: found.copied,
      points: i.points.map((point, n) => {
        const l = found.lines.find((x) => Number(x[1]) === n + 1);
        return { point, said: l?.[2] === "Said" ? l[3]! : null, missing: l?.[2] === "Missing" ? l[3]! : null, ticked: ticked ? ticked.includes(n) : null };
      }),
    };
  };
  /** Whether the explanation with this id is one of the first five, which get tick boxes. */
  const testsTheAgent = (id: string) => (db.prepare("select id from learned_log where what = 'explained' order by rowid limit ?").all(TICKED_EXPLANATIONS) as { id: string }[]).some((r) => r.id === id);

  return {
    start: (day: Day) => {
      const { all, trouble } = ideas(), p = plan(day, all);
      return { name: "What you learned", due: p.due, fresh: p.fresh, limit: limit(), waiting: p.waiting.length, saved: all.length, trouble };
    },
    /** The latest rating of this deck, by its title. */
    last: () => {
      const r = db.prepare("select card, rating from ratings where card glob ? order by received_at desc, rowid desc limit 1").get(`${DECK}/*`) as { card: string; rating: number } | undefined;
      const name = r?.card.slice(DECK.length + 1);
      return r ? { title: ideas().all.find((i) => i.name === name)?.title ?? name!, rating: r.rating } : null;
    },
    /** The cards still to do today, whole, so each one opens with no signal. No key points go with them. */
    session: async (day: Day) => {
      const { all } = ideas(), p = plan(day, all), byName = new Map(all.map((i) => [i.name, i]));
      const items = p.order.map((name) => {
        const { title, topic, q, a } = byName.get(name)!;
        return { name, title, topic, q, a, box: box(name), first: !p.states.has(name), kind: day.extra?.includes(name) ? "extra" as const : "session" as const };
      });
      return { items, order: p.order, more: p.more, nextDue: p.nextDue };
    },
    rate: async (r: Rating, day: Day) => {
      const kept = keep(r), p = plan(day);
      return { kept, order: p.order, more: p.more, nextDue: p.nextDue, offer: asks(r.id) };
    },
    setCards: async ({ cards: n }: { cards: number }) => {
      if (!Number.isInteger(n) || n < LIMIT.least || n > LIMIT.most) throw new Error(`Cards a day goes from ${LIMIT.least} to ${LIMIT.most}`);
      db.prepare("insert into settings values (?, ?) on conflict (key) do update set value = excluded.value").run(`${DECK}/cards_per_day`, String(n));
      return n;
    },
    /** Every idea, and for one in the deck whether it waits or has been practised. */
    list: async () => {
      const { all, trouble } = ideas(), waiting = line(all), rated = new Set(ratings().map((e) => String(e.card)));
      const at = new Map(waiting.map((i, n) => [i.name, { n, why: i.why }]));
      return {
        trouble,
        rows: all.map(({ name, title, topic, explained }) => ({
          name, title, topic, explained,
          state: rated.has(name) ? "practised" : at.has(name) ? "waiting" : "",
          why: at.get(name)?.why ?? "", turn: at.get(name)?.n ?? null,
        })),
      };
    },
    /** One idea whole. Its key points come only inside the result of words already saved. */
    idea: async ({ name }: { name: string }) => {
      const i = idea(name), said = rows("explained", name).at(-1);
      const rated = db.prepare("select 1 from ratings where card = ?").get(`${DECK}/${name}`) !== undefined;
      return {
        name, title: i.title, topic: i.topic, explained: i.explained, met: i.met, box: box(name),
        can: i.points.length > 0, state: rated ? "practised" : line([i]).length ? "waiting" : "",
        words: said ? { words: said.value, time: said.time } : null, check: check(i),
      };
    },
    choose: async ({ id, name, choice }: { id: string; name: string; choice: "in" | "out" }) => {
      idea(name);
      add(id, name, choice, "", new Date(clock()).toISOString(), "");
      return choice;
    },
    /** Saves the words, and only then gives the key points. */
    explain: async ({ id, name, words, time, device }: Said) => {
      const i = idea(name);
      if (!i.points.length) throw new Error("This idea has no key points yet");
      if (!words.trim()) throw new Error("Write something first");
      if (words.length > MOST_WORDS) throw new Error(`Keep it under ${MOST_WORDS} characters`);
      add(id, name, "explained", words, time, device);
      return { points: i.points, ticks: testsTheAgent(id) };
    },
    /** The ticks that test the agent. They are kept beside the result and never count. */
    tick: async ({ id, name, said, time, device }: { id: string; name: string; said: number[]; time: string; device: string }) => {
      const latest = db.prepare("select id from learned_log where what = 'explained' and card = ? order by rowid desc limit 1").get(`${DECK}/${name}`) as { id: string } | undefined;
      if (!latest || !testsTheAgent(latest.id)) throw new Error("Tick boxes come only on your first five explanations");
      add(id, name, "points", JSON.stringify(said.filter((n) => Number.isInteger(n))), time, device);
      return true;
    },
  };
}
