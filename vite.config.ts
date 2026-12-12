import { defineConfig } from "vite";
import { verifySite } from "./scripts/verify-site.ts";
import react from "@vitejs/plugin-react";

export default defineConfig(({ mode }) => ({
  base: process.env.VITE_BASE_PATH || "/",
  plugins: [react(), {
    name: "verify-course-output",
    apply: "build",
    async writeBundle(output, bundle) {
      if (!output.dir) throw new Error("缺少构建输出目录");
      await verifySite(output.dir, mode === "sample" ? "generated/sample" : "generated/course", Object.keys(bundle));
    },
  }],
  publicDir: mode === "sample" ? "generated/sample" : "generated/course",
  build: {
    outDir: mode === "sample" ? "dist-sample" : "dist",
    // Keep the formula renderer cacheable across changes to the illustrations and UI.
    rollupOptions: { output: { manualChunks: { katex: ["katex"] } } },
  },
}));
