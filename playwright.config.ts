import { defineConfig, devices } from "@playwright/test";
import * as dotenv from "dotenv";

dotenv.config();

const baseURL = process.env.BASE_URL ?? "http://localhost:3000";

export default defineConfig({
  testDir: "./tests",
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  workers: process.env.CI ? 2 : undefined,
  timeout: 30_000,

  use: {
    baseURL,
    trace: "retain-on-failure",
    screenshot: "only-on-failure",
    video: "on",
  },

  reporter: [
    ["list"],
    ["html", { open: "never" }],
    [
      "./reporter/AzureDevOpsReporter.ts",
      {
        orgUrl: process.env.ADO_ORG_URL,
        project: process.env.ADO_PROJECT,
        planId: Number(process.env.ADO_PLAN_ID),
        suiteId: Number(process.env.ADO_SUITE_ID),
        token: process.env.ADO_TOKEN,
        reportIssues: process.env.ADO_REPORT_ISSUES === "true",
      },
    ],
  ],

  projects: [
    {
      name: "chromium",
      use: { ...devices["Desktop Chrome"] },
    },
    {
      name: "firefox",
      use: { ...devices["Desktop Firefox"] },
    },
    {
      name: "webkit",
      use: { ...devices["Desktop Safari"] },
    },
  ],

  webServer: {
    command: "npm run start",
    url: baseURL,
    reuseExistingServer: !process.env.CI,
    stdout: "pipe",
    stderr: "pipe",
  },
});
