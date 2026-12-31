import { chmodSync, existsSync, mkdirSync, readdirSync, renameSync, rmSync, statSync } from "node:fs";
import { join } from "node:path";
import { DatabaseSync } from "node:sqlite";
import { patternChoices } from "./engine/choices.ts";
import { readContent } from "./engine/content/read.ts";
import type { Content } from "./engine/content/types.ts";
import { planDay } from "./engine/plan.ts";
import { listTags } from "./engine/tags.ts";
import type { Entry } from "./engine/shared.ts";
import { startOfDay } from "./engine/time.ts";
import { learnedIn, TABLES as LEARNED_TABLES } from "./learned.ts";

export type Rating = { id: string; card: string; rating: number; time: string; device: string; kind: "session" | "extra"; picked?: string | null; pickSeconds?: number | null };
export type Day = { offset: number; extra?: number[] };

const DECK = "leetcode", COMPANIES = ["jane-street", "google", "stripe", "supabase", "tiktok"], LIMIT = { least: 1, usual: 5, most: 20 };
const TABLES = `
create table if not exists ratings (
  id text primary key, card text not null check (card glob '[a-z]*/?*'), rating integer not null check (rating between 1 and 4),
  time text not null, device text not null, kind text not null check (kind in ('session', 'extra')), received_at text not null,
  picked text, pick_seconds real check (pick_seconds >= 0)) strict;
create table if not exists settings (key text primary key, value text not null) strict;
create trigger if not exists ratings_no_update before update on ratings begin select raise(abort, 'a saved rating never changes'); end;
create trigger if not exists ratings_no_delete before delete on ratings begin select raise(abort, 'a saved rating never changes'); end;
create trigger if not exists ratings_no_replace before insert on ratings when exists (select 1 from ratings where id = new.id) begin select raise(abort, 'a saved rating never changes'); end;${LEARNED_TABLES}`;
const PUT_BACK = "Put the copy back first.";
const shape = (db: DatabaseSync) => new Map((db.prepare("select name, sql from sqlite_master where sql is not null").all() as { name: string; sql: string }[]).map((o) => [o.name, o.sql]));

/** Opens the ratings database. It never starts over an emptied or damaged one, and keeps a copy before a change to its tables. */
function openRatings(file: string, copies: string, hasCopy: boolean, clock: () => number): DatabaseSync {
  let db: DatabaseSync | null = null;
  try {
    db = new DatabaseSync(file, { timeout: 5000 });
    const health = (db.prepare("pragma quick_check").get() as { quick_check: string }).quick_check;
    const had = shape(db);
    if (health !== "ok" || (hasCopy && !had.has("ratings"))) throw new Error("unhealthy");
    chmodSync(file, 0o600);
    const model = new DatabaseSync(":memory:");
    model.exec(TABLES);
    const changes = [...shape(model)].some(([name, sql]) => had.get(name) !== sql);
    model.close();
    if (changes && had.has("ratings")) {
      // Kept until the owner says it can go.
      const kept = join(copies, `before-change-${new Date(clock()).toISOString().replaceAll(/[:.]/g, "-")}.sqlite`);
      db.exec(`vacuum into '${kept.replaceAll("'", "''")}'`);
      chmodSync(kept, 0o600);
    }
    db.exec("pragma journal_mode = wal; pragma synchronous = full; pragma recursive_triggers = on;" + TABLES);
    return db;
  } catch (e) {
    db?.close();
    const message = (e as Error).message;
    if (message === "unhealthy" || /not a database|malformed/.test(message)) throw new Error(`The ratings database is damaged. ${PUT_BACK}`);
    throw e;
  }
}
const newestChange = (dir: string): string => { let newest = 0, files = 0; const go = (d: string) => { for (const e of readdirSync(d, { withFileTypes: true })) { const p = join(d, e.name); if (e.isDirectory()) go(p); else { files++; newest = Math.max(newest, statSync(p).mtimeMs); } } }; go(dir); return `${files} ${newest}`; };

