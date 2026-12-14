import { entry, expect, sgt, test } from "./helpers";

test.describe("patterns-page", () => {
  test("patterns-page 1: See the list of patterns", async ({ page }) => {
    await page.goto("/practice");
    await page.getByRole("link", { name: "Patterns", exact: true }).click();
    const items = page.getByRole("list", { name: "Patterns" }).getByRole("listitem");
    await expect(items.locator(".title")).toHaveText([
      "Arrays and hashing",
      "Two pointers",
      "Sliding window",
      "Stack",
      "Bit manipulation",
    ]);
    await expect(items.locator(".sub")).toHaveText([
      "4 problems",
      "3 problems",
      "3 problems",
      "2 problems",
      "0 problems",
    ]);
  });

  test("patterns-page 2: Open a pattern", async ({ page }) => {
    await page.goto("/patterns");
    await page.getByRole("link", { name: /Sliding window/ }).click();
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Sliding window");
    await expect(page.getByRole("heading", { level: 2 })).toHaveText([
      "Core idea",
      "Recognise it",
      "Brute force it beats",
      "Templates",
      "Problems",
      "Cost",
    ]);
  });

  test("patterns-page 3: Recognise a pattern", async ({ page }) => {
    await page.goto("/patterns/sliding-window");
    const section = page.getByRole("region", { name: "Recognise it" });
    await expect(section).toContainText('"sliding window cue word"');
    await expect(section.getByRole("heading", { name: "Questions to ask" })).toBeVisible();
    await expect(section.getByRole("heading", { name: "Looks right but isn't" })).toBeVisible();
    await expect(section).toContainText("A sliding window look-alike that needs a different pattern.");
  });

  test("patterns-page 4: Read a template", async ({ page }) => {
    await page.goto("/patterns/sliding-window");
    const section = page.getByRole("region", { name: "Templates" });
    await expect(section.getByRole("heading", { level: 3 })).toHaveText(["Longest window", "Shortest window"]);
    await expect(section).toContainText('Cue: "longest window cue".');
    await expect(section).toContainText("First do the longest window step.");
    await expect(section.locator("pre").first()).toContainText("# longest window template");
    await expect(section).not.toContainText("Template A");
  });

  test("patterns-page 5: Go from a problem to its card", async ({ page }) => {
    await page.goto("/patterns/sliding-window");
    const problems = page.getByRole("region", { name: "Problems" }).getByRole("listitem");
    await expect(problems.locator(".title")).toHaveText([
      "301. Hotel Window",
      "302. India Shortest",
      "303. Juliet Repeats",
    ]);
    await expect(problems.first()).toContainText("longest window");
    await expect(problems.first()).toContainText("the key of card 301.");
    await problems.first().getByRole("link").click();
    await expect(page.locator("article.flashcard")).toHaveAttribute("aria-label", "Card 301");
    await expect(page.getByRole("button", { name: "I have it" })).toHaveCount(0);
    await expect(page.locator(".step h3")).toHaveText([
      "Pattern",
      "Clarify",
      "Brute force",
      "Bottleneck",
      "Optimised",
      "Invariant",
      "Time and space",
      "Variation",
    ]);
    await expect(page.getByRole("region", { name: "Variation" })).toContainText("The answer of card 301.");
  });

  test("patterns-page 6: A pattern with no problems yet", async ({ page }) => {
    await page.goto("/patterns/bit-manipulation");
    await expect(page.getByRole("region", { name: "Core idea" })).toContainText("The core idea of bit manipulation.");
    await expect(page.getByRole("region", { name: "Templates" }).locator("pre")).toBeVisible();
    await expect(page.getByRole("region", { name: "Problems" })).toContainText("No problems yet");
  });

  test("patterns-page 7: Only problems I attempted", async ({ page, api }) => {
    // 903 is a new problem card of Sliding window.
    await api.seed([entry(903, 3, sgt(14, 8), "new-problem")]);
    await page.goto("/patterns/sliding-window");
    const problems = page.getByRole("region", { name: "Problems" });
    await expect(problems.getByRole("listitem")).toHaveCount(3);
    await expect(problems).not.toContainText("Oscar New Three");
  });
});
