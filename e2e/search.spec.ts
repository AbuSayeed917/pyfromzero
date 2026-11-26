import { test, expect } from "@playwright/test";

test("slash opens search and Enter opens the top result", async ({ page }) => {
  await page.goto("/pyfromzero/contents");
  await page.waitForLoadState("networkidle");

  await page.keyboard.press("/");
  const dialog = page.getByRole("dialog", { name: "Search the book" });
  await expect(dialog).toBeVisible();
  await dialog.getByRole("searchbox").fill("script");
  await expect(dialog.getByRole("link").first()).toHaveText(/How Python runs a file/);
  await page.keyboard.press("Enter");

  await expect(page).toHaveURL(/\/part-1\/how-python-runs-a-file\/?$/);
});

test("a query with no matches says so", async ({ page }) => {
  await page.goto("/pyfromzero/contents");

  await page.getByRole("button", { name: "Search" }).click();
  await page.getByRole("searchbox").fill("zzz");

  await expect(page.getByText('No results for "zzz"')).toBeVisible();
});

test("a failed index download offers a retry", async ({ page }) => {
  await page.route("**/search-index.json", (route) => route.abort());
  await page.goto("/pyfromzero/contents");

  await page.getByRole("button", { name: "Search" }).click();

  await expect(page.getByText("Search couldn't load.")).toBeVisible();
  await expect(page.getByRole("button", { name: "Retry" })).toBeVisible();
});
