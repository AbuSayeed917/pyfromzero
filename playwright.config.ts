import { defineConfig, devices } from "@playwright/test";
import { ARTICLE_VIEW_STATE } from "./e2e/support/articleView";

export default defineConfig({
  testDir: "e2e",
  fullyParallel: true,
  reporter: "list",
  use: { baseURL: "http://localhost:4173", trace: "retain-on-failure" },
  projects: [
    {
      name: "article",
      testIgnore: ["book/**", "book-look.spec.ts"],
      use: { ...devices["Desktop Chrome"], storageState: ARTICLE_VIEW_STATE },
    },
    { name: "book", testMatch: ["book/**/*.spec.ts", "book-look.spec.ts"], use: { ...devices["Desktop Chrome"] } },
  ],
  webServer: {
    command: "npm run build && node scripts/serve-out.mjs",
    url: "http://localhost:4173/pyfromzero/",
    reuseExistingServer: !process.env.CI,
    timeout: 240_000,
  },
});
