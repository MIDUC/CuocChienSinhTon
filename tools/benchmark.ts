/** Đo mô phỏng trên đàn lớn, kèm dấu vân tay toàn trạng thái để so trước/sau tối ưu. */
import { createHash } from "node:crypto";
import { writeFileSync } from "node:fs";
import { performance } from "node:perf_hooks";
import { STAT_INDEX as S } from "../packages/shared/src/index.js";
import { config } from "../apps/server/src/config.js";
import { FLAG, makeTerritory, runTick, type TickReport } from "../apps/server/src/sim/index.js";

const counts = process.argv.filter((v) => /^\d+$/.test(v)).map(Number);
const sizes = counts.length ? counts : [1000, 5000];
const output = process.argv.find((v) => v.startsWith("--output="))?.slice(9);
const results: unknown[] = [];
for (const count of sizes) {
  for (const mode of ["an-co", "san-moi", "sinh-san"] as const) {
    const setupStart = performance.now();
    const speciesCount = 10;
    const t = makeTerritory(config, 42, Array.from({ length: Math.ceil(count / 4) }, () => "DONG_CO"),
      Array.from({ length: speciesCount }, (_, i) => ({
        name: `Loài ${i}`, count: Math.floor(count / speciesCount) + (i < count % speciesCount ? 1 : 0),
        diet: mode === "san-moi" && i % 3 === 0 ? "TA006" : "TA001",
      })));
    for (const ind of t.individuals) {
      if (mode !== "sinh-san") ind.flags &= ~FLAG.BREED;
      // Giữ quần thể lớn suốt phép đo; không thay dữ liệu cấu hình hay luật game.
      ind.stats[S.LIF] = 100000;
      ind.stats[S.MUT] = 0;
    }
    const setupMs = performance.now() - setupStart;
    const times: number[] = [];
    const reports: TickReport[] = [];
    const start = performance.now();
    for (let n = 0; n < 12; n++) {
      const tickStart = performance.now();
      reports.push(runTick(config, t));
      times.push(performance.now() - tickStart);
    }
    const totalMs = performance.now() - start;
    const state = JSON.stringify({ t, reports }, (_k, v) =>
      v instanceof Map ? [...v] : ArrayBuffer.isView(v) ? Array.from(v as unknown as ArrayLike<number>) : v);
    const sorted = times.slice(2).sort((a, b) => a - b);
    const row = {
      count, mode, setupMs: +setupMs.toFixed(2), totalMs: +totalMs.toFixed(2),
      medianTickMs: +sorted[Math.floor(sorted.length / 2)]!.toFixed(2),
      maxTickMs: +Math.max(...times).toFixed(2), remaining: t.individuals.length,
      fingerprint: createHash("sha256").update(state).digest("hex"),
    };
    results.push(row);
    console.log(JSON.stringify(row));
  }
}
if (output) writeFileSync(output, JSON.stringify({ node: process.version, ticks: 12, results }, null, 2) + "\n");
