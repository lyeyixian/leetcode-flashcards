import type { Page } from "@playwright/test";
import { cardNumber, doneToday, entry, expect, finishCard, sgt, test } from "./helpers";

const myList = (page: Page) => page.getByRole("list", { name: "My company list" }).getByRole("listitem");
const popularDone = () => [...doneToday(), ...[901, 902, 903].map((n) => entry(n, 3, sgt(14, 8), "new-problem"))];

test.describe("company-lists", () => {
  test("company-lists 1: See my company list", async ({ page }) => {
    await page.goto("/settings");
    await page.getByRole("link", { name: "Company lists" }).click();
    await expect(myList(page).locator(".company-name")).toHaveText([
      "Jane Street",
      "Google",
      "Stripe",
      "Supabase",
      "TikTok",
    ]);
  });

  test("company-lists 2: Add a company", async ({ page, api }) => {
    await page.goto("/settings/companies");
    await page.getByRole("button", { name: "Add company" }).click();
    const options = page.getByRole("list", { name: "Companies on LeetCode" }).getByRole("button");
    await expect(options).toHaveText(["Amazon", "Meta"]);
    await options.filter({ hasText: "Amazon" }).click();
    await expect(myList(page).last().locator(".company-name")).toHaveText("Amazon");
    await expect
      .poll(async () => (await api.state()).settings.companies)
      .toEqual(["jane-street", "google", "stripe", "supabase", "tiktok", "amazon"]);
  });

  test("company-lists 3: A new company before its cards are ready", async ({ page, api }) => {
    await page.goto("/settings/companies");
    await page.getByRole("button", { name: "Add company" }).click();
    await page.getByRole("button", { name: "Meta" }).click();
    const meta = myList(page).filter({ hasText: "Meta" });
    await expect(meta).toContainText("Cards on the way");
    await expect(myList(page).filter({ hasText: "Google" })).not.toContainText("Cards on the way");

    // Jane Street is first but has no cards, so New problem skips it.
    await api.seed(popularDone());
    await page.goto("/practice");
    await page.getByRole("button", { name: "New problem" }).click();
    expect(await cardNumber(page)).toBe(906);
  });

  test("company-lists 4: Remove a company", async ({ page, api }) => {
    await api.seed([...popularDone(), entry(102, 3, sgt(14, 8))]);
    await page.goto("/settings/companies");
    await page.getByRole("button", { name: "Remove Google" }).click();
    await expect(myList(page).locator(".company-name")).toHaveText(["Jane Street", "Stripe", "Supabase", "TikTok"]);
    await page.goto("/practice");
    await page.getByRole("button", { name: "New problem" }).click();
    // 906 is only on the Google list. Stripe gives 904.
    expect(await cardNumber(page)).toBe(904);

    // A Google card that I already got stays in my practice session.
    await page.clock.setFixedTime(new Date(sgt(31, 9)));
    await page.goto("/practice");
    await page.getByRole("button", { name: "Start" }).click();
    const seen: number[] = [];
    for (let i = 0; i < 20 && (await page.locator("article.flashcard").count()); i++) {
      seen.push(await cardNumber(page));
      if (seen.includes(102)) break;
      await finishCard(page, "Easy");
    }
    expect(seen).toContain(102);
  });

  test("company-lists 5: Reorder the companies", async ({ page, api }) => {
    await api.seed(popularDone());
    await page.goto("/settings/companies");
    await page.getByRole("button", { name: "Move Stripe up" }).click();
    await expect(myList(page).locator(".company-name")).toHaveText([
      "Jane Street",
      "Stripe",
      "Google",
      "Supabase",
      "TikTok",
    ]);
    await page.goto("/practice");
    await page.getByRole("button", { name: "New problem" }).click();
    expect(await cardNumber(page)).toBe(904);
  });
});
