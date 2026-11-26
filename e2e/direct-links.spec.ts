import { test, expect } from "@playwright/test";

test("a lesson link opened directly without a trailing slash still loads", async ({ page }) => {
  const response = await page.goto("/pyfromzero/part-1/comments-and-blank-lines");

  expect(response?.status()).toBe(200);
  await expect(page.getByRole("heading", { level: 1 })).toContainText("Comments and blank lines");
});

test("contents, glossary and library open directly", async ({ page }) => {
  for (const path of ["contents", "glossary", "library"]) {
    const response = await page.goto(`/pyfromzero/${path}`);

    expect(response?.status()).toBe(200);
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  }
});