/** The flashcards kept in `folder`, with the cards read from `cardsFolder` and the ideas from `ideasFolder`. */
export function flashcardsIn(folder: string, cardsFolder: string, clock: () => number = Date.now, ideasFolder = join(folder, "entries")) {
  const file = join(folder, "flashcards.sqlite"), copies = join(folder, "copies"), copy = join(copies, "flashcards.sqlite");
  // Never start empty when a copy shows there were ratings.
  if (!existsSync(file) && existsSync(copy)) throw new Error(`The ratings database is missing, and a copy of it is there. ${PUT_BACK}`);
  for (const f of [folder, copies]) {
    mkdirSync(f, { recursive: true, mode: 0o700 });
    chmodSync(f, 0o700);
  }
  const db = openRatings(file, copies, existsSync(copy), clock);

  let content: Content | null = null, seen = "", cardTrouble: string | null = null;
  // With no good cards yet, each ask reads again, so each one names the broken file.
  const cards = () => { const now = newestChange(cardsFolder); if (now !== seen || !content) { seen = now; try { content = readContent(cardsFolder); cardTrouble = null; } catch (e) { cardTrouble = (e as Error).message; if (!content) throw e; } } return content!; };
  const limit = () => Number((db.prepare("select value from settings where key = ?").get(`${DECK}/new_cards_per_day`) as { value: string } | undefined)?.value ?? LIMIT.usual);
  const log = () => (db.prepare("select id, card, rating, time, device, kind from ratings where card glob ?").all(`${DECK}/*`) as unknown as (Omit<Entry, "card"> & { card: string })[]).map((e) => ({ ...e, card: Number(e.card.slice(DECK.length + 1)) }) as Entry);
  const plan = (offset: number, extra: number[] = []) => planDay(cards() as never, log(), { newCardsPerDay: limit(), dailyNewProblem: false, companies: [] }, new Date(clock()), extra, offset);
  const count = (d: DatabaseSync) => Number((d.prepare("select count(*) n from ratings").get() as { n: number }).n);

  /** Saves a rating once, and answers with the one that was kept. */
  const keep = (r: Rating) => {
    db.exec("begin immediate"); let kept: number;
    try {
      const had = db.prepare("select rating from ratings where id = ?").get(r.id) as { rating: number } | undefined;
      if (!had) db.prepare("insert into ratings values (?,?,?,?,?,?,?,?,?)").run(r.id, r.card, r.rating, r.time, r.device, r.kind, new Date(clock()).toISOString(), r.picked ?? null, r.pickSeconds ?? null);
      kept = had?.rating ?? r.rating; db.exec("commit");
    } catch (e) { db.exec("rollback"); throw e; }
    return kept;
  };
  const learned = learnedIn(db, ideasFolder, clock, keep);

  return {
    learned,
    /** False once the database file has gone from under it. */
    there: () => existsSync(file),
    /** The start page. */
    start: async ({ offset }: { offset: number }) => { const p = plan(offset); return { decks: [{ id: DECK, name: "LeetCode", due: p.dueCount, fresh: p.newCount, limit: limit() }], trouble: cardTrouble, last: db.prepare("select card, rating, time from ratings where card glob ? order by received_at desc, rowid desc limit 1").get(`${DECK}/*`) ?? null, learned: learned.start({ offset }), lastLearned: learned.last() }; },
    /** The cards still to do today, whole, so each one opens with no signal. */
    session: async ({ offset, extra = [] }: Day) => {
      const c = cards(), p = plan(offset, extra);
      const patternOf = (n: number) => c.cards.find((x) => x.number === n)?.pattern;
      return {
        items: p.queue.map((q) => {
          const card = c.cards.find((x) => x.number === q.card)!;
          const choices = patternChoices(card.pattern, c.patterns as never, card.number).map((x) => x.id);
          return { kind: q.kind, card, choices, tags: listTags(card, c.popularLists, c.companyLists, COMPANIES) };
        }),
        patterns: c.patterns.map(({ id, name }) => ({ id, name })),
        tree: c.tree,
        /** The rated cards with their patterns. A card of a pattern seen on another card has blanks. */
        seen: [...p.states.keys()].flatMap((n) => (patternOf(n) ? [{ card: n, pattern: patternOf(n)! }] : [])),
        more: p.moreCards,
        nextDue: p.nextDue?.toISOString() ?? null,
      };
    },
    /** Saves a rating once. A second tap with the same id answers with the rating that was kept. */
    rate: async (r: Rating, { offset, extra = [] }: { offset: number; extra?: number[] }) => {
      const kept = keep(r);
      const p = plan(offset, extra); return { kept, order: p.queue.map((q) => q.card), more: p.moreCards, nextDue: p.nextDue?.toISOString() ?? null };
    },
    setNewCards: async ({ cards: n }: { cards: number }) => { if (!Number.isInteger(n) || n < LIMIT.least || n > LIMIT.most) throw new Error(`New cards a day goes from ${LIMIT.least} to ${LIMIT.most}`); db.prepare("insert into settings values (?, ?) on conflict (key) do update set value = excluded.value").run(`${DECK}/new_cards_per_day`, String(n)); return n; },
    /** One whole copy each day, checked before it takes the place of the last one. */
    copyToday: async (offset: number) => {
      const today = startOfDay(new Date(clock()), offset).getTime();
      if (existsSync(copy) && statSync(copy).mtimeMs >= today) return "already copied today";
      const fresh = join(copies, "unfinished.sqlite"); rmSync(fresh, { force: true }); db.exec(`vacuum into '${fresh.replaceAll("'", "''")}'`);
      const c = new DatabaseSync(fresh, { readOnly: true }); const ok = (c.prepare("pragma integrity_check").get() as { integrity_check: string }).integrity_check === "ok", n = count(c); c.close();
      let before = 0; if (existsSync(copy)) { const old = new DatabaseSync(copy, { readOnly: true }); before = count(old); old.close(); }
      if (!ok || n < before) { rmSync(fresh); throw new Error(`The new copy holds ${n} ratings and the last one ${before}. The last one stays.`); }
      chmodSync(fresh, 0o600); renameSync(fresh, copy); return `copied ${n} ratings`;
    },
    close: () => db.close(),
  };
}
