import { test, expect } from "@playwright/test";

test("home page starts the book at Part 0", async ({ page }) => {
  await page.goto("/pyfromzero/");

  await page.getByRole("link", { name: "Start reading" }).click();

  await expect(page).toHaveURL(/\/part-0\/what-is-a-program\/?$/);
});

test("continue reading returns to the last lesson opened", async ({ page }) => {
  await page.goto("/pyfromzero/part-1/quotes-in-strings");
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();

  await page.goto("/pyfromzero/");
  const continueLink = page.getByRole("link", { name: /Continue reading/ });

  await expect(continueLink).toHaveAttribute("href", "/pyfromzero/part-1/quotes-in-strings/");
});

test("opened lessons are ticked in the contents", async ({ page }) => {
  await page.goto("/pyfromzero/part-1/quotes-in-strings");
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();

  await page.goto("/pyfromzero/contents");
  const item = page.getByRole("main").locator('[data-lesson-id="part-1/quotes-in-strings"]');

  await expect(item).toContainText("opened");
});

test("a remembered lesson that no longer exists falls back to the first lesson", async ({ page }) => {
  await page.goto("/pyfromzero/");
  await page.evaluate(() =>
    localStorage.setItem("pyfromzero.reading.v1", JSON.stringify({ lastLessonId: "part-1/old-slug", openedLessonIds: [] })),
  );

  await page.reload();

  await expect(page.getByRole("link", { name: /Continue reading/ })).toHaveAttribute("href", "/pyfromzero/part-0/what-is-a-program/");
});

test.describe("on a phone", () => {
  test.use({ viewport: { width: 375, height: 812 } });

  test("the home page has no sideways scroll", async ({ page }) => {
    await page.goto("/pyfromzero/");

    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(375);
  });
});
