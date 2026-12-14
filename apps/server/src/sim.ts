/**
 * Mô phỏng nhịp trên terminal, không cần DB (giai đoạn 1).
 * Chạy: pnpm sim [seed]
 */
import { calcStats, formatGeneList, statsToObject } from "@gameque/shared";
import { config } from "./config.js";
import { randomSpecies } from "./species.js";

const seed = Number(process.argv[2] ?? Date.now() % 1e9);
const sp = randomSpecies(seed);
const stats = calcStats(config, sp.base, sp.genes, 1);

console.log(`Seed ${seed}: loài mới có ${sp.genes.length} gene`);
console.log(formatGeneList(sp.genes));
for (const g of sp.genes) console.log(`  ${g.code} ${config.genes.get(g.code)!.name}`);
console.log(statsToObject(stats));

// TODO giai đoạn 1: vòng lặp nhịp: ăn → lao động → săn → sinh sản → già → chết → hồi ô → kinh nghiệm
