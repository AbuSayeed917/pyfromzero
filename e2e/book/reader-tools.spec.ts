import { test, expect, type Page } from "@playwright/test";

async function openBook(page: Page, url: string) {
  await page.goto(url);
  await expect(page.locator(".flipbook[data-state='ready']")).toHaveCount(1);
  await page.waitForLoadState("networkidle");
}

const visiblePages = (page: Page) => page.locator(".book .book-page:not([hidden])");

test.use({ viewport: { width: 1400, height: 900 } });

test("selecting text on a book page shows the Ask AI toolbar", async ({ page }) => {
  await openBook(page, "/pyfromzero/part-1/printing-a-string-literal/");

  await visiblePages(page).locator(".lesson-intro").first().selectText();

  await expect(page.getByRole("toolbar", { name: "Selected text" }).getByRole("link", { name: "Ask Claude" })).toBeVisible();
});

test("hovering a line note in the book highlights its code lines", async ({ page }) => {
  await openBook(page, "/pyfromzero/part-1/how-python-runs-a-file/#page-3");

  const note = visiblePages(page).locator('[data-note-range="3-4"] .note-label');
  await note.hover();

  const highlighted = visiblePages(page).locator("[data-line].is-highlighted");
  await expect(highlighted).toHaveCount(2);
});

test("the Bookmark button in the bar is remembered", async ({ page }) => {
  await openBook(page, "/pyfromzero/part-1/quotes-in-strings/");

  await page.locator(".book-bar").getByRole("button", { name: "Bookmark this lesson" }).click();
  await page.reload();
  await expect(page.locator(".flipbook[data-state='ready']")).toHaveCount(1);

  await expect(page.locator(".book-bar").getByRole("button", { name: "Bookmark this lesson" })).toHaveAttribute("aria-pressed", "true");
});

test("a note can be added from a selection on a book page", async ({ page }) => {
  await openBook(page, "/pyfromzero/part-1/printing-a-string-literal/");

  await visiblePages(page).locator(".lesson-intro").first().selectText();
  await page.getByRole("toolbar", { name: "Selected text" }).getByRole("button", { name: "Add note" }).click();
  const composer = page.getByRole("dialog", { name: "Add a note" });
  await composer.getByRole("textbox", { name: "Your note" }).fill("Noted from the book.");
  await composer.getByRole("button", { name: "Save note" }).click();

  await expect(page.locator(".book .book-page-content", { hasText: "Noted from the book." })).toHaveCount(1);
});

test("Edit opens the editing view, and saving returns to the book with the change", async ({ page }) => {
  await openBook(page, "/pyfromzero/part-1/printing-a-string-literal/");

  await page.locator(".book-bar").getByRole("button", { name: "Edit this lesson" }).click();
  await expect(page.locator(".flipbook[data-view='article']")).toHaveCount(1);
  const intro = page.locator('.flip-source [data-edit-block="intro"]');
  await expect(intro).toHaveAttribute("contenteditable", "true");
  await intro.click();
  await page.keyboard.press("ControlOrMeta+A");
  await page.keyboard.type("My own introduction.");
  await page.getByRole("button", { name: "Save changes" }).click();

  await expect(page.locator(".flipbook[data-view='book'][data-state='ready']")).toHaveCount(1);
  await expect(visiblePages(page).locator(".book-page-content", { hasText: "My own introduction." })).toHaveCount(1);
});

test("Continue reading returns to the page you were on", async ({ page }) => {
  await openBook(page, "/pyfromzero/part-0/a-tour-of-a-real-codebase/");
  await page.keyboard.press("ArrowRight");
  await expect(page.locator(".book-status")).toContainText("Page 3–4");
  await page.waitForTimeout(300);

  await page.goto("/pyfromzero/");

  await expect(page.getByRole("link", { name: /Continue reading/ })).toHaveAttribute("href", /a-tour-of-a-real-codebase\/#page-3$/);
});

test("resizing to a phone keeps the block you were reading on screen", async ({ page }) => {
  await openBook(page, "/pyfromzero/part-0/a-tour-of-a-real-codebase/");
  await page.keyboard.press("ArrowRight");
  await page.waitForTimeout(800);
  await page.keyboard.press("ArrowRight");
  await page.waitForTimeout(800);
  const firstBlockId = await visiblePages(page).first().locator("[data-flow-id]").first().getAttribute("data-flow-id");

  await page.setViewportSize({ width: 390, height: 844 });
  await expect(page.locator(".book.book-size-compact")).toHaveCount(1);
  await page.waitForTimeout(500);

  await expect(visiblePages(page).locator(`[data-flow-id="${firstBlockId}"]`).first()).toBeVisible();
});
