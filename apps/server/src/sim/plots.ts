import { PLOT_BUILDING, PLOT_NEST, blockedCells, findSpot, terrainLinks, type Plot } from "@gameque/shared";
import type { Tile } from "./types.js";

/** Ô có công trình mã `code` không (một ô có thể có nhiều công trình trên lưới ô nhỏ). */
export function hasBuilding(tile: Tile | undefined, code: string): boolean {
  return !!tile && (tile.building === code || !!tile.plots?.some((p) => p.kind === PLOT_BUILDING && p.code === code));
}
/** Cấp cao nhất của công trình `code` trên ô (0 nếu không có). */
export function buildingLevel(tile: Tile | undefined, code: string): number {
  if (!tile) return 0;
  let lv = tile.building === code ? 1 : 0;
  for (const p of tile.plots ?? []) if (p.kind === PLOT_BUILDING && p.code === code && p.level > lv) lv = p.level;
  return lv;
}
/** Hệ số tác dụng theo cấp (%): mỗi cấp thêm +30% so với cấp 1. */
export const levelScale = (level: number): number => level <= 0 ? 0 : 100 + 30 * (level - 1);
export const buildingPlots = (tile: Tile): Plot[] => (tile.plots ?? []).filter((p) => p.kind === PLOT_BUILDING);
export const nestPlots = (tile: Tile): Plot[] => (tile.plots ?? []).filter((p) => p.kind === PLOT_NEST);
export const nextPlotId = (tile: Tile): number => (tile.plots ?? []).reduce((m, p) => Math.max(m, p.id), 0) + 1;
/** Ô nhỏ bị chặn của ô lớn; truyền `tiles` của lãnh thổ để nước/núi nối với ô kề (sông, dãy núi). */
export const tileBlocked = (tile: Tile, tiles?: readonly Tile[]): Uint8Array => blockedCells(tile.terrain, tile.id, tiles ? terrainLinks(tiles, tile) : 0, tile.edits);

/** Dữ liệu cũ chỉ có `building`: đặt nó vào khối trống đầu tiên rồi bỏ trường cũ. */
export function migrateLegacyBuilding(tile: Tile, size: number): void {
  if (!tile.building) return;
  const plots = tile.plots ??= [];
  if (!plots.some((p) => p.kind === PLOT_BUILDING && p.code === tile.building)) {
    const blocked = tileBlocked(tile);
    let spot = findSpot(blocked, plots, size);
    // Ô hồ/núi có thể không còn khối đủ to: bỏ qua ô chặn để không mất công trình người chơi đã có.
    if (!spot) spot = findSpot(new Uint8Array(blocked.length), plots, size) ?? [0, 0];
    plots.push({ id: nextPlotId(tile), kind: PLOT_BUILDING, code: tile.building, cx: spot[0], cy: spot[1], size, owner: 0, level: 1, mark: -1, since: 0, work: 0 });
  }
  tile.building = undefined;
}
