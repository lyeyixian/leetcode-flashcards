// The rules of the second deck. Every entry and every database here is made up.
// tests/fixtures/entries was written by the nightly job's own code, so the panel reads the job's real format.
import assert from "node:assert/strict";
import { cpSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { DatabaseSync } from "node:sqlite";
import { test } from "node:test";
import { flashcardsIn } from "../flashcards.ts";
import { CARDS, DAY, KL, MONDAY, folder, rows } from "./kit.ts";

const FIXTURES = join(import.meta.dirname, "fixtures/entries");
const KETTLE = "why-a-kettle-clicks-off", BREAD = "why-bread-rises";

/** A copy of the made-up entries, which a test may change. */
export const entries = () => {
  const dir = mkdtempSync(join(tmpdir(), "learned-"));
  cpSync(FIXTURES, dir, { recursive: true });
  return dir;
};
const log = (dir: string) => {
  const db = new DatabaseSync(join(dir, "flashcards.sqlite"), { readOnly: true });
  const all = db.prepare("select * from learned_log order by rowid").all() as Record<string, unknown>[];
  db.close();
  return all;
};
function deck(dir = folder(), ideas = entries()) {
  const clock = { now: MONDAY };
  const f = flashcardsIn(dir, CARDS, () => clock.now, ideas);
  let n = 0;
  const id = () => `id-${clock.now}-${n++}`;
  const time = () => new Date(clock.now).toISOString();
  const start = async () => (await f.start({ offset: KL })).learned;
  const today = async (extra: string[] = []) => (await f.learned.session({ offset: KL, extra })).order;
  const rate = (name: string, rating: number, extra: string[] = []) =>
    f.learned.rate({ id: id(), card: `learned/${name}`, rating, time: time(), device: "iPhone", kind: "session" }, { offset: KL, extra });
  const explain = (name: string, words = "My own words about it.", key = id()) => f.learned.explain({ id: key, name, words, time: time(), device: "iPhone" });
  const choose = (name: string, choice: "in" | "out") => f.learned.choose({ id: id(), name, choice });
  const later = (days: number) => void (clock.now += days * DAY);
  return { dir, ideas, f, clock, id, start, today, rate, explain, choose, later };
}

test("an empty deck or a missing folder saves nothing and asks nothing", async () => {
  const d = deck(folder(), join(tmpdir(), "no-such-folder-for-learned"));
  assert.deepEqual(await d.start(), { name: "What you learned", due: 0, fresh: 0, limit: 5, waiting: 0, saved: 0, trouble: null });
  assert.deepEqual(await d.today(), []);
  assert.deepEqual((await d.f.learned.list()).rows, []);
});

test("five new cards a day by default: ticked ideas first, oldest tick first, then suggestions", async () => {
  const d = deck(), order = await d.today();
  assert.deepEqual(order.slice(0, 2), [KETTLE, BREAD]);
  assert.equal(order.length, 5);
  assert.deepEqual(await d.start(), { name: "What you learned", due: 0, fresh: 5, limit: 5, waiting: 9, saved: 10, trouble: null });
});

test("an idea with no question, or one neither ticked nor suggested, does not get into the deck", async () => {
  const d = deck();
  await d.f.learned.setCards({ cards: 20 });
  const order = await d.today();
  assert.ok(!order.includes("why-a-stick-looks-bent") && !order.includes("how-a-seed-wakes"));
});

test("the new cards a day go from 1 to 20 and do not touch the LeetCode number", async () => {
  const d = deck();
  await d.f.learned.setCards({ cards: 2 });
  assert.equal((await d.today()).length, 2);
  for (const n of [0, 21, 1.5]) await assert.rejects(d.f.learned.setCards({ cards: n }));
  assert.equal((await d.f.start({ offset: KL })).decks[0]!.limit, 5);
});

test("reviews come first, and new ones only fill the places left", async () => {
  const d = deck();
  for (const name of await d.today()) await d.rate(name, 3);
  assert.deepEqual(await d.today(), []);
  d.later(30);
  const order = await d.today(), start = await d.start();
  assert.equal(start.due, 5);
  assert.equal(start.fresh, 0);
  assert.equal(order.length, 5);
});

test("more than five due cards all show", async () => {
  const d = deck();
  await d.f.learned.setCards({ cards: 7 });
  for (const name of await d.today()) await d.rate(name, 3);
  await d.f.learned.setCards({ cards: 1 });
  d.later(30);
  assert.equal((await d.today()).length, 7);
});

test("Again comes back in the same session and does not count as one of the five", async () => {
  const d = deck(), first = await d.today();
  const reply = await d.rate(first[0]!, 1);
  assert.deepEqual(reply.order, [...first.slice(1), first[0]]);
});

test("5 more cards come from the ones that wait", async () => {
  const d = deck();
  let reply = { more: [] as string[], order: await d.today() };
  for (const name of reply.order) reply = await d.rate(name, 3);
  assert.equal(reply.more.length, 3);
  assert.deepEqual(await d.today(reply.more), reply.more);
});

test("a rating goes into the ratings table under learned/, and LeetCode never shows it as its last", async () => {
  const d = deck();
  await d.rate(KETTLE, 3);
  assert.deepEqual(rows(d.dir).map((r) => r.card), [`learned/${KETTLE}`]);
  const start = await d.f.start({ offset: KL });
  assert.equal(start.last, null);
  assert.deepEqual({ ...start.lastLearned }, { title: "Why a kettle clicks off", rating: 3 });
  assert.deepEqual(start.decks[0], { id: "leetcode", name: "LeetCode", due: 0, fresh: 5, limit: 5 });
});

test("a session gives each card its box without anything that runs or asks, and no key points", async () => {
  const d = deck();
  writeFileSync(join(d.ideas, `${KETTLE}.html`), `<style>.a{}</style>\n<section><img src=x onerror="bad()"><script>bad()</script><a href="elsewhere.html">link</a><label><input type="checkbox"> tick</label><form><input></form><iframe></iframe><p>kept words</p></section>`);
  const item = (await d.f.learned.session({ offset: KL })).items[0]!;
  assert.equal(item.name, KETTLE);
  assert.equal(item.first, true);
  assert.match(item.box, /kept words/);
  assert.doesNotMatch(item.box, /onerror|<script|href|<input|<iframe|<form|<img|<label/);
  assert.ok(!JSON.stringify(item).includes("Two metals grow"));
});

test("Not this one takes an idea out, Practise this later puts one in, and the latest choice wins", async () => {
  const d = deck();
  await d.choose(KETTLE, "out");
  assert.ok(!(await d.today()).includes(KETTLE));
  assert.equal((await d.start()).waiting, 8);
  await d.choose("how-a-seed-wakes", "in");
  await d.choose(KETTLE, "in");
  const order = await d.today();
  assert.ok(order.includes(KETTLE) && order.includes("how-a-seed-wakes"));
});

test("the list holds every idea by topic, and says what waits for the deck and why", async () => {
  const d = deck();
  const { rows: list } = await d.f.learned.list();
  assert.equal(list.length, 10);
  const of = (name: string) => list.find((r) => r.name === name)!;
  assert.deepEqual({ topic: of(KETTLE).topic, state: of(KETTLE).state, why: of(KETTLE).why }, { topic: "Kitchen", state: "waiting", why: "You ticked it" });
  assert.equal(of("how-a-lock-works").why, "Suggested");
  // A ticked idea with no good question waits and says so. A plain one only sits in the list.
  assert.deepEqual([of("why-a-stick-looks-bent").state, of("why-a-stick-looks-bent").why], ["waiting", "No good question yet"]);
  assert.equal(of("how-a-seed-wakes").state, "");
  await d.rate(KETTLE, 3);
  assert.equal((await d.f.learned.list()).rows.find((r) => r.name === KETTLE)!.state, "practised");
});

test("the key points stay hidden until the words are saved", async () => {
  const d = deck();
  const before = await d.f.learned.idea({ name: BREAD });
  assert.equal(before.can, true);
  assert.ok(!JSON.stringify(before).includes("Yeast makes gas."));
  const saved = await d.explain(BREAD);
  assert.deepEqual(saved.points, ["Yeast makes gas.", "Dough holds it."]);
  assert.deepEqual(log(d.dir).map((r) => [r.card, r.what, r.value]), [[`learned/${BREAD}`, "explained", "My own words about it."]]);
  const after = await d.f.learned.idea({ name: BREAD });
  assert.equal(after.words!.words, "My own words about it.");
  assert.equal(after.check, null, "not checked before the night's run");
});

test("the night's result shows the person's own sentence under each key point, or what is missing", async () => {
  const d = deck(), words = "When it boils,\nthe hot steam warms a strip and it turns off.";
  await d.explain(KETTLE, words);
  const idea = await d.f.learned.idea({ name: KETTLE });
  assert.deepEqual(idea.check, {
    saved: "2027-01-03", explained: false, copied: false,
    points: [
      { point: "Two metals grow by different amounts.", said: null, missing: "nothing about two metals", ticked: null },
      { point: "Steam heats the strip.", said: "the hot steam warms a strip", missing: null, ticked: null },
      { point: "The bent strip opens the switch.", said: null, missing: "the switch is not named", ticked: null },
    ],
  });
});

test("words saved after the night's run wait for the next one, and an old result is not shown for them", async () => {
  const d = deck();
  await d.explain(KETTLE, "A newer try at it.");
  assert.equal((await d.f.learned.idea({ name: KETTLE })).check, null);
});

test("ticks come only on the first five explanations, sit beside the result and never count", async () => {
  const d = deck();
  for (const name of [BREAD, "how-a-lock-works", "how-a-fuse-works", "why-ice-floats"]) assert.equal((await d.explain(name)).ticks, true);
  const fifth = await d.explain(KETTLE, "When it boils,\nthe hot steam warms a strip and it turns off.");
  assert.equal(fifth.ticks, true);
  await d.f.learned.tick({ id: d.id(), name: KETTLE, said: [1, 2], time: new Date(d.clock.now).toISOString(), device: "iPhone" });
  const idea = await d.f.learned.idea({ name: KETTLE });
  assert.deepEqual(idea.check!.points.map((p) => p.ticked), [false, true, true]);
  assert.equal(idea.check!.explained, false, "a tick proves nothing");
  assert.equal(idea.explained, "");
  assert.equal((await d.explain("why-soap-cleans")).ticks, false);
  await assert.rejects(d.f.learned.tick({ id: d.id(), name: "why-soap-cleans", said: [0], time: new Date(d.clock.now).toISOString(), device: "iPhone" }));
});

test("empty words, too many words and an unknown idea are refused", async () => {
  const d = deck();
  await assert.rejects(d.explain(BREAD, "   "));
  await assert.rejects(d.explain(BREAD, "x".repeat(5001)));
  await assert.rejects(d.explain("how-a-seed-wakes-not", "words"));
  await assert.rejects(d.explain("why-a-stick-looks-bent", "words"), "no key points to check against");
  assert.equal(log(d.dir).length, 0);
});

test("a second Save with the same id keeps one row", async () => {
  const d = deck();
  await d.explain(BREAD, "First.", "same");
  await d.explain(BREAD, "Second.", "same");
  assert.deepEqual(log(d.dir).map((r) => r.value), ["First."]);
});

test("a saved row of learned_log cannot be changed, deleted or replaced", async () => {
  const d = deck();
  await d.explain(BREAD, "Kept.", "one");
  const db = new DatabaseSync(join(d.dir, "flashcards.sqlite"));
  db.exec("pragma recursive_triggers = on");
  for (const sql of ["update learned_log set value = 'x'", "delete from learned_log", "insert or replace into learned_log values ('one','learned/a','in','', 't','d','r')"]) assert.throws(() => db.exec(sql), /never changes/, sql);
  db.close();
  assert.deepEqual(log(d.dir).map((r) => r.value), ["Kept."]);
});

test("the third Good in a row offers to explain the idea, once, and twice a week at most", async () => {
  const d = deck(), names = [KETTLE, BREAD, "how-a-lock-works"];
  const offers: string[] = [];
  for (let round = 0; round < 4; round++) {
    for (const name of names) if ((await d.rate(name, 3)).offer) offers.push(`${round} ${name}`);
    d.later(1);
  }
  assert.deepEqual(offers, [`2 ${KETTLE}`, `2 ${BREAD}`]);
});

test("Again or Hard starts the count of Good over, and an idea already explained is not offered", async () => {
  const d = deck();
  for (const rating of [3, 3, 2, 3, 3]) { assert.equal((await d.rate(KETTLE, rating)).offer, false); d.later(1); }
  assert.equal((await d.rate(KETTLE, 3)).offer, true);
  await d.explain(BREAD);
  let offered = false;
  for (let i = 0; i < 3; i++) { offered ||= (await d.rate(BREAD, 4)).offer; d.later(1); }
  assert.equal(offered, false);
});

test("an older database gets the new table after a copy, and its ratings stay as they were", async () => {
  const dir = folder();
  const before = flashcardsIn(dir, CARDS, () => MONDAY);
  await before.rate({ id: "r1", card: "leetcode/207", rating: 3, time: new Date(MONDAY).toISOString(), device: "iPhone", kind: "session" }, { offset: KL });
  before.close();
  const db = new DatabaseSync(join(dir, "flashcards.sqlite"));
  db.exec("drop table learned_log");
  const table = () => (db.prepare("select sql from sqlite_master where name = 'ratings'").get() as { sql: string }).sql;
  const shape = table();
  db.close();
  const kept = rows(dir);
  rmSync(join(dir, "copies"), { recursive: true });
  flashcardsIn(dir, CARDS, () => MONDAY, entries()).close();
  const made = readdirSync(join(dir, "copies")).filter((f) => f.startsWith("before-change-"));
  assert.equal(made.length, 1);
  assert.deepEqual(rows(dir, `copies/${made[0]}`), kept);
  assert.deepEqual(rows(dir), kept);
  const again = new DatabaseSync(join(dir, "flashcards.sqlite"), { readOnly: true });
  assert.equal((again.prepare("select sql from sqlite_master where name = 'ratings'").get() as { sql: string }).sql, shape);
  assert.equal((again.prepare("select count(*) n from learned_log").get() as { n: number }).n, 0);
  again.close();
});

test("an entry that cannot be read is named, and the others still show", async () => {
  const d = deck();
  writeFileSync(join(d.ideas, "broken.md"), "not an entry\n");
  const start = await d.start();
  assert.equal(start.saved, 10);
  assert.match(start.trouble!, /broken\.md/);
});

test("the reader takes every part from the file the nightly job writes", async () => {
  const d = deck();
  const idea = await d.f.learned.idea({ name: KETTLE });
  assert.equal(idea.title, "Why a kettle clicks off");
  assert.equal(idea.topic, "Kitchen");
  assert.deepEqual(idea.met, ["MADE-1, A made-up card about why a kettle clicks off"]);
  assert.match(idea.box, /Steam reaches the strip/);
  assert.match(readFileSync(join(d.ideas, `${KETTLE}.md`), "utf8"), /^## In your words$/m);
});

test("ticks go with the explanation before them, whatever time zone each was saved in", async () => {
  const d = deck(), words = "When it boils,\nthe hot steam warms a strip and it turns off.";
  await d.f.learned.explain({ id: "e", name: KETTLE, words, time: "2027-01-04T09:00:00+08:00", device: "iPhone" });
  await d.f.learned.tick({ id: "t", name: KETTLE, said: [0], time: "2027-01-04T01:00:30Z", device: "computer" });
  assert.deepEqual((await d.f.learned.idea({ name: KETTLE })).check!.points.map((p) => p.ticked), [true, false, false]);
});

test("words with an empty line are matched to the result that quotes them", async () => {
  const d = deck(), path = join(d.ideas, `${KETTLE}.md`);
  writeFileSync(path, readFileSync(path, "utf8").replace("> When it boils,\n", "> When it boils,\n>\n"));
  await d.explain(KETTLE, "When it boils,\r\n\r\nthe hot steam warms a strip and it turns off.  \n");
  assert.equal((await d.f.learned.idea({ name: KETTLE })).check!.saved, "2027-01-03");
});
