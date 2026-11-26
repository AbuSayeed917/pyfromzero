import { test, expect } from "@playwright/test";

test("home renders under basePath", async ({ page }) => {
  await page.goto("/pyfromzero/");

  await expect(page.getByRole("heading", { level: 1 })).toContainText("pyfromzero");
});
