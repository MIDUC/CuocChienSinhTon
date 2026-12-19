import { Rng } from "./rng.js";

/**
 * Lưới ô nhỏ bên trong một ô đất: GRID × GRID ô. Chỉ số ô nhỏ = cy * GRID + cx.
 * Trên bản đồ isometric, cx chạy theo trục a (từ đỉnh trên xuống góc phải), cy theo trục b (đỉnh trên xuống góc trái).
 */
export const GRID = 10;
export const CELLS = GRID * GRID;

/** Cỡ cạnh khối theo hạng công trình. */
export const TIER_SIZE: Record<string, number> = { "Thường": 3, "Đặc biệt": 4, "Huyền thoại": 5 };
export const TIER_MAX_LEVEL: Record<string, number> = { "Thường": 3, "Đặc biệt": 4, "Huyền thoại": 5 };

export const PLOT_BUILDING = 0;
export const PLOT_NEST = 1;

export interface Plot {
  id: number;
  kind: number; // PLOT_BUILDING | PLOT_NEST
  code: string; // CTxxx / XDxxx / TOxxx
  cx: number;
  cy: number;
  size: number; // cạnh khối vuông
  owner: number; // tổ: speciesId; công trình: 0
  level: number;
  mark: number; // tổ: nhịp bắt đầu bỏ hoang (-1 nếu đang dùng); công trình: dự phòng
  since?: number; // nhịp dựng (tổ) / lên cấp gần nhất
  work?: number; // điểm lao động tích để lên cấp tổ
}

/** Số nguyên mỗi plot khi lưu phẳng (mã lưu riêng ở mảng chuỗi). Chỉ thêm vào cuối. */
export const PLOT_INTS = 10;
export function packPlots(plots: Plot[]): { ints: number[]; codes: string[] } {
  const ints: number[] = [], codes: string[] = [];
  for (const p of plots) { ints.push(p.id, p.kind, p.cx, p.cy, p.size, p.owner, p.level, p.mark, p.since ?? 0, p.work ?? 0); codes.push(p.code); }
  return { ints, codes };
}
export function unpackPlots(ints: ArrayLike<number> | null | undefined, codes: ArrayLike<string> | null | undefined): Plot[] {
  const out: Plot[] = [];
  if (!ints || !codes) return out;
  // Bản lưu cũ 8 số mỗi plot vẫn đọc được: suy ra bước từ độ dài.
  const stride = codes.length ? Math.floor(ints.length / codes.length) : PLOT_INTS;
  for (let k = 0; k < codes.length; k++) {
    const o = k * stride;
    const p: Plot = { id: ints[o]!, kind: ints[o + 1]!, cx: ints[o + 2]!, cy: ints[o + 3]!, size: ints[o + 4]!, owner: ints[o + 5]!, level: ints[o + 6]!, mark: ints[o + 7]!, code: codes[k]! };
    if (stride > 8) { p.since = ints[o + 8]!; p.work = ints[o + 9]!; }
    out.push(p);
  }
  return out;
}

export const WATER = new Set(["HO", "BIEN_SAU", "DAM_LAY"]);
export const MOUNTAIN = new Set(["NUI_DA", "NUI_CAO", "HANG_TOI", "HANG_PHA_LE", "NUI_LUA"]);
const FOREST = new Set(["RUNG", "RUNG_NAM"]);

/** Hướng nối với ô kề cùng loại (nước–nước, núi–núi). i là trục x ô lớn, j là trục y. */
export const LINK_I0 = 1, LINK_I1 = 2, LINK_J0 = 4, LINK_J1 = 8, LINK_D00 = 16, LINK_D10 = 32, LINK_D01 = 64, LINK_D11 = 128;
const linkClass = (terrain: string): number => WATER.has(terrain) ? 1 : MOUNTAIN.has(terrain) ? 2 : 0;
const countSides = (links: number) => (links & 1) + (links >> 1 & 1) + (links >> 2 & 1) + (links >> 3 & 1);

/** Mặt nạ nối của ô `tile` với các ô kề cùng loại trong danh sách (cả 4 cạnh và 4 góc). */
export function terrainLinks(tiles: readonly { id: number; terrain: string; x?: number; y?: number }[], tile: { terrain: string; x?: number; y?: number }): number {
  const cls = linkClass(tile.terrain);
  if (!cls) return 0;
  const x = tile.x ?? 0, y = tile.y ?? 0;
  const same = (dx: number, dy: number) => tiles.some((t) => (t.x ?? 0) === x + dx && (t.y ?? 0) === y + dy && linkClass(t.terrain) === cls);
  let m = 0;
  for (const [dx, dy, bit] of [[-1, 0, LINK_I0], [1, 0, LINK_I1], [0, -1, LINK_J0], [0, 1, LINK_J1], [-1, -1, LINK_D00], [1, -1, LINK_D10], [-1, 1, LINK_D01], [1, 1, LINK_D11]] as const) if (same(dx, dy)) m |= bit;
  return m;
}

const terrainSeed = (terrain: string, tileId: number) => (Math.imul(tileId + 1, 0x9e3779b1) ^ terrain.length * 7919) >>> 0;
/** Đỉnh núi [tâm i, tâm j, bán kính² ×4]. Nối với núi kề: thêm sống núi chạy ra cạnh đó; nối ≥2 cạnh: đỉnh chính to và cao hơn. */
function peaksWith(rng: Rng, links: number): [number, number, number][] {
  const big = countSides(links) >= 2 ? 12 : 0;
  const out: [number, number, number][] = [[4, 6, 18 + rng.int(6) + big], [7, 4, 14 + rng.int(6) + big]];
  if (links & LINK_I1) out.push([8, 5, 22], [6, 5, 26]);
  if (links & LINK_I0) out.push([2, 5, 22], [4, 5, 26]);
  if (links & LINK_J1) out.push([5, 8, 22], [5, 6, 26]);
  if (links & LINK_J0) out.push([5, 2, 22], [5, 4, 26]);
  return out;
}
export const mountainPeaks = (terrain: string, tileId: number, links = 0): [number, number, number][] => peaksWith(new Rng(terrainSeed(terrain, tileId)), links);

