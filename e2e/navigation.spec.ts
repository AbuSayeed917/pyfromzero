import { test, expect } from "@playwright/test";

test("contents links open lessons", async ({ page }) => {
  await page.goto("/pyfromzero/contents");

  await page.getByRole("main").getByRole("link", { name: /What a program is/ }).click();

  await expect(page).toHaveURL(/\/pyfromzero\/part-0\/what-is-a-program\/?$/);
});

test("Next walks through every lesson and stops at the last", async ({ page }) => {
  await page.goto("/pyfromzero/part-0/what-is-a-program");
  const pager = page.getByRole("navigation", { name: "Lesson navigation" });

  for (let step = 0; step < 50; step += 1) {
    const nextLink = pager.getByRole("link", { name: /Next/ });
    if ((await nextLink.count()) === 0) break;
    const urlBefore = page.url();
    await nextLink.click();
    await expect(page).not.toHaveURL(urlBefore);
  }

  const index = (await (await page.request.get("/pyfromzero/search-index.json")).json()) as { url: string }[];
  const lastLessonUrl = index[index.length - 1].url;
  await expect(page).toHaveURL(new RegExp(`${lastLessonUrl}/?$`));
  await expect(pager.getByRole("link", { name: /Next/ })).toHaveCount(0);
});

test("the sidebar marks the current lesson", async ({ page }) => {
  await page.goto("/pyfromzero/part-1/quotes-in-strings");

  await page.waitForLoadState("networkidle");
  await page.getByRole("button", { name: "Contents" }).click();
  const current = page.getByRole("dialog", { name: "Contents" }).locator('[aria-current="page"]');

  await expect(current).toHaveText(/Single, double and triple quotes/);
});

test("fixture lessons are hidden from the contents", async ({ page }) => {
  await page.goto("/pyfromzero/contents");

  await expect(page.getByText("Render fixture")).toHaveCount(0);
});

test("the glossary links each term to the lesson that defines it", async ({ page }) => {
  await page.goto("/pyfromzero/glossary");

  await page.getByRole("link", { name: "Script", exact: true }).click();

  await expect(page).toHaveURL(/\/part-1\/how-python-runs-a-file\/?#term-script$/);
  await expect(page.locator("#term-script")).toBeInViewport();
});

test("the skip link is the first tab stop and focuses the main content", async ({ page }) => {
  await page.goto("/pyfromzero/part-1/quotes-in-strings");

  await page.keyboard.press("Tab");
  const skipLink = page.getByRole("link", { name: "Skip to content" });
  await expect(skipLink).toBeFocused();
  await page.keyboard.press("Enter");

  await expect(page.locator("main")).toBeFocused();
});

test.describe("on a phone", () => {
  test.use({ viewport: { width: 375, height: 812 } });

  test("the contents button opens a dialog that Escape closes", async ({ page }) => {
    await page.goto("/pyfromzero/part-1/quotes-in-strings");
    const button = page.getByRole("button", { name: "Contents" });

    await button.click();
    const dialog = page.getByRole("dialog", { name: "Contents" });
    await expect(dialog).toBeVisible();
    await page.keyboard.press("Escape");

    await expect(dialog).toBeHidden();
    await expect(button).toBeFocused();
  });
});
