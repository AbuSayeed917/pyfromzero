import { test, expect } from "@playwright/test";

const FIXTURE_URL = "/pyfromzero/part-1/render-fixture";

test("lesson heading names the part and lesson number", async ({ page }) => {
  await page.goto(FIXTURE_URL);

  await expect(page.getByRole("heading", { level: 1 })).toHaveText(/Part 1 · Lesson 0: Render fixture/);
});

test("output shows HTML-looking text literally with whitespace kept", async ({ page }) => {
  await page.goto(FIXTURE_URL);

  const output = page.getByTestId("output-block");

  await expect(output).toContainText("<b>bold?</b>   ");
  await expect(page.locator("pre b")).toHaveCount(0);
});

test("focusing a note highlights exactly its code lines", async ({ page }) => {
  await page.goto(FIXTURE_URL);

  await page.getByRole("button", { name: "Line 2–3" }).focus();

  const highlighted = page.locator("[data-line].is-highlighted");
  await expect(highlighted).toHaveCount(2);
  await expect(highlighted.nth(0)).toHaveAttribute("data-line", "2");
  await expect(highlighted.nth(1)).toHaveAttribute("data-line", "3");
});

test("hovering a code line highlights its note", async ({ page }) => {
  await page.goto(FIXTURE_URL);

  await page.locator('[data-line="4"]').hover();

  await expect(page.getByRole("button", { name: "Line 4" })).toHaveClass(/is-highlighted/);
});

test("the what-to-notice section renders the lesson MDX", async ({ page }) => {
  await page.goto(FIXTURE_URL);

  await expect(page.getByRole("heading", { name: "What to notice" })).toBeVisible();
  await expect(page.locator("strong", { hasText: "What to notice" })).toBeVisible();
});

test.describe("on a phone", () => {
  test.use({ viewport: { width: 375, height: 812 } });

  test("a long code line scrolls inside the code block, not the page", async ({ page }) => {
    await page.goto(FIXTURE_URL);

    const pageWidth = await page.evaluate(() => document.documentElement.scrollWidth);
    const codeBlock = page.locator("pre.shiki").first();
    const isCodeScrollable = await codeBlock.evaluate((element) => element.scrollWidth > element.clientWidth);

    expect(pageWidth).toBeLessThanOrEqual(375);
    expect(isCodeScrollable).toBe(true);
  });
});

test("a lesson whose notes have their own headings shows 'What to notice' once", async ({ page }) => {
  await page.goto("/pyfromzero/part-1/reading-a-traceback");

  await expect(page.getByRole("heading", { name: "What to notice" })).toHaveCount(1);
});

test("code lines sit directly under each other with no blank rows", async ({ page }) => {
  await page.goto(FIXTURE_URL);

  const gap = await page.evaluate(() => {
    const lines = [...document.querySelectorAll("pre.shiki [data-line]")].map((line) => line.getBoundingClientRect());
    return lines[1].top - lines[0].bottom;
  });

  expect(gap).toBeLessThan(2);
});
