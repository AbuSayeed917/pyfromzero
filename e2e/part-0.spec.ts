import { test, expect } from "@playwright/test";

test("the language ladder shows the same program at four levels", async ({ page }) => {
  await page.goto("/pyfromzero/part-0/low-vs-high-level");

  const ladder = page.getByRole("figure", { name: /same calculation at four levels/i });

  await expect(ladder.getByRole("listitem")).toHaveCount(4);
  await expect(ladder).toContainText("Machine code");
  await expect(ladder).toContainText("print(2 + 3)");
});

test("every Part 0 lesson renders as an essay", async ({ page }) => {
  const slugs = ["what-is-a-program", "how-programmers-think", "low-vs-high-level", "why-python", "how-to-read-this-book"];

  for (const slug of slugs) {
    await page.goto(`/pyfromzero/part-0/${slug}`);

    await expect(page.getByRole("heading", { level: 1 })).toContainText("Part 0 ·");
    await expect(page.getByRole("heading", { name: "The code" })).toHaveCount(0);
  }
});
