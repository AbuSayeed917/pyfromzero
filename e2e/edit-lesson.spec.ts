import { test, expect, type Page } from "@playwright/test";

const LESSON_URL = "/pyfromzero/part-1/printing-a-string-literal";
const ORIGINAL_SNIPPET = "What is inside the quotation marks is printed exactly.";

async function openLesson(page: Page) {
  await page.goto(LESSON_URL);
  await page.waitForLoadState("networkidle");
}

async function editNotice(page: Page, text: string) {
  await page.getByRole("button", { name: "Edit this lesson" }).click();
  const notice = page.locator('[data-edit-block="notice"]');
  await notice.click();
  await page.keyboard.press("ControlOrMeta+A");
  await page.keyboard.type(text);
  await page.getByRole("button", { name: "Save changes" }).click();
}

test("an edited lesson keeps your version after a reload", async ({ page }) => {
  await openLesson(page);

  await editNotice(page, "My own summary of this lesson.");
  await page.reload();

  await expect(page.locator('[data-edit-block="notice"]')).toContainText("My own summary of this lesson.");
  await expect(page.getByText("You're reading your edited version.")).toBeVisible();
});

test("show original and reset restore the book's text", async ({ page }) => {
  await openLesson(page);
  await editNotice(page, "My own summary of this lesson.");

  await page.getByRole("button", { name: "Show original" }).click();
  await expect(page.locator('[data-edit-block="notice"]')).toContainText(ORIGINAL_SNIPPET);
  await page.getByRole("button", { name: "Show my version" }).click();
  await expect(page.locator('[data-edit-block="notice"]')).toContainText("My own summary");
  await page.getByRole("button", { name: "Reset this lesson" }).click();
  await page.getByRole("button", { name: "Confirm reset" }).click();
  await page.reload();

  await expect(page.locator('[data-edit-block="notice"]')).toContainText(ORIGINAL_SNIPPET);
  await expect(page.getByText("You're reading your edited version.")).toHaveCount(0);
});

test("code blocks are never editable", async ({ page }) => {
  await openLesson(page);

  await page.getByRole("button", { name: "Edit this lesson" }).click();

  expect(await page.locator("pre.shiki").first().evaluate((element) => (element as HTMLElement).isContentEditable)).toBe(false);
  expect(await page.getByTestId("output-block").evaluate((element) => (element as HTMLElement).isContentEditable)).toBe(false);
  expect(await page.locator('[data-edit-block="notice"]').evaluate((element) => (element as HTMLElement).isContentEditable)).toBe(true);
});

test("arrow keys inside an edited block move the cursor, not the page", async ({ page }) => {
  await openLesson(page);
  await page.getByRole("button", { name: "Edit this lesson" }).click();

  await page.locator('[data-edit-block="notice"]').click();
  await page.keyboard.press("ArrowRight");
  await page.waitForTimeout(500);

  await expect(page).toHaveURL(/printing-a-string-literal\/?$/);
});

test("stored edits with dangerous HTML are cleaned before display", async ({ page }) => {
  page.on("dialog", () => {
    throw new Error("A script ran from stored content");
  });
  await page.goto(LESSON_URL);
  await page.evaluate(() =>
    localStorage.setItem(
      "pyfromzero.library.v1",
      JSON.stringify({
        bookmarks: [],
        notes: [],
        edits: { "part-1/printing-a-string-literal": { notice: '<p>Tampered<img src=x onerror="alert(1)"></p>' } },
      }),
    ),
  );

  await page.reload();
  await page.waitForLoadState("networkidle");

  await expect(page.locator('[data-edit-block="notice"]')).toContainText("Tampered");
  await expect(page.locator('[data-edit-block="notice"] img')).toHaveCount(0);
});
