import type { Page } from "@playwright/test";
import { dueCard, entry, expect, patternName, patternOf, sgt, test } from "./helpers";

const choices = (page: Page) => page.getByRole("group", { name: "Pattern choices" }).getByRole("button");

const quizNumber = async (page: Page) => Number(await page.locator(".card-front .meta span").first().innerText());

async function pickRight(page: Page) {
  const number = await quizNumber(page);
  await choices(page)
    .filter({ hasText: new RegExp(`^${patternName(patternOf(number))}$`) })
    .click();
  return number;
}

test.describe("pattern-quiz", () => {
  test("pattern-quiz 1: Start a quiz", async ({ page, api }) => {
    await api.seed([entry(301, 3, sgt(10))]);
    await page.goto("/practice");
    await page.getByRole("link", { name: "Pattern quiz" }).first().click();
    await expect(page.getByRole("region", { name: "Card front" })).toBeVisible();
    await expect(choices(page)).toHaveCount(4);
  });

  test("pattern-quiz 2: Pick a pattern", async ({ page, api }) => {
    await api.seed([entry(301, 3, sgt(10))]);
    await page.goto("/quiz");
    await choices(page)
      .filter({ hasText: /^Stack$/ })
      .click();
    const answer = page.getByRole("region", { name: "Quiz answer" });
    await expect(answer).toContainText("Wrong.");
    await expect(answer.locator(".pattern-name")).toHaveText("Sliding window");
    await expect(answer).toContainText("Key the key of card 301.");
  });

  test("pattern-quiz 3: Go to the next card", async ({ page, api }) => {
    await api.seed([entry(301, 3, sgt(10)), entry(401, 3, sgt(10))]);
    await page.goto("/quiz");
    const first = await quizNumber(page);
    await choices(page).first().click();
    await page.getByRole("button", { name: "Next" }).click();
    const second = await quizNumber(page);
    expect(second).not.toBe(first);
    await expect(choices(page)).toHaveCount(4);
    await expect(choices(page).first()).toBeEnabled();
  });

  test("pattern-quiz 4: See my score", async ({ page, api }) => {
    await api.seed([entry(301, 3, sgt(10)), entry(401, 3, sgt(10))]);
    await page.goto("/quiz");
    await pickRight(page);
    await page.getByRole("button", { name: "Next" }).click();
    const n = await quizNumber(page);
    const wrong = patternOf(n) === "stack" ? "Two pointers" : "Stack";
    await choices(page)
      .filter({ hasText: new RegExp(`^${wrong}$`) })
      .click();
    await page.getByRole("button", { name: "End quiz" }).click();
    await expect(page.getByText("You got 1 right out of 2")).toBeVisible();
  });

  test("pattern-quiz 5: Quiz picks only use cards I saw", async ({ page, api }) => {
    const seen = [101, 202, 303];
    await api.seed(seen.map((n) => entry(n, 3, sgt(10))));
    await page.goto("/quiz");
    for (let i = 0; i < 8; i++) {
      expect(seen).toContain(await quizNumber(page));
      await choices(page).first().click();
      await page.getByRole("button", { name: "Next" }).click();
    }
  });

  test("pattern-quiz 6: The quiz does not change the schedule", async ({ page, api }) => {
    await api.seed([dueCard(301), dueCard(401)]);
    await page.goto("/practice");
    await expect(page.getByTestId("due-count")).toHaveText("2");
    await page.goto("/quiz");
    for (let i = 0; i < 3; i++) {
      await choices(page).first().click();
      await page.getByRole("button", { name: "Next" }).click();
    }
    await page.getByRole("link", { name: "Practice" }).click();
    await expect(page.getByTestId("due-count")).toHaveText("2");
    expect((await api.state()).entries).toHaveLength(2);
  });

  test("pattern-quiz 7: Nothing to quiz", async ({ page }) => {
    await page.goto("/quiz");
    await expect(page.getByText("Practise some cards first")).toBeVisible();
  });
});
