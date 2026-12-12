import { defineConfig } from "@playwright/test";

const base = "/-precision-mechanical-study-web/";
const builds = [
  { dataset: "sample", mode: "--mode sample", script: "build:sample", port: 4176, spec: "study.spec.ts" },
  { dataset: "course", mode: "", script: "build", port: 4177, spec: ["textbook.spec.ts", "quality.spec.ts"] },
];
const devices = [
  { name: "desktop", viewport: { width: 1440, height: 900 }, hasTouch: false },
  { name: "mobile", viewport: { width: 390, height: 844 }, hasTouch: true },
];

export default defineConfig({
  testDir: "./tests/browser",
  outputDir: "test-results",
  use: { launchOptions: { executablePath: process.env.CHROMIUM_PATH } },
  projects: builds.flatMap(({ dataset, port, spec }) =>
    devices.map(({ name, ...device }) => ({
      name: dataset + "-" + name,
      testMatch: spec,
      use: { ...device, baseURL: "http://127.0.0.1:" + port + base },
    })),
  ),
  webServer: builds.map(({ dataset, mode, script, port }) => {
    const outDir = ".browser-build/" + dataset;
    return {
      command: `npm run ${script} -- --outDir ${outDir} && npm run preview -- ${mode} --outDir ${outDir} --host 127.0.0.1 --port ${port} --strictPort`,
      env: { VITE_BASE_PATH: base }, port, timeout: 90000,
    };
  }),
});
