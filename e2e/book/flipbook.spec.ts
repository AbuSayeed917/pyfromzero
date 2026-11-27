import { test, expect, type Page } from "@playwright/test";
import { openBook } from "../support/openBook";

type IndexEntry = { url: string };

async function lessonUrls(page: Page): Promise<string[]> {
  const response = await page.request.get("/pyfromzero/search-index.json");
  const entries = (await response.json()) as IndexEntry[];
  return entries.map((entry) => `/pyfromzero${entry.url}/`);
}


async function auditPages(page: Page) {
  return page.evaluate(() => {
    const pages = [...document.querySelectorAll<HTMLElement>(".book .book-page")];
    const overflowing = pages.flatMap((bookPage, index) => {
      const wasHidden = bookPage.hidden;
      bookPage.hidden = false;
      const content = bookPage.querySelector<HTMLElement>(".book-page-content");
      const isOverflowing = content !== null && content.scrollHeight > content.clientHeight + 1;
      bookPage.hidden = wasHidden;
      return isOverflowing ? [index + 1] : [];
    });
    const headingEnded = pages.flatMap((bookPage, index) => {
      const lastBlock = bookPage.querySelector(".book-page-content")?.lastElementChild?.firstElementChild;
      const isLastPage = index === pages.length - 1;
      return !isLastPage && lastBlock && /^H[1-6]$/.test(lastBlock.tagName) ? [index + 1] : [];
    });
    const sourceIds = new Set([...document.querySelectorAll<HTMLElement>(".flip-source [data-flow-id]")].map((element) => element.dataset.flowId));
    const pageIds = new Set([...document.querySelectorAll<HTMLElement>(".book-page [data-flow-id]")].map((element) => element.dataset.flowId));
    const missing = [...sourceIds].filter((id) => !pageIds.has(id));
    return { pageCount: pages.length, overflowing, missing, headingEnded };
  });
}

for (const viewport of [
  { name: "spread", width: 1400, height: 900 },
  { name: "phone", width: 390, height: 844 },
]) {
  test(`every lesson fits its pages with nothing lost (${viewport.name})`, async ({ page }) => {
    test.setTimeout(120_000);
    await page.setViewportSize({ width: viewport.width, height: viewport.height });
    const urls = await lessonUrls(page);

    for (const url of urls) {
      await openBook(page, url);
      const audit = await auditPages(page);

      expect.soft(audit.pageCount, url).toBeGreaterThan(0);
      expect.soft(audit.overflowing, `${url} overflowing pages`).toEqual([]);
      expect.soft(audit.missing, `${url} blocks missing from pages`).toEqual([]);
      expect.soft(audit.headingEnded, `${url} pages ending in a heading`).toEqual([]);
    }
  });
}

test("a split code block says it continues, and notes stay with their lines", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await openBook(page, "/pyfromzero/part-0/a-tour-of-a-real-codebase/");

  const continued = page.locator(".book-page [data-continued]");
  expect(await continued.count()).toBeGreaterThan(0);
  const strayNotes = await page.evaluate(() =>
    [...document.querySelectorAll<HTMLElement>(".book-page [data-note-range]")].filter((note) => {
      const from = note.dataset.noteRange?.split("-")[0];
      return note.closest(".code-with-notes")?.querySelector(`[data-line="${from}"]`) === null;
    }).length,
  );
  expect(strayNotes).toBe(0);
});

test("#page-2 opens page 2 and #page-99 opens the last page", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await openBook(page, "/pyfromzero/part-1/reading-a-traceback/#page-2");
  await expect(page.locator(".book-status")).toContainText("Page 2 of");

  await openBook(page, "/pyfromzero/part-1/reading-a-traceback/#page-99");
  const status = await page.locator(".book-status").textContent();
  const [, current, total] = status?.match(/Page (\d+) of (\d+)/) ?? [];
  expect(current).toBe(total);
});

test("a term link opens the page that defines the term", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await openBook(page, "/pyfromzero/part-1/how-python-runs-a-file/#term-argument");

  await expect(page.locator(".book .book-page:not([hidden]) #term-argument")).toBeVisible();
});

test("with JavaScript off, the whole lesson is readable as one page", async ({ browser }) => {
  const context = await browser.newContext({ javaScriptEnabled: false });
  const page = await context.newPage();

  await page.goto("/pyfromzero/part-1/quotes-in-strings/");

  await expect(page.getByText("A string literal written between single quotation marks")).toBeVisible();
  await context.close();
});

test("'Read as one page' switches to the article and is remembered", async ({ page }) => {
  await openBook(page, "/pyfromzero/part-1/quotes-in-strings/");

  await page.getByRole("button", { name: "Read as one page" }).click();
  await page.reload();

  await expect(page.locator(".flipbook[data-view='article']")).toHaveCount(1);
  await expect(page.locator(".flip-source")).toBeVisible();
  await expect(page.getByRole("button", { name: "Read as a book" })).toBeVisible();
});

test("the book shows a spread on a wide screen and one page on a phone", async ({ page }) => {
  await page.setViewportSize({ width: 1400, height: 900 });
  await openBook(page, "/pyfromzero/part-1/quotes-in-strings/");
  await expect(page.locator(".book .book-page:not([hidden])")).toHaveCount(2);

  await page.setViewportSize({ width: 390, height: 844 });
  await expect(page.locator(".book .book-page:not([hidden])")).toHaveCount(1);
});

test("on a phone the book never makes the page scroll sideways", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await openBook(page, "/pyfromzero/part-1/how-python-runs-a-file/");

  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);
});

test("nothing scrolls sideways inside a page", async ({ page }) => {
  await page.setViewportSize({ width: 1400, height: 900 });
  await openBook(page, "/pyfromzero/part-0/a-tour-of-a-real-codebase/");

  const scrollers = await page.evaluate(() =>
    [...document.querySelectorAll<HTMLElement>(".book .book-page-content *")].filter((element) => element.scrollWidth > element.clientWidth + 1 && getComputedStyle(element).overflowX !== "visible").length,
  );

  expect(scrollers).toBe(0);
});

test("the book still opens when the book fonts fail to download", async ({ page }) => {
  await page.route("**/*.woff2", (route) => route.abort());
  await page.setViewportSize({ width: 1400, height: 900 });

  await openBook(page, "/pyfromzero/part-1/quotes-in-strings/");

  await expect(page.locator(".book .book-page:not([hidden])")).toHaveCount(2);
});
