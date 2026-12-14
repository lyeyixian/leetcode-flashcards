import type { Page } from "@playwright/test";
import { type Api, dueCard, expect, test } from "./helpers";

async function walkCard(page: Page, api: Api, card: number) {
  await api.settings({ newCardsPerDay: 0 });
  await api.seed([dueCard(card)]);
  await page.goto("/practice");
  await page.getByRole("button", { name: "Start" }).click();
  await page.getByRole("button", { name: "Continue" }).click();
  await page.getByRole("button", { name: "Walk the decision tree" }).click();
}

const question = (page: Page) => page.locator(".tree-walk .question");

test.describe("pattern-decision-tree", () => {
  test("pattern-decision-tree 1: See the full tree", async ({ page }) => {
    await page.goto("/patterns");
    await page.getByRole("link", { name: "Decision tree" }).click();
    const tree = page.getByRole("list", { name: "Decision tree questions" });
    await expect(tree.locator(".question")).toHaveText([
      "Contiguous subarray?",
      "Two indexes that move toward each other?",
      "Pairs that match like brackets?",
      "XOR or bit masks?",
    ]);
    for (const name of ["Sliding window", "Two pointers", "Stack", "Bit manipulation", "Arrays and hashing"]) {
      await expect(tree.getByRole("link", { name, exact: true })).toHaveAttribute("href", /\/patterns\//);
    }
    await tree.getByRole("link", { name: "Stack", exact: true }).click();
    await expect(page.getByRole("heading", { name: "Stack", level: 1 })).toBeVisible();
  });

  test("pattern-decision-tree 2: Walk the tree on a card", async ({ page, api }) => {
    await walkCard(page, api, 401);
    await expect(question(page)).toHaveText("Contiguous subarray?");
    await expect(page.locator(".tree-walk .question")).toHaveCount(1);
    await expect(page.getByRole("button", { name: "Yes", exact: true })).toBeVisible();
    await expect(page.getByRole("button", { name: "No", exact: true })).toBeVisible();
  });

  test("pattern-decision-tree 3: Land on a pattern", async ({ page, api }) => {
    await walkCard(page, api, 401);
    for (const a of ["No", "No", "Yes"]) await page.getByRole("button", { name: a, exact: true }).click();
    const pattern = page.getByRole("region", { name: "Pattern", exact: true });
    await expect(pattern).toContainText("Right.");
    await expect(pattern.locator(".pattern-name")).toHaveText("Stack");
  });

  test("pattern-decision-tree 4: See where I went wrong", async ({ page, api }) => {
    await walkCard(page, api, 401);
    for (const a of ["No", "Yes"]) await page.getByRole("button", { name: a, exact: true }).click();
    const pattern = page.getByRole("region", { name: "Pattern", exact: true });
    await expect(pattern).toContainText("Wrong. You picked Two pointers.");
    await expect(pattern).toContainText("First wrong answer: Two indexes that move toward each other?");
    await expect(pattern).toContainText("You said Yes. For this problem the answer is No.");
  });

  test("pattern-decision-tree 5: Go back one question", async ({ page, api }) => {
    await walkCard(page, api, 401);
    await page.getByRole("button", { name: "No", exact: true }).click();
    await expect(question(page)).toHaveText("Two indexes that move toward each other?");
    await page.getByRole("button", { name: "Back" }).click();
    await expect(question(page)).toHaveText("Contiguous subarray?");
    await page.getByRole("button", { name: "Yes", exact: true }).click();
    await expect(page.getByRole("region", { name: "Pattern", exact: true })).toContainText(
      "Wrong. You picked Sliding window.",
    );
  });
});
