import { type FoodSource, type GameConfig, type GeneRef } from "@gameque/shared";
import { activeCodes } from "./effectiveCache.js";

type Diet = { source: FoodSource; eff: number }[];
const cache = new WeakMap<GeneRef[], {
  cfg: GameConfig; codes: string[]; tiers: number[]; hidden: boolean[]; diet: Diet;
}>();

/** So sánh trực tiếp để phát hiện cả sửa gene tại chỗ; cache tự được thu hồi cùng bộ gene. */
export function dietOf(cfg: GameConfig, genes: GeneRef[]): Diet {
  const old = cache.get(genes);
  if (old?.cfg === cfg && old.codes.length === genes.length && genes.every((g, i) =>
    g.code === old.codes[i] && g.tier === old.tiers[i] && g.hidden === old.hidden[i])) return old.diet;
  const diet: Diet = [];
  for (const code of activeCodes(cfg, genes)) diet.push(...(cfg.sim.diets[code] ?? []));
  cache.set(genes, { cfg, codes: genes.map((g) => g.code), tiers: genes.map((g) => g.tier), hidden: genes.map((g) => g.hidden), diet });
  return diet;
}
