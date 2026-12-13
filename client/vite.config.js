import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: {
    // During development, send every /api request to the Express backend.
    // This avoids CORS problems and keeps the backend address out of the React code.
    proxy: {
      "/api": "http://localhost:5000",
    },
  },
});
