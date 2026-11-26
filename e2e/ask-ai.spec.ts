import { test, expect } from "@playwright/test";

const LESSON_URL = "/pyfromzero/part-1/printing-a-string-literal";

test("selecting text shows a toolbar whose Ask Claude link carries the passage", async ({ page }) => {
  await page.goto(LESSON_URL);
  await page.waitForLoadState("networkidle");

  await page.locator(".prose li").first().selectText();
  const toolbar = page.getByRole("toolbar", { name: "Selected text" });
  await expect(toolbar).toBeVisible();
  const askClaude = toolbar.getByRole("link", { name: "Ask Claude" });

  const href = await askClaude.getAttribute("href");
  expect(href).toMatch(/^https:\/\/claude\.ai\/new\?q=/);
  expect(decodeURIComponent(href!.split("?q=")[1])).toContain("> What is inside the quotation marks is printed exactly.");
  await expect(askClaude).toHaveAttribute("target", "_blank");
  await expect(askClaude).toHaveAttribute("rel", "noopener noreferrer");
});

test("the ChatGPT link uses the ChatGPT address", async ({ page }) => {
  await page.goto(LESSON_URL);
  await page.waitForLoadState("networkidle");

  await page.locator(".prose li").first().selectText();

  await expect(page.getByRole("link", { name: "Ask ChatGPT" })).toHaveAttribute("href", /^https:\/\/chatgpt\.com\/\?q=/);
});

test("Escape hides the toolbar", async ({ page }) => {
  await page.goto(LESSON_URL);
  await page.waitForLoadState("networkidle");
  await page.locator(".prose li").first().selectText();
  const toolbar = page.getByRole("toolbar", { name: "Selected text" });
  await expect(toolbar).toBeVisible();

  await page.keyboard.press("Escape");

  await expect(toolbar).toBeHidden();
});

test("selecting text outside the lesson shows no toolbar", async ({ page }) => {
  await page.goto(LESSON_URL);
  await page.waitForLoadState("networkidle");

  await page.locator(".site-title").selectText();

  await expect(page.getByRole("toolbar", { name: "Selected text" })).toBeHidden();
});

test("every lesson offers to ask about the whole lesson", async ({ page }) => {
  await page.goto(LESSON_URL);

  const link = page.getByRole("region", { name: "Ask AI about this lesson" }).getByRole("link", { name: "Claude" });

  const href = await link.getAttribute("href");
  expect(decodeURIComponent(href!.split("?q=")[1])).toContain("About this lesson:");
});
