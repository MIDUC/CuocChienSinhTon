/** Kiểu dữ liệu của file cấu hình JSON trong /config (sinh bằng `pnpm config`). */
import type { StatKey } from "./stats.js";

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
}

export interface GameConfig {
  stats: StatDef[];
  genes: Map<string, GeneDef>;
}

export function buildConfig(stats: StatDef[], genes: GeneDef[]): GameConfig {
  return { stats, genes: new Map(genes.map((g) => [g.code, g])) };
}
