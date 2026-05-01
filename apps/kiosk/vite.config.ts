import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import { VitePWA } from "vite-plugin-pwa";

export default defineConfig({
  plugins: [
    react(),
    tailwindcss(),
    VitePWA({
      registerType: "autoUpdate",
      includeAssets: ["favicon.svg"],
      manifest: {
        name: "Cartels — Musée FCMH",
        short_name: "Cartels",
        description: "Consultation kiosque",
        theme_color: "#0f172a",
        background_color: "#0f172a",
        display: "standalone",
        lang: "fr",
      },
      workbox: {
        globPatterns: ["**/*.{js,css,html,ico,svg,woff2}"],
        runtimeCaching: [
          {
            urlPattern: ({ url }) => url.pathname.startsWith("/api/kiosk"),
            handler: "StaleWhileRevalidate",
            options: { cacheName: "kiosk-api" },
          },
          {
            urlPattern: ({ url }) => url.pathname.startsWith("/uploads"),
            handler: "CacheFirst",
            options: { cacheName: "kiosk-media", expiration: { maxEntries: 80, maxAgeSeconds: 60 * 60 * 24 * 30 } },
          },
        ],
      },
    }),
  ],
  server: {
    port: 5381,
    strictPort: false,
    host: true,
    proxy: {
      "/api": { target: "http://127.0.0.1:4080", changeOrigin: true },
      "/uploads": { target: "http://127.0.0.1:4080", changeOrigin: true },
    },
  },
});
