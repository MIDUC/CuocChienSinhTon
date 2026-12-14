/**
 * Chỉ số = max(Sàn, Gốc loài + Σ gốc gene + (Cấp − 1) × Σ tăng mỗi cấp).
 * Chỉ gene đang hiệu lực (không ẩn) mới được cộng. −99 trong bảng gene = ép về sàn.
 * Kết quả là mảng số nguyên ×100, thứ tự theo STAT_KEYS.
 *
 * TODO: điều kiện tiên quyết, xung đột, biến động ±10% khi sinh, bậc gene (hiện bậc đã được
 * tách thành gene riêng trong bảng nên tier chỉ dùng cho gene có cấp riêng sau này).
 */
import type { GameConfig } from "./config.js";
import type { GeneRef } from "./geneCode.js";
import { STAT_INDEX, STAT_KEYS, emptyStats, toFixed, type StatArray, type StatKey } from "./stats.js";

export function calcStats(cfg: GameConfig, speciesBase: StatArray, genes: GeneRef[], level: number): StatArray {
  const out = Int32Array.from(speciesBase);
  const forceFloor = new Set<StatKey>();
  for (const ref of genes) {
    if (ref.hidden) continue;
    const def = cfg.genes.get(ref.code);
    if (!def) throw new Error(`Không có gene ${ref.code} trong cấu hình`);
    for (const [k, v] of Object.entries(def.base) as [StatKey, number][]) {
      if (v <= -99) forceFloor.add(k);
      else out[STAT_INDEX[k]]! += toFixed(v);
    }
    for (const [k, v] of Object.entries(def.perLevel) as [StatKey, number][]) {
      out[STAT_INDEX[k]]! += toFixed(v) * (level - 1);
    }
  }
  for (const def of cfg.stats) {
    const i = def.index;
    const floor = toFixed(def.floor);
    if (forceFloor.has(def.key) || out[i]! < floor) out[i] = floor;
  }
  return out;
}

export function statsToObject(s: StatArray): Record<StatKey, number> {
  return Object.fromEntries(STAT_KEYS.map((k, i) => [k, s[i]! / 100])) as Record<StatKey, number>;
}

export { emptyStats };
