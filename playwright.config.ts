import { defineConfig, devices } from "@playwright/test";

const PORT = Number(process.env.E2E_PORT || 3200);

export default defineConfig({
  testDir: "tests/e2e",
  timeout: 90_000,
  fullyParallel: false,
  workers: 1,
  reporter: [["list"]],
  use: {
    baseURL: `http://localhost:${PORT}`,
    viewport: { width: 1440, height: 900 },
    trace: "off",
    ...devices["Desktop Chrome"],
  },
  webServer: {
    command: `npx next start -p ${PORT}`,
    port: PORT,
    reuseExistingServer: true,
    timeout: 120_000,
    env: {
      DATABASE_URL: process.env.E2E_DATABASE_URL || "postgres://trench:trench@localhost:5432/trench_e2e",
      TRENCH_TEST_CLOCK: "1",
      TRENCH_DISABLE_RATELIMIT: "1",
      ADMIN_TOKEN: "e2e-admin",
      CRON_SECRET: "e2e-cron",
    },
  },
});
