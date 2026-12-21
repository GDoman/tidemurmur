import { defineConfig } from "@playwright/test";
export default defineConfig({
  testDir: "./e2e",
  timeout: 45000,
  workers: 1,
  reporter: "line",
  use: {
    actionTimeout: 5000,
    baseURL: "http://127.0.0.1:4279",
    browserName: "chromium",
    launchOptions: { executablePath: process.env.CHROMIUM_PATH },
    hasTouch: true,
    isMobile: true,
    viewport: { width: 390, height: 844 },
    deviceScaleFactor: 1,
  },
  webServer: { command: "node e2e/serve.mjs", url: "http://127.0.0.1:4279" },
});
