import { test, expect, type Page } from "@playwright/test";
import { openBook } from "../support/openBook";

async function waitForNeighbours(page: Page) {
  await expect(page.locator(".flipbook[data-neighbours='ready']")).toHaveCount(1, { timeout: 15_000 });
}

const wholeBookFlip = (page: Page) => page.locator(".book[class*='is-entering']");

test.describe("on a wide screen", () => {
  test.use({ viewport: { width: 1400, height: 900 } });

  test("turning past the last page lifts one leaf onto the next lesson's first page", async ({ page }) => {
    await openBook(page, "/pyfromzero/part-1/printing-a-string-literal/#page-last");
    await waitForNeighbours(page);

    await page.keyboard.press("ArrowRight");

    const leafBack = page.locator(".book .book-page.motion-leaf-back-forward");
    await expect(leafBack).toHaveAttribute("data-neighbour", "next");
    await expect(leafBack).toContainText("Lesson 9: Single, double and triple quotes");
    await expect(page.locator(".book .book-page.motion-leaf-front-forward")).toHaveCount(1);
    await expect(page).toHaveURL(/\/part-1\/quotes-in-strings\/#page-1$/);
    await expect(page.locator(".book-status")).toContainText("Lesson 9 · Page 1–2");
    await expect(wholeBookFlip(page)).toHaveCount(0);
  });

  test("turning back from the first page shows the previous lesson's pages, then opens its last spread", async ({ page }) => {
    await openBook(page, "/pyfromzero/part-1/quotes-in-strings/");
    await waitForNeighbours(page);

    await page.keyboard.press("ArrowLeft");

    await expect(page.locator(".book .book-page.motion-leaf-back-back")).toHaveAttribute("data-neighbour", "previous");
    await expect(page.locator(".book .book-page.motion-leaf-front-back")).toHaveCount(1);
    await expect(page).toHaveURL(/\/part-1\/printing-a-string-literal\/#page-\d+$/);
    await expect(page.locator(".book-status")).toContainText("Lesson 8");
    await expect(wholeBookFlip(page)).toHaveCount(0);
  });
});

test.describe("on a phone", () => {
  test.use({ viewport: { width: 390, height: 844 } });

  test("the next lesson's first page is already underneath the page that turns away", async ({ page }) => {
    await openBook(page, "/pyfromzero/part-1/printing-a-string-literal/#page-last");
    await waitForNeighbours(page);

    await page.keyboard.press("ArrowRight");

    await expect(page.locator(".book .book-page.motion-out")).toHaveCount(1);
    const underneath = page.locator(".book .book-page[data-neighbour='next']:not([hidden])");
    await expect(underneath).toContainText("Lesson 9: Single, double and triple quotes");
    await expect(page).toHaveURL(/\/part-1\/quotes-in-strings\/#page-1$/);
    await expect(page.locator(".book-status")).toContainText("Lesson 9 · Page 1 of");
    await expect(wholeBookFlip(page)).toHaveCount(0);
  });
});
