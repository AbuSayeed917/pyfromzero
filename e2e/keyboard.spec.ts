import { test, expect } from "@playwright/test";

test("arrow keys turn to the next and previous lesson", async ({ page }) => {
  await page.goto("/pyfromzero/part-1/printing-a-string-literal");
  await page.waitForLoadState("networkidle");

  await page.keyboard.press("ArrowRight");
  await expect(page).toHaveURL(/\/part-1\/quotes-in-strings\/?$/);
  await page.waitForLoadState("networkidle");
  await page.keyboard.press("ArrowLeft");

  await expect(page).toHaveURL(/\/part-1\/printing-a-string-literal\/?$/);
});

test("arrow keys do nothing while typing in a text box", async ({ page }) => {
  await page.goto("/pyfromzero/part-1/printing-a-string-literal");
  await page.waitForLoadState("networkidle");
  await page.evaluate(() => {
    const box = document.createElement("textarea");
    box.id = "typing-box";
    document.querySelector("article")?.append(box);
  });

  await page.locator("#typing-box").focus();
  await page.keyboard.press("ArrowRight");
  await page.waitForTimeout(500);

  await expect(page).toHaveURL(/\/part-1\/printing-a-string-literal\/?$/);
});

test("arrow keys with a modifier are left to the browser", async ({ page }) => {
  await page.goto("/pyfromzero/part-1/printing-a-string-literal");
  await page.waitForLoadState("networkidle");

  await page.keyboard.press("Shift+ArrowRight");
  await page.waitForTimeout(500);

  await expect(page).toHaveURL(/\/part-1\/printing-a-string-literal\/?$/);
});

test("the pager shows the keyboard tip", async ({ page }) => {
  await page.goto("/pyfromzero/part-1/printing-a-string-literal");

  await expect(page.getByText("Tip: use ← → to turn pages")).toBeVisible();
});
