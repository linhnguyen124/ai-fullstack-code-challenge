import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

const proxyTarget = process.env.VITE_PROXY_TARGET ?? "http://localhost:3000";

export default defineConfig({
  plugins: [react()],
  test: {
    environment: "jsdom",
    setupFiles: "./tests/setup.ts"
  },
  server: {
    host: "0.0.0.0",
    port: 5173,
    watch: {
      usePolling: true
    },
    proxy: {
      "/api": proxyTarget,
      "/health": proxyTarget
    }
  }
});
