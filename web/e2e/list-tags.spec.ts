import { expect, test } from "./helpers";

const tags = (page: import("@playwright/test").Page) =>
  page.getByRole("list", { name: "List tags" }).getByRole("listitem");

test.describe("list-tags", () => {
  test("list-tags 1: See the lists of a problem", async ({ page }) => {
    await page.goto("/cards/101");
    await expect(tags(page)).toHaveText(["Blind 75"]);
    await page.goto("/cards/102");
    await expect(tags(page)).toHaveText(["Google"]);
    await page.goto("/cards/301");
    await expect(tags(page)).toHaveText(["NeetCode 150"]);
  });

  test("list-tags 2: Only my companies", async ({ page }) => {
    // 102 is on the Google and Amazon lists. Amazon is not in the default company list.
    await page.goto("/cards/102");
    await expect(page.getByRole("region", { name: "Card front" })).not.toContainText("Amazon");
  });

  test("list-tags 3: A removed company", async ({ page }) => {
    await page.goto("/settings/companies");
    await page.getByRole("button", { name: "Remove Google" }).click();
    await page.goto("/cards/102");
    await expect(page.getByRole("region", { name: "Card front" })).toBeVisible();
    await expect(page.getByRole("list", { name: "List tags" })).toHaveCount(0);
  });

  test("list-tags 4: A problem on no list", async ({ page }) => {
    await page.goto("/cards/104");
    await expect(page.getByRole("region", { name: "Card front" })).toBeVisible();
    await expect(page.getByRole("list", { name: "List tags" })).toHaveCount(0);
  });
});
