import { STAGE, STAT_INDEX as S, lifeStage, type GameConfig } from "@gameque/shared";
import { sexOf } from "./genetics.js";
import type { Individual, Territory, Tile } from "./types.js";

/** Con trưởng thành đứng một mình (không có bạn đời được trên ô) mới đi tìm, mỗi lần nghỉ ít nhất bấy nhiêu nhịp. */
export const MATE_SEEK_COOLDOWN = 36;

/**
 * Tìm bạn đời (T27 §2): con trưởng thành không có bạn đời nào trên ô thì đi một bước về phía ô gần nhất có bạn đời.
 * Áp dụng cả với loài đang được bảo vệ (đàn nhỏ tản mát dễ tuyệt chủng vì không gặp nhau).
 * Xác định: duyệt theo id, không dùng ngẫu nhiên. Trả về số con đã đi.
 */
export function seekMates(cfg: GameConfig, t: Territory): number {
  const at = new Map(t.tiles.map((x) => [`${x.x ?? 0},${x.y ?? 0}`, x]));
  const used = new Map<number, number>();
  for (const i of t.individuals) used.set(i.tileId ?? 0, (used.get(i.tileId ?? 0) ?? 0) + i.stats[S.SIZ]!);
  const adults = t.individuals.filter((i) => lifeStage(i.age, i.stats[S.LIF]!) >= STAGE.ADULT).sort((a, b) => a.id - b.id);
  const sexOfCache = new Map<Individual, string | undefined>();
  const sex = (i: Individual) => { if (!sexOfCache.has(i)) sexOfCache.set(i, sexOf(cfg, i)); return sexOfCache.get(i); };
  const canPair = (i: Individual, j: Individual) => i !== j && i.speciesId === j.speciesId
    && (t.species.get(i.speciesId)?.sexMode !== "DUC_CAI" || (sex(i) !== undefined && sex(j) !== undefined && sex(i) !== sex(j)));
  let moved = 0;
  for (const i of adults) {
    if (t.species.get(i.speciesId)?.sexMode === "VO_TINH") continue;
    if (t.tick - (i.lastMigrationTick ?? -1000) < MATE_SEEK_COOLDOWN) continue;
    if (adults.some((j) => j.tileId === i.tileId && canPair(i, j))) continue;
    const here = t.tiles.find((x) => x.id === i.tileId);
    if (!here) continue;
    const dist = (a: Tile, b: Tile) => Math.abs((a.x ?? 0) - (b.x ?? 0)) + Math.abs((a.y ?? 0) - (b.y ?? 0));
    let goal: Tile | undefined;
    for (const j of adults) {
      if (!canPair(i, j) || j.tileId === i.tileId) continue;
      const tile = t.tiles.find((x) => x.id === j.tileId);
      if (tile && (!goal || dist(here, tile) < dist(here, goal) || dist(here, tile) === dist(here, goal) && tile.id < goal.id)) goal = tile;
    }
    if (!goal) continue;
    // Một bước sang ô kề gần đích hơn và còn chỗ.
    let step: Tile | undefined;
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) {
      const n = at.get(`${(here.x ?? 0) + dx},${(here.y ?? 0) + dy}`);
      if (!n || dist(n, goal) >= dist(here, goal)) continue;
      if ((used.get(n.id) ?? 0) + i.stats[S.SIZ]! > n.capacity) continue;
      if (!step || dist(n, goal) < dist(step, goal) || dist(n, goal) === dist(step, goal) && n.id < step.id) step = n;
    }
    if (!step) continue;
    used.set(here.id, (used.get(here.id) ?? 0) - i.stats[S.SIZ]!);
    used.set(step.id, (used.get(step.id) ?? 0) + i.stats[S.SIZ]!);
    i.tileId = step.id;
    i.lastMigrationTick = t.tick;
    moved++;
  }
  return moved;
}
