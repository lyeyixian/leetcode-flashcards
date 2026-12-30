// The screens, one test for each numbered check that only a screen can show, then the design's own checks.
import assert from "node:assert/strict";
import { join } from "node:path";
import { DatabaseSync } from "node:sqlite";
import { after, test } from "node:test";
import { rmSync, writeFileSync } from "node:fs";
import { flashcardsIn } from "../flashcards.ts";
import { readContent } from "../engine/content/read.ts";
import { CARDS, DAY, KL, rows } from "./kit.ts";
import { LAB, build, phone } from "./screen/phone.ts";

const skip = LAB ? false : "set FLASHCARDS_LAB to run the screen tests (WebKit, on the home server)";
const built = LAB ? await build(CARDS) : null!;
after(() => built && rmSync(built.work, { recursive: true, force: true }));
const content = readContent(CARDS);
const card = (n: number) => content.cards.find((c) => c.number === n)!;
const patternName = (id: string) => content.patterns.find((p) => p.id === id)!.name;

type Seed = [card: number, rating: number, daysAgo: number];
/** A made-up database. A card rated Again some days ago is due, so it comes first. */
async function seed(ratings: Seed[] = [], newCards?: number) {
  rmSync(built.data, { recursive: true, force: true });
  let now = 0;
  const f = flashcardsIn(built.data, CARDS, () => now);
  for (const [i, [n, rating, ago]] of ratings.entries()) {
    now = Date.now() - ago * DAY + i * 1000;
    await f.rate({ id: `seed${i}`, card: `leetcode/${n}`, rating, time: new Date(now).toISOString(), device: "iPhone", kind: "session" }, { offset: KL });
  }
  if (newCards) await f.setNewCards({ cards: newCards });
  f.close();
}

async function on(t: { after: (f: () => unknown) => void }) {
  const ph = await phone(built);
  t.after(ph.close);
  const { page, frame: f } = await ph.open();
  const button = (name: string) => f.getByRole("button", { name, exact: true });
  const tap = (name: string) => button(name).click();
  const see = (text: string | RegExp) => f.getByText(text).first().waitFor({ timeout: 8000 });
  const body = () => f.locator(".fc").innerText() as Promise<string>;
  const title = () => f.locator("h3").first().innerText() as Promise<string>;
  const start = async () => { await tap("Start"); await button("Continue").waitFor(); };
  const pick = async (id: string) => { await tap("Continue"); await tap(patternName(id)); };
  const reveal = async () => { while (await button("I have it").count()) await tap("I have it"); };
  const rate = async (name: string) => f.locator(".rate button", { hasText: name }).first().click();
  const next = (was: string) => f.waitForFunction((x: string) => document.querySelector("h3")?.textContent !== x, was);
  return { ph, page, f, button, tap, see, body, title, start, pick, reveal, rate, next };
}
const ratingRows = () => rows(built.data);

test("every-page 1: everything reads on a phone without scrolling sideways", { skip }, async (t) => {
  await seed([[207, 1, 2]], 1);
  const s = await on(t);
  const fits = () => s.f.evaluate(() => [...document.querySelectorAll(".fc *")].every((e) => e.getBoundingClientRect().right <= innerWidth + 1 && (e.tagName === "BUTTON" || getComputedStyle(e).display === "inline" || e.scrollWidth <= e.clientWidth + 1 || e.tagName === "PRE")));
  assert.ok(await fits());
  await s.start(); assert.ok(await fits());
  await s.pick("graphs"); await s.reveal(); assert.ok(await fits());
});

test("every-page 2: a whole session needs taps only", { skip }, async (t) => {
  await seed();
  const s = await on(t);
  await s.start(); await s.tap("Continue");
  await s.f.locator(".picks button").first().click(); await s.reveal();
  assert.equal(await s.f.locator("input, textarea, select").count(), 0);
  await s.rate("Good");
  await s.see(/Last saved/);
  assert.deepEqual(s.ph.errors, []);
});

test("every-page 4: with a signal I see the decks and the cards", { skip }, async (t) => {
  await seed();
  const s = await on(t);
  await s.see("LeetCode");
  await s.start();
  assert.match(await s.title(), /^\d+\. /);
});

test("every-page 5: with no signal the panel says so, and Try again works", { skip }, async (t) => {
  await seed();
  const s = await on(t);
  s.ph.state.online = false;
  const { frame } = await s.ph.open();
  await frame.getByText("No connection. Check your signal.").waitFor({ timeout: 8000 });
  s.ph.state.online = true;
  await frame.getByRole("button", { name: "Try again" }).click();
  await frame.getByText("LeetCode").waitFor();
});

