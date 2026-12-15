import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

// /api -> backend FastAPI (evita CORS e funciona do celular pela rede local)
export default defineConfig({
  plugins: [react()],
  server: {
    host: true,
    port: 5173,
    proxy: {
      "/api": {
        target: "http://localhost:8000",
        changeOrigin: true,
        rewrite: (p) => p.replace(/^\/api/, ""),
      },
    },
  },
});
