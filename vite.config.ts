import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig(({ mode }) => ({
  base: process.env.VITE_BASE_PATH || "/",
  plugins: [react()],
  publicDir: mode === "sample" ? "generated/sample" : "generated/course",
  build: { outDir: mode === "sample" ? "dist-sample" : "dist" },
}));
