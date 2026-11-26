import { test, expect } from "@playwright/test";

test("changes made in two open tabs are both kept", async ({ context }) => {
  const firstTab = await context.newPage();
  const secondTab = await context.newPage();
  await firstTab.goto("/pyfromzero/part-1/printing-a-string-literal");
  await secondTab.goto("/pyfromzero/part-1/quotes-in-strings");
  await firstTab.waitForLoadState("networkidle");
  await secondTab.waitForLoadState("networkidle");

  await firstTab.getByRole("button", { name: "Bookmark this lesson" }).click();
  await expect(firstTab.getByRole("button", { name: "Bookmark this lesson" })).toHaveAttribute("aria-pressed", "true");
  await secondTab.getByRole("button", { name: "Bookmark this lesson" }).click();
  await expect(secondTab.getByRole("button", { name: "Bookmark this lesson" })).toHaveAttribute("aria-pressed", "true");

  const stored = await secondTab.evaluate(() => JSON.parse(localStorage.getItem("pyfromzero.library.v1") ?? "{}"));
  expect(stored.bookmarks).toEqual(["part-1/printing-a-string-literal", "part-1/quotes-in-strings"]);
});

test("a change in one tab shows up in the other", async ({ context }) => {
  const firstTab = await context.newPage();
  const secondTab = await context.newPage();
  await firstTab.goto("/pyfromzero/part-1/printing-a-string-literal");
  await secondTab.goto("/pyfromzero/part-1/printing-a-string-literal");
  await firstTab.waitForLoadState("networkidle");
  await secondTab.waitForLoadState("networkidle");

  await firstTab.getByRole("button", { name: "Bookmark this lesson" }).click();

  await expect(secondTab.getByRole("button", { name: "Bookmark this lesson" })).toHaveAttribute("aria-pressed", "true");
});
