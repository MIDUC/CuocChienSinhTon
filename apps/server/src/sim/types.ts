import type { Plot } from "@gameque/shared";
/** Mô hình dữ liệu trong RAM của mô phỏng. Khớp với các bảng trong sql/001_init.sql. */
import type { GeneRef, ResourceKey, StatArray } from "@gameque/shared";
import type { HuntSocialContext, SocialState } from "./socialTypes.js";

export const FLAG = { BREED: 1, PROTECTED: 2, HERO: 4 } as const;

export type DeathCause = "battle" | "hunted" | "starve" | "old" | "env";
export const DEATH_CAUSES: DeathCause[] = ["battle", "hunted", "starve", "old", "env"];

export type SexMode = "DUC_CAI" | "LUONG_TINH" | "VO_TINH";

export interface Individual {
  id: number;
  tileId?: number;
  lockedGene?: string;
  lastMigrationTick?: number;
  /** Cha và mẹ (con vô tính/lưỡng tính tự sinh: cả hai là id mẹ). */
  parents?: number[];
  /** Nhịp sớm nhất được sinh lứa tiếp theo. */
  nextBreedTick?: number;
  speciesId: number;
  /** Seed riêng: quyết định biến động ±10% chỉ số gene. */
  seed: number;
  name?: string;
  age: number; // nhịp
  level: number;
  xp: number;
  hp: number; // ×100
  hunger: number; // số nhịp đói liên tiếp
  store: number; // thức ăn dự trữ trong bụng, ×100
  flags: number;
  genes: GeneRef[];
  stats: StatArray; // ×100, tính sẵn
  counters: Int32Array; // theo COUNTER_KEYS
  look: Int16Array; // nét dáng theo LOOK_KEYS (chỉ ảnh hưởng hình)
  /** Trang bị đang đeo (mã TB…), mỗi ô một món. */
  equip: string[];
}

export interface Species {
  id: number;
  name: string;
  base: StatArray; // ×100
  sexMode: SexMode;
  look: Int16Array; // nét dáng gốc của loài
  born: number;
  deaths: Record<DeathCause, number>;
}

export interface Tile {
  id: number;
  x?: number;
  y?: number;
  level?: number;
  /** Cũ: một công trình mỗi ô. Chỉ còn để nạp dữ liệu cũ, xem `plots`. */
  building?: string;
  buildingState?: number[];
  /** Công trình và tổ trên lưới 10×10 ô nhỏ. */
  plots?: Plot[];
  /** T28: địa hình ô nhỏ người chơi tự vẽ, 100 số (EDIT_NONE = giữ gốc), xem landform.ts. */
  edits?: number[];
  /** T29: kho thức ăn của ô (×100) theo STOCK_KEYS; ăn không hết thì cộng dồn. */
  stock?: number[];
  terrain: string;
  capacity: number; // Σ SIZ ×100
  res: Record<ResourceKey, number>; // ×100
}

/** Số đo sinh thái cho công cụ quét (T27 §7); chỉ có khi được bật, không lưu DB. */
export interface EcoMetrics {
  hunts: number; huntsOk: number; huntedByStage: number[]; birthsBySeason: number[]; inbred: number;
  deathAgePct: Record<string, number[]>; // nguyên nhân → [tổng % tuổi thọ lúc chết, số con]
}
export interface Territory {
  /** T29: số con không ăn thịt ở ô kề (mô phỏng từng ô của game thật), không lưu DB. */
  neighborPrey?: number;
  metrics?: EcoMetrics;
  social?: SocialState;
  socialContext?: HuntSocialContext;
  /** Ngân sách cục bộ khi mô phỏng từng ô của game thật. */
  populationLimit?: number;
  heroLimit?: number;
  seed: number;
  tick: number;
  playerLevel: number;
  /** Điểm Tín Ngưỡng ×100, và phần dư cộng dồn (đơn vị 1/72 của 0,01 điểm). */
  faith: number;
  faithCarry: number;
  tiles: Tile[];
  species: Map<number, Species>;
  individuals: Individual[];
  nextId: number;
  /** Kho trang bị chưa đeo của người chơi: mã → số lượng. */
  stash: Map<string, number>;
}
