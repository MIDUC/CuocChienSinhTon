import type { GameConfig } from "@gameque/shared";
import { MATERIALS } from "../config.js";
import { activeCodes } from "./effectiveCache.js";
import { dietOf } from "./diet.js";
import { MATERIAL_PER_YEAR, MATERIAL_HUNGRY, MINER_ORE } from "./rules.js";
import type { Individual } from "./types.js";

// Một gene có thể cho nhiều vật liệu, ví dụ Da sừng cho cả da lẫn sừng.
const byGene = new Map<string, string[]>();
for (const material of MATERIALS.values()) {
  for (const gene of material.genes) {
    const codes = byGene.get(gene) ?? [];
    codes.push(material.code);
    byGene.set(gene, codes);
  }
}

const cache = new WeakMap<Individual, { active: Set<string>; materials: string[] }>();

/** activeCodes đổi tham chiếu cả khi gene bị ẩn hoặc thay đổi ngay tại chỗ. */
export function materialsOf(cfg: GameConfig, ind: Individual): string[] {
  const active = activeCodes(cfg, ind.genes);
  const old = cache.get(ind);
  if (old?.active === active) return old.materials;
  const unique = new Set<string>();
  for (const gene of active) {
    const codes = byGene.get(gene);
    if (codes) for (const code of codes) unique.add(code);
  }
  const materials = [...unique];
  cache.set(ind, { active, materials });
  return materials;
}

/** Cộng theo ×100 trên toàn lãnh thổ, chỉ làm tròn khi nhập kho. */
export function yearlyMaterials(cfg: GameConfig, individuals: readonly Individual[]): Map<string, number> {
  const totals = new Map<string, number>();
  for (const ind of individuals) {
    const amount = ind.hunger > 0 ? MATERIAL_HUNGRY : MATERIAL_PER_YEAR;
    for (const code of materialsOf(cfg, ind)) totals.set(code, (totals.get(code) ?? 0) + amount);
    if (dietOf(cfg, ind.genes).some(d => d.source === "DA")) {
      totals.set("VL012", (totals.get("VL012") ?? 0) + MINER_ORE);
    }
  }
  return totals;
}
