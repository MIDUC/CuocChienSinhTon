import { defineConfig } from "vite";

/** Bản chơi thử đứng riêng, đường dẫn tương đối nên đặt ở đâu cũng mở được: `pnpm build:thu` ra `dist-thu/`. */
export default defineConfig({ root: "choi-thu", base: "./", publicDir: false, build: { target: "es2022", outDir: "../dist-thu", emptyOutDir: true, modulePreload: { polyfill: false } } });
