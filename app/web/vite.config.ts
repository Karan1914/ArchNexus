import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    proxy: {
      "/api/core": { target: "http://localhost:3001", rewrite: (path) => path.replace(/^\/api\/core/, "") },
      "/api/content": { target: "http://localhost:3002", rewrite: (path) => path.replace(/^\/api\/content/, "") },
      "/api/ai": { target: "http://localhost:3003", rewrite: (path) => path.replace(/^\/api\/ai/, "") },
    },
  },
});