/**
 * Ô nhỏ không xây được theo địa hình (1 = chặn). Hàm thuần, xác định theo (loại ô, id ô, mặt nạ nối):
 * hồ chặn vùng nước giữa ô, núi chặn chân các đỉnh núi, rừng chặn gốc cây lớn, bãi biển chặn dải nước mép trên.
 * Hai ô nước kề nhau nối bằng kênh rộng 4 ô nhỏ thành sông; bốn ô nước liền nhau lấp góc thành một hồ lớn.
 * Ô núi kề nhau nối sống núi thành dãy.
 * Đây là địa hình gốc, chưa tính chỗ người chơi tự vẽ: dùng `blockedCells` trong landform.ts.
 */
export function baseBlocked(terrain: string, tileId: number, links = 0): Uint8Array {
  const out = new Uint8Array(CELLS);
  const rng = new Rng(terrainSeed(terrain, tileId));
  const disc = (ci: number, cj: number, r4: number) => {
    // (2i+1-2ci)² + (2j+1-2cj)² ≤ r4 : so sánh theo nửa ô để chỉ dùng số nguyên.
    for (let j = 0; j < GRID; j++) for (let i = 0; i < GRID; i++) {
      const di = 2 * i + 1 - 2 * ci, dj = 2 * j + 1 - 2 * cj;
      if (di * di + dj * dj <= r4) out[j * GRID + i] = 1;
    }
  };
  const rect = (i0: number, j0: number, i1: number, j1: number) => { for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) out[j * GRID + i] = 1; };
  if (WATER.has(terrain)) {
    disc(5, 5, 52 + rng.int(12));
    if (countSides(links) >= 3) disc(5, 5, 100);
    if (links & LINK_I1) rect(5, 3, 9, 6);
    if (links & LINK_I0) rect(0, 3, 4, 6);
    if (links & LINK_J1) rect(3, 5, 6, 9);
    if (links & LINK_J0) rect(3, 0, 6, 4);
    const corner = (s1: number, s2: number, d: number) => (links & s1) && (links & s2) && (links & d);
    if (corner(LINK_I0, LINK_J0, LINK_D00)) rect(0, 0, 4, 4);
    if (corner(LINK_I1, LINK_J0, LINK_D10)) rect(5, 0, 9, 4);
    if (corner(LINK_I0, LINK_J1, LINK_D01)) rect(0, 5, 4, 9);
    if (corner(LINK_I1, LINK_J1, LINK_D11)) rect(5, 5, 9, 9);
  } else if (MOUNTAIN.has(terrain)) { for (const [ci, cj, r4] of peaksWith(rng, links)) disc(ci, cj, r4); for (let k = 0; k < 3; k++) out[rng.int(CELLS)] = 1; }
  else if (FOREST.has(terrain)) for (let k = 0; k < 10; k++) out[rng.int(CELLS)] = 1;
  else if (terrain === "BAI_BIEN") for (let j = 0; j < 3; j++) for (let i = 0; i < GRID; i++) out[j * GRID + i] = 1;
  return out;
}

/** Bản đồ chiếm chỗ: 0 = trống, còn lại = id plot. */
export function occupancy(plots: readonly Plot[], ignoreId = -1): Int32Array {
  const occ = new Int32Array(CELLS);
  for (const p of plots) {
    if (p.id === ignoreId) continue;
    for (let j = p.cy; j < p.cy + p.size; j++) for (let i = p.cx; i < p.cx + p.size; i++) if (i < GRID && j < GRID) occ[j * GRID + i] = p.id;
  }
  return occ;
}

/** Khối size×size đặt tại (cx, cy) có nằm trọn trong lưới, không đè ô bị chặn hay plot khác không. */
export function fits(blocked: Uint8Array, plots: readonly Plot[], cx: number, cy: number, size: number, ignoreId = -1): boolean {
  if (!Number.isInteger(cx) || !Number.isInteger(cy) || cx < 0 || cy < 0 || cx + size > GRID || cy + size > GRID) return false;
  const occ = occupancy(plots, ignoreId);
  for (let j = cy; j < cy + size; j++) for (let i = cx; i < cx + size; i++) if (blocked[j * GRID + i] || occ[j * GRID + i]) return false;
  return true;
}

/**
 * Tìm chỗ trống cho khối size×size. Không có rng: chỗ đầu tiên theo thứ tự quét.
 * Có rng: chọn ngẫu nhiên (theo seed) trong các chỗ gần tâm nhất, dùng cho tổ của sinh vật.
 */
export function findSpot(blocked: Uint8Array, plots: readonly Plot[], size: number, rng?: Rng): [number, number] | null {
  const spots: [number, number, number][] = [];
  for (let cy = 0; cy + size <= GRID; cy++) for (let cx = 0; cx + size <= GRID; cx++) {
    if (!fits(blocked, plots, cx, cy, size)) continue;
    if (!rng) return [cx, cy];
    const dx = 2 * cx + size - GRID, dy = 2 * cy + size - GRID;
    spots.push([cx, cy, dx * dx + dy * dy]);
  }
  if (!spots.length) return null;
  spots.sort((a, b) => a[2] - b[2] || a[1] - b[1] || a[0] - b[0]);
  const near = spots.slice(0, Math.min(8, spots.length));
  const pick = near[rng!.int(near.length)]!;
  return [pick[0], pick[1]];
}
