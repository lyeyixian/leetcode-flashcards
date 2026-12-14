import { backlog, cardNumber, doneToday, entry, expect, finishCard, sgt, test } from "./helpers";

const newProblem = (page: import("@playwright/test").Page) => page.getByRole("button", { name: "New problem" });

test.describe("new-problems", () => {
  test("new-problems 1: Ask for a new problem", async ({ page, api }) => {
    await api.seed(doneToday());
    await page.goto("/practice");
    await newProblem(page).click();
    expect(await cardNumber(page)).toBe(901);
    await expect(page.getByRole("list", { name: "List tags" })).toContainText("new");
    await expect(page.getByRole("button", { name: "Continue" })).toBeVisible();
  });

  test("new-problems 2: Finish the session first", async ({ page }) => {
    await page.goto("/practice");
    await expect(newProblem(page)).toBeDisabled();
    await expect(page.getByText("Finish today's cards first")).toBeVisible();
  });

  test("new-problems 3: The popular lists come first", async ({ page, api }) => {
    await api.seed(doneToday());
    await page.goto("/practice");
    const got: number[] = [];
    for (let i = 0; i < 4; i++) {
      await newProblem(page).click();
      got.push(await cardNumber(page));
      await finishCard(page, "Good");
    }
    // Blind 75 gives 901 and 902 (101 and 201 are attempted). NeetCode 150 gives 903. There is no NeetCode 250 file.
    expect(got).toEqual([901, 902, 903, 906]);
    const attempted = new Set(backlog);
    expect(got.some((n) => attempted.has(n))).toBe(false);
    await expect.poll(async () => (await api.state()).entries.filter((e) => e.kind === "new-problem").length).toBe(4);
  });

  test("new-problems 4: Company lists in my order", async ({ page, api }) => {
    await api.seed([...doneToday(), ...[901, 902, 903].map((n) => entry(n, 3, sgt(14, 8), "new-problem"))]);
    await page.goto("/practice");
    await newProblem(page).click();
    expect(await cardNumber(page)).toBe(906);
    await api.settings({ companies: ["stripe", "google"] });
    await page.goto("/practice");
    await newProblem(page).click();
    expect(await cardNumber(page)).toBe(904);
  });

  test("new-problems 5: Turn on a daily new problem", async ({ page, api }) => {
    await api.seed(doneToday());
    await page.goto("/settings");
    await page.getByRole("switch", { name: "Daily new problem" }).click();
    await expect(page.getByRole("switch", { name: "Daily new problem" })).toHaveAttribute("aria-checked", "true");
    await page.getByRole("link", { name: "Practice" }).click();
    await expect(page.getByTestId("new-count")).toHaveText("1");
    await page.getByRole("button", { name: "Start" }).click();
    expect(await cardNumber(page)).toBe(901);
    await finishCard(page);
    await expect(page.getByText("All done for today")).toBeVisible();
    await expect.poll(async () => (await api.state()).entries.filter((e) => e.kind === "daily").length).toBe(1);

    await page.clock.setFixedTime(new Date(sgt(15, 9)));
    await page.goto("/settings");
    await page.getByRole("switch", { name: "Daily new problem" }).click();
    await expect(page.getByRole("switch", { name: "Daily new problem" })).toHaveAttribute("aria-checked", "false");
    await page.getByRole("link", { name: "Practice" }).click();
    // Only the 5 new cards of the day. No new problem is added.
    await expect(page.getByTestId("new-count")).toHaveText("5");
  });

  test("new-problems 6: Daily is off by default", async ({ page }) => {
    await page.goto("/settings");
    await expect(page.getByRole("switch", { name: "Daily new problem" })).toHaveAttribute("aria-checked", "false");
  });

  test("new-problems 7: A new problem joins the schedule", async ({ page, api }) => {
    await api.settings({ newCardsPerDay: 0 });
    await api.seed([entry(901, 3, sgt(1), "new-problem")]);
    await page.goto("/practice");
    await expect(page.getByTestId("due-count")).toHaveText("1");
    await page.getByRole("button", { name: "Start" }).click();
    expect(await cardNumber(page)).toBe(901);
  });

  test("new-problems 8: All lists are finished", async ({ page, api }) => {
    await api.seed([...doneToday(12), ...[901, 902, 903, 904, 906].map((n) => entry(n, 3, sgt(14, 8)))]);
    await page.goto("/practice");
    await newProblem(page).click();
    await expect(page.getByText("You finished every list")).toBeVisible();
  });

  test("new-problems 9: A new problem does not use up my new cards", async ({ page, api }) => {
    await api.seed(doneToday());
    await page.goto("/practice");
    await newProblem(page).click();
    expect(await cardNumber(page)).toBe(901);
    await finishCard(page);
    await expect(page.getByText("All done for today")).toBeVisible();
    await page.clock.setFixedTime(new Date(sgt(15, 9)));
    await page.goto("/practice");
    await expect(page.getByTestId("new-count")).toHaveText("5");
  });
});
