import { defineConfig, devices } from "@playwright/test";

// Full-stack end-to-end suite: backend v2 + frontend + log-services, two installations, disposable schemas.
export default defineConfig({
  testDir: "./tests",
  outputDir: "./.cache/results",
  globalSetup: "./global-setup.ts",
  globalTeardown: "./global-teardown.ts",
  fullyParallel: false,
  workers: 1,
  timeout: 120_000,
  expect: { timeout: 20_000 },
  reporter: [["list"], ["html", { outputFolder: "./.cache/report", open: "never" }]],
  use: { ...devices["Desktop Chrome"], trace: "retain-on-failure", screenshot: "only-on-failure", actionTimeout: 15_000 },
});
