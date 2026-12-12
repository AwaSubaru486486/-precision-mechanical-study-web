import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig(({ mode }) => ({
  base: process.env.VITE_BASE_PATH || "/",
  plugins: [react()],
  publicDir: mode === "sample" ? "generated/sample" : "generated/course",
  build: {
    outDir: mode === "sample" ? "dist-sample" : "dist",
    // Keep the formula renderer cacheable across changes to the illustrations and UI.
    rollupOptions: { output: { manualChunks: { katex: ["katex"] } } },
  },
}));
