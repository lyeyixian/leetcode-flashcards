import { defineConfig, devices } from "@playwright/test";

const WEB_PORT = 3100;
const API_PORT = 8788;
export const OWNER = "owner@example.com";

export default defineConfig({
  testDir: "./e2e",
  fullyParallel: true,
  forbidOnly: Boolean(process.env.CI),
  retries: process.env.CI ? 1 : 0,
  workers: process.env.CI ? 2 : 4,
  reporter: process.env.CI ? [["github"], ["list"]] : "list",
  use: {
    baseURL: `http://127.0.0.1:${WEB_PORT}`,
    timezoneId: "Asia/Singapore",
    locale: "en-GB",
    trace: "off",
  },
  projects: [
    {
      name: "iphone",
      use: { ...devices["iPhone 15"], browserName: "chromium", deviceScaleFactor: 1 },
    },
    { name: "desktop", use: { ...devices["Desktop Chrome"], viewport: { width: 1280, height: 800 } } },
  ],
  webServer: [
    {
      command: `TEST_MODE=1 OWNER_LOGIN=${OWNER} API_PORT=${API_PORT} pnpm --filter @lf/api exec tsx src/server.ts`,
      url: `http://127.0.0.1:${API_PORT}/api/state`,
      // Any status shows that the API is up. /api/state returns 403 with no login.
      ignoreHTTPSErrors: true,
      reuseExistingServer: !process.env.CI,
      timeout: 60_000,
      stdout: "ignore",
    },
    {
      command: "pnpm build:e2e && pnpm start:e2e",
      url: `http://127.0.0.1:${WEB_PORT}/manifest.webmanifest`,
      reuseExistingServer: !process.env.CI,
      timeout: 240_000,
      stdout: "ignore",
    },
  ],
});
