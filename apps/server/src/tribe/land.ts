/**
 * Đất và công trình 1 ô. Mỗi ô lưu một số nguyên: 0 là trống, còn lại là mã số công trình × 8 + cấp (1–5).
 * Ô thứ k thuộc mảnh floor(k/100); trong mảnh, cột là k % 10 và hàng là floor(k/10) % 10.
 */
import rows from "../../../../config/tribe-buildings.json" with { type: "json" };
import { EFFECTS, LIVE_RES, RESOURCES, type BuildingRow, type EffectKey, type ResourceKey } from "./catalog.js";
import * as R from "./rules.js";

export const BUILDINGS: ReadonlyMap<number, BuildingRow> = new Map((rows as BuildingRow[]).map((b) => [b.id, b]));
const SIDE = 10;
/** Nhà quản sự tự dựng: loại chỗ ở mở sớm nhất. */
const PLAIN_HOME = [...BUILDINGS.values()].filter((b) => b.effect === "cho_o").sort((a, b) => a.tier - b.tier || a.id - b.id)[0]!.id;

export const pack = (id: number, level: number): number => id * 8 + level;
export const cellId = (cell: number): number => cell >> 3;
export const cellLevel = (cell: number): number => cell & 7;
export const isOpen = (b: BuildingRow): boolean => "serve" in EFFECTS[b.effect] && (!b.res || (LIVE_RES as readonly string[]).includes(b.res));

/** Tọa độ mảnh thứ n, xoắn ốc quanh mảnh đầu nên mảnh mới luôn kề đất cũ. */
export function parcelAt(n: number): [number, number] {
  let x = 0, y = 0, dx = 1, dy = 0, run = 1, left = 1, turns = 0;
  for (let k = 0; k < n; k++) {
    x += dx; y += dy;
    if (--left === 0) { [dx, dy] = [-dy, dx]; if (++turns % 2 === 0) run++; left = run; }
  }
  return [x, y];
}
const LAST = R.PARCELS.at(-1)! * R.PARCEL_CELLS;
const NEAR: readonly (readonly number[])[] = (() => {
  const key = (x: number, y: number) => (y + 500) * 1000 + x + 500, at = new Map<number, number>(), spot: [number, number][] = [];
  for (let k = 0; k < LAST; k++) {
    const [px, py] = parcelAt(Math.floor(k / R.PARCEL_CELLS)), x = px * SIDE + (k % SIDE), y = py * SIDE + (Math.floor(k / SIDE) % SIDE);
    spot.push([x, y]); at.set(key(x, y), k);
  }
  return spot.map(([x, y]) => [[1, 0], [-1, 0], [0, 1], [0, -1]].map(([a, b]) => at.get(key(x + a!, y + b!))).filter((k): k is number => k !== undefined));
})();
/** Các ô kề bốn hướng, tính cả ô của mảnh bên cạnh. */
export const neighbours = (cell: number): readonly number[] => NEAR[cell] ?? [];

const clash = (a: BuildingRow, b: BuildingRow) => a.path === "ma" && (b.path === "phat" || b.path === "nho");
/** % thưởng hoặc phạt vì các ô kề. */
export function nearPct(cells: readonly number[], at: number, b: BuildingRow): number {
  let pct = 0;
  for (const k of neighbours(at)) {
    const other = cells[k] ? BUILDINGS.get(cellId(cells[k]!)) : undefined;
    if (!other) continue;
    if (clash(b, other) || clash(other, b)) pct -= R.NEAR_CLASH_PCT; else if (other.group === b.group) pct += R.NEAR_SAME_PCT;
  }
  return Math.max(-75, pct);
}

