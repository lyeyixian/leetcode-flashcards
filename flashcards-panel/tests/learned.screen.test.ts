// The screens of the second deck. Every entry and every database here is made up.
import assert from "node:assert/strict";
import { cpSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { DatabaseSync } from "node:sqlite";
import { after, test } from "node:test";
import { flashcardsIn } from "../flashcards.ts";
import { CARDS, DAY, KL, rows } from "./kit.ts";
import { LAB, build, phone } from "./screen/phone.ts";

const skip = LAB ? false : "set FLASHCARDS_LAB to run the screen tests (WebKit, on the home server)";
const built = LAB ? await build(CARDS) : null!;
after(() => built && rmSync(built.work, { recursive: true, force: true }));
const KETTLE = "why-a-kettle-clicks-off", BREAD = "why-bread-rises";
const WORDS = "When it boils,\nthe hot steam warms a strip and it turns off.";

type Seed = { rated?: [name: string, rating: number, daysAgo: number][]; explained?: [name: string, words: string][]; empty?: boolean };
/** A made-up database beside a fresh copy of the made-up entries. */
async function seed({ rated = [], explained = [], empty }: Seed = {}) {
  rmSync(built.data, { recursive: true, force: true });
  rmSync(built.entries, { recursive: true, force: true });
  if (!empty) cpSync(join(import.meta.dirname, "fixtures/entries"), built.entries, { recursive: true });
  let now = Date.now();
  const f = flashcardsIn(built.data, CARDS, () => now, built.entries);
  for (const [i, [name, rating, ago]] of rated.entries()) {
    now = Date.now() - ago * DAY + i * 1000;
    await f.learned.rate({ id: `seed${i}`, card: `learned/${name}`, rating, time: new Date(now).toISOString(), device: "iPhone", kind: "session" }, { offset: KL });
  }
  now = Date.now();
  for (const [i, [name, words]] of explained.entries()) await f.learned.explain({ id: `said${i}`, name, words, time: new Date(now + i).toISOString(), device: "iPhone" });
  f.close();
}

async function on(t: { after: (f: () => unknown) => void }) {
  const ph = await phone(built);
  t.after(ph.close);
  const { page, frame: f } = await ph.open();
  const button = (name: string | RegExp) => f.getByRole("button", { name, exact: typeof name === "string" });
  const tap = (name: string | RegExp) => button(name).first().click();
  const see = (text: string | RegExp) => f.getByText(text).first().waitFor({ timeout: 8000 });
  const body = () => f.locator(".fc").innerText() as Promise<string>;
  const start = () => tap("Start What you learned");
  const look = () => tap(/^Look back at all/);
  const open = async (title: string) => { await look(); await f.getByPlaceholder("Find an idea").fill(title); await tap(title); await see(/^From:/); };
  /** The text of the first box. It is in a shadow root, which innerText of its holder leaves out. */
  const box = () => f.locator(".box").first().evaluate((e: Element) => e.shadowRoot!.querySelector("section")!.textContent) as Promise<string>;
  const fits = () => f.evaluate(() => {
    const all = [...document.querySelectorAll(".fc *"), ...[...document.querySelectorAll(".box")].flatMap((b) => [...b.shadowRoot!.querySelectorAll("*")])];
    return all.every((e) => e.getBoundingClientRect().right <= innerWidth + 1);
  });
  return { ph, page, f, button, tap, see, body, start, look, open, box, fits };
}
const logRows = () => {
  const db = new DatabaseSync(join(built.data, "flashcards.sqlite"), { readOnly: true });
  const all = db.prepare("select what, card, value from learned_log order by rowid").all() as { what: string; card: string; value: string }[];
  db.close();
  return all;
};

test("two decks, each with its own counts and Start", { skip }, async (t) => {
  await seed();
  const s = await on(t);
  await s.see("What you learned");
  assert.match(await s.body(), /LeetCode[\s\S]*0 due, 5 new[\s\S]*What you learned[\s\S]*0 due, 5 new/);
  assert.equal(await s.button("Start").count(), 1);
  assert.equal(await s.button("Start What you learned").count(), 1);
  assert.ok(await s.button("What waits for the deck (9)").count());
  assert.ok(await s.button("Look back at all 10").count());
  assert.ok(await s.fits());
});

test("an empty deck says Nothing saved yet and LeetCode still works", { skip }, async (t) => {
  await seed({ empty: true });
  const s = await on(t);
  await s.see("Nothing saved yet");
  assert.equal(await s.button("Start What you learned").count(), 0);
  await s.tap("Start"); await s.button("Continue").waitFor();
});

test("minus and plus change the cards a day of this deck only", { skip }, async (t) => {
  await seed();
  const s = await on(t);
  await s.tap("Fewer cards a day"); await s.see("0 due, 4 new");
  await s.see("0 due, 5 new");
  await s.tap("More cards a day");
  await s.f.waitForFunction(() => document.querySelector(".fc")!.textContent!.split("0 due, 5 new").length === 3);
});

test("a new idea shows its explanation, then asks, then shows the answer and four ratings", { skip }, async (t) => {
  await seed();
  const s = await on(t);
  await s.start(); await s.see("New idea");
  assert.match(await s.box(), /Steam reaches the strip/);
  assert.doesNotMatch(await s.body(), /What turns a kettle off\?|Two metals grow/);
  assert.ok(await s.fits());
  await s.tap("Ask me"); await s.see("What turns a kettle off?");
  assert.doesNotMatch(await s.body(), /Steam bends a strip/);
  await s.tap("Show the answer"); await s.see("Steam bends a strip that opens the switch.");
  await s.tap(/The whole explanation/); assert.match(await s.box(), /Steam reaches the strip/);
  assert.equal(await s.f.locator(".rate button").count(), 4);
  await s.f.locator(".rate button", { hasText: "Good" }).click();
  await s.see("Last saved: Why a kettle clicks off, Good");
  assert.deepEqual(rows(built.data).map((r) => r.card), [`learned/${KETTLE}`]);
  await s.see("4 left");
  assert.deepEqual(s.ph.errors, []);
});

test("a rating with no signal keeps the flashcard and says so, and a second tap saves it once", { skip }, async (t) => {
  await seed();
  const s = await on(t);
  await s.start(); await s.tap("Ask me"); await s.tap("Show the answer");
  s.ph.state.online = false;
  await s.f.locator(".rate button", { hasText: "Good" }).click();
  await s.see('"Good" was not sent. There is no signal. Tap your rating again.');
  await s.see("Steam bends a strip that opens the switch.");
  s.ph.state.online = true;
  await s.f.locator(".rate button", { hasText: "Good" }).click();
  await s.see("Last saved: Why a kettle clicks off, Good");
  assert.equal(rows(built.data).length, 1);
});

test("Last saved names a flashcard of its own deck only", { skip }, async (t) => {
  await seed({ rated: [[KETTLE, 3, 0]] });
  const s = await on(t);
  await s.see("Last saved: Why a kettle clicks off, Good");
  await s.tap("Start"); await s.button("Continue").waitFor();
  assert.doesNotMatch(await s.body(), /Last saved/);
});

test("all done shows the next date and 5 more cards, and Back to decks", { skip }, async (t) => {
  await seed();
  const s = await on(t);
  await s.start();
  for (let i = 0; i < 5; i++) {
    await s.button(/^(Ask me)$/).click(); await s.tap("Show the answer");
    await s.f.locator(".rate button", { hasText: "Easy" }).click();
    await s.see(`${4 - i} left`).catch(() => {});
  }
  await s.see("All done for today"); await s.see(/^Next card: /);
  await s.tap("3 more cards"); await s.see("New idea");
});

test("what waits for the deck says why, and Not this one takes an idea out", { skip }, async (t) => {
  await seed();
  const s = await on(t);
  await s.tap(/^What waits for the deck/);
  await s.see("Why a kettle clicks off");
  await s.see("You ticked it"); await s.see("Suggested"); await s.see("No good question yet");
  assert.equal(await s.f.locator(".idea").count(), 9);
  await s.tap("Not this one");
  await s.f.waitForFunction(() => document.querySelectorAll(".idea").length === 8);
  assert.deepEqual(logRows().map((r) => [r.what, r.card]), [["out", `learned/${KETTLE}`]]);
});

test("the list keeps topics closed with a count, and the search opens what it finds", { skip }, async (t) => {
  await seed();
  const s = await on(t);
  await s.look();
  await s.button(/^Kitchen/).waitFor();
  assert.equal(await s.f.locator(".idea").count(), 0);
  assert.match((await s.button(/^Water/).innerText()).replace(/\s+/g, " "), /water 4/i);
  await s.tap(/^Home/);
  assert.equal(await s.f.locator(".idea").count(), 2);
  await s.f.getByPlaceholder("Find an idea").fill("kettle");
  await s.f.waitForFunction(() => document.querySelectorAll(".idea").length === 1);
  await s.f.getByPlaceholder("Find an idea").fill("zebra");
  await s.see("No idea matches");
});

test("an idea shows its whole explanation and where it came from, and can be put in the deck", { skip }, async (t) => {
  await seed();
  const s = await on(t);
  await s.open("How a seed wakes");
  assert.match(await s.box(), /Water and warmth start it/);
  await s.see("Seen");
  await s.tap("Practise this later"); await s.see("Waits for your deck");
  assert.deepEqual(logRows().map((r) => r.what), ["in"]);
});

test("the key points stay hidden until the words are saved, and unsent words stay in the box", { skip }, async (t) => {
  await seed();
  const s = await on(t);
  await s.open("Why bread rises");
  await s.tap("Explain it in your own words");
  const field = s.f.getByRole("textbox", { name: "Your explanation" });
  assert.doesNotMatch(await s.body(), /Yeast makes gas/);
  assert.equal(await s.f.locator(".box").count(), 0);
  await field.fill("Tiny fungi feed and the bubbles stay inside.");
  s.ph.state.online = false;
  await s.tap("Save"); await s.see("Your words were not sent. There is no signal. They are still here, so press Save again.");
  assert.equal(await field.inputValue(), "Tiny fungi feed and the bubbles stay inside.");
  assert.doesNotMatch(await s.body(), /Yeast makes gas/);
  s.ph.state.online = true;
  await s.tap("Save"); await s.see("Test the agent"); await s.see("Yeast makes gas.");
  assert.deepEqual(logRows().map((r) => [r.what, r.value]), [["explained", "Tiny fungi feed and the bubbles stay inside."]]);
});

test("ticks that have no signal stay, and are saved on the next Done", { skip }, async (t) => {
  await seed();
  const s = await on(t);
  await s.open("Why bread rises");
  await s.tap("Explain it in your own words");
  await s.f.getByRole("textbox", { name: "Your explanation" }).fill("Bubbles.");
  await s.tap("Save"); await s.see("Test the agent");
  await s.f.getByRole("checkbox").first().check();
  s.ph.state.online = false;
  await s.tap("Done"); await s.see("Your ticks were not sent. There is no signal. Press Done again.");
  assert.ok(await s.f.getByRole("checkbox").first().isChecked());
  s.ph.state.online = true;
  await s.tap("Done"); await s.see(/^From:/);
  assert.deepEqual({ ...logRows().at(-1) }, { what: "points", card: `learned/${BREAD}`, value: "[0]" });
  await s.see("Your words are saved. The key points come after tonight's check.");
});

test("after the first five explanations there are no tick boxes", { skip }, async (t) => {
  await seed({ explained: ["a", "b", "c", "d", "e"].map(() => [BREAD, "Words."] as [string, string]) });
  const s = await on(t);
  await s.open("How a lock works");
  await s.tap("Explain it in your own words");
  await s.f.getByRole("textbox", { name: "Your explanation" }).fill("Pins.");
  await s.tap("Save"); await s.see(/^From:/);
  await s.see("Your words are saved. The key points come after tonight's check.");
  assert.equal(await s.f.getByRole("checkbox").count(), 0);
});

test("the next morning each key point shows my sentence, or what is missing, beside my tick", { skip }, async (t) => {
  await seed({ explained: [[KETTLE, WORDS]] });
  const db = flashcardsIn(built.data, CARDS, Date.now, built.entries);
  await db.learned.tick({ id: "t1", name: KETTLE, said: [0], time: new Date().toISOString(), device: "iPhone" });
  db.close();
  const s = await on(t);
  await s.open("Why a kettle clicks off");
  await s.see("What the agent found in your words");
  await s.see("Not yet explained");
  assert.match(await s.body(), /Two metals grow by different amounts\.[\s\S]*Missing: nothing about two metals[\s\S]*You ticked it[\s\S]*Steam heats the strip\.[\s\S]*"the hot steam warms a strip"[\s\S]*You did not tick it/);
  assert.ok(await s.fits());
});

test("the third Good in a row offers to explain it, and Not now goes on", { skip }, async (t) => {
  await seed({ rated: [[KETTLE, 3, 60], [KETTLE, 3, 40]] });
  const s = await on(t);
  await s.start(); await s.tap("Show the answer");
  await s.f.locator(".rate button", { hasText: "Good" }).click();
  await s.see("Third Good in a row");
  await s.see("Explain Why a kettle clicks off in your own words?");
  await s.tap("Not now"); await s.see("New idea");
});

test("a box's styles stay inside it and nothing in it runs", { skip }, async (t) => {
  await seed();
  writeFileSync(join(built.entries, `${KETTLE}.html`), `<style>p{letter-spacing:9px!important} .fc{display:none}</style>\n<section><p>inside</p><img src=x onerror="document.title='ran'"></section>`);
  const s = await on(t);
  await s.start(); await s.see("New idea");
  assert.notEqual(await s.f.locator(".fc > p, .fc .bar").first().evaluate((e: Element) => getComputedStyle(e).letterSpacing), "9px");
  assert.equal(await s.f.locator(".fc").isVisible(), true);
  assert.notEqual(await s.f.evaluate(() => document.title), "ran");
});

test("words saved from the offer are confirmed back in the session", { skip }, async (t) => {
  await seed({ rated: [[KETTLE, 3, 60], [KETTLE, 3, 40]], explained: ["a", "b", "c", "d", "e"].map(() => ["how-a-lock-works", "Pins."] as [string, string]) });
  const s = await on(t);
  await s.start(); await s.tap("Show the answer");
  await s.f.locator(".rate button", { hasText: "Good" }).click();
  await s.tap("Explain it");
  await s.f.getByRole("textbox", { name: "Your explanation" }).fill("Steam.");
  await s.tap("Save"); await s.see("New idea");
  await s.see("Your words are saved. The key points come after tonight's check.");
});

const DRAFT = `draft/${BREAD}`;
/** Waits for the panel's own saved values to say so. */
async function until(yes: () => boolean) {
  for (let i = 0; i < 80 && !yes(); i++) await new Promise((r) => setTimeout(r, 100));
  assert.ok(yes());
}
async function writing(t: Parameters<typeof on>[0]) {
  await seed();
  const s = await on(t);
  await s.open("Why bread rises");
  await s.tap("Explain it in your own words");
  return { ...s, field: s.f.getByRole("textbox", { name: "Your explanation" }) };
}

test("a half-written explanation is kept in the panel's own values as I type, and comes back", { skip }, async (t) => {
  const s = await writing(t);
  await s.field.pressSequentially("Tiny fungi");
  await until(() => s.ph.saved.get(DRAFT) === "Tiny fungi");
  const { frame } = await s.ph.open();
  await frame.getByRole("button", { name: /^Look back at all/ }).click();
  await frame.getByPlaceholder("Find an idea").fill("bread");
  await frame.getByRole("button", { name: "Why bread rises" }).click();
  await frame.getByRole("button", { name: "Explain it in your own words" }).click();
  await frame.waitForFunction(() => document.querySelector("textarea")?.value === "Tiny fungi");
  assert.equal(logRows().length, 0, "a draft never goes into the database");
});

test("Back keeps the words at once", { skip }, async (t) => {
  const s = await writing(t);
  await s.field.fill("Bubbles");
  await s.tap("Back");
  await until(() => s.ph.saved.get(DRAFT) === "Bubbles");
  await s.tap("Explain it in your own words");
  await s.f.waitForFunction(() => document.querySelector("textarea")?.value === "Bubbles");
});

test("Save removes the draft, and a late draft write does not bring it back", { skip }, async (t) => {
  const s = await writing(t);
  await s.field.fill("Bubbles stay in.");
  await s.tap("Save"); await s.see("Test the agent");
  await s.page.waitForTimeout(1500);
  assert.ok(!s.ph.saved.has(DRAFT));
});

test("with no signal the typing goes on, and the draft is saved when the signal is back", { skip }, async (t) => {
  const s = await writing(t);
  s.ph.state.online = false;
  await s.field.pressSequentially("Gas");
  await s.page.waitForTimeout(1500);
  assert.equal(await s.field.inputValue(), "Gas");
  assert.equal(await s.f.getByRole("alert").count(), 0);
  s.ph.state.online = true;
  await s.field.pressSequentially(" bubbles");
  await until(() => s.ph.saved.get(DRAFT) === "Gas bubbles");
});

test("a draft that missed the signal is saved on Back, with no more typing", { skip }, async (t) => {
  const s = await writing(t);
  s.ph.state.online = false;
  await s.field.fill("Steam");
  await s.page.waitForTimeout(1500);
  s.ph.state.online = true;
  await s.tap("Back");
  await until(() => s.ph.saved.get(DRAFT) === "Steam");
});

test("an emptied field leaves no draft", { skip }, async (t) => {
  const s = await writing(t);
  await s.field.fill("Oops");
  await until(() => s.ph.saved.has(DRAFT));
  await s.field.fill("");
  await until(() => !s.ph.saved.has(DRAFT));
});
