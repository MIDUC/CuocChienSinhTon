import { PLOT_NEST, Rng, STAGE, STAT_INDEX as S, TICKS_PER_YEAR, findSpot, fits, gene, lifeStage, type GameConfig, type Plot } from "@gameque/shared";
import { activeCodes } from "./effectiveCache.js";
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
/** Có tổ của đàn mình trên ô: sát thương môi trường mùa đông giảm theo cấp tổ (%); hang đá gấp đôi. */
export const NEST_SHELTER = [0, 10, 15, 20];
/** Tỉ lệ sinh (%) theo cấp tổ của đàn: 0 = không có tổ. */
export const NEST_BREED = [85, 100, 110, 120];
/** Mồi trốn trong tổ: phòng thủ trước kẻ săn +% theo cấp; tổ trên cây thêm nữa. */
export const NEST_HIDE = [0, 25, 40, 55];
/** Điều kiện lên cấp 2 và 3: số nhịp kể từ lần lên cấp trước, số con trong đàn, điểm lao động (mỗi con trưởng thành góp 1/nhịp). */
export const NEST_LEVEL_UP = [
  undefined,
  { ticks: TICKS_PER_YEAR, group: 6, work: 300, elder: false },
  { ticks: TICKS_PER_YEAR * 2, group: 10, work: 1000, elder: true },
];

const MOUNTAIN = new Set(["NUI_DA", "NUI_CAO", "HANG_TOI", "NUI_LUA"]);
const FOREST = new Set(["RUNG", "RUNG_NAM"]);
const WATER = new Set(["HO", "BIEN_SAU", "DAM_LAY", "BAI_BIEN"]);

const lines = (cfg: GameConfig, ind: Individual) => new Set([...activeCodes(cfg, ind.genes)].map((c) => gene(cfg, c).line ?? c));
/** Loại tổ theo gene, chế độ ăn và nơi ở (T27 §4), ưu tiên từ trên xuống. */
export function nestCode(cfg: GameConfig, sample: Individual, tile: Tile): string {
  const sources = new Set(dietOf(cfg, sample.genes).map((d) => d.source)), l = lines(cfg, sample);
  if (l.has("LD008") || l.has("TT030") || l.has("XH035")) return "TO004";
  if (FOREST.has(tile.terrain) && (l.has("CB004") || l.has("CB007") || l.has("DC019") || l.has("DC020"))) return "TO005";
  if (WATER.has(tile.terrain) && (l.has("TN008") || l.has("DC012") || l.has("LD044"))) return "TO006";
  if (sources.has("THIT")) return "TO003";
  if (sources.has("DA") || MOUNTAIN.has(tile.terrain)) return "TO002";
  if (FOREST.has(tile.terrain)) return "TO005";
  if (WATER.has(tile.terrain)) return "TO006";
  return "TO001";
}

export const nestOf = (tile: Tile, speciesId: number): Plot | undefined =>
  tile.plots?.find((p) => p.kind === PLOT_NEST && p.owner === speciesId && p.mark < 0);
export const ownNest = (tile: Tile, speciesId: number): boolean => !!nestOf(tile, speciesId);
/** Cấp tổ của đàn trên ô (0 nếu không có). */
export const nestLevel = (tile: Tile, speciesId: number): number => nestOf(tile, speciesId)?.level ?? 0;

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
      else if (t.tick - p.mark >= NEST_RUIN_TICKS && p.level > 1) { p.level--; p.mark = t.tick; } // mỗi năm hoang mất 1 cấp
      else if (t.tick - p.mark >= NEST_RUIN_TICKS) p.level = 0;
    }
    tile.plots = plots.filter((p) => p.kind !== PLOT_NEST || p.level > 0);
    for (const [key, members] of bySpecies) {
      if (!key.startsWith(`${tile.id}:`) || members.length < NEST_MIN_GROUP) continue;
      const speciesId = members[0]!.speciesId;
      const mine = tile.plots.find((p) => p.kind === PLOT_NEST && p.owner === speciesId);
      if (mine) { if (mine.mark < 0) growNest(cfg, t, tile, mine, members); continue; }
      const settled = members.some((i) => i.age >= NEST_SETTLE_TICKS && t.tick - (i.lastMigrationTick ?? -100000) >= NEST_SETTLE_TICKS);
      if (!settled) continue;
      const code = nestCode(cfg, members[0]!, tile);
      const ruin = tile.plots.find((p) => p.kind === PLOT_NEST && p.mark >= 0 && p.code === code);
      if (ruin) { ruin.owner = speciesId; ruin.mark = -1; built++; continue; }
      const rng = new Rng((t.seed ^ Math.imul(tile.id, 0x27d4eb2d) ^ Math.imul(speciesId, 0x165667b1) ^ t.tick) >>> 0);
      const spot = findSpot(tileBlocked(tile, t.tiles), tile.plots, 1, rng);
      if (!spot) continue;
      tile.plots.push({ id: nextPlotId(tile), kind: PLOT_NEST, code, cx: spot[0], cy: spot[1], size: 1, owner: speciesId, level: 1, mark: -1, since: t.tick, work: 0 });
      built++;
    }
  }
  return built;
}

/** Tích lao động và lên cấp tổ: cấp 2 và 3 to 2×2 (cần chỗ trống quanh tổ). Tổ cỏ lên cấp nhanh gấp đôi. */
function growNest(cfg: GameConfig, t: Territory, tile: Tile, nest: Plot, members: Individual[]): void {
  let adults = 0, elder = false;
  for (const i of members) { const st = lifeStage(i.age, i.stats[S.LIF]!); if (st >= STAGE.ADULT) adults++; if (st === STAGE.ELDER) elder = true; }
  nest.work = Math.min(1_000_000, (nest.work ?? 0) + adults);
  const need = NEST_LEVEL_UP[nest.level];
  if (!need) return;
  const fast = nest.code === "TO001" ? 2 : 1;
  if (t.tick - (nest.since ?? 0) < need.ticks / fast || members.length < need.group || (nest.work ?? 0) < need.work / fast || need.elder && !elder) return;
  if (nest.size < 2) {
    const blocked = tileBlocked(tile, t.tiles), others = tile.plots!.filter((p) => p !== nest);
    // Giữ chỗ cũ nếu nở ra được, không thì dời sang chỗ 2×2 trống gần tâm nhất.
    let spot: [number, number] | null = null;
    for (const [dx, dy] of [[0, 0], [-1, 0], [0, -1], [-1, -1]] as const) if (fits(blocked, others, nest.cx + dx, nest.cy + dy, 2)) { spot = [nest.cx + dx, nest.cy + dy]; break; }
    spot ??= findSpot(blocked, others, 2, new Rng((t.seed ^ Math.imul(nest.id, 0x9e3779b1) ^ t.tick) >>> 0));
    if (!spot) return;
    [nest.cx, nest.cy] = spot;
    nest.size = 2;
  }
  nest.level++;
  nest.since = t.tick;
  nest.work = 0;
}
