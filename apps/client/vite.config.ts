import { defineConfig } from "vite";

export default defineConfig({
  build: { target: "es2022", rollupOptions:{input:["index.html","dien-vo.html","canh-gioi.html"]} },
  server: { port: 5173, proxy: { "/api": "http://127.0.0.1:3000", "/health": "http://127.0.0.1:3000" } },
});
