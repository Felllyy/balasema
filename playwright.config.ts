import { defineConfig } from "@playwright/test";
import { existsSync } from "node:fs";
import { randomUUID } from "node:crypto";

if (!process.env.CIVITOWN_TEST_URL) {
  process.env.CIVITOWN_QA_STAFF_PASSWORD ??= randomUUID();
}

const url = process.env.CIVITOWN_TEST_URL || "http://127.0.0.1:3187";
const systemChrome = process.platform === "darwin" && existsSync("/Applications/Google Chrome.app");

export default defineConfig({
  testDir: "./tests",
  timeout: 45_000,
  workers: 1,
  use: {
    baseURL: url,
    channel: process.env.CIVITOWN_BROWSER_CHANNEL || (systemChrome ? "chrome" : undefined),
    viewport: { width: 1440, height: 900 },
    reducedMotion: "reduce",
    screenshot: "only-on-failure",
    trace: "retain-on-failure",
    launchOptions: {
      args:
        process.platform === "darwin"
          ? ["--use-gl=angle", "--use-angle=metal", "--enable-webgl", "--ignore-gpu-blocklist"]
          : ["--use-angle=swiftshader", "--enable-unsafe-swiftshader"],
    },
  },
  webServer: process.env.CIVITOWN_TEST_URL ? undefined : {
    command: "node tests/serve.mjs",
    gracefulShutdown: { signal: "SIGTERM", timeout: 5000 },
    url,
    reuseExistingServer: false,
  },
});
