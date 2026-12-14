import { backlog, cardNumber, entry, expect, finishCard, MONDAY, sgt, test } from "./helpers";

const PAGES = [
  "/practice",
  "/quiz",
  "/patterns",
  "/patterns/sliding-window",
  "/patterns/tree",
  "/cards/301",
  "/desk",
  "/settings",
  "/settings/companies",
];

test.describe("every-page", () => {
  test("every-page 1: Read every page on a phone", async ({ page, api }) => {
    await api.seed([entry(101, 2, sgt(14, 8)), entry(301, 3, sgt(1))]);
    for (const path of PAGES) {
      await page.goto(path);
      await expect(page.getByRole("navigation", { name: "Main menu" })).toBeVisible();
      await expect(page.locator("h1, article").first()).toBeVisible();
      const m = await page.evaluate(() => {
        let smallest = 100;
        for (const el of document.querySelectorAll("main *")) {
          if (!(el instanceof HTMLElement) || !el.textContent?.trim() || el.offsetParent === null) continue;
          smallest = Math.min(smallest, Number.parseFloat(getComputedStyle(el).fontSize));
        }
        return { scroll: document.documentElement.scrollWidth, width: document.documentElement.clientWidth, smallest };
      });
      expect(m.scroll, `${path} scrolls sideways`).toBeLessThanOrEqual(m.width);
      expect(m.smallest, `${path} has text smaller than 13px`).toBeGreaterThanOrEqual(13);
    }
  });

  test("every-page 2: Do everything with taps", async ({ page, api }) => {
    await api.seed([entry(101, 2, sgt(14, 8))]);
    for (const path of PAGES) {
      await page.goto(path);
      await expect(page.getByRole("navigation", { name: "Main menu" })).toBeVisible();
      const typing = page.locator(
        'textarea, select, [contenteditable="true"], input:not([type="checkbox"]):not([type="radio"]):not([type="hidden"])',
      );
      await expect(typing, `${path} asks for typing`).toHaveCount(0);
    }
  });

  test("every-page 3: Add the site to the home screen", async ({ page, request }) => {
    const manifest = await (await request.get("/manifest.webmanifest")).json();
    expect(manifest.display).toBe("standalone");
    expect(manifest.icons.map((i: { sizes: string }) => i.sizes)).toEqual(
      expect.arrayContaining(["192x192", "512x512"]),
    );
    for (const icon of manifest.icons) expect((await request.get(icon.src)).ok()).toBe(true);
    await page.goto("/practice");
    await expect(page.locator('link[rel="manifest"]')).toHaveCount(1);
    await expect(page.locator('meta[name="mobile-web-app-capable"]')).toHaveAttribute("content", "yes");
    const touchIcon = await page.locator('link[rel="apple-touch-icon"]').getAttribute("href");
    expect((await request.get(touchIcon as string)).ok()).toBe(true);
  });

  test("every-page 4: Use the site with a connection", async ({ page, api }) => {
    await api.seed([entry(301, 3, sgt(1))]);
    await page.goto("/practice");
    await expect(page.getByTestId("due-count")).toHaveText("1");
    await page.getByRole("link", { name: "Patterns", exact: true }).click();
    await expect(page.getByRole("heading", { name: "Patterns" })).toBeVisible();
    await page.goto("/cards/301");
    await expect(page.getByRole("heading", { name: "Hotel Window" })).toBeVisible();
  });

  test("every-page 5: Open the site with no connection", async ({ page }) => {
    await page.route("**/api/**", (route) => route.abort("internetdisconnected"));
    await page.goto("/practice");
    await expect(page.getByText("No connection. Check your signal and Tailscale.")).toBeVisible();
  });

  test("every-page 6: Keep a rating when the signal drops", async ({ page, api }) => {
    await page.goto("/practice");
    await page.getByRole("button", { name: "Start" }).click();
    const first = await cardNumber(page);
    await page.route("**/api/entries", (route) => route.abort("internetdisconnected"));
    await finishCard(page, "Good");
    // The next card shows at once, and the rating waits in the retry queue.
    await expect(page.locator("article.flashcard")).not.toHaveAttribute("aria-label", `Card ${first}`);
    expect((await api.state()).entries).toHaveLength(0);
    const queued = await page.evaluate(() => localStorage.getItem("lf.retryQueue"));
    expect(queued).toContain(`"card":${first}`);

    await page.unroute("**/api/entries");
    await page.reload();
    await expect(page.getByTestId("new-count")).toHaveText("4");
    await expect.poll(async () => (await api.state()).entries.map((e) => e.card)).toEqual([first]);
    expect(await page.evaluate(() => localStorage.getItem("lf.retryQueue"))).toBeNull();
  });

  test("every-page 7: See the same progress on every device", async ({ page, api, browser }) => {
    await page.goto("/practice");
    await page.getByRole("button", { name: "Start" }).click();
    await finishCard(page, "Hard");
    await page.goto("/settings");
    await page.getByRole("button", { name: "More new cards a day" }).click();
    await expect(page.getByTestId("new-cards-a-day")).toHaveText("6");
    await expect.poll(async () => (await api.state()).entries.length).toBe(1);
    await expect.poll(async () => (await api.state()).settings.newCardsPerDay).toBe(6);

    const laptop = await browser.newContext({ extraHTTPHeaders: api.headers, timezoneId: "Asia/Singapore" });
    const other = await laptop.newPage();
    await other.clock.setFixedTime(MONDAY);
    await other.goto("/practice");
    await expect(other.getByTestId("new-count")).toHaveText("5");
    await other.goto("/desk");
    await expect(other.getByText(String(backlog[0]), { exact: true })).toBeVisible();
    await other.goto("/settings");
    await expect(other.getByTestId("new-cards-a-day")).toHaveText("6");
    await laptop.close();
  });

  test("every-page 8: Go between the main pages", async ({ page }) => {
    await page.goto("/desk");
    const nav = page.getByRole("navigation", { name: "Main menu" });
    await expect(nav.getByRole("link")).toHaveText(["Practice", "Pattern quiz", "Patterns", "Desk list", "Settings"]);
    await expect(nav.getByRole("link", { name: "Desk list" })).toHaveAttribute("aria-current", "page");
    await nav.getByRole("link", { name: "Pattern quiz" }).click();
    await expect(nav.getByRole("link", { name: "Pattern quiz" })).toHaveAttribute("aria-current", "page");
    await expect(nav.getByRole("link", { name: "Desk list" })).not.toHaveAttribute("aria-current", "page");
  });
});
