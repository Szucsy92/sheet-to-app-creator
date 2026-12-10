// ============================================================================
// vite.native.config.ts – Natív (Android/iOS) build beállításai
// ----------------------------------------------------------------------------
// Önálló, Lovable-csomagok nélküli build: teljesen offline, statikus egyoldalas
// app a dist/client mappába; ezt csomagolja a Capacitor APK-vá / IPA-vá.
// A VITE_NATIVE=1 jelzi az appnak, hogy natív héjban fut (pl. nincs telepítési link).
// ============================================================================
import { defineConfig } from "vite";
import { tanstackStart } from "@tanstack/react-start/plugin/vite";
import viteReact from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import tsConfigPaths from "vite-tsconfig-paths";

process.env.VITE_NATIVE = "1";

export default defineConfig({
  base: "./",

  plugins: [
    tsConfigPaths(),
    tailwindcss(),
    tanstackStart({
      spa: { enabled: true, prerender: { outputPath: "/index.html", crawlLinks: false } },
    }),
    viteReact(),
  ],
});
