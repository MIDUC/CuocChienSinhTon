/** Bố cục làng: ô đất nào đã mở, công trình và nhà đứng ở đâu. Hàm thuần theo cấp bộ lạc, không đụng Pixi. */
import { GRID, Rng, blockedCells, terrainLinks } from "@gameque/shared";

export interface LandTile { id: number; terrain: string; x: number; y: number; owned: boolean }
export interface Spot { ci: number; cj: number; size: number }

/** Thứ tự mở đất: ô giữa trước, rồi các ô kề. */
const OPEN: readonly [number, number][] = [[0, 0], [1, 0], [0, 1], [1, 1], [-1, 0], [0, -1], [-1, 1], [1, -1], [-1, -1]];
export const TILES_BY_TIER = [2, 3, 5, 7, 9] as const;
const RADIUS = 2;

export function nameSeed(name: string): number {
  let h = 2166136261;
  for (let i = 0; i < name.length; i++) h = Math.imul(h ^ name.charCodeAt(i), 16777619);
  return h >>> 0;
}

export function land(tier: number, seed: number): LandTile[] {
  const rng = new Rng(seed), out: LandTile[] = [], open = OPEN.slice(0, TILES_BY_TIER[tier]);
  for (let y = -RADIUS; y <= RADIUS; y++) for (let x = -RADIUS; x <= RADIUS; x++) {
    const owned = open.some(([a, b]) => a === x && b === y), inner = Math.abs(x) < RADIUS && Math.abs(y) < RADIUS;
    const wild = rng.pick(["RUNG", "RUNG", "RUNG", "DONG_CO", "HO", "NUI_DA", "NUI_DA"]);
    // Dãy núi luôn ở phía sau để không che làng.
    const terrain = owned ? "DONG_CO" : inner ? "RUNG" : wild === "NUI_DA" && (x === RADIUS || y === RADIUS) ? "RUNG" : wild;
    out.push({ id: (y + RADIUS) * 5 + x + RADIUS + 1, terrain, x, y, owned });
  }
  return out;
}

/** Linh Thụ ở giữa ô trung tâm, sáu công trình quanh nó, theo thứ tự BUILDINGS của máy chủ. */
export const TREE: Spot = { ci: 3, cj: 3, size: 4 };
export const SITES: readonly Spot[] = [{ ci: 0, cj: 7, size: 3 }, { ci: 0, cj: 0, size: 3 }, { ci: 7, cj: 7, size: 3 }, { ci: 7, cj: 0, size: 3 }, { ci: 0, cj: 3.5, size: 3 }, { ci: 3.5, cj: 0, size: 3 }];

/** Chỗ dựng nhà, gần Linh Thụ trước. */
export function houseSpots(tiles: readonly LandTile[]): Spot[] {
  const out: Spot[] = [];
  for (const t of tiles) if (t.owned && (t.x || t.y)) for (const a of [1, 4, 7]) for (const b of [1, 4, 7]) out.push({ ci: t.x * GRID + a, cj: t.y * GRID + b, size: 2 });
  const far = (s: Spot) => (s.ci - 4) ** 2 + (s.cj - 4) ** 2;
  return out.sort((a, b) => far(a) - far(b) || a.ci - b.ci || a.cj - b.cj);
}
/** Mỗi mái nhà trên bản đồ đại diện cho nhiều chỗ ở: đầy bản đồ khi đủ chỗ ở cho trần dân. */
export const houseCount = (spots: number, homes: number, cap: number): number => Math.max(homes > 0 ? 3 : 0, Math.min(spots, Math.round((spots * homes) / Math.max(1, cap))));

export const cellKey = (ci: number, cj: number): number => (cj + 500) * 1000 + ci + 500;
/** Ô nhỏ dân đi được: đất đã mở, không có nước, công trình hay nhà. */
export function walkable(tiles: readonly LandTile[], solid: readonly Spot[]): Map<number, [number, number]> {
  const out = new Map<number, [number, number]>();
  for (const t of tiles) if (t.owned) {
    const blocked = blockedCells(t.terrain, t.id, terrainLinks(tiles, t));
    for (let j = 0; j < GRID; j++) for (let i = 0; i < GRID; i++) if (!blocked[j * GRID + i]) out.set(cellKey(t.x * GRID + i, t.y * GRID + j), [t.x * GRID + i, t.y * GRID + j]);
  }
  for (const s of solid) for (let j = Math.floor(s.cj); j < s.cj + s.size; j++) for (let i = Math.floor(s.ci); i < s.ci + s.size; i++) out.delete(cellKey(i, j));
  return out;
}

export type Look = "child" | "elder" | "farm" | "gather" | "build" | "guard" | "qi" | "foundation" | "core" | "nascent";
interface Crowd { population: number; workers: number; jobs: { farm: number; gather: number; build: number; guard: number }; bands: { count: number }[]; realms: { count: number }[] }
export const MAX_WALKERS = 140;
/** Vài chục đến 140 người đại diện, giữ đúng tỉ lệ nghề, tuổi và người tu luyện. */
export function crowd(v: Crowd): Look[] {
  if (!v.population) return [];
  const total = Math.min(MAX_WALKERS, 14 + Math.floor(Math.sqrt(v.population) * .62)), out: Look[] = [];
  const add = (look: Look, people: number, max = total) => { const n = people > 0 ? Math.min(max, people, Math.max(1, Math.round((total * people) / v.population))) : 0; for (let k = 0; k < n; k++) out.push(look); };
  // Người tu cao rất ít nên luôn được vẽ ít nhất một người.
  add("nascent", v.realms[4]!.count, 6); add("core", v.realms[3]!.count, 10); add("foundation", v.realms[2]!.count); add("qi", v.realms[1]!.count);
  add("child", v.bands[0]!.count + v.bands[1]!.count);
  for (const job of ["farm", "gather", "build", "guard"] as const) add(job, Math.floor((v.workers * v.jobs[job]) / 100));
  add("elder", v.bands.slice(6).reduce((n, b) => n + b.count, 0));
  return out.slice(0, MAX_WALKERS);
}

export type JobKey = "farm" | "gather" | "build" | "guard";
/** Kéo một thanh nghề: ba nghề kia co giãn theo tỉ lệ đang có, tổng luôn đúng 100. */
export function balance(jobs: Record<JobKey, number>, key: JobKey, value: number): Record<JobKey, number> {
  const v = Math.max(0, Math.min(100, Math.round(value))), keys = (["farm", "gather", "build", "guard"] as const).filter((k) => k !== key);
  const rest = 100 - v, sum = keys.reduce((n, k) => n + jobs[k], 0), out = { ...jobs, [key]: v };
  let left = rest;
  for (const k of keys) { out[k] = Math.floor(sum ? (rest * jobs[k]) / sum : rest / 3); left -= out[k]; }
  for (const k of [...keys].sort((a, b) => jobs[b] - jobs[a])) if (left > 0) { out[k]++; left--; }
  return out;
}
