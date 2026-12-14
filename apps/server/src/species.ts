/** Sinh loài ngẫu nhiên cho người chơi mới (mục 2). */
import { Rng, emptyStats, toFixed, type GeneRef, type StatArray } from "@gameque/shared";
import { config } from "./config.js";

export interface NewSpecies {
  base: StatArray;
  genes: GeneRef[];
}

export function randomSpecies(seed: number): NewSpecies {
  const rng = new Rng(seed);
  const base = emptyStats();
  for (const s of config.stats) {
    const [lo, hi] = s.speciesBase;
    base[s.index] = rng.range(toFixed(lo), toFixed(hi));
  }
  const all = [...config.genes.values()];
  // TODO: chọn đúng mỗi khe gene nền một gene (giới tính đúng 1, chế độ ăn ≥ 1)
  const nen = all.filter((g) => g.role === "Nền" && g.code !== "SS002" && g.code !== "SS003");
  const dacTrung = all.filter((g) => g.role === "Đặc trưng");
  const genes: GeneRef[] = nen.slice(0, 15).map((g) => ({ code: g.code, tier: 1, hidden: false }));
  const n = rng.range(10, 30);
  const chosen = new Set<string>();
  while (chosen.size < n) chosen.add(rng.pick(dacTrung).code);
  for (const code of chosen) genes.push({ code, tier: 1, hidden: false });
  return { base, genes };
}
