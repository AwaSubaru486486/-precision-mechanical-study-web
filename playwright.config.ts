import { defineConfig } from "@playwright/test";

const base = "/-precision-mechanical-study-web/";
export default defineConfig({
  testDir: "./tests/browser",
  outputDir: "test-results",
  use: {
    baseURL: "http://127.0.0.1:4176" + base,
    launchOptions: { executablePath: process.env.CHROMIUM_PATH },
  },
  projects: [
    { name: "desktop", use: { viewport: { width: 1440, height: 900 } } },
    { name: "mobile", use: { viewport: { width: 390, height: 844 } } },
  ],
  webServer: {
    command:
      "npm run build:sample -- --outDir .browser-build && npm run preview -- --mode sample --outDir .browser-build --host 127.0.0.1 --port 4176 --strictPort",
    env: { VITE_BASE_PATH: base },
    port: 4176,
    timeout: 90000,
  },
});
