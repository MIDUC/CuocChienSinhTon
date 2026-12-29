/** Đất: địa hình từng ô, linh mạch, và sức của công trình. Ô thứ k thuộc mảnh floor(k/100); cột k % 10, hàng floor(k/10) % 10. */
import { Rng } from "@gameque/shared";
import { B, BUILDINGS, FIRST_SITE, HOMES, PATHS, isHome, type BuildingRow, type EffectKey } from "./catalog.js";
import * as R from "./rules.js";

/** Tọa độ mảnh thứ n, xoắn ốc quanh mảnh đầu nên mảnh mới luôn kề đất cũ. */
export function parcelAt(n: number): [number, number] {
  let x = 0, y = 0, dx = 1, dy = 0, run = 1, left = 1, turns = 0;
  for (let k = 0; k < n; k++) {
    x += dx; y += dy;
    if (--left === 0) { [dx, dy] = [-dy, dx]; if (++turns % 2 === 0) run++; left = run; }
  }
  return [x, y];
}
const SIDE = 10, LAST = R.TIERS.at(-1)!.parcels * R.PARCEL_CELLS;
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

/** Ô trống bằng 0. Giữ nguyên 24 bit thấp của bản cũ, hai bit tiếp theo lưu hướng. */
const FACING = 1 << 24;
export const cellFacing = (cell: number): number => (cell >>> 24) & 3;
export const pack = (id: number, grade: number, level: number, facing = 0): number => (facing & 3) * FACING + id * 64 + grade * 8 + level;
export const cellId = (cell: number): number => (cell & (FACING - 1)) >> 6;
export const cellGrade = (cell: number): number => (cell >> 3) & 7;
export const cellLevel = (cell: number): number => cell & 7;
const share = (n: number, pct: number) => Math.floor((n * pct) / 100);

export interface Parcel { terrain: readonly number[]; veins: readonly number[] }
const known = new Map<string, Parcel>();
/** Địa hình suy ra từ seed nên không cần lưu: khoảng 60% đồng bằng, 20% nước, 20% núi, và 3–5 ô linh mạch. */
export function parcelOf(seed: number, n: number): Parcel {
  const key = `${seed}:${n}`, old = known.get(key);
  if (old) return old;
  const rng = new Rng((seed ^ Math.imul(n + 1, 0x632be5ab)) >>> 0), terrain = Array<number>(R.PARCEL_CELLS).fill(0);
  // Nước và núi mọc thành cụm từ vài ô gốc.
  for (const kind of [1, 2]) {
    let left = rng.range(17, 23), guard = 0;
    while (left > 0 && guard++ < 2000) {
      const at = rng.int(R.PARCEL_CELLS), x = at % 10, y = Math.floor(at / 10);
      if (terrain[at]) continue;
      const beside = [x > 0 && at - 1, x < 9 && at + 1, y > 0 && at - 10, y < 9 && at + 10].some((k) => k !== false && terrain[k] === kind);
      if (beside || rng.int(40) === 0) { terrain[at] = kind; left--; }
    }
  }
  const veins: number[] = [], count = rng.range(3, 5);
  while (veins.length < count) { const at = rng.int(R.PARCEL_CELLS); if (terrain[at] !== 1 && !veins.includes(at)) veins.push(at); }
  const out = { terrain, veins: veins.sort((a, b) => a - b) };
  if (known.size > 2000) known.clear();
  known.set(key, out);
  return out;
}
export const terrainAt = (seed: number, at: number): number => parcelOf(seed, Math.floor(at / R.PARCEL_CELLS)).terrain[at % R.PARCEL_CELLS]!;
export const isVein = (seed: number, at: number): boolean => parcelOf(seed, Math.floor(at / R.PARCEL_CELLS)).veins.includes(at % R.PARCEL_CELLS);
export const fits = (b: BuildingRow, terrain: number): boolean => !b.site || b.site === terrain + 1;

