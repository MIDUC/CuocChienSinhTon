/** Phần tính toán của bản đồ, không đụng Pixi: ô đất hoang quanh làng, tọa độ ô, và đám đông đại diện. */
import { Rng } from "@gameque/shared";
import { parcelAt } from "../../../server/src/clan/land.js";

export const SIDE = 10;
export interface LandTile { terrain: string; variant: number; x: number; y: number; parcel: number }
export function nameSeed(name: string): number {
  let h = 2166136261;
  for (let i = 0; i < name.length; i++) h = Math.imul(h ^ name.charCodeAt(i), 16777619);
  return h >>> 0;
}
/** Các mảnh của bộ lạc cùng một vành rừng, hồ, núi. Địa hình của mỗi mảnh hoang cố định theo tên bộ lạc và vị trí. */
export function landTiles(parcels: readonly (readonly number[])[], seed: number): LandTile[] {
  const own = new Map(parcels.map((p, n) => [`${p[0]},${p[1]}`, n])), out = new Map<string, LandTile>();
  const xs = parcels.map((p) => p[0]!), ys = parcels.map((p) => p[1]!), maxX = Math.max(...xs) + 1, maxY = Math.max(...ys) + 1;
  for (let y = Math.min(...ys) - 1; y <= maxY; y++) for (let x = Math.min(...xs) - 1; x <= maxX; x++) {
    const key = `${x},${y}`, rng = new Rng((seed ^ Math.imul(x + 50, 73856093) ^ Math.imul(y + 50, 19349663)) >>> 0), parcel = own.get(key) ?? -1;
    const wild = rng.pick(["RUNG", "RUNG", "RUNG", "HO", "NUI_DA", "DONG_CO"]);
    // Núi ở phía trước sẽ che làng nên chỉ để phía sau.
    out.set(key, { x, y, parcel, variant: rng.int(3) + 1, terrain: parcel >= 0 ? "DONG_CO" : wild === "NUI_DA" && (x === maxX || y === maxY) ? "RUNG" : wild });
  }
  return [...out.values()].sort((a, b) => a.x + a.y - b.x - b.y || a.x - b.x);
}
/** Ô nhỏ toàn cục của ô đất thứ k. */
export function cellXY(k: number): [number, number] {
  const [px, py] = parcelAt(Math.floor(k / 100));
  return [px * SIDE + (k % SIDE), py * SIDE + (Math.floor(k / SIDE) % SIDE)];
}
/** Ô đất thứ mấy ở tọa độ ô nhỏ; -1 nếu ngoài đất bộ lạc. */
export function cellAt(parcels: readonly (readonly number[])[], i: number, j: number): number {
  const px = Math.floor(i / SIDE), py = Math.floor(j / SIDE), n = parcels.findIndex((p) => p[0] === px && p[1] === py);
  return n < 0 ? -1 : n * 100 + (j - py * SIDE) * SIDE + (i - px * SIDE);
}

export type Look = "child" | "elder" | "farm" | "gather" | "build" | "guard" | "qi" | "foundation" | "core" | "nascent" | "divine";
export type JobKey = "farm" | "gather" | "build" | "guard";
export const JOB_KEYS: readonly JobKey[] = ["farm", "gather", "build", "guard"];
interface Crowd { population: { total: number; children: number; realms: readonly number[] }; hands: Record<JobKey, number> }
export const MAX_WALKERS = 140;
/** Vài chục đến 140 người đại diện, giữ gần đúng tỉ lệ nghề, tuổi và người tu luyện. */
export function crowd(v: Crowd): Look[] {
  const { total: people, children, realms } = v.population; if (!people) return [];
  const total = Math.min(MAX_WALKERS, people, 14 + Math.floor(Math.sqrt(people) * 1.8)), out: Look[] = [];
  const add = (look: Look, count: number, max = total) => { const n = count > 0 ? Math.min(max, count, Math.max(1, Math.round((total * count) / people))) : 0; for (let k = 0; k < n; k++) out.push(look); };
  // Người tu cao rất ít nên luôn được vẽ ít nhất một người.
  add("divine", realms[5] ?? 0, 6); add("nascent", realms[4] ?? 0, 6); add("core", realms[3] ?? 0, 10); add("foundation", realms[2] ?? 0); add("qi", realms[1] ?? 0);
  add("child", children); for (const job of JOB_KEYS) add(job, v.hands[job]);
  add("elder", people - children - JOB_KEYS.reduce((n, k) => n + v.hands[k], 0));
  return out.slice(0, MAX_WALKERS);
}
/** Kéo một thanh nghề: ba nghề kia co giãn theo tỉ lệ đang có, tổng luôn đúng 100. */
export function balance(jobs: Record<JobKey, number>, key: JobKey, value: number): Record<JobKey, number> {
  const v = Math.max(0, Math.min(100, Math.round(value))), keys = JOB_KEYS.filter((k) => k !== key);
  const rest = 100 - v, sum = keys.reduce((n, k) => n + jobs[k], 0), out = { ...jobs, [key]: v };
  let left = rest;
  for (const k of keys) { out[k] = Math.floor(sum ? (rest * jobs[k]) / sum : rest / 3); left -= out[k]; }
  for (const k of [...keys].sort((a, b) => jobs[b] - jobs[a])) if (left > 0) { out[k]++; left--; }
  return out;
}

/** Không đi qua mép nằm giữa hai ô nước. Tìm đường một lần khi chọn đích. */
export function roadPath(i: number, j: number, ti: number, tj: number, wet: (x: number,y: number) => boolean, side:number=SIDE): [number, number][] {
  const x0 = Math.floor(i/side)*side, y0 = Math.floor(j/side)*side;
  const index = (x: number,y: number) => (y-y0)*side+x-x0;
  const todo: [number,number][] = [[i,j]], back = new Map<number,number>([[index(i,j),-1]]);
  for (let k=0;k<todo.length;k++) {
    const [x,y] = todo[k]!;
    if (x === ti && y === tj) {
      const out: [number,number][] = [];
      while (k>0) { out.push(todo[k]!); k = back.get(index(...todo[k]!))!; }
      return out.reverse();
    }
    for (const [a,b] of [[x+1,y],[x-1,y],[x,y+1],[x,y-1]] as const) {
      if (a<=x0 || b<=y0 || a>=x0+side || b>=y0+side || back.has(index(a,b))) continue;
      const u = Math.min(x,a), v = Math.min(y,b);
      if (wet(u,v) && wet(u-Number(a===x),v-Number(b===y))) continue;
      back.set(index(a,b),k); todo.push([a,b]);
    }
  }
  return [];
}
