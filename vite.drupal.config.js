// Drupal build (plan D-15): one IIFE + one CSS file, GSAP not bundled.
// Output: dist/drupal/globe-journey.js, globe-journey.css and assets/ (fonts,
// fallback stills), referenced relatively so the module can live anywhere.
// Not Vite "library mode": that always inlines assets (fonts became a 926 KB CSS).
import { defineConfig } from "vite";

export default defineConfig({
  base: "./",
  publicDir: false,
  build: {
    outDir: "dist/drupal",
    emptyOutDir: true,
    target: "es2020",
    assetsInlineLimit: 0,
    cssCodeSplit: false,
    modulePreload: false,
    rollupOptions: {
      input: "src/drupal.js",
      output: {
        format: "iife",
        entryFileNames: "globe-journey.js",
        assetFileNames: (info) => ((info.names?.[0] ?? info.name ?? "").endsWith(".css") ? "globe-journey.css" : "assets/[name][extname]"),
      },
    },
  },
});
