import { test, expect } from "@playwright/test";

test("the home page is a book cover that opens the book", async ({ page }) => {
  await page.goto("/pyfromzero/");

  const cover = page.getByRole("figure", { name: "Book cover" });
  await expect(cover).toContainText("pyfromzero");
  await cover.getByRole("link", { name: "Open the book" }).click();

  await expect(page).toHaveURL(/\/part-0\/what-is-a-program\/?(#.*)?$/);
});

test("on a wide screen, contents open from a drawer instead of a fixed sidebar", async ({ page }) => {
  await page.setViewportSize({ width: 1400, height: 900 });
  await page.goto("/pyfromzero/part-1/quotes-in-strings");
  await page.waitForLoadState("networkidle");

  await expect(page.getByRole("complementary", { name: "Contents" })).toHaveCount(0);
  await page.getByRole("button", { name: "Contents" }).click();

  await expect(page.getByRole("dialog", { name: "Contents" })).toBeVisible();
});

test("reference pages are printed on a sheet of paper", async ({ page }) => {
  for (const path of ["contents", "glossary", "library"]) {
    await page.goto(`/pyfromzero/${path}/`);

    await expect(page.locator(".paper-sheet")).toHaveCount(1);
  }
});

test("the book fonts are loaded", async ({ page }) => {
  await page.goto("/pyfromzero/part-1/quotes-in-strings");
  await page.evaluate(() => document.fonts.ready);

  const families = await page.evaluate(() => [...document.fonts].filter((font) => font.status === "loaded").map((font) => font.family).join(" "));

  expect(families).toMatch(/Literata/);
  expect(families).toMatch(/JetBrains Mono/);
});
