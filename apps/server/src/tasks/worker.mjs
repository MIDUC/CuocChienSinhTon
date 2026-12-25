// Lúc phát triển chạy thẳng TypeScript. Bản đóng gói thay file này bằng dist/worker.mjs dựng từ worker-run.ts.
import { register } from "tsx/esm/api";
register();
await import("./worker-run.ts");