test("every-page 6: a rating with no signal keeps the card, and a second tap saves it once", { skip }, async (t) => {
  await seed();
  const s = await on(t);
  await s.start(); await s.tap("Continue"); await s.f.locator(".picks button").first().click(); await s.reveal();
  const was = await s.title();
  s.ph.state.online = false;
  await s.rate("Good");
  await s.see('"Good" was not sent. There is no signal. Tap your rating again.');
  assert.equal(await s.title(), was);
  assert.equal(ratingRows().length, 0);
  s.ph.state.online = true;
  await s.rate("Good"); await s.next(was);
  assert.equal(ratingRows().length, 1);
});

test("Start with no signal says so, and works with the signal back", { skip }, async (t) => {
  await seed();
  const s = await on(t);
  s.ph.state.online = false;
  await s.tap("Start"); await s.see("No connection. Check your signal.");
  s.ph.state.online = true;
  await s.start();
});

test("a second tap after a lost reply keeps the first rating, and says so", { skip }, async (t) => {
  await seed();
  const s = await on(t);
  await s.start(); await s.tap("Continue"); await s.f.locator(".picks button").first().click(); await s.reveal();
  const was = await s.title();
  s.ph.state.dropReply = true;
  await s.rate("Good"); await s.see(/was not sent/);
  await s.rate("Hard"); await s.next(was);
  assert.deepEqual(ratingRows().map((r) => r.rating), [3]);
  await s.see(/stays Good\. Your first tap had arrived\./);
});

test("a server that can't write keeps the card and says so", { skip }, async (t) => {
  await seed();
  const s = await on(t);
  await s.start(); await s.tap("Continue"); await s.f.locator(".picks button").first().click(); await s.reveal();
  const lock = new DatabaseSync(join(built.data, "flashcards.sqlite"));
  lock.exec("create trigger full before insert on ratings begin select raise(abort, 'database or disk is full'); end");
  t.after(() => lock.close());
  const was = await s.title();
  await s.rate("Easy");
  await s.see('"Easy" was not saved. Your server could not write it. Tap your rating again.');
  lock.exec("drop trigger full");
  await s.rate("Easy"); await s.next(was);
  assert.equal(ratingRows().length, 1);
});

test("a damaged database is named on the first screen", { skip }, async (t) => {
  await seed();
  writeFileSync(join(built.data, "flashcards.sqlite"), "not a database ".repeat(400));
  const s = await on(t);
  await s.see("The ratings database is damaged. Put the copy back first.");
});

test("practice-session 1: the deck shows due and new cards, and Start", { skip }, async (t) => {
  await seed([[1, 1, 2]]);
  const s = await on(t);
  await s.see("1 due, 5 new");
  assert.equal(await s.button("Start").count(), 1);
});

test("practice-session 5: minus and plus change the new cards a day", { skip }, async (t) => {
  await seed();
  const s = await on(t);
  await s.tap("More new cards"); await s.see("0 due, 6 new");
  await s.tap("Fewer new cards"); await s.see("0 due, 5 new");
  await s.tap("Fewer new cards"); await s.see("0 due, 4 new");
});

test("practice-session 8: after all steps, four ratings, each with its rule", { skip }, async (t) => {
  await seed();
  const s = await on(t);
  await s.start(); await s.tap("Continue"); await s.f.locator(".picks button").first().click();
  assert.equal(await s.f.locator(".rate").count(), 0);
  await s.reveal();
  assert.deepEqual((await s.f.locator(".rate button").allInnerTexts()).map((x: string) => x.split("\n").map((y) => y.trim()).filter(Boolean)), [
    ["Again", "Wrong pattern, or no idea."],
    ["Hard", "Right pattern, but stuck on the key step or the time and space."],
    ["Good", "Right pattern, approach, and time and space, with some thought."],
    ["Easy", "All of it, at once."],
  ]);
});

test("practice-session 9: Again twice on the last card saves both and shows it again", { skip }, async (t) => {
  await seed([[1, 1, 2]], 1);
  const s = await on(t);
  await s.start();
  const round = async () => { await s.tap("Continue"); await s.f.locator(".picks button").first().click(); await s.reveal(); await s.rate("Again"); await s.button("Continue").waitFor(); };
  await round(); // the due card
  await round(); // the new card
  await round(); await round(); await round();
  assert.equal(ratingRows().length, 6);
});

