import { entry, expect, sgt, test } from "./helpers";

test.describe("desk-list", () => {
  test("desk-list 1: See this week's list", async ({ page, api }) => {
    await api.seed([
      entry(101, 2, sgt(14, 7)),
      entry(301, 1, sgt(14, 8)),
      entry(101, 2, sgt(14, 8, 30)),
      entry(201, 3, sgt(14, 8)),
    ]);
    await page.goto("/practice");
    await page.getByRole("link", { name: "Desk list" }).click();
    const items = page.locator(".desk-list li");
    await expect(items).toHaveCount(2);
    await expect(items.nth(0)).toContainText("301 Hotel Window");
    await expect(items.nth(0)).toContainText("Sliding window");
    await expect(items.nth(1)).toContainText("101 Alpha Count");
    await expect(items.nth(1)).toContainText("Arrays and hashing");
  });

  test("desk-list 2: Open a problem from the list", async ({ page, api }) => {
    await api.seed([entry(301, 1, sgt(14, 8))]);
    await page.goto("/desk");
    const link = page.locator(".desk-list li a");
    await expect(link).toHaveAttribute("href", "https://leetcode.com/problems/hotel-window/");
    await expect(link).toHaveAttribute("target", "_blank");
  });

  test("desk-list 3: Mark a problem as coded", async ({ page, api }) => {
    await api.seed([entry(301, 1, sgt(14, 8))]);
    await page.goto("/desk");
    const tick = page.getByRole("checkbox", { name: "Coded Hotel Window" });
    await expect(tick).not.toBeChecked();
    await tick.click();
    await expect(tick).toBeChecked();
    await expect.poll(async () => (await api.state()).settings["desk:2026-12-14:301"]).toBe(true);
    await page.reload();
    await expect(page.getByRole("checkbox", { name: "Coded Hotel Window" })).toBeChecked();
    await page.getByRole("checkbox", { name: "Coded Hotel Window" }).click();
    await expect(page.getByRole("checkbox", { name: "Coded Hotel Window" })).not.toBeChecked();
  });

  test("desk-list 4: A new list each week", async ({ page, api }) => {
    await api.seed([entry(101, 1, sgt(13, 22)), entry(102, 2, sgt(14, 0, 10))]);
    await page.goto("/desk");
    const items = page.locator(".desk-list li");
    await expect(items).toHaveCount(1);
    await expect(items.first()).toContainText("102 Bravo Groups");
  });

  test("desk-list 5: Nothing to code this week", async ({ page, api }) => {
    await api.seed([entry(101, 3, sgt(14, 8)), entry(102, 1, sgt(7, 8))]);
    await page.goto("/desk");
    await expect(page.getByText("Nothing to code this week")).toBeVisible();
  });
});
