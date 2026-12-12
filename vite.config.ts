import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

const apiProxy = {
  "/api": "http://127.0.0.1:8080",
};

export default defineConfig({
  plugins: [react()],
  server: {
    proxy: apiProxy,
  },
  preview: {
    host: true,
    port: 5173,
    allowedHosts: true,
    proxy: apiProxy,
  },
});