test("practice-session 11: nothing left shows All done, the next date and 5 more cards", { skip }, async (t) => {
  await seed([], 1);
  const s = await on(t);
  await s.start(); await s.tap("Continue"); await s.f.locator(".picks button").first().click(); await s.reveal(); await s.rate("Good");
  await s.see("All done for today");
  await s.see(/^Next card: \w{3},? \d+ \w{3}/);
  await s.tap("5 more cards");
  await s.button("Continue").waitFor();
  await s.see("5 left");
});

test("practice-session 14: no 5 more cards once every attempted card is seen", { skip }, async (t) => {
  await seed(content.cards.map((c) => [c.number, 4, 0] as Seed));
  const s = await on(t);
  await s.tap("Start");
  await s.see("All done for today");
  assert.equal(await s.button("5 more cards").count(), 0);
});

test("flashcard 1: the front shows number, title, difficulty, ask, example and constraints, and no pattern", { skip }, async (t) => {
  await seed([[207, 1, 2]], 1);
  const s = await on(t);
  await s.start();
  const text = await s.body(), c = card(207);
  for (const want of ["207. Course Schedule", "Medium", c.ask, c.example, c.constraints]) assert.ok(text.includes(want), want);
  for (const p of content.patterns) assert.ok(!text.includes(p.name), p.name);
  assert.ok(!text.includes(c.template));
});

test("flashcard 2: Continue asks for the pattern, from 4 choices or the tree", { skip }, async (t) => {
  await seed([[207, 1, 2]], 1);
  const s = await on(t);
  await s.start(); await s.tap("Continue");
  const names = await s.f.locator(".picks button").allInnerTexts();
  const graphs = content.patterns.find((p) => p.id === "graphs")!;
  assert.deepEqual([...names].sort(), [graphs.id, ...graphs.lookalikes].map(patternName).sort());
  assert.equal(await s.button("Walk the tree").count(), 1);
});

test("flashcard 3: the Pattern step shows name, template, key, and right or wrong", { skip }, async (t) => {
  await seed([[207, 1, 2]], 1);
  const s = await on(t);
  await s.start(); await s.pick("graphs");
  for (const want of ["Right.", patternName("graphs"), card(207).template, card(207).key]) assert.ok((await s.body()).includes(want), want);
  await seed([[207, 1, 2]], 1);
  const { frame } = await s.ph.open();
  await frame.getByRole("button", { name: "Start" }).click(); await frame.getByRole("button", { name: "Continue" }).click();
  await frame.locator(".picks button").filter({ hasNotText: /graphs/i }).first().click();
  await frame.getByText("Wrong.").waitFor();
});

test("flashcard 4: I have it opens one step at a time, in order", { skip }, async (t) => {
  await seed([[207, 1, 2]], 1);
  const s = await on(t);
  await s.start(); await s.pick("graphs");
  const names = () => s.f.locator(".step > :first-child").allInnerTexts().then((x: string[]) => x.map((y) => y.toLowerCase()));
  const all = card(207).steps.map((x) => x.name.toLowerCase());
  for (let i = 1; i < all.length; i++) {
    assert.deepEqual(await names(), all.slice(0, i));
    await s.tap("I have it");
  }
  assert.deepEqual(await names(), all);
});

test("flashcard 6: a card with no bottleneck goes from brute force to optimised", { skip }, async (t) => {
  const plain = content.cards.find((c) => !c.steps.some((x) => x.name === "Bottleneck"))!;
  await seed([[plain.number, 1, 2]], 1);
  const s = await on(t);
  await s.start(); await s.pick(plain.pattern); await s.reveal();
  const names = (await s.f.locator(".step > :first-child").allInnerTexts()).map((x: string) => x.toLowerCase());
  assert.equal(names[names.indexOf("brute force") + 1], "optimised");
});

test("flashcard 7: the Optimised step names the middle solution", { skip }, async (t) => {
  await seed([[207, 1, 2]], 1);
  const s = await on(t);
  await s.start(); await s.pick("graphs"); await s.reveal();
  await s.see(/Other way: DFS with three states/);
});

test("flashcard 8: the variation answer is hidden until Show answer", { skip }, async (t) => {
  await seed([[207, 1, 2]], 1);
  const s = await on(t);
  await s.start(); await s.pick("graphs"); await s.reveal();
  await s.see("What if you need an order to take them in (210)?");
  assert.ok(!(await s.body()).includes("Append each course"));
  await s.tap("Show answer");
  await s.see(/Append each course/);
});

