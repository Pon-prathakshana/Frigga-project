import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: {
    // During development, send every /api request to the Express backend.
    // This avoids CORS problems and keeps the backend address out of the React code.
    // 127.0.0.1 (not "localhost"): the API listens on the IPv4 loopback address only,
    // and "localhost" can resolve to the IPv6 address ::1 on newer Node.js versions.
    proxy: {
      "/api": "http://127.0.0.1:5000",
    },
  },
});
