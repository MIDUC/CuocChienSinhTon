/**
 * Chỉ số = max(Sàn, Gốc loài + Σ gốc gene × biến động + (Cấp − 1) × Σ tăng mỗi cấp).
 * Chỉ gene đang hiệu lực mới được cộng (xem effectiveGenes). −99 trong bảng gene = ép về sàn.
 * Kết quả là mảng số nguyên ×100, thứ tự theo STAT_KEYS.
 */
import { gene, type GameConfig } from "./config.js";
import type { GeneRef } from "./geneCode.js";
import { applyEquipment } from "./equipment.js";
import { STAT_INDEX, STAT_KEYS, emptyStats, toFixed, type StatArray, type StatKey } from "./stats.js";

/**
 * Gene đang có hiệu lực: không ẩn, đủ điều kiện tiên quyết, không bị xung đột che,
 * và là bậc cao nhất trong dòng. Xung đột: gene đứng SAU trong danh sách thắng.
 * Gene lặn (Vô sinh…) được xử lý lúc sinh sản: nhận một bên thì thành ẩn.
 */
export function effectiveGenes(cfg: GameConfig, genes: GeneRef[]): GeneRef[] {
  let list = genes.filter((g) => !g.hidden);
  // bậc cao nhất trong dòng
  const best = new Map<string, number>();
  for (const g of list) {
    const d = gene(cfg, g.code);
    best.set(d.line, Math.max(best.get(d.line) ?? 0, d.tier));
  }
  list = list.filter((g) => {
    const d = gene(cfg, g.code);
    return d.tier === best.get(d.line);
  });
  const prerequisites = (input: GeneRef[]): GeneRef[] => {
    let cur = input;
    for (;;) {
      const have = new Map(cur.map((g) => { const d = gene(cfg, g.code); return [d.line, d.tier] as const; }));
      const next = cur.filter((g) => gene(cfg, g.code).requires.every((any) => any.some((c) => {
        const required = gene(cfg, c);
        return (have.get(required.line) ?? 0) >= required.tier;
      })));
      if (next.length === cur.length) return cur;
      cur = next;
    }
  };
  // Gene chưa đủ điều kiện không được chặn một gene hợp lệ khác.
  list = prerequisites(list);
  for (;;) {
    const kept: GeneRef[] = [];
    const blocked = new Set<string>();
    const seen = new Set<string>();
    for (let i = list.length - 1; i >= 0; i--) {
      const g = list[i]!;
      if (blocked.has(g.code) || seen.has(g.code)) continue;
      seen.add(g.code);
      kept.push(g);
      for (const c of gene(cfg, g.code).conflicts) blocked.add(c);
    }
    kept.reverse();
    const valid = prerequisites(kept);
    if (valid.length === kept.length) return kept;
    const active = new Set(valid);
    const invalid = new Set(kept.filter((g) => !active.has(g)));
    list = prerequisites(list.filter((g) => !invalid.has(g)));
  }
}

/** Biến động ±10% chỉ số gốc của một gene trên một cá thể, suy ra từ seed cá thể (không cần lưu). */
export function geneVariance(individualSeed: number, code: string): number {
  let h = individualSeed >>> 0;
  for (let i = 0; i < code.length; i++) h = Math.imul(h ^ code.charCodeAt(i), 0x01000193) >>> 0;
  h ^= h >>> 15;
  h = Math.imul(h, 0x2c1b3c6d) >>> 0;
  h ^= h >>> 12;
  return 90 + ((h >>> 0) % 21); // 90..110 (%)
}

export function calcStats(
  cfg: GameConfig,
  speciesBase: StatArray,
  genes: GeneRef[],
  level: number,
  individualSeed?: number,
  /** Trang bị đang đeo (mã TB…): cộng sau gene, trước sàn. */
  equip: string[] = [],
): StatArray {
  const out = Int32Array.from(speciesBase);
  const forceFloor = new Set<StatKey>();
  for (const ref of effectiveGenes(cfg, genes)) {
    const def = gene(cfg, ref.code);
    const pct = individualSeed === undefined ? 100 : geneVariance(individualSeed, ref.code);
    for (const [k, v] of Object.entries(def.base) as [StatKey, number][]) {
      if (v <= -99) forceFloor.add(k);
      else out[STAT_INDEX[k]]! += Math.trunc((toFixed(v) * pct) / 100);
    }
    for (const [k, v] of Object.entries(def.perLevel) as [StatKey, number][]) {
      out[STAT_INDEX[k]]! += toFixed(v) * (level - 1);
    }
  }
  if (equip.length) applyEquipment(cfg, out, equip);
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
