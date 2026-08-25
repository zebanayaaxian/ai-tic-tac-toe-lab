import { expect, test, type Page } from "@playwright/test";

async function useRandomValues(page: Page, values: number[]) {
  await page.evaluate((randomValues) => {
    let index = 0;
    Math.random = () =>
      randomValues[Math.min(index++, randomValues.length - 1)] ?? 0;
  }, values);
}

const cell = (page: Page, index: number) =>
  page.locator(`[data-cell-index="${index}"]`);

test("greets the player and keeps the session name after quitting", async ({ page }) => {
  await page.goto("/");
  await useRandomValues(page, [0.1, 0.1]);

  await expect(page.getByRole("heading", { name: "Welcome to Tic Tac Toe" })).toBeVisible();
  await expect(page.getByLabel("What should we call you?")).toHaveAttribute("placeholder", "Player");

  await page.getByLabel("What should we call you?").fill("Mina");
  await page.getByRole("button", { name: "Play vs. CPU" }).click();
  await expect(page.getByTestId("game-status")).toContainText("Mina");

  await page.getByRole("button", { name: "Quit game" }).click();
  await expect(page.getByLabel("What should we call you?")).toHaveValue("Mina");
});

test("uses Player when the submitted name is blank", async ({ page }) => {
  await page.goto("/");
  await useRandomValues(page, [0.1, 0.1]);
  await page.getByRole("button", { name: "Play vs. CPU" }).click();

  await expect(page.getByTestId("game-status")).toHaveText("Player, it's your turn");
});

test("plays a complete human win, locks the board, edits the name, and rematches", async ({ page }) => {
  await page.goto("/");
  await useRandomValues(page, [0.1, 0.1]);
  await page.getByLabel("What should we call you?").fill("Zara");
  await page.getByRole("button", { name: "Play vs. CPU" }).click();

  // X:0, CPU:4, X:1, CPU:2, X:6, CPU:8, X:3 wins the first column.
  for (const index of [0, 1, 6, 3]) {
    await cell(page, index).click();
  }

  await expect(page.getByTestId("game-status")).toHaveText("Zara wins!");
  await expect(page.getByRole("listitem")).toHaveCount(7);
  await expect(cell(page, 5)).toBeDisabled();
  await expect(cell(page, 0)).toHaveText("X");
  await expect(cell(page, 3)).toHaveText("X");
  await expect(cell(page, 6)).toHaveText("X");

  await page.getByLabel("Name for the next game").fill("Nova");
  await expect(page.getByTestId("game-status")).toHaveText("Zara wins!");
  await page.getByRole("button", { name: "Rematch" }).click();

  await expect(page.getByTestId("game-status")).toHaveText("Nova, it's your turn");
  await expect(page.getByRole("listitem")).toHaveCount(0);
  await expect(page.locator(".cell:not(:empty)")).toHaveCount(0);
});

test("handles a CPU opening move and complete CPU victory", async ({ page }) => {
  // Human is O; X/CPU starts in the center, then completes the 2-4-6 diagonal.
  await page.goto("/");
  await useRandomValues(page, [0.9, 0.1]);
  await page.getByRole("button", { name: "Play vs. CPU" }).click();

  await expect(cell(page, 4)).toHaveText("X");
  await cell(page, 0).click();
  await cell(page, 1).click();

  await expect(page.getByTestId("game-status")).toHaveText("CPU wins — try again!");
  await expect(cell(page, 2)).toHaveText("X");
  await expect(cell(page, 4)).toHaveText("X");
  await expect(cell(page, 6)).toHaveText("X");
  await expect(page.getByRole("listitem")).toHaveCount(5);
  await expect(page.locator(".cell:enabled")).toHaveCount(0);
});

test("prevents replaying an occupied square", async ({ page }) => {
  await page.goto("/");
  await useRandomValues(page, [0.1, 0.1]);
  await page.getByRole("button", { name: "Play vs. CPU" }).click();

  await cell(page, 0).click();
  await expect(cell(page, 0)).toBeDisabled();
  await expect(page.getByRole("listitem")).toHaveCount(2);
});
