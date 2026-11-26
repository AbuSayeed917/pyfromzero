import { test, expect, type Page } from "@playwright/test";

const LESSON_URL = "/pyfromzero/part-1/printing-a-string-literal";

async function openLesson(page: Page) {
  await page.goto(LESSON_URL);
  await page.waitForLoadState("networkidle");
}

test("a bookmark survives a reload and appears in the library", async ({ page }) => {
  await openLesson(page);

  await page.getByRole("button", { name: "Bookmark this lesson" }).click();
  await page.reload();
  await expect(page.getByRole("button", { name: "Bookmark this lesson" })).toHaveAttribute("aria-pressed", "true");
  await page.goto("/pyfromzero/library");

  await expect(page.getByRole("region", { name: "Bookmarks" }).getByRole("link", { name: "Printing a string literal" })).toBeVisible();
});

test("a note can be added from a selection, edited and deleted", async ({ page }) => {
  await openLesson(page);

  await page.locator(".prose li").first().selectText();
  await page.getByRole("toolbar", { name: "Selected text" }).getByRole("button", { name: "Add note" }).click();
  const composer = page.getByRole("dialog", { name: "Add a note" });
  await composer.getByRole("textbox", { name: "Your note" }).fill("Delimiters mark the edges.");
  await composer.getByRole("button", { name: "Save note" }).click();

  const notes = page.getByRole("region", { name: "My notes" });
  await expect(notes).toContainText("Delimiters mark the edges.");
  await expect(notes).toContainText("What is inside the quotation marks is printed exactly.");

  await notes.getByRole("button", { name: "Edit note" }).click();
  await notes.getByRole("textbox", { name: "Edit note text" }).fill("Changed text.");
  await notes.getByRole("button", { name: "Save" }).click();
  await expect(notes).toContainText("Changed text.");

  await notes.getByRole("button", { name: "Delete note" }).click();
  await expect(notes).not.toContainText("Changed text.");
});

test("export downloads the library as JSON", async ({ page }) => {
  await openLesson(page);
  await page.getByRole("button", { name: "Bookmark this lesson" }).click();
  await page.goto("/pyfromzero/library");

  const downloadPromise = page.waitForEvent("download");
  await page.getByRole("button", { name: "Export" }).click();
  const download = await downloadPromise;

  expect(download.suggestedFilename()).toBe("pyfromzero-library.json");
});

test("importing a file strips dangerous HTML and reports what was added", async ({ page }) => {
  page.on("dialog", () => {
    throw new Error("A script ran from imported content");
  });
  await page.goto("/pyfromzero/library");
  await page.waitForLoadState("networkidle");
  const crafted = {
    bookmarks: ["part-1/quotes-in-strings"],
    notes: [],
    edits: { "part-1/quotes-in-strings": { notice: '<p>Mine<img src=x onerror="alert(1)"><script>alert(2)</script></p>' } },
  };

  await page.getByLabel("Import a library file").setInputFiles({
    name: "library.json",
    mimeType: "application/json",
    buffer: Buffer.from(JSON.stringify(crafted)),
  });

  await expect(page.getByRole("status")).toContainText("1 bookmark");
  const stored = await page.evaluate(() => localStorage.getItem("pyfromzero.library.v1") ?? "");
  expect(stored).not.toContain("onerror");
  expect(stored).not.toContain("<script");
  expect(stored).toContain("Mine");
});

test("importing a file that is not a library shows an error", async ({ page }) => {
  await page.goto("/pyfromzero/library");
  await page.waitForLoadState("networkidle");

  await page.getByLabel("Import a library file").setInputFiles({ name: "x.json", mimeType: "application/json", buffer: Buffer.from("[]") });

  await expect(page.getByRole("alert").filter({ hasText: "Not a pyfromzero library file" })).toBeVisible();
});

test("clear everything asks first", async ({ page }) => {
  await openLesson(page);
  await page.getByRole("button", { name: "Bookmark this lesson" }).click();
  await page.goto("/pyfromzero/library");
  await page.waitForLoadState("networkidle");

  await page.getByRole("button", { name: "Clear everything" }).click();
  const confirm = page.getByRole("dialog", { name: "Delete everything?" });
  await confirm.getByRole("button", { name: "Cancel" }).click();
  await expect(page.getByRole("region", { name: "Bookmarks" }).getByRole("link")).toHaveCount(1);
  await page.getByRole("button", { name: "Clear everything" }).click();
  await confirm.getByRole("button", { name: "Delete everything" }).click();

  await expect(page.getByRole("region", { name: "Bookmarks" }).getByRole("link")).toHaveCount(0);
});

test("bookmarked lessons are starred in the contents", async ({ page }) => {
  await openLesson(page);
  await page.getByRole("button", { name: "Bookmark this lesson" }).click();

  await page.goto("/pyfromzero/contents");

  await expect(page.getByRole("main").locator('[data-lesson-id="part-1/printing-a-string-literal"]')).toContainText("bookmarked");
});
