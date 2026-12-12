import { defineConfig } from "@playwright/test";

const base = process.env.VITE_BASE_PATH || "/-precision-mechanical-study-web/";
const builds = [
  { dataset: "sample", mode: "--mode sample", script: "build:content:sample", port: 4176, spec: "study.spec.ts" },
  { dataset: "course", mode: "", script: "build:content", port: 4177, spec: ["textbook.spec.ts", "book.spec.ts", "quality.spec.ts", "issues.spec.ts", "interactions.spec.ts"] },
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
    // CI previews the exact textbook files that will be uploaded to Pages.
    const prebuilt = dataset === "course" && process.env.USE_BUILT_COURSE === "1";
    const outDir = prebuilt ? "dist" : ".browser-build/" + dataset;
    const build = prebuilt ? "" : `npm run ${script} && vite build ${mode} --outDir ${outDir} && `;
    return {
      command: build + `npm run preview -- ${mode} --outDir ${outDir} --host 127.0.0.1 --port ${port} --strictPort`,
      env: { VITE_BASE_PATH: base }, port, timeout: 90000,
    };
  }),
});
