/** Kiểu dữ liệu của file cấu hình JSON trong /config (sinh bằng `pnpm run config`). */
import type { CounterKey, StatKey } from "./stats.js";

export type StatDelta = Partial<Record<StatKey, number>>;

export interface StatDef {
  index: number;
  key: StatKey;
  name: string;
  floor: number;
  speciesBase: [number, number];
  canBeZero: boolean;
  desc: string;
}

export interface GeneDef {
  code: string;
  name: string;
  group: string;
  kind: "Bộ phận" | "Hình ảnh" | "Vô hình";
  rarity: "Thường" | "Ít gặp" | "Hiếm" | "Sử thi" | "Huyền thoại";
  role: string;
  base: StatDelta;
  perLevel: StatDelta;
  prereq: string | null;
  cost: string | null;
  interact: string | null;
  heritable: string;
  desc: string;
  /** Mã gene bậc 1 của dòng (gene không có bậc: chính nó). */
  line: string;
  /** Bậc trong dòng, từ 1. Mỗi bậc là một mã riêng. */
  tier: number;
  /** Điều kiện tiên quyết: cần đủ mọi nhóm, mỗi nhóm chỉ cần một mã. */
  requires: string[][];
  /** Mã gene xung đột (hai chiều). */
  conflicts: string[];
  milestone: { counter: CounterKey | "age"; at: number } | null;
}

export type ResourceKey = "CO" | "DA" | "NUOC" | "SANG" | "XAC";
export type FoodSource = ResourceKey | "THIT";

export interface SimConfig {
  resources: ResourceKey[];
  diets: Record<string, { source: FoodSource; eff: number }[]>;
  terrains: { code: string; name: string; capacity: number; resources: Partial<Record<ResourceKey, { max: number; regen: number }>> }[];
  slots: { name: string; codes: string[] }[];
  /** Gene → mức bay khi đánh nhau (1 lượn: có cánh, 2 bay cao: gene Bay). */
  flight?: Record<string, number>;
  /** Bảng đòn đánh. */
  attacks?: AttackDef[];
  /** Gene → gai phản đòn (máu ×100). */
  thorns?: Record<string, number>;
  /** Gene làm kẻ đánh gần trúng độc. */
  poisonSkin?: string[];
  /** Dáng cơ thể cưỡi được. */
  mountPlans?: string[];
}

/** Một đòn đánh. power: % của ATK (hoặc MAG nếu dmg = "phep"). reach: tầm, ô. */
export interface AttackDef {
  id: string;
  name: string;
  genes: string[];
  mode: "gan" | "xa" | "lao";
  reach: number;
  power: number;
  dmg: "vat" | "phep";
  hands: boolean;
  targets: number;
  effect: { kind: string; chance: number; turns: number } | null;
}

export interface GameConfig {
  stats: StatDef[];
  genes: Map<string, GeneDef>;
  sim: SimConfig;
  /** Các dòng gene: mã bậc 1 → danh sách mã theo bậc tăng dần. */
  lines: Map<string, string[]>;
}

export function buildConfig(stats: StatDef[], genes: GeneDef[], sim: SimConfig): GameConfig {
  const lines = new Map<string, string[]>();
  for (const g of [...genes].sort((a, b) => a.tier - b.tier)) {
    const l = lines.get(g.line) ?? [];
    l.push(g.code);
    lines.set(g.line, l);
  }
  return { stats, genes: new Map(genes.map((g) => [g.code, g])), sim, lines };
}

export function gene(cfg: GameConfig, code: string): GeneDef {
  const g = cfg.genes.get(code);
  if (!g) throw new Error(`Không có gene ${code} trong cấu hình`);
  return g;
}
