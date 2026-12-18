import { CELLS, GRID, MOUNTAIN, WATER, baseBlocked, mountainPeaks } from "./plots.js";

/**
 * Địa hình ô nhỏ người chơi tự vẽ (T28): độ cao từng ô nhỏ, nước, nguồn nước.
 * Nước từ nguồn chảy xuống dốc theo ô thấp nhất kề bên; chỗ nước rơi xuống bậc thấp hơn là thác.
 * Toàn số nguyên, xác định: cùng (loại ô, id, mặt nạ nối, edits) cho cùng kết quả ở máy chủ và client.
 */
export const LEVEL_MAX = 12;
/** Ô nhỏ chưa vẽ: giữ địa hình gốc. */
export const EDIT_NONE = -1;
export const CELL_LAND = 0, CELL_WATER = 1, CELL_SPRING = 2;
/** Nước trong `Landform.water`: 0 khô, 1 nước đứng, 2 nguồn, 3 dòng chảy. */
export const W_NONE = 0, W_STILL = 1, W_SPRING = 2, W_FLOW = 3;
export const FLOW_STEPS = 40;
export const SPRING_MAX = 3;

export const encodeCell = (level: number, kind: number): number => level * 4 + kind;
export const cellLevel = (code: number): number => code >> 2;
export const cellKind = (code: number): number => code & 3;

export interface Landform {
  level: Uint8Array;   // 0..LEVEL_MAX, mỗi bậc cao 4 điểm ảnh
  water: Uint8Array;   // W_*
  blocked: Uint8Array; // 1 = không đặt công trình/tổ
  /** Ô có cây hoặc đá của địa hình gốc (chưa bị vẽ đè). */
  obstacle: Uint8Array;
}

/** Bậc núi gốc theo khoảng cách tới đỉnh: e = r4+4-d², bậc = (3+1,05e)/4, tối thiểu 1. */
function mountainLevel(i: number, j: number, peaks: [number, number, number][]): number {
  let e = 0;
  for (const [ci, cj, r4] of peaks) { const di = 2 * i + 1 - 2 * ci, dj = 2 * j + 1 - 2 * cj; e = Math.max(e, r4 + 4 - (di * di + dj * dj)); }
  return Math.max(1, Math.min(LEVEL_MAX, Math.floor((300 + e * 105) / 400)));
}

/** Địa hình gốc (chưa vẽ). */
export function baseLandform(terrain: string, tileId: number, links = 0): Landform {
  const blocked = baseBlocked(terrain, tileId, links), level = new Uint8Array(CELLS), water = new Uint8Array(CELLS), obstacle = new Uint8Array(CELLS);
  const isWater = WATER.has(terrain), isMountain = MOUNTAIN.has(terrain), peaks = isMountain ? mountainPeaks(terrain, tileId, links) : [];
  for (let k = 0; k < CELLS; k++) {
    if (!blocked[k]) continue;
    if (isWater) water[k] = W_STILL;
    else if (isMountain) level[k] = mountainLevel(k % GRID, Math.floor(k / GRID), peaks);
    else obstacle[k] = 1;
  }
  return { level, water, blocked, obstacle };
}

const NEIGHBORS: [number, number][] = [[1, 0], [0, 1], [-1, 0], [0, -1]];

/** Địa hình sau khi áp `edits` (mảng 100 số, EDIT_NONE = giữ gốc) và cho nước từ nguồn chảy. */
export function landform(terrain: string, tileId: number, links = 0, edits?: readonly number[]): Landform {
  const lf = baseLandform(terrain, tileId, links);
  if (edits?.length) {
    for (let k = 0; k < CELLS; k++) {
      const e = edits[k] ?? EDIT_NONE;
      if (e < 0) continue;
      const kind = cellKind(e);
      lf.level[k] = Math.min(LEVEL_MAX, cellLevel(e)); lf.obstacle[k] = 0;
      lf.water[k] = kind === CELL_WATER ? W_STILL : kind === CELL_SPRING ? W_SPRING : W_NONE;
    }
    flow(lf);
  }
  for (let k = 0; k < CELLS; k++) lf.blocked[k] = lf.water[k] || lf.level[k] || lf.obstacle[k] ? 1 : 0;
  return lf;
}

/**
 * Nước chảy từ mỗi nguồn: mỗi bước sang ô kề thấp nhất không cao hơn ô hiện tại (hoà: thứ tự phải, dưới, trái, trên).
 * Dừng khi gặp nước đứng/dòng khác, khi bốn bên đều cao hơn (đọng thành vũng), hoặc sau FLOW_STEPS bước.
 * Trên mặt phẳng chỉ đi tiếp tối đa 6 ô rồi đọng lại.
 */
function flow(lf: Landform): void {
  for (let s = 0; s < CELLS; s++) {
    if (lf.water[s] !== W_SPRING) continue;
    let cur = s, flat = 0;
    const seen = new Set<number>([s]);
    for (let step = 0; step < FLOW_STEPS; step++) {
      const ci = cur % GRID, cj = Math.floor(cur / GRID);
      let best = -1, bestLevel = 999;
      for (const [di, dj] of NEIGHBORS) {
        const i = ci + di, j = cj + dj;
        if (i < 0 || j < 0 || i >= GRID || j >= GRID) continue;
        const k = j * GRID + i;
        if (seen.has(k) || lf.level[k]! > lf.level[cur]!) continue;
        if (lf.level[k]! < bestLevel) { best = k; bestLevel = lf.level[k]!; }
      }
      if (best < 0) break;
      if (bestLevel === lf.level[cur]) { if (++flat > 6) break; } else flat = 0;
      seen.add(best);
      if (lf.water[best]) break; // nhập vào nước có sẵn
      lf.water[best] = W_FLOW; lf.obstacle[best] = 0;
      cur = best;
    }
  }
}

/** Ô nhỏ không xây được (gồm cả phần người chơi đã vẽ). */
export const blockedCells = (terrain: string, tileId: number, links = 0, edits?: readonly number[]): Uint8Array => landform(terrain, tileId, links, edits).blocked;

/** Đếm ô nước và tổng bậc nâng mà người chơi tạo thêm so với gốc, để tính tài nguyên ô. */
export function landformGain(terrain: string, tileId: number, links = 0, edits?: readonly number[]): { water: number; raised: number; falls: number } {
  if (!edits?.length) return { water: 0, raised: 0, falls: 0 };
  const a = baseLandform(terrain, tileId, links), b = landform(terrain, tileId, links, edits);
  let water = 0, raised = 0, falls = 0;
  for (let k = 0; k < CELLS; k++) {
    water += (b.water[k] ? 1 : 0) - (a.water[k] ? 1 : 0);
    raised += b.level[k]! - a.level[k]!;
    if (b.water[k]) { const i = k % GRID, j = Math.floor(k / GRID); for (const [di, dj] of NEIGHBORS) { const x = i + di, y = j + dj; if (x >= 0 && y >= 0 && x < GRID && y < GRID && b.water[y * GRID + x] && b.level[y * GRID + x]! < b.level[k]!) { falls++; break; } } }
  }
  return { water, raised, falls };
}