const share = (n: number, pct: number) => Math.floor((n * pct) / 100);
export type ServiceKey = Exclude<EffectKey, "san_luong" | "kho" | "che_bien"> | `${"san_luong" | "kho"}:${ResourceKey}`;
export interface LandSum { homes: number; served: Partial<Record<ServiceKey, number>> }
/** Các mục công trình này phục vụ: thường là một, còn loại lo mọi tài nguyên thì mỗi tài nguyên một mục. */
export const serviceKeys = (b: BuildingRow): ServiceKey[] => ("res" in EFFECTS[b.effect] ? (b.res ? [b.res] : LIVE_RES).map((r) => `${b.effect}:${r}`) : [b.effect]) as ServiceKey[];

/** Sức của một ô khi chưa tính ô kề và trùng loại. */
export function basePower(b: BuildingRow, level: number): number {
  const def = EFFECTS[b.effect] as { serve?: number };
  return b.effect === "cho_o" ? R.HOME_CAP[level - 1]! : share(share(R.BUILDING_SERVE[level - 1]! * (def.serve ?? 0), 100 + b.tier * R.TIER_BONUS_PCT), "res" in def && !b.res ? R.ALL_RES_PCT : 100);
}
/** Cộng tác dụng của cả bộ lạc. Khi trùng loại, cái cấp cao được tính đủ trước. */
export function sumLand(cells: readonly number[]): LandSum {
  const out: LandSum = { homes: 0, served: {} }, same = new Map<number, number[]>();
  cells.forEach((cell, at) => {
    if (!cell) return;
    const b = BUILDINGS.get(cellId(cell));
    if (!b) return;
    if (b.effect === "cho_o") { out.homes += R.HOME_CAP[cellLevel(cell) - 1]!; return; }
    const power = share(basePower(b, cellLevel(cell)), 100 + nearPct(cells, at, b)), list = same.get(b.id);
    if (list) list.push(power); else same.set(b.id, [power]);
  });
  for (const [id, list] of same) {
    const sum = list.sort((a, b) => b - a).reduce((n, p, k) => n + (k < R.SAME_KIND_FULL ? p : share(p, R.SAME_KIND_PCT)), 0);
    for (const key of serviceKeys(BUILDINGS.get(id)!)) out.served[key] = (out.served[key] ?? 0) + sum;
  }
  return out;
}

/** Gỗ, đá, công cần để đưa công trình từ cấp này lên cấp kia (0 là chưa có). */
export function costOf(b: BuildingRow, from: number, to: number): { wood: number; stone: number; work: number } {
  const total = (level: number) => level === 0 ? 0 : (b.effect === "cho_o" ? R.HOME_CAP : R.BUILDING_COST)[level - 1]!;
  const n = total(to) - total(from);
  return { wood: n, stone: b.effect === "cho_o" ? 0 : n, work: n };
}
export const plainHome = (): BuildingRow => BUILDINGS.get(PLAIN_HOME)!;
/** Làng ban đầu hoặc bộ lạc lưu trước khi có đất: đủ nhà cho `homes` người, dựng ở nửa sau của mỗi mảnh. */
export function settle(tier: number, homes: number): number[] {
  const cells = Array<number>(R.PARCELS[tier]! * R.PARCEL_CELLS).fill(0), per = R.HOME_CAP[tier]!;
  for (let n = Math.ceil(homes / per); n > 0; n--) { const at = homeSpot(cells); if (at < 0) break; cells[at] = pack(PLAIN_HOME, tier + 1); }
  return cells;
}
/** Chỗ quản sự dựng nhà: các hàng cuối của mảnh trước, chừa phần đầu mảnh cho người chơi quy hoạch. */
export function homeSpot(cells: readonly number[]): number {
  for (const rows of [[9, 8, 7, 6, 5], [4, 3, 2, 1, 0]]) for (let p = 0; p * R.PARCEL_CELLS < cells.length; p++) for (const row of rows) for (let col = 0; col < SIDE; col++) {
    const at = p * R.PARCEL_CELLS + row * SIDE + col;
    if (!cells[at]) return at;
  }
  return -1;
}
export const describe = (b: BuildingRow): string => EFFECTS[b.effect].label + (b.res ? ` ${RESOURCES[b.res]}` : "res" in EFFECTS[b.effect] ? " mọi tài nguyên" : "");
