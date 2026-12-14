import type { Page } from "@playwright/test";
import { type Api, dueCard, entry, expect, openAllSteps, sgt, test } from "./helpers";

/** Opens Practice with only this card due, and no new cards. */
async function onlyCard(page: Page, api: Api, card: number) {
  await api.settings({ newCardsPerDay: 0 });
  await api.seed([dueCard(card)]);
  await page.goto("/practice");
  await page.getByRole("button", { name: "Start" }).click();
  await expect(page.locator("article.flashcard")).toHaveAttribute("aria-label", `Card ${card}`);
}

const step = (page: Page, name: string) => page.getByRole("region", { name, exact: true });

test.describe("flashcard", () => {
  test("flashcard 1: Read the front", async ({ page, api }) => {
    await onlyCard(page, api, 301);
    const front = page.getByRole("region", { name: "Card front" });
    await expect(front).toContainText("301");
    await expect(front.getByRole("heading", { name: "Hotel Window" })).toBeVisible();
    await expect(front).toContainText("Medium");
    await expect(front).toContainText("The ask of card 301 in one line.");
    await expect(front).toContainText("Example [1,2,3] gives 301");
    await expect(front).toContainText("Constraints 1 <= n <= 10^5");
    await expect(page.locator("main")).not.toContainText("Sliding window");
    await expect(page.locator("main")).not.toContainText("longest window");
  });

  test("flashcard 2: Commit to the pattern first", async ({ page, api }) => {
    await onlyCard(page, api, 301);
    await page.getByRole("button", { name: "Continue" }).click();
    const pick = step(page, "Pick the pattern");
    await expect(pick).toContainText("Which pattern is it?");
    await expect(pick.locator(".choices button")).toHaveCount(4);
    const names = await pick.locator(".choices button").allTextContents();
    expect(names.sort()).toEqual(["Arrays and hashing", "Sliding window", "Stack", "Two pointers"]);
    await expect(pick.getByRole("button", { name: "Walk the decision tree" })).toBeVisible();
  });

  test("flashcard 3: See if my pattern pick was right", async ({ page, api }) => {
    await onlyCard(page, api, 301);
    await page.getByRole("button", { name: "Continue" }).click();
    await page.getByRole("button", { name: "Two pointers" }).click();
    const pattern = step(page, "Pattern");
    await expect(pattern).toContainText("Wrong. You picked Two pointers.");
    await expect(pattern.locator(".pattern-name")).toHaveText("Sliding window");
    await expect(pattern).toContainText("Template longest window");
    await expect(pattern).toContainText("Key the key of card 301.");
    await expect(pattern.locator(".template pre")).toBeVisible();

    await page.reload();
    await page.getByRole("button", { name: "Start" }).click();
    await page.getByRole("button", { name: "Continue" }).click();
    await page.getByRole("button", { name: "Sliding window" }).click();
    await expect(step(page, "Pattern")).toContainText("Right.");
  });

  test("flashcard 4: Reveal the steps one at a time", async ({ page, api }) => {
    await onlyCard(page, api, 301);
    await page.getByRole("button", { name: "Continue" }).click();
    await page.locator(".choices button").first().click();
    const order = ["Clarify", "Brute force", "Bottleneck", "Optimised", "Invariant", "Time and space", "Variation"];
    for (const [i, name] of order.entries()) {
      await expect(step(page, name).getByRole("button", { name: "I have it" })).toBeVisible();
      for (const later of order.slice(i + 1)) await expect(step(page, later)).toHaveCount(0);
      await page.getByRole("button", { name: "I have it" }).click();
      await expect(step(page, name).getByRole("button", { name: "I have it" })).toHaveCount(0);
    }
    await expect(page.locator(".step h3")).toHaveText(["Pattern", ...order]);
  });

  test("flashcard 5: Each step is short", async ({ page, api }) => {
    await onlyCard(page, api, 301);
    await page.getByRole("button", { name: "Continue" }).click();
    await page.locator(".choices button").first().click();
    await openAllSteps(page);
    await expect(step(page, "Clarify").locator("li")).toHaveCount(1);
    await expect(step(page, "Clarify").locator("p")).toHaveCount(0);
    await expect(step(page, "Brute force").locator("pre")).toBeVisible();
    const code = await step(page, "Optimised").locator("pre").innerText();
    const lines = code.trim().split("\n").length;
    expect(lines).toBeGreaterThanOrEqual(4);
    expect(lines).toBeLessThanOrEqual(8);
  });

  test("flashcard 6: A problem with no bottleneck", async ({ page, api }) => {
    await onlyCard(page, api, 401);
    await page.getByRole("button", { name: "Continue" }).click();
    await page.locator(".choices button").first().click();
    await openAllSteps(page);
    await expect(step(page, "Bottleneck")).toHaveCount(0);
    await expect(page.locator(".step h3")).toHaveText([
      "Pattern",
      "Clarify",
      "Brute force",
      "Optimised",
      "Invariant",
      "Time and space",
      "Variation",
    ]);
  });

  test("flashcard 7: A middle step that an interviewer can ask for", async ({ page, api }) => {
    await onlyCard(page, api, 101);
    await page.getByRole("button", { name: "Continue" }).click();
    await page.locator(".choices button").first().click();
    await openAllSteps(page);
    await expect(step(page, "Optimised").locator(".notes")).toHaveText("Middle step: sort first, O(n log n).");
  });

  test("flashcard 8: Answer the variation", async ({ page, api }) => {
    await onlyCard(page, api, 301);
    await page.getByRole("button", { name: "Continue" }).click();
    await page.locator(".choices button").first().click();
    await openAllSteps(page);
    const variation = step(page, "Variation");
    await expect(variation).toContainText("What if card 301 changes?");
    await expect(variation).not.toContainText("The answer of card 301.");
    await variation.getByRole("button", { name: "Show answer" }).click();
    await expect(variation).toContainText("The answer of card 301.");
  });

  test("flashcard 9: Fill the gaps in the pseudocode", async ({ page, api }) => {
    await api.seed([entry(303, 3, sgt(14, 8))]);
    await onlyCard(page, api, 301);
    await page.getByRole("button", { name: "Continue" }).click();
    await page.locator(".choices button").first().click();
    await openAllSteps(page);
    const optimised = step(page, "Optimised");
    const blanks = optimised.getByRole("button", { name: "Show the hidden part" });
    await expect(blanks).toHaveCount(2);
    await expect(optimised.locator("pre")).not.toContainText("bad(x)");
    await blanks.first().click();
    await expect(optimised.locator("pre")).toContainText("while bad(x):");
    await expect(blanks).toHaveCount(1);
  });

  test("flashcard 10: The first card of a pattern shows all of it", async ({ page, api }) => {
    // A card of a different pattern does not count.
    await api.seed([entry(101, 3, sgt(14, 8))]);
    await onlyCard(page, api, 301);
    await page.getByRole("button", { name: "Continue" }).click();
    await page.locator(".choices button").first().click();
    await openAllSteps(page);
    const optimised = step(page, "Optimised");
    await expect(optimised.getByRole("button", { name: "Show the hidden part" })).toHaveCount(0);
    await expect(optimised.locator("pre")).toContainText("while bad(x):");
    await expect(optimised.locator("pre")).toContainText("best = max(best, x)");
  });

  test("flashcard 11: Open the problem on LeetCode", async ({ page, api }) => {
    await onlyCard(page, api, 301);
    const link = page.getByRole("link", { name: "Hotel Window" });
    await expect(link).toHaveAttribute("href", "https://leetcode.com/problems/hotel-window/");
    await expect(link).toHaveAttribute("target", "_blank");
    await page.context().route("https://leetcode.com/**", (r) => r.fulfill({ body: "LeetCode" }));
    const [popup] = await Promise.all([page.waitForEvent("popup"), link.click()]);
    expect(popup.url()).toBe("https://leetcode.com/problems/hotel-window/");
  });
});
