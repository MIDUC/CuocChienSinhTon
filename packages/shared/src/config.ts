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

export interface TerrainDef {
  code: string;
  name: string;
  capacity: number;
  resources: Partial<Record<ResourceKey, { max: number; regen: number }>>;
  heat: number;
  humid: string;
  light: string;
  special: string;
  adapt: string[];
}

export interface SimConfig {
  resources: ResourceKey[];
  diets: Record<string, { source: FoodSource; eff: number }[]>;
  terrains: TerrainDef[];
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

/** Trang bị (config/equipment.json). Đeo cho từng cá thể, mỗi ô một món. */
export type EquipSlot = "vu_khi" | "giap" | "mu" | "bua" | "yen";
export interface EquipDef {
  code: string;
  name: string;
  slot: EquipSlot;
  rarity: GeneDef["rarity"];
  /** Loại vũ khí (kiem, giao, cung…): nhiều món cùng loại = nhiều kiểu dáng, cùng dáng cầm và cùng đòn. null nếu không phải vũ khí. */
  kind?: string | null;
  /** Cộng thẳng (đơn vị chỉ số, chưa ×100). */
  flat: StatDelta;
  /** Cộng % trên chỉ số sau gene + cộng thẳng. */
  pct: StatDelta;
  /** Mã đòn đánh mở ra (bảng attacks). */
  attack: string | null;
  look: string;
  /** Vũ khí: "hands" = cầm tay, "legs" = gắn vào chân, danh sách gene = gắn vào bộ phận (cần một trong). */
  needs: "hands" | "legs" | string[] | null;
}
export interface EquipConfig {
  slots: { id: EquipSlot; name: string }[];
  /** Cấp cá thể tối thiểu theo độ hiếm. */
  levelByRarity: Record<string, number>;
  /** ‰ món đồ vỡ khi con đeo chết trong trận. */
  breakChance: number;
  /** Các loại vũ khí. */
  kinds?: { id: string; name: string }[];
  items: EquipDef[];
}

export interface GameConfig {
  stats: StatDef[];
  genes: Map<string, GeneDef>;
  sim: SimConfig;
  equipment: Map<string, EquipDef>;
  equipRules: Omit<EquipConfig, "items">;
  /** Các dòng gene: mã bậc 1 → danh sách mã theo bậc tăng dần. */
  lines: Map<string, string[]>;
}

const NO_EQUIP: EquipConfig = { slots: [], levelByRarity: {}, breakChance: 0, items: [] };
export function buildConfig(stats: StatDef[], genes: GeneDef[], sim: SimConfig, equip: EquipConfig = NO_EQUIP): GameConfig {
  const lines = new Map<string, string[]>();
  for (const g of [...genes].sort((a, b) => a.tier - b.tier)) {
    const l = lines.get(g.line) ?? [];
    l.push(g.code);
    lines.set(g.line, l);
  }
  const { items, ...equipRules } = equip;
  return { stats, genes: new Map(genes.map((g) => [g.code, g])), sim, lines, equipment: new Map(items.map((e) => [e.code, e])), equipRules };
}

export function gene(cfg: GameConfig, code: string): GeneDef {
  const g = cfg.genes.get(code);
  if (!g) throw new Error(`Không có gene ${code} trong cấu hình`);
  return g;
}
