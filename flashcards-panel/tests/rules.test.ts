// The rules, one test for each numbered check in the specs that version 1 covers, then the design's own checks.
import assert from "node:assert/strict";
import { chmodSync, cpSync, existsSync, mkdirSync, readFileSync, readdirSync, rmSync, statSync, utimesSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { DatabaseSync } from "node:sqlite";
import { test } from "node:test";
import { flashcardsIn } from "../flashcards.ts";
import { readContent } from "../engine/content/read.ts";
import { blankCode } from "../engine/blanks.ts";
import { backlogOrder } from "../engine/plan.ts";
import { listTags } from "../engine/tags.ts";
import { CARDS, DAY, KL, MONDAY, folder, practice, rows } from "./kit.ts";

const content = readContent(CARDS);
const card = (n: number) => content.cards.find((c) => c.number === n)!;

test("every-page 7: progress is the same on every device", async () => {
  const phone = practice(), [first] = await phone.today();
  await phone.rate(first!, 3);
  await phone.f.setNewCards({ cards: 7 });
  const laptop = practice(phone.dir);
  assert.equal((await laptop.deck()).limit, 7);
  assert.ok(!(await laptop.today()).includes(first!));
});

test("practice-session 1: the deck says how many cards are due and how many are new", async () => {
  const p = practice();
  assert.deepEqual(await p.deck(), { id: "leetcode", name: "LeetCode", due: 0, fresh: 5, limit: 5 });
});

test("practice-session 2: all due cards come before the first new card", async () => {
  const p = practice(), first = await p.today();
  for (const n of first) await p.rate(n, 3);
  p.later(30);
  const next = await p.today();
  assert.deepEqual(next.slice(0, 5).sort(), [...first].sort());
  assert.ok(next.slice(5).every((n) => !first.includes(n)));
});

test("practice-session 3: the new cards a day do not limit the due cards", async () => {
  const p = practice();
  await p.f.setNewCards({ cards: 12 });
  for (const n of await p.today()) await p.rate(n, 3);
  await p.f.setNewCards({ cards: 1 });
  p.later(30);
  assert.equal((await p.deck()).due, 12);
});

test("practice-session 4: at most 5 new cards a day by default", async () => {
  const p = practice(), first = await p.today();
  assert.equal(first.length, 5);
  for (const n of first) await p.rate(n, 3);
  assert.deepEqual(await p.today(), []);
});

test("practice-session 5: a new number of new cards a day is used, from 1 to 20", async () => {
  const p = practice();
  await p.f.setNewCards({ cards: 8 });
  assert.equal((await p.today()).length, 8);
  for (const n of [0, 21, 2.5]) await assert.rejects(p.f.setNewCards({ cards: n }));
  assert.equal((await practice(p.dir).today()).length, 8);
});

test("practice-session 6: new cards mix the patterns and do not follow the pattern list", () => {
  const order = backlogOrder(content).slice(0, 20), patterns = order.map((n) => card(n).pattern);
  assert.ok(new Set(patterns).size > 4);
  const listed = content.patterns.flatMap((p) => p.problems);
  assert.notDeepEqual(order, listed.slice(0, 20));
});

test("practice-session 7: a pattern starts with the problems that teach its template", () => {
  const order = backlogOrder(content);
  for (const p of content.patterns) {
    const came = order.filter((n) => card(n).pattern === p.id);
    const taught = p.problems.filter((n) => card(n).source === "attempted");
    assert.deepEqual(came.slice(0, taught.length), taught, p.id);
  }
});

test("practice-session 9: Again brings the card back before the session ends", async () => {
  const p = practice(), items = await p.today();
  assert.deepEqual((await p.rate(items[0]!, 1)).order, [...items.slice(1), items[0]]);
});

test("practice-session 10: Hard comes back before Easy, and each Good or Easy gap is longer", async () => {
  const p = practice(), [hard, easy] = await p.today();
  await p.rate(hard!, 2);
  await p.rate(easy!, 4);
  const due: Record<number, number> = {};
  for (let day = 1; day <= 60 && Object.keys(due).length < 2; day++) {
    p.later(1);
    for (const n of await p.today()) if (n === hard || n === easy) due[n] ??= day;
  }
  assert.ok(due[hard!]! < due[easy!]!, JSON.stringify(due));

  for (const rating of [3, 4]) {
    const q = practice(), [one] = await q.today(), gaps: number[] = [];
    await q.rate(one!, rating);
    for (let review = 0; review < 4; review++) {
      let days = 0;
      do { q.later(1); days++; } while (!(await q.today()).includes(one!));
      gaps.push(days);
      await q.rate(one!, rating);
    }
    assert.ok(gaps.every((g, i) => i === 0 || g > gaps[i - 1]!), gaps.join(" "));
  }
});

test("practice-session 12: a stopped session keeps its ratings and goes on from the next card", async () => {
  const p = practice(), items = await p.today();
  await p.rate(items[0]!, 3);
  await p.rate(items[1]!, 3);
  p.f.close();
  assert.deepEqual(await practice(p.dir).today(), items.slice(2));
});

test("practice-session 13: 5 more cards come after today's, again and again", async () => {
  const p = practice();
  let order = await p.today(), more: number[] = [], seen: number[] = [];
  for (const n of order) ({ order, more } = await p.rate(n, 3));
  for (let round = 0; round < 2; round++) {
    assert.equal(more.length, 5);
    const extra = [...seen, ...more];
    const items = (await p.f.session({ offset: KL, extra })).items;
    assert.deepEqual(items.map((i) => [i.card.number, i.kind]), more.map((n) => [n, "extra"]));
    seen = extra;
    for (const i of items) ({ order, more } = await p.rate(i.card.number, 3, { kind: "extra" }, extra));
    assert.deepEqual(order, []);
  }
});

test("practice-session 14: no more cards to add once every attempted card is seen", async () => {
  const p = practice(), attempted = content.cards.filter((c) => c.source === "attempted");
  for (const c of attempted) await p.rate(c.number, 4);
  assert.deepEqual((await p.f.session({ offset: KL })).more, []);
});

test("practice-session 15: after midnight on the phone, ratings stay, unreached cards are due, and new ones come first", async () => {
  const p = practice(), first = await p.today();
  await p.rate(first[0]!, 3);
  p.clock.now = Date.parse("2027-01-04T15:59:00Z"); // 11:59 PM in Kuala Lumpur
  assert.equal((await p.deck()).fresh, 4);
  p.clock.now = Date.parse("2027-01-04T16:01:00Z");
  const next = await p.today();
  assert.equal(rows(p.dir).length, 1);
  assert.equal(next.length, 5);
  assert.deepEqual(next.slice(0, 4), first.slice(1));
});

test("flashcard 5: each step is short points, and the code steps show pseudocode", () => {
  for (const c of content.cards) for (const s of c.steps) {
    if (s.name === "Variation") continue;
    if (s.name === "Optimised") assert.match(s.html, /<pre><code/, `${c.number} ${s.name}`);
    // docs/features/flashcard.md, check 5: the Brute force step of a problem whose simple way never finishes has no pseudocode.
    else if (s.name === "Brute force") assert.ok(/<pre><code/.test(s.html) || [133, 200].includes(c.number), `${c.number} ${s.name}`);
    else assert.match(s.html, /^<ul>/, `${c.number} ${s.name}`);
  }
});

const popular = [{ id: "blind-75", name: "Blind 75", problems: [1, 2] }];
const companies = { google: { id: "google", name: "Google", problems: [1] }, uber: { id: "uber", name: "Uber", problems: [1] } };

test("list-tags 1: a card has a tag for each of its lists", async () => {
  assert.deepEqual(listTags({ number: 1, source: "attempted" } as never, popular, companies, ["google"]), ["Blind 75", "Google"]);
  const p = practice(), items = (await p.f.session({ offset: KL })).items;
  for (const i of items) {
    const want = content.popularLists.filter((l) => l.problems.includes(i.card.number)).map((l) => l.name);
    assert.deepEqual(i.tags.slice(0, want.length), want);
  }
});

test("list-tags 2: a company that is not in my list gives no tag", async () => {
  const p = practice();
  await p.f.setNewCards({ cards: 20 });
  const tags = (await p.f.session({ offset: KL })).items.flatMap((i) => i.tags);
  const mine = ["Jane Street", "Google", "Stripe", "Supabase", "TikTok"];
  for (const c of content.companies) if (!mine.includes(c.name)) assert.ok(!tags.includes(c.name), c.name);
});

test("list-tags 3: a removed company loses its tag", () => {
  assert.deepEqual(listTags({ number: 1, source: "attempted" } as never, popular, companies, []), ["Blind 75"]);
});

test("list-tags 4: a problem on no list has no tags", () => {
  assert.deepEqual(listTags({ number: 9, source: "attempted" } as never, popular, companies, ["google"]), []);
});

test("a second tap after a lost reply saves nothing new, and answers with the first rating", async () => {
  const p = practice(), [first] = await p.today();
  await p.rate(first!, 3, { id: "a" });
  assert.equal((await p.rate(first!, 2, { id: "a" })).kept, 3);
  assert.deepEqual(rows(p.dir).map((r) => r.rating), [3]);
});

test("a rating keeps its deck and card, the first pattern pick and its seconds", async () => {
  const p = practice();
  await p.rate(20, 3, { picked: "stack", pickSeconds: 6.8 });
  const [row] = rows(p.dir);
  assert.deepEqual([row!.card, row!.picked, row!.pick_seconds, row!.device, row!.kind], ["leetcode/20", "stack", 6.8, "iPhone", "session"]);
});

test("no program can change, delete or replace a saved rating", async () => {
  const p = practice();
  await p.rate(1, 3);
  p.f.close();
  const other = new DatabaseSync(join(p.dir, "flashcards.sqlite"));
  for (const sql of ["update ratings set rating = 1", "delete from ratings", "insert or replace into ratings select id, card, 1, time, device, kind, received_at, picked, pick_seconds from ratings"])
    assert.throws(() => other.exec(sql), /never changes/);
});

test("only my user can open the folders and the database", async () => {
  const p = practice();
  await p.rate(1, 3);
  await p.f.copyToday(KL);
  const mode = (f: string) => statSync(join(p.dir, f)).mode & 0o777;
  assert.deepEqual([".", "copies", "flashcards.sqlite", "flashcards.sqlite-wal", "copies/flashcards.sqlite"].map(mode), [0o700, 0o700, 0o600, 0o600, 0o600]);
});

test("one checked copy each day, which holds every rating", async () => {
  const p = practice();
  p.clock.now = Date.now();
  await p.rate(1, 3);
  await p.rate(3, 3);
  assert.equal(await p.f.copyToday(KL), "copied 2 ratings");
  assert.equal(await p.f.copyToday(KL), "already copied today");
  await p.rate(11, 3);
  p.later(1);
  assert.equal(await p.f.copyToday(KL), "copied 3 ratings");
  assert.equal(rows(p.dir, "copies/flashcards.sqlite").length, 3);
  assert.deepEqual(readdirSync(join(p.dir, "copies")), ["flashcards.sqlite"]);
});

test("a copy with fewer ratings never takes the place of the last one", async () => {
  const full = practice();
  full.clock.now = Date.now();
  await full.rate(1, 3);
  await full.rate(3, 3);
  await full.f.copyToday(KL);
  const fewer = practice();
  fewer.clock.now = Date.now() + 2 * DAY;
  await fewer.rate(1, 3);
  cpSync(join(full.dir, "copies/flashcards.sqlite"), join(fewer.dir, "copies/flashcards.sqlite"));
  await assert.rejects(fewer.f.copyToday(KL), /The last one stays/);
  assert.equal(rows(fewer.dir, "copies/flashcards.sqlite").length, 2);
  assert.ok(!existsSync(join(fewer.dir, "copies/unfinished.sqlite")));
});

const copied = async () => {
  const p = practice();
  await p.rate(1, 3);
  await p.f.copyToday(KL);
  p.f.close();
  for (const end of ["", "-wal", "-shm"]) rmSync(join(p.dir, `flashcards.sqlite${end}`), { force: true });
  return p.dir;
};
const restore = (dir: string) => {
  cpSync(join(dir, "copies/flashcards.sqlite"), join(dir, "flashcards.sqlite"));
  flashcardsIn(dir, CARDS).close();
  assert.equal(rows(dir).length, 1);
};

test("a missing database stops the panel when a copy is there, and makes no empty one", async () => {
  const dir = await copied();
  assert.throws(() => flashcardsIn(dir, CARDS), /is missing.*Put the copy back/);
  assert.ok(!existsSync(join(dir, "flashcards.sqlite")));
  restore(dir);
});

test("an emptied database stops the panel when a copy is there", async () => {
  const dir = await copied();
  writeFileSync(join(dir, "flashcards.sqlite"), "");
  assert.throws(() => flashcardsIn(dir, CARDS), /is damaged.*Put the copy back/);
  assert.equal(statSync(join(dir, "flashcards.sqlite")).size, 0);
  restore(dir);
});

test("a damaged database stops the panel, and stays as it was", async () => {
  const dir = await copied();
  writeFileSync(join(dir, "flashcards.sqlite"), "not a database ".repeat(400));
  assert.throws(() => flashcardsIn(dir, CARDS), /is damaged.*Put the copy back/);
  assert.equal(readFileSync(join(dir, "flashcards.sqlite"), "utf8"), "not a database ".repeat(400));
  restore(dir);
});

test("a change to the tables keeps a separate copy first", async () => {
  const p = practice();
  await p.rate(1, 3);
  p.f.close();
  const other = new DatabaseSync(join(p.dir, "flashcards.sqlite"));
  other.exec("drop trigger ratings_no_delete"); // stands in for an older set of tables
  other.close();
  flashcardsIn(p.dir, CARDS).close();
  const [kept, ...rest] = readdirSync(join(p.dir, "copies")).filter((f) => f.startsWith("before-change-"));
  assert.ok(kept && rest.length === 0);
  assert.equal(rows(p.dir, `copies/${kept}`).length, 1);
  assert.equal(statSync(join(p.dir, "copies", kept!)).mode & 0o777, 0o600);
  flashcardsIn(p.dir, CARDS).close();
  assert.equal(readdirSync(join(p.dir, "copies")).length, 1);
});

test("a broken card file keeps the last good cards and names the file", async () => {
  const cards = join(folder(), "..", "content");
  cpSync(CARDS, cards, { recursive: true });
  const p = practice(folder(), cards), before = (await p.today()).length;
  const one = join(cards, "problems/0207-course-schedule.md");
  writeFileSync(one, readFileSync(one, "utf8").replace("pattern: graphs", "pattern: graph"));
  utimesSync(one, new Date(Date.now() + 5000), new Date(Date.now() + 5000));
  assert.equal((await p.today()).length, before);
  assert.match((await p.f.start({ offset: KL })).trouble!, /0207-course-schedule\.md/);
  // After a restart there are no good cards to keep, so it stops and names the file.
  await assert.rejects(practice(p.dir, cards).f.start({ offset: KL }), /0207-course-schedule\.md/);
});

test("after a restart with a broken card file, every ask names the file", async () => {
  // Made-up cards: four patterns, a tree that leads to each, and one card file that is not a card.
  const cards = join(folder(), "..", "content"), ids = ["red", "green", "blue", "pink"];
  for (const d of ["patterns", "problems"]) mkdirSync(join(cards, d), { recursive: true });
  ids.forEach((id, i) => writeFileSync(join(cards, `patterns/${id}.md`), [
    "---", `id: ${id}`, `name: ${id}`, `order: ${i + 1}`, "problems: []", `lookalikes: [${ids.filter((x) => x !== id).join(", ")}]`, "---",
    ...["Core idea", "Recognise it", "Brute force it beats", "Templates", "Problems", "Cost"].map((s) => `## ${s}`), ""].join("\n")));
  writeFileSync(join(cards, "decision-tree.yaml"), JSON.stringify({ root: "q1", questions: {
    q1: { text: "Red?", yes: "red", no: "q2" }, q2: { text: "Green?", yes: "green", no: "q3" }, q3: { text: "Blue?", yes: "blue", no: "pink" } } }));
  writeFileSync(join(cards, "companies.yaml"), "companies: []\n");
  writeFileSync(join(cards, "problems/0001-made-up.md"), "not a card\n");

  const p = practice(folder(), cards), named = /problems\/0001-made-up\.md/;
  await assert.rejects(p.f.start({ offset: KL }), named);
  await assert.rejects(p.f.start({ offset: KL }), named);
  await assert.rejects(p.today(), named);
  // The made-up folder has no other fault: with the broken file gone, the same store reads it.
  rmSync(join(cards, "problems/0001-made-up.md"));
  assert.equal((await p.deck()).fresh, 0);
});

/** The hidden pieces of a code block, one string for each thing a tap opens, with no spaces. */
const hidden = (code: string[]) => {
  const out: string[] = [];
  for (const part of blankCode(code.join("\n")).flat()) if (part.blank !== false) out[part.blank] = (out[part.blank] ?? "") + part.text.replaceAll(/\s/g, "");
  return out;
};
const whole = (code: string[]) => blankCode(code.join("\n")).map((l) => l.map((p) => p.text).join("")).join("\n");

// The left form is one line. The right form is the same code wrapped inside brackets, as main has it since 6aa1c8c.
const wrapped: [string, string[], string[], string[]][] = [
  ["a condition, as in 0090", ["for i in range(start, n):", "    if i > start and nums[i] == nums[i - 1]: continue"],
    ["for i in range(start, n):", "    if (i > start", "            and nums[i] == nums[i - 1]):", "        continue"], ["i>startandnums[i]==nums[i-1]"]],
  ["a condition before an update, as in 0236", ["def lca(node):", "    if node is None or node is p or node is q:", "        return node", "    l, r = lca(node.left), lca(node.right)"],
    ["def lca(node):", "    if (node is None or node is p", "            or node is q):", "        return node", "    l, r = lca(node.left), lca(node.right)"], ["nodeisNoneornodeispornodeisq"]],
  ["a right side, as in 0011", ["while l < r:", "    best = max(best, (r - l) * min(height[l], height[r]))"],
    ["while l < r:", "    best = max(best,", "        (r - l) * min(height[l], height[r]))"], ["l<r", "max(best,(r-l)*min(height[l],height[r]))"]],
  ["a right side put in brackets to wrap it, as in 0062", ["    for c in range(1, n):", "        dp[r][c] = dp[r - 1][c] + dp[r][c - 1]"],
    ["    for c in range(1, n):", "        dp[r][c] = (dp[r - 1][c]", "            + dp[r][c - 1])"], ["dp[r-1][c]+dp[r][c-1]"]],
];
for (const [name, long, split, want] of wrapped) {
  test(`blanks: ${name} hides the same, on one line or wrapped`, () => {
    assert.deepEqual(hidden(long), want);
    assert.deepEqual(hidden(split), want);
    assert.equal(whole(split), split.join("\n"));
  });
}

test("blanks: a colon or a bracket inside brackets or quotes does not end the condition", () => {
  assert.deepEqual(hidden(['if s[l:r] == "(":', "    n = 1"]), ['s[l:r]=="("', "1"]);
});
