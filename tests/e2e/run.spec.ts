import { expect, test, type Page } from "@playwright/test";
import { getPromptFile, promptIdsForDate } from "../../src/content/bank";
import { addDays, utcDate } from "../../src/game/day";

const prompts = () => promptIdsForDate(utcDate(new Date())).map((id) => getPromptFile(id)!);

async function begin(page: Page) {
  await page.goto("/");
  await page.getByTestId("begin-button").click();
  // first visit shows the rules before any clock starts
  await expect(page.getByRole("dialog")).toBeVisible();
  await page.getByRole("button", { name: "Got it" }).click();
  await page.getByTestId("begin-button").click();
}

test("a whole run: wrong answer, skip, easter egg, results", async ({ page }) => {
  await begin(page);
  const ps = prompts();
  const input = page.getByTestId("dive-input");
  for (const [i, p] of ps.entries()) {
    await expect(page.getByTestId("prompt-text")).toHaveText(p.text);
    await expect(input).toBeFocused();
    if (i === 0) {
      await input.fill("zzzz qqqq");
      await input.press("Enter");
      await expect(page.getByTestId("dive-message")).toBeVisible();
      await input.fill(p.seedAnswers[0].canonical);
      await input.press("Enter");
    } else if (i === 1) {
      await page.getByTestId("surface-link").click();
      await expect(page.getByTestId("depth-flash")).toContainText("Skipped");
      continue;
    } else {
      await input.fill(p.pearl);
      await input.press("Enter");
      await expect(page.getByTestId("depth-flash")).toContainText("Easter egg");
    }
    // nothing you typed stays on the play screen
    if (i > 2) await expect(page.locator("main")).not.toContainText(ps[i - 1].pearl);
  }
  await page.waitForURL(/\/results\//);
  await expect(page.getByTestId("results-row")).toHaveCount(6);
  await expect(page.getByTestId("percentile-label")).toContainText("Probably deeper than");
  await page.getByTestId("results-row").first().getByRole("button").click();
  await expect(page.getByTestId("results-row").first()).toContainText("Easter egg");
  await page.goto("/stats");
  await expect(page.getByTestId("stat-played")).toHaveText("1");
});

test("running out of time moves on by itself", async ({ page }) => {
  await begin(page);
  const [, second] = prompts();
  await expect(page.getByTestId("depth-flash")).toContainText("Time's up", { timeout: 26_000 });
  await expect(page.getByTestId("prompt-text")).toHaveText(second.text, { timeout: 6_000 });
});

test("no page scrolls sideways on a small phone", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 680 });
  for (const url of ["/", "/archive", "/stats", "/how-to-play"]) {
    await page.goto(url);
    await page.waitForLoadState("networkidle");
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(360);
  }
});

test("typos: small ones are fixed, big ones are offered and taken with Enter", async ({ page }) => {
  let date = "2026-12-24";
  while (promptIdsForDate(date)[0] !== "swe-0010") date = addDays(date, 1); // question 1: a programming language
  const second = getPromptFile(promptIdsForDate(date)[1])!;
  await page.setExtraHTTPHeaders({ "x-game-now": `${date}T12:00:00Z` });
  await begin(page);
  const input = page.getByTestId("dive-input");
  await expect(page.getByTestId("prompt-text")).toHaveText("Name a programming language");
  await input.fill("pytohm");
  await input.press("Enter");
  await expect(page.getByTestId("choices")).toContainText("Did you mean");
  await expect(page.getByTestId("choices").getByRole("button")).toHaveText("Python");
  if (process.env.SHOT) await page.screenshot({ path: process.env.SHOT });
  await input.press("Enter");
  await expect(page.getByTestId("depth-flash")).toContainText("Python");
  await expect(page.getByTestId("prompt-text")).toHaveText(second.text, { timeout: 6_000 });
});