const MA = PATHS.indexOf("Ma"), HOLY = [PATHS.indexOf("Phật"), PATHS.indexOf("Nho")];
const onPath = (b: BuildingRow, p: number) => Array.isArray(b.path) && b.path.includes(p);
const clash = (a: BuildingRow, b: BuildingRow) => onPath(a, MA) && HOLY.some((p) => onPath(b, p));
/** % thưởng hoặc phạt vì các ô kề. */
export function nearPct(cells: readonly number[], at: number, b: BuildingRow, near=neighbours(at)): number {
  let pct = 0;
  for (const k of near) {
    const other = cells[k] ? BUILDINGS.get(cellId(cells[k]!)) : undefined;
    if (!other) continue;
    if (clash(b, other) || clash(other, b)) pct -= R.NEAR_CLASH_PCT; else if (other.group === b.group) pct += R.NEAR_SAME_PCT;
  }
  return pct;
}
/** Vị trí ô → % sức nhờ phẩm, ô kề, bộ công trình và trùng loại. Nhà ở và ruộng không bị giảm vì trùng loại. */
export function strengths(cells: readonly number[],lots: readonly Lot[]=[]): number[] {
  const links=lots.length?lotLinks(cells.length,lots):undefined;
  const out = Array<number>(cells.length).fill(0), same = new Map<number, number[]>(), kinds = new Map<string, Set<number>>();
  const setKey = (at: number, b: BuildingRow) => `${Math.floor(at / R.PARCEL_CELLS)}:${b.group}`;
  cells.forEach((cell, at) => {
    const b = cell ? BUILDINGS.get(cellId(cell)) : undefined;
    if (!b) return;
    const key = setKey(at, b), set = kinds.get(key); if (set) set.add(b.id); else kinds.set(key, new Set([b.id]));
  });
  cells.forEach((cell, at) => {
    const b = cell ? BUILDINGS.get(cellId(cell)) : undefined;
    if (!b) return;
    out[at] = share(R.GRADE_PCT[cellGrade(cell)]!, Math.max(25, 100 + nearPct(cells, at, b,links?.[at]) + (kinds.get(setKey(at, b))!.size >= R.SET_KINDS ? R.SET_PCT : 0)));
    if (isHome(b) || b.id === B.field || b.id === B.terrace) return;
    const list = same.get(b.id); if (list) list.push(at); else same.set(b.id, [at]);
  });
  const rank = (at: number) => out[at]! * R.SCALE[cellLevel(cells[at]!) - 1]!;
  for (const list of same.values()) if (list.length > R.SAME_KIND_FULL) list.sort((a, b) => rank(b) - rank(a) || a - b).slice(R.SAME_KIND_FULL).forEach((at) => { out[at] = share(out[at]!, R.SAME_KIND_PCT); });
  return out;
}

