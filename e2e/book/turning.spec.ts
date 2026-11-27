import { test, expect, type Page } from "@playwright/test";

async function openBook(page: Page, url: string) {
  await page.goto(url);
  await expect(page.locator(".flipbook[data-state='ready']")).toHaveCount(1);
  await page.waitForLoadState("networkidle");
}

const status = (page: Page) => page.locator(".book-status");

async function waitForStill(page: Page) {
  await expect(page.locator(".book[data-turning]")).toHaveCount(0);
}

test.describe("on a wide screen", () => {
  test.use({ viewport: { width: 1400, height: 900 } });

  test("→ turns one spread at a time", async ({ page }) => {
    await openBook(page, "/pyfromzero/part-0/a-tour-of-a-real-codebase/");

    await page.keyboard.press("ArrowRight");
    await waitForStill(page);
    await page.keyboard.press("ArrowRight");
    await waitForStill(page);

    await expect(status(page)).toContainText("Page 5–6");
  });

  test("→ on the last spread opens the next lesson at its first page", async ({ page }) => {
    await openBook(page, "/pyfromzero/part-1/printing-a-string-literal/#page-last");

    await page.keyboard.press("ArrowRight");

    await expect(page).toHaveURL(/\/part-1\/quotes-in-strings\/#page-1$/);
    await expect(status(page)).toContainText("Lesson 9 · Page 1–2");
  });

  test("← on the first page opens the previous lesson at its last page", async ({ page }) => {
    await openBook(page, "/pyfromzero/part-1/quotes-in-strings/");

    await page.keyboard.press("ArrowLeft");

    await expect(page).toHaveURL(/\/part-1\/printing-a-string-literal\//);
    const text = (await status(page).textContent()) ?? "";
    const [, last, total] = text.match(/Page \d+(?:–(\d+))? of (\d+)/) ?? [];
    expect(last ?? total).toBe(total);
  });

  test("Home and End jump to the first and last page", async ({ page }) => {
    await openBook(page, "/pyfromzero/part-0/a-tour-of-a-real-codebase/");

    await page.keyboard.press("End");
    await waitForStill(page);
    const atEnd = (await status(page).textContent()) ?? "";
    await page.keyboard.press("Home");
    await waitForStill(page);

    expect(atEnd).toMatch(/Page \d+(–\d+)? of (\d+)$/);
    await expect(status(page)).toContainText("Page 1–2");
  });

  test("the › button and a click on the right page's outer edge turn forward", async ({ page }) => {
    await openBook(page, "/pyfromzero/part-0/a-tour-of-a-real-codebase/");

    await page.getByRole("button", { name: "Next page" }).click();
    await waitForStill(page);
    await expect(status(page)).toContainText("Page 3–4");
    const rightPage = page.locator(".book .book-page.is-right:not([hidden])");
    const box = (await rightPage.boundingBox())!;
    await page.mouse.click(box.x + box.width * 0.92, box.y + box.height * 0.5);
    await waitForStill(page);

    await expect(status(page)).toContainText("Page 5–6");
  });

  test("Space on a focused button presses the button instead of turning", async ({ page }) => {
    await openBook(page, "/pyfromzero/part-0/a-tour-of-a-real-codebase/");

    await page.getByRole("button", { name: "Read as one page" }).focus();
    await page.keyboard.press("Space");

    await expect(page.locator(".flipbook[data-view='article']")).toHaveCount(1);
  });

  test("typing in the search box does not turn pages", async ({ page }) => {
    await openBook(page, "/pyfromzero/part-0/a-tour-of-a-real-codebase/");

    await page.getByRole("button", { name: "Search" }).click();
    await page.getByRole("searchbox").press("ArrowRight");
    await page.keyboard.press("Escape");

    await expect(status(page)).toContainText("Page 1–2");
  });
});

test.describe("on a phone", () => {
  test.use({ viewport: { width: 390, height: 844 } });

  test("six quick presses turn one page now and two queued, no more", async ({ page }) => {
    await openBook(page, "/pyfromzero/part-0/a-tour-of-a-real-codebase/");

    for (let press = 0; press < 6; press += 1) await page.keyboard.press("ArrowRight");
    await expect(status(page)).toContainText("Page 4 of", { timeout: 5000 });
    await waitForStill(page);

    await expect(status(page)).toContainText("Page 4 of");
  });

  test("a swipe to the left turns forward", async ({ page }) => {
    await openBook(page, "/pyfromzero/part-0/a-tour-of-a-real-codebase/");

    await page.locator(".book").evaluate((book) => {
      const options = { bubbles: true, pointerType: "touch", isPrimary: true, pointerId: 7 };
      book.dispatchEvent(new PointerEvent("pointerdown", { ...options, clientX: 300, clientY: 400 }));
      book.dispatchEvent(new PointerEvent("pointerup", { ...options, clientX: 120, clientY: 410 }));
    });
    await waitForStill(page);

    await expect(status(page)).toContainText("Page 2 of");
  });

  test("with reduced motion the page fades instead of turning in 3D", async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await openBook(page, "/pyfromzero/part-0/a-tour-of-a-real-codebase/");

    await page.keyboard.press("ArrowRight");

    await expect(page.locator(".book.is-crossfade")).toHaveCount(1);
    await waitForStill(page);
    await expect(status(page)).toContainText("Page 2 of");
  });
});
