import { parentPort } from "node:worker_threads";
import { execute, type Task } from "./execute.js";

parentPort!.on("message", async ({ id, task }: { id: number; task: Task }) => {
  try { parentPort!.postMessage({ id, result: await execute(task) }); }
  catch (e) { const error = e as Error & { status?: number }; parentPort!.postMessage({ id, error: { message: error.message ?? String(e), status: error.status ?? 500 } }); }
});