export interface Tally {
  /** Số gia đình ở được. */
  homes: number;
  /** Số người từng tác dụng phục vụ được. Công trình tu luyện tính riêng ở `speed`. */
  served: Partial<Record<EffectKey, number>>;
  /** Theo hệ; phần tử cuối là loại dùng cho mọi hệ. */
  slots: number[]; speed: number[]; breaks: number[];
  /** Hệ nào tu được. Luôn mở cả mười hệ; giữ lại cho màn hình và bản lưu cũ. */
  open: boolean[];
  tuSites: number; mansions: number; meters: number;
}
/** Cộng tác dụng của cả bộ lạc. `runs` là % đang chạy của từng ô: chưa có người quản lý hoặc thiếu hàng thì 0. */
export function tally(seed: number, cells: readonly number[], runs: readonly number[], power: readonly number[] = strengths(cells), lots: readonly Lot[]=[]): Tally {
  const zero = () => Array<number>(PATHS.length + 1).fill(0);
  // Ai có linh căn cũng tu được ngay, không cần chỗ tu: mọi hệ luôn mở.
  const out: Tally = { homes: 0, served: {}, slots: zero(), speed: zero(), breaks: zero(), open: PATHS.map(() => true), tuSites: 0, mansions: 0, meters: 0 };
  cells.forEach((cell, at) => {
    const b = cell ? BUILDINGS.get(cellId(cell)) : undefined;
    if (!b) return;
    out.homes += HOMES.get(b.id) ?? 0;
    if (b.id === B.mansion) out.mansions++;
    if (b.id === B.garden) { out.served.dan_tam = (out.served.dan_tam ?? 0) + R.SERVE[0]!; return; }
    if (isHome(b)) return;
    if (b.path) out.tuSites++;
    const level = cellLevel(cell) - 1, pct = share(power[at]!, runs[at] ?? 0), paths = b.path === "all" ? [PATHS.length] : b.path ?? [];
    if (!pct) return;
    if (b.id === B.meter) out.meters++;
    if (b.effect === "cho_tu") {
      const n = share((b.path !== "all" && FIRST_SITE.includes(b.id) ? R.FIRST_SLOTS : R.MAIN_SLOTS)[level]! * ((at<cells.length-lots.length*25 || lots[Math.floor((at-cells.length+lots.length*25)/25)]?.[2]) && isVein(seed, at) ? R.VEIN_TIMES : 1), pct);
      for (const p of paths) out.slots[p]! += n;
    } else if (b.effect === "toc_do_tu" || b.effect === "dot_pha") {
      const list = b.effect === "toc_do_tu" ? out.speed : out.breaks;
      for (const p of paths) list[p]! += share(Math.floor(R.SERVE[level]! / R.TU_SERVE_DIV) * ((at<cells.length-lots.length*25 || lots[Math.floor((at-cells.length+lots.length*25)/25)]?.[2]) && isVein(seed, at) ? R.VEIN_TIMES : 1), pct);
    } else out.served[b.effect] = (out.served[b.effect] ?? 0) + share(R.SERVE[level]!, pct);
  });
  return out;
}
/** Gỗ, đá, công để đưa công trình lên cấp `level` (1 là xây mới). */
export function costOf(b: BuildingRow, level: number): { wood: number; stone: number; work: number } {
  // Duc 28/12: đặt thẻ (cấp 1) không tốn vật liệu, chỉ nâng cấp mới tốn.
  if (level===1) return {wood:0,stone:0,work:0};
  const [wood, stone, work] = isHome(b) ? R.HOME_COST : R.COST[level - 1]!, k = b.id === B.apartment ? R.APARTMENT_COST_TIMES : 1;
  return { wood: wood * k, stone: stone * k, work: work * k };
}

// Mảnh gốc 10×10 giữ nguyên chỉ mục. Phần mở rộng nối thêm 25 ô, không di chuyển nhà cũ.
export type Lot = [x:number,y:number,automatic:number];
export const LOT_SIZE=25;
export function lotXY(at:number,total:number,lots:readonly Lot[]):[number,number] {
  const local=at-(total-lots.length*LOT_SIZE);
  if(local<0){
    const [x,y]=parcelAt(Math.floor(at/100));
    return [x*10+at%10,y*10+Math.floor(at/10)%10];
  }
  const [x,y]=lots[Math.floor(local/25)]!;
  return [x*5+local%5,y*5+Math.floor(local/5)%5];
}
export function openEdges(base:number,lots:readonly Lot[]) {
  const occupied=new Map<string,[number,number]>(), edges=new Map<string,[number,number]>();
  for(let n=0;n<base;n++){
    const [x,y]=parcelAt(n);
    for(let k=0;k<4;k++){
      const pair:[number,number]=[x*2+k%2,y*2+Math.floor(k/2)];
      occupied.set(pair.join(),pair);
    }
  }
  for(const [x,y] of lots)occupied.set(x+","+y,[x,y]);
  for(const [x,y] of occupied.values())for(const pair of [[x+1,y],[x,y+1],[x-1,y],[x,y-1]] as [number,number][]){
    if(!occupied.has(pair.join()))edges.set(pair.join(),pair);
  }
  return [...edges.values()];
}
function lotLinks(total:number,lots:readonly Lot[]) {
  const spots=Array.from({length:total},(_,i)=>lotXY(i,total,lots));
  const index=new Map(spots.map(([x,y],k)=>[x+","+y,k]));
  return spots.map(([x,y])=>[[x+1,y],[x,y+1],[x-1,y],[x,y-1]].flatMap(pair=>index.get(pair.join())??[]));
}
