import type { Entry } from "@lf/shared";
import { cardStates } from "../lib/fsrs";
import {
  backlog,
  cardNumber,
  doneToday,
  dueCard,
  entry,
  expect,
  finishCard,
  fixture,
  openAllSteps,
  patternOf,
  sgt,
  test,
} from "./helpers";

test.describe("practice-session", () => {
  test("practice-session 1: See what today holds", async ({ page, api }) => {
    await api.seed([dueCard(backlog[0] as number), dueCard(backlog[1] as number)]);
    await page.goto("/practice");
    await expect(page.getByTestId("due-count")).toHaveText("2");
    await expect(page.getByTestId("new-count")).toHaveText("5");
    await expect(page.getByRole("button", { name: "Start" })).toBeVisible();
  });

  test("practice-session 2: Due cards come first", async ({ page, api }) => {
    const due = [backlog[3] as number, backlog[4] as number];
    await api.seed(due.map(dueCard));
    await page.goto("/practice");
    await page.getByRole("button", { name: "Start" }).click();
    const seen: number[] = [];
    for (let i = 0; i < 3; i++) {
      seen.push(await cardNumber(page));
      await finishCard(page);
    }
    expect(seen.slice(0, 2).sort()).toEqual([...due].sort());
    expect(seen[2]).toBe(backlog[0]);
  });

  test("practice-session 3: All due cards show", async ({ page, api }) => {
    await api.settings({ newCardsPerDay: 1 });
    await api.seed(backlog.slice(0, 6).map(dueCard));
    await page.goto("/practice");
    await expect(page.getByTestId("due-count")).toHaveText("6");
    await expect(page.getByTestId("new-count")).toHaveText("1");
  });

  test("practice-session 4: Five new cards a day by default", async ({ page }) => {
    await page.goto("/practice");
    await expect(page.getByTestId("new-count")).toHaveText("5");
    await page.getByRole("button", { name: "Start" }).click();
    for (let i = 0; i < 5; i++) await finishCard(page);
    await expect(page.getByText("All done for today")).toBeVisible();
  });

  test("practice-session 5: Change the number of new cards a day", async ({ page, api }) => {
    await page.goto("/settings");
    await expect(page.getByTestId("new-cards-a-day")).toHaveText("5");
    await page.getByRole("button", { name: "More new cards a day" }).click();
    await page.getByRole("button", { name: "More new cards a day" }).click();
    await expect(page.getByTestId("new-cards-a-day")).toHaveText("7");
    await page.getByRole("link", { name: "Practice" }).click();
    await expect(page.getByTestId("new-count")).toHaveText("7");
    await expect.poll(async () => (await api.state()).settings.newCardsPerDay).toBe(7);
  });

  test("practice-session 6: New cards mix the patterns", async ({ page }) => {
    await page.goto("/practice");
    await page.getByRole("button", { name: "Start" }).click();
    const seen: number[] = [];
    for (let i = 0; i < 5; i++) {
      seen.push(await cardNumber(page));
      await finishCard(page);
    }
    expect(new Set(seen.map(patternOf)).size).toBeGreaterThan(1);
    const listOrder = fixture.patterns.flatMap((p) => p.problems).slice(0, 5);
    expect(seen).not.toEqual(listOrder);
  });

  test("practice-session 7: A pattern starts with the problems that teach its template", async ({ page, api }) => {
    await api.settings({ newCardsPerDay: 12 });
    await page.goto("/practice");
    await page.getByRole("button", { name: "Start" }).click();
    const seen: number[] = [];
    for (let i = 0; i < 12; i++) {
      seen.push(await cardNumber(page));
      await finishCard(page, "Easy");
    }
    for (const p of fixture.patterns) {
      expect(seen.filter((n) => patternOf(n) === p.id)).toEqual(p.problems);
    }
  });

  test("practice-session 8: Rate a card", async ({ page }) => {
    await page.goto("/practice");
    await page.getByRole("button", { name: "Start" }).click();
    await page.getByRole("button", { name: "Continue" }).click();
    await page.locator(".choices button").first().click();
    await expect(page.getByRole("button", { name: /^Good/ })).toHaveCount(0);
    await openAllSteps(page);
    const ratings = page.getByRole("region", { name: "Rate the card" }).getByRole("button");
    await expect(ratings).toHaveCount(4);
    await expect(ratings.nth(0)).toHaveText("AgainWrong pattern, or no idea.");
    await expect(ratings.nth(1)).toHaveText("HardRight pattern, but stuck on the key step or the time and space.");
    await expect(ratings.nth(2)).toHaveText("GoodRight pattern, approach, and time and space, with some thought.");
    await expect(ratings.nth(3)).toHaveText("EasyAll of it, at once.");
  });

  test("practice-session 9: Again brings the card back in the same session", async ({ page, api }) => {
    await api.settings({ newCardsPerDay: 2 });
    await page.goto("/practice");
    await page.getByRole("button", { name: "Start" }).click();
    const first = await cardNumber(page);
    await finishCard(page, "Again");
    expect(await cardNumber(page)).toBe(backlog[1]);
    await finishCard(page, "Good");
    expect(await cardNumber(page)).toBe(first);
    await finishCard(page, "Good");
    await expect(page.getByText("All done for today")).toBeVisible();
  });

  test("practice-session 10: Harder cards come back sooner", async ({ page, api }) => {
    await api.settings({ newCardsPerDay: 2 });
    await page.goto("/practice");
    await page.getByRole("button", { name: "Start" }).click();
    await finishCard(page, "Hard");
    await finishCard(page, "Easy");
    await expect(page.getByText("All done for today")).toBeVisible();
    await expect.poll(async () => (await api.state()).entries.length).toBe(2);
    const states = cardStates((await api.state()).entries);
    const hard = states.get(backlog[0] as number);
    const easy = states.get(backlog[1] as number);
    expect(hard?.due.getTime()).toBeLessThan(easy?.due.getTime() as number);
    await expect(page.getByTestId("next-due")).toContainText("Next card due on");

    // Each Good or Easy makes the gap longer than the gap before.
    const log: Entry[] = [entry(201, 3, sgt(1))];
    let gap = cardStates(log).get(201)?.gapDays as number;
    for (const rating of [3, 4, 3]) {
      const due = cardStates(log).get(201)?.due ?? new Date();
      log.push(entry(201, rating, due.toISOString().replace("Z", "+00:00")));
      const next = cardStates(log).get(201)?.gapDays as number;
      expect(next).toBeGreaterThan(gap);
      gap = next;
    }
  });

  test("practice-session 11: Nothing to do today", async ({ page, api }) => {
    await api.seed(doneToday());
    await page.goto("/practice");
    await expect(page.getByText("All done for today")).toBeVisible();
    await expect(page.getByTestId("next-due")).toContainText("Next card due on Thu 17 Dec");
    await expect(page.getByRole("button", { name: "5 more cards" })).toBeVisible();
    await expect(page.locator("main").getByRole("link", { name: "Pattern quiz" })).toBeVisible();
    await expect(page.getByRole("button", { name: "New problem" })).toBeEnabled();
  });

  test("practice-session 12: Stop in the middle of a session", async ({ page, api }) => {
    await page.goto("/practice");
    await page.getByRole("button", { name: "Start" }).click();
    await finishCard(page);
    await finishCard(page);
    await expect.poll(async () => (await api.state()).entries.length).toBe(2);
    await page.reload();
    await expect(page.getByTestId("new-count")).toHaveText("3");
    await page.getByRole("button", { name: "Start" }).click();
    expect(await cardNumber(page)).toBe(backlog[2]);
  });

  test("practice-session 13: Keep going with 5 more cards", async ({ page, api }) => {
    await api.seed(doneToday());
    await page.goto("/practice");
    await page.getByRole("button", { name: "5 more cards" }).click();
    const seen: number[] = [];
    for (let i = 0; i < 5; i++) {
      seen.push(await cardNumber(page));
      await finishCard(page);
    }
    expect(seen).toEqual(backlog.slice(5, 10));
    await expect(page.getByText("All done for today")).toBeVisible();
    await expect(page.getByRole("button", { name: "5 more cards" })).toBeVisible();
    await expect.poll(async () => (await api.state()).entries.filter((e) => e.kind === "extra").length).toBe(5);
  });

  test("practice-session 14: No more cards to add", async ({ page, api }) => {
    await api.seed(doneToday(12));
    await page.goto("/practice");
    await expect(page.getByText("All done for today")).toBeVisible();
    await expect(page.getByRole("button", { name: "5 more cards" })).toHaveCount(0);
    await expect(page.getByRole("button", { name: "New problem" })).toBeEnabled();
  });

  test("practice-session 15: The day ends before I finish", async ({ page, api }) => {
    // On Monday: two new cards rated, and one due card not reached.
    await api.seed([
      entry(backlog[0] as number, 3, sgt(14, 8)),
      entry(backlog[1] as number, 3, sgt(14, 8, 5)),
      dueCard(backlog[11] as number),
    ]);
    await page.clock.setFixedTime(new Date(sgt(15, 0, 30)));
    await page.goto("/practice");
    await expect(page.getByTestId("due-count")).toHaveText("1");
    await expect(page.getByTestId("new-count")).toHaveText("5");
    await page.getByRole("button", { name: "Start" }).click();
    const seen: number[] = [];
    for (let i = 0; i < 2; i++) {
      seen.push(await cardNumber(page));
      await finishCard(page);
    }
    expect(seen).toEqual([backlog[11], backlog[2]]);
    expect((await api.state()).entries.filter((e) => e.time.startsWith("2026-12-14"))).toHaveLength(2);
  });
});
