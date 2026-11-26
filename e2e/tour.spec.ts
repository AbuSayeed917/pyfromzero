import { test, expect } from "@playwright/test";

test("the codebase tour shows the folder tree and real files", async ({ page }) => {
  await page.goto("/pyfromzero/part-0/a-tour-of-a-real-codebase");

  const tree = page.getByRole("figure", { name: /folder tree/i });
  await expect(tree).toContainText("todo/");
  await expect(tree).toContainText("models.py");
  await expect(page.getByRole("figure", { name: "todo/models.py" })).toContainText("class Task:");
});

test("lessons show Go deeper links to the official docs", async ({ page }) => {
  await page.goto("/pyfromzero/part-1/printing-a-string-literal");

  const goDeeper = page.getByRole("region", { name: "Go deeper" });

  await expect(goDeeper.getByRole("link").first()).toHaveAttribute("href", /^https:\/\//);
});
