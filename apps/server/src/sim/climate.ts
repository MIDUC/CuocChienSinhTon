import { seasonOfTick, STAT_INDEX as S, tileFit, tileHeat, WATER, type GameConfig } from "@gameque/shared";
import { activeCodes } from "./effectiveCache.js";
import { hasBuilding } from "./plots.js";
import { NEST_SHELTER, nestOf } from "./nests.js";
import type { Individual, Tile } from "./types.js";

export const climateOf = (tile: Tile, tick: number) =>
  hasBuilding(tile, "CT016") ? (tile.buildingState?.[0] ?? 0) : seasonOfTick(tick);

export function fitOf(cfg: GameConfig, ind: Individual, tile: Tile, season: number) {
  const terrain = cfg.sim.terrains.find(t => t.code === tile.terrain)!;
  const adapt = activeCodes(cfg, ind.genes);
  return tileFit({heat:ind.stats[S.HEAT]!, cold:ind.stats[S.COLD]!, tox:ind.stats[S.TOX]!, adapt,
    swim:adapt.has("CB033") || adapt.has("TN007") || adapt.has("TN008")}, terrain, season);
}

/** Dùng cả khi xem trước để hiển thị đúng sát thương sau che chắn của tổ. */
export function environmentDamage(cfg: GameConfig, ind: Individual, tile: Tile, season: number) {
  if (hasBuilding(tile,"CT013")) return 0;
  const genes = activeCodes(cfg, ind.genes);
  const water = WATER.has(tile.terrain);
  let damage = fitOf(cfg, ind, tile, season).hpLoss;
  if (genes.has("CB033") && !water && !genes.has("TN008")) damage += 100;
  if ((genes.has("BD014") || genes.has("HY035")) &&
      (water || tileHeat(cfg.sim.terrains.find(t => t.code === tile.terrain)!, season) < 0)) {
    damage += Math.max(100, Math.floor(ind.stats[S.HP]! / 8));
  }
  if (genes.has("HY043") && !water) damage += 200;
  if (season === 3 && damage > 0) {
    const nest = nestOf(tile, ind.speciesId);
    if (nest) damage -= Math.floor(damage * Math.min(60, NEST_SHELTER[nest.level]! * (nest.code === "TO002" ? 2 : 1)) / 100);
  }
  return damage;
}
