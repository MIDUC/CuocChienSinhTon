import { createHash } from "node:crypto";
import { writeFileSync } from "node:fs";
import { performance } from "node:perf_hooks";
import { simulateBattle } from "../packages/shared/src/index.js";
import { config } from "../apps/server/src/config.js";
import { battleFixture } from "./battle-fixture.js";

const args = process.argv.slice(2);
const sizes = args.filter((s) => /^\d+$/.test(s)).map(Number);
const output = args.find((s) => s.startsWith("--output="))?.slice(9);
const results = [];
for (const count of sizes.length ? sizes : [1000, 10000]) {
  const fighters = battleFixture(config, count);
  const start = performance.now();
  const result = simulateBattle(42, fighters);
  const ms = performance.now() - start;
  const row = { count, ms: +ms.toFixed(2), events: result.events.length, winner: result.winner,
    fingerprint: createHash("sha256").update(JSON.stringify(result)).digest("hex") };
  results.push(row);
  console.log(JSON.stringify(row));
}
if (output) writeFileSync(output, JSON.stringify({ node: process.version, results }, null, 2) + "\n");
