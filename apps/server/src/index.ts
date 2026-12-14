/** Máy chủ HTTP tối thiểu. Thêm route theo từng giai đoạn. */
import { createServer } from "node:http";
import { TICK_MS } from "@gameque/shared";
import { config } from "./config.js";

const port = Number(process.env.PORT ?? 3000);

createServer((req, res) => {
  res.setHeader("content-type", "application/json; charset=utf-8");
  res.setHeader("access-control-allow-origin", "*");
  if (req.url === "/health") {
    res.end(JSON.stringify({ ok: true, genes: config.genes.size, tickMs: TICK_MS }));
    return;
  }
  res.statusCode = 404;
  res.end(JSON.stringify({ error: "not found" }));
}).listen(port, () => console.log(`GameQue server http://localhost:${port}`));
