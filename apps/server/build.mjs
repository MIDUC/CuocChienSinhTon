/** Gộp máy chủ thành vài file JavaScript trong dist/, để khởi động nhanh trên máy yếu. dist/ ngang cấp src/ nên các đường dẫn tới sql, config, client giữ nguyên. */
import { build } from "esbuild";

await build({
  entryPoints: { index: "src/index.ts", worker: "src/tasks/worker-run.ts", "quan-tri": "src/quan-tri.ts" },
  outdir: "dist", outExtension: { ".js": ".mjs" }, bundle: true, platform: "node", format: "esm", target: "node22", sourcemap: true,
  external: ["pg", "@electric-sql/pglite"],
});