test("flashcard 9: a later card of a seen pattern has blanks that open on a tap", { skip }, async (t) => {
  const other = content.cards.find((c) => c.pattern === "graphs" && c.number !== 207)!;
  await seed([[other.number, 4, 0], [207, 1, 2]], 1);
  const s = await on(t);
  await s.start(); await s.pick("graphs"); await s.reveal();
  const code = s.f.locator(".step pre.gaps");
  assert.ok((await code.locator("button").count()) > 0);
  assert.ok(!(await code.innerText()).includes("while q:") || !(await code.innerText()).includes("for a, b in prereqs: after[b].append(a); indeg[a] += 1\nq = deque(c for"));
  while (await code.locator("button").count()) await code.locator("button").first().click();
  const shown = (await code.innerText()).replaceAll(/\s+/g, "");
  assert.equal(shown, card(207).steps.find((x) => x.name === "Optimised")!.code!.replaceAll(/\s+/g, ""));
});

test("flashcard 10: the first card of a pattern shows all of its pseudocode", { skip }, async (t) => {
  await seed([[207, 1, 2]], 1);
  const s = await on(t);
  await s.start(); await s.pick("graphs"); await s.reveal();
  assert.equal(await s.f.locator(".step pre.gaps").count(), 0);
});

test("list-tags: the front shows the list tags of the card", { skip }, async (t) => {
  await seed([[207, 1, 2]], 1);
  const s = await on(t);
  await s.start();
  const want = content.popularLists.filter((l) => l.problems.includes(207)).map((l) => l.name);
  assert.ok(want.length);
  assert.deepEqual((await s.f.locator(".tags span").allInnerTexts()).slice(1, 1 + want.length), want);
});

/** Answers the tree's questions the way the card's own path goes, except where `flip` says. */
const walkTree = async (s: Awaited<ReturnType<typeof on>>, path: string[], flip = -1) => {
  await s.tap("Continue"); await s.tap("Walk the tree");
  for (let i = 0; await s.button("Yes").count(); i++) {
    const want = path[i] ?? "no";
    await s.tap((want === "yes") !== (i === flip) ? "Yes" : "No");
  }
};

test("pattern-decision-tree 2: the tree asks one question at a time, with Yes and No", { skip }, async (t) => {
  await seed([[207, 1, 2]], 1);
  const s = await on(t);
  await s.start(); await s.tap("Continue"); await s.tap("Walk the tree");
  await s.see("Nodes and edges, or a grid that you move through?");
  assert.equal(await s.button("Yes").count(), 1);
  assert.equal(await s.button("No").count(), 1);
  assert.ok(!(await s.body()).includes("Edge weights"));
});

test("pattern-decision-tree 3: the last answer lands on a pattern as my pick", { skip }, async (t) => {
  await seed([[207, 1, 2]], 1);
  const s = await on(t);
  await s.start(); await walkTree(s, card(207).treePath);
  await s.see(`Your pick: ${patternName("graphs")}`);
  await s.see("Right.");
});

test("pattern-decision-tree 4: a wrong path shows the first wrong question and its right answer", { skip }, async (t) => {
  await seed([[207, 1, 2]], 1);
  const s = await on(t);
  await s.start(); await walkTree(s, card(207).treePath, 1);
  await s.see("Wrong.");
  await s.see("First wrong question: Edge weights or costs to add up? The answer is No.");
});

test("pattern-decision-tree 5: Back goes to the question before", { skip }, async (t) => {
  await seed([[207, 1, 2]], 1);
  const s = await on(t);
  await s.start(); await s.tap("Continue"); await s.tap("Walk the tree");
  await s.tap("Yes"); await s.see("Edge weights or costs to add up?");
  await s.tap("Back"); await s.see("Nodes and edges, or a grid that you move through?");
  await s.tap("Back"); assert.equal(await s.f.locator(".picks button").count(), 4);
});

test("the rating saves the first pick and the seconds until it", { skip }, async (t) => {
  await seed([[207, 1, 2]], 1);
  const s = await on(t);
  await s.start(); await s.page.waitForTimeout(1200);
  await s.pick("graphs"); await s.page.waitForTimeout(1500); await s.reveal(); await s.rate("Good");
  await s.see(/Last saved: 207, Good/);
  const last = ratingRows().at(-1)!;
  assert.equal(last.picked, "graphs");
  assert.ok((last.pick_seconds as number) >= 1.2 && (last.pick_seconds as number) < 2.6, String(last.pick_seconds));
});
