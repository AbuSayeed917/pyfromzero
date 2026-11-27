import { expect, type Page } from "@playwright/test";

const consoleErrors = new WeakMap<Page, string[]>();

export function watchConsole(page: Page): void {
  if (consoleErrors.has(page)) return;
  const errors: string[] = [];
  consoleErrors.set(page, errors);
  page.on("console", (message) => {
    if (message.type() === "error" || message.type() === "warning") errors.push(`${message.type()}: ${message.text()}`);
  });
  page.on("pageerror", (error) => errors.push(`pageerror: ${error.message}`));
}

// When the book does not open, say why: its state and the browser's errors, instead of a bare timeout.
export async function openBook(page: Page, url: string): Promise<void> {
  watchConsole(page);
  await page.goto(url);
  try {
    await expect(page.locator(".flipbook[data-state='ready']")).toHaveCount(1, { timeout: 15_000 });
  } catch (error) {
    const state = await page.locator(".flipbook").getAttribute("data-state").catch(() => "no flipbook");
    const view = await page.locator(".flipbook").getAttribute("data-view").catch(() => "?");
    throw new Error(`Book did not open at ${url}: state=${state} view=${view}\n${(consoleErrors.get(page) ?? []).join("\n")}\n${String(error)}`);
  }
  await page.waitForLoadState("networkidle");
}
