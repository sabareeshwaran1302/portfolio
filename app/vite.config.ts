import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

// GitHub Pages serves this repository at https://sabareeshwaran1302.github.io/portfolio/
// Source lives in app/. The production build is written to the repository root,
// which is the folder GitHub Pages publishes from.
export default defineConfig({
  base: "/portfolio/",
  plugins: [react()],
  build: {
    outDir: "../",
    emptyOutDir: false,
    target: "es2020",
    assetsDir: "assets",
    cssCodeSplit: true,
  },
});
