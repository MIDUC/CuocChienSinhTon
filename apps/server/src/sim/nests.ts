import { PLOT_NEST, Rng, TICKS_PER_YEAR, findSpot, type GameConfig } from "@gameque/shared";
import { dietOf } from "./diet.js";
import { nextPlotId, tileBlocked } from "./plots.js";
import type { Individual, Territory, Tile } from "./types.js";

export const NEST_NAMES: Record<string, string> = {
  TO001: "Tổ cỏ", TO002: "Hang đá", TO003: "Hang xương", TO004: "Nhà que", TO005: "Tổ trên cây", TO006: "Tổ nước",
};
/** Đàn phải ở trên ô bấy nhiêu nhịp mới dựng tổ; tổ bỏ hoang bấy nhiêu nhịp thì sập. */
export const NEST_SETTLE_TICKS = TICKS_PER_YEAR;
export const NEST_RUIN_TICKS = TICKS_PER_YEAR;
/** Đàn tối thiểu để dựng tổ. */
export const NEST_MIN_GROUP = 2;
/** Có tổ của đàn mình trên ô: sát thương môi trường mùa đông giảm 10%. */
export const NEST_WINTER_SHELTER = 10;

const MOUNTAIN = new Set(["NUI_DA", "NUI_CAO", "HANG_TOI", "NUI_LUA"]);
const FOREST = new Set(["RUNG", "RUNG_NAM"]);
const WATER = new Set(["HO", "BIEN_SAU", "DAM_LAY", "BAI_BIEN"]);

/** Loại tổ theo chế độ ăn và nơi ở (T27 sẽ thêm Nhà que theo gene xã hội). */
export function nestCode(cfg: GameConfig, sample: Individual, tile: Tile): string {
  const sources = new Set(dietOf(cfg, sample.genes).map((d) => d.source));
  if (sources.has("THIT")) return "TO003";
  if (sources.has("DA") || MOUNTAIN.has(tile.terrain)) return "TO002";
  if (FOREST.has(tile.terrain)) return "TO005";
  if (WATER.has(tile.terrain)) return "TO006";
  return "TO001";
}

export const ownNest = (tile: Tile, speciesId: number): boolean =>
  !!tile.plots?.some((p) => p.kind === PLOT_NEST && p.owner === speciesId && p.mark < 0);

/**
 * Cập nhật tổ cuối mỗi nhịp: đàn ở lâu thì dựng tổ cấp 1 (hoặc nhận lại tổ bỏ hoang cùng loại),
 * tổ không còn chủ thì bỏ hoang rồi sập. Xác định theo seed, không dùng Math.random.
 */
export function updateNests(cfg: GameConfig, t: Territory): number {
  const bySpecies = new Map<string, Individual[]>();
  for (const i of t.individuals) {
    const key = `${i.tileId}:${i.speciesId}`;
    let list = bySpecies.get(key);
    if (!list) bySpecies.set(key, list = []);
    list.push(i);
  }
  let built = 0;
  for (const tile of t.tiles) {
    const plots = tile.plots ??= [];
    for (const p of plots) {
      if (p.kind !== PLOT_NEST) continue;
      const alive = (bySpecies.get(`${tile.id}:${p.owner}`)?.length ?? 0) > 0;
      if (alive) p.mark = -1;
      else if (p.mark < 0) p.mark = t.tick;
    }
    tile.plots = plots.filter((p) => p.kind !== PLOT_NEST || p.mark < 0 || t.tick - p.mark < NEST_RUIN_TICKS);
    for (const [key, members] of bySpecies) {
      if (!key.startsWith(`${tile.id}:`) || members.length < NEST_MIN_GROUP) continue;
      const speciesId = members[0]!.speciesId;
      if (tile.plots.some((p) => p.kind === PLOT_NEST && p.owner === speciesId)) continue;
      const settled = members.some((i) => i.age >= NEST_SETTLE_TICKS && t.tick - (i.lastMigrationTick ?? -100000) >= NEST_SETTLE_TICKS);
      if (!settled) continue;
      const code = nestCode(cfg, members[0]!, tile);
      const ruin = tile.plots.find((p) => p.kind === PLOT_NEST && p.mark >= 0 && p.code === code);
      if (ruin) { ruin.owner = speciesId; ruin.mark = -1; built++; continue; }
      const rng = new Rng((t.seed ^ Math.imul(tile.id, 0x27d4eb2d) ^ Math.imul(speciesId, 0x165667b1) ^ t.tick) >>> 0);
      const spot = findSpot(tileBlocked(tile), tile.plots, 1, rng);
      if (!spot) continue;
      tile.plots.push({ id: nextPlotId(tile), kind: PLOT_NEST, code, cx: spot[0], cy: spot[1], size: 1, owner: speciesId, level: 1, mark: -1 });
      built++;
    }
  }
  return built;
}
