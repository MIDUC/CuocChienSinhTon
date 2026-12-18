import { hasBuilding } from "./plots.js";
/**
 * Một nhịp của một lãnh thổ (mục 1, 5, 6, 7, 9, 10, 13 trong bảng quy tắc).
 * Thứ tự: hồi ô → ăn (kể cả săn) → lao động → sinh sản → già/chết → kinh nghiệm/lên cấp → mốc → dọn xác.
 * Mọi ngẫu nhiên lấy từ Rng(seed lãnh thổ, số nhịp) nên chạy lại cho cùng kết quả.
 */
import {
  COUNTER_KEYS, Rng, STAGE, STAT_INDEX as S, TICKS_PER_QUARTER, TICKS_PER_YEAR,
  ageFactor, dropEquipment, landformGain, terrainLinks, lifespanTicks, gene, inBreedingSeason, isNightTick, lifeStage, seasonOfTick, type GameConfig, type ResourceKey,
} from "@gameque/shared";
import { dietOf } from "./diet.js";
import { foodState, isCarnivore, neighborPreyCounts, updateStock, reserveChild, type FoodState } from "./food.js";
import { PopulationIndex } from "./populationIndex.js";
import { breed, hasEffective, recalc, sexOf } from "./genetics.js";
import {
  BREED_STORE_TICKS, CORPSE_FOOD_PER_SIZ, FAITH_PER_INDIVIDUAL_YEAR, HERO_CHANCE, HERO_GENE, HUNGRY_BREED_MIN, MILESTONE_CHANCE,
  PREY_FOOD_PER_SIZ, PREY_REFUGE, HUNT_STORE_TICKS, PREY_PER_PREDATOR, STARVE_TICKS, STORE_TICKS, XP, xpToNext,
  BIRTH_COOLDOWN, ELDER_XP, HUNT_FAIL_STORE_TICKS, HUNT_INJURY, NEWBORN_FOOD, NIGHT_HUNT, NIGHT_LINES, NURSE_FOOD, NURSE_TICKS,
  BOTTLENECK, ELDER_FERTILITY, PACK_BONUS, PACK_MAX, PARENT_XP, SEASON_IN, SEASON_OFF, litterSize,
  LAND_FALL_GRASS, LAND_STONE_MAX, LAND_STONE_PER_REGEN, LAND_WATER_MAX, LAND_WATER_REGEN,
  YEAR_XP, YEAR_XP_NEST, YEAR_XP_STAGE, YEAR_XP_WORK,
} from "./rules.js";
import { NEST_BREED, NEST_HIDE, nestLevel, nestOf } from "./nests.js";
import { FLAG, type DeathCause, type EcoMetrics, type Individual, type Territory, type Tile } from "./types.js";
import { pairKey, type HuntSocialContext } from "./socialTypes.js";

const C = Object.fromEntries(COUNTER_KEYS.map((k, i) => [k, i])) as Record<(typeof COUNTER_KEYS)[number], number>;

export interface TickReport {
  births: number;
  deaths: Record<DeathCause, number>;
  hunts: number;
  huntsOk: number;
  levelUps: number;
  heroes: number;
  milestones: string[];
}

interface Work {
  ind: Individual;
  eaten: number; // ×100
  need: number; // ×100
  xp: number;
  before: Int32Array; // bộ đếm đầu nhịp, để biết mốc nào vừa được vượt
  ageBefore: number;
  stage: number; // giai đoạn đời đầu nhịp
  dead?: DeathCause;
}

export function capacityUsed(t: Territory): number {
  return t.individuals.reduce((s, i) => s + i.stats[S.SIZ]!, 0);
}
export function capacityTotal(t: Territory): number {
  return t.tiles.reduce((s, x) => s + x.capacity, 0);
}

function shuffle<T>(rng: Rng, arr: T[]): T[] {
  for (let i = arr.length - 1; i > 0; i--) {
    const j = rng.int(i + 1);
    [arr[i], arr[j]] = [arr[j]!, arr[i]!];
  }
  return arr;
}

/** Lấy tối đa `want` (×100) tài nguyên `r` từ các ô của lãnh thổ. */
function take(t: Territory, cursor: Partial<Record<ResourceKey, number>>, r: ResourceKey, want: number): number {
  let got = 0;
  for (let i = cursor[r] ?? 0; i < t.tiles.length; i++) {
    const tile = t.tiles[i]!;
    const k = Math.min(tile.res[r] ?? 0, want - got);
    if (k > 0) {
      tile.res[r] -= k;
      got += k;
    }
    if (tile.res[r] <= 0) cursor[r] = i + 1;
    if (got >= want) break;
  }
  return got;
}

export function runTick(cfg: GameConfig, t: Territory): TickReport {
  const rng = new Rng((t.seed ^ Math.imul(t.tick + 1, 0x9e3779b1)) >>> 0);
  const rep: TickReport = {
    births: 0, deaths: { battle: 0, hunted: 0, starve: 0, old: 0, env: 0 }, hunts: 0, huntsOk: 0, levelUps: 0, heroes: 0, milestones: [],
  };
  const corpses: number[] = [];

  // 1. hồi tài nguyên ô
  for (const tile of t.tiles) {
    const def = cfg.sim.terrains.find((x) => x.code === tile.terrain)!;
    const scale = 100 + ((tile.level ?? 1) - 1) * 50;
    const res: Partial<Record<ResourceKey, { max: number; regen: number }>> = { ...def.resources };
    if (tile.edits) for (const [r, v] of Object.entries(landBonus(t, tile)) as [ResourceKey, { max: number; regen: number }][]) {
      const o = res[r] ?? { max: 0, regen: 0 }; res[r] = { max: Math.max(0, o.max + v.max), regen: Math.max(0, o.regen + v.regen) };
    }
    for (const [r, v] of Object.entries(res) as [ResourceKey, { max: number; regen: number }][])
      tile.res[r] = Math.min(v.max * scale, (tile.res[r] ?? 0) + v.regen * scale);
  }

  const work: Work[] = t.individuals.map((ind) => {
    const stage = lifeStage(ind.age, ind.stats[S.LIF]!);
    // Sơ sinh ăn nửa suất; mẹ đang nuôi con ăn thêm.
    const nursing = ind.nextBreedTick !== undefined && t.tick < ind.nextBreedTick - BIRTH_COOLDOWN + NURSE_TICKS;
    const need = Math.floor((ind.stats[S.FOOD]! * (stage === STAGE.NEWBORN ? NEWBORN_FOOD : nursing ? NURSE_FOOD : 100)) / 100);
    return { ind, eaten: 0, need, xp: 0, before: Int32Array.from(ind.counters), ageBefore: ind.age, stage };
  });
  const nestTile = t.tiles.length === 1 && t.tiles[0]!.plots ? t.tiles[0] : undefined;
  const kill = (w: Work, cause: DeathCause) => {
    if (w.dead) return;
    w.dead = cause;
    corpses.push(w.ind.stats[S.SIZ]!);
  };

  // 2. ăn (T29): cung–cầu thức ăn theo năm của từng ô, không săn, không tích trữ sang năm sau.
  const foodByTile = new Map<number, FoodState>();
  const fedOf = new Map<Individual, number>();
  let near: Map<number, number> | undefined;
  {
    const byTile = new Map<number, Individual[]>();
    for (const w of work) { const id = w.ind.tileId ?? t.tiles[0]?.id ?? 0; let l = byTile.get(id); if (!l) byTile.set(id, l = []); l.push(w.ind); }
    for (const tile of t.tiles) {
      const st = foodState(cfg, tile, byTile.get(tile.id) ?? [], tile.edits ? landBonus(t, tile) : undefined, t.tiles.length === 1 ? (t.neighborPrey ?? 0) : (near ??= neighborPreyCounts(cfg, t)).get(tile.id) ?? 0);
      foodByTile.set(tile.id, st);
      updateStock(tile, st);
      for (const [i, v] of st.fed) fedOf.set(i, v);
    }
  }
  for (const w of work) {
    const ind = w.ind, fed = fedOf.get(ind) ?? 100;
    w.eaten = Math.floor((w.need * fed) / 100);
    // giữ hai trường cũ cho phần xã hội: "dự trữ" = mức no quy ra 24 nhịp ăn, "đói" = số nhịp liền chưa no
    ind.store = Math.floor((w.need * 24 * fed) / 100);
    if (fed >= 100) ind.hunger = 0;
    else { ind.hunger++; ind.counters[C.hungerSurvived]!++; }
  }

  // 3. lao động
  for (const w of work) {
    if (w.dead || w.ind.stats[S.WRK]! <= 0 || w.stage === STAGE.NEWBORN) continue;
    w.ind.counters[C.workTicks]!++;
  }

  // 4. sinh sản
  let used = capacityUsed(t);
  const total = capacityTotal(t);
  const babies: Individual[] = [];
  // Sau bước săn chưa có con nào chết thêm; giữ đúng thứ tự gốc khi chọn bạn phối.
  const mates = new Map<number, Work[]>();
  const matePositions = new Map<Work, number>();
  for (const w of work) {
    const i = w.ind;
    if (w.dead || w.stage < STAGE.ADULT || !(i.flags & FLAG.BREED) || i.stats[S.FER]! <= 0) continue;
    const mode = t.species.get(i.speciesId)!.sexMode;
    if (mode === "VO_TINH" || (mode === "DUC_CAI" && sexOf(cfg, i) !== "SS001")) continue;
    let list = mates.get(i.speciesId);
    if (!list) mates.set(i.speciesId, list = []);
    matePositions.set(w, list.length);
    list.push(w);
  }
  const alive = new Map<number, number>();
  for (const w of work) if (!w.dead) alive.set(w.ind.speciesId, (alive.get(w.ind.speciesId) ?? 0) + 1);
  const season = seasonOfTick(t.tick), homeTile = t.tiles.length === 1 ? t.tiles[0] : undefined;
  for (const w of shuffle(rng, [...work])) {
    const ind = w.ind;
    if(t.individuals.length+babies.length>=(t.populationLimit??Infinity))break;
    if (w.dead || used >= total) continue;
    if (w.stage < STAGE.ADULT || !(ind.flags & FLAG.BREED) || ind.stats[S.FER]! <= 0) continue;
    if ((ind.nextBreedTick ?? 0) > t.tick) continue; // còn đang nghỉ giữa hai lứa
    const fed = w.need > 0 ? Math.floor((w.eaten * 100) / w.need) : 100;
    if (fed < HUNGRY_BREED_MIN) continue;
    const sp = t.species.get(ind.speciesId)!;
    const food = foodByTile.get(ind.tileId ?? t.tiles[0]?.id ?? 0);
    const sex = sexOf(cfg, ind);
    if (sp.sexMode === "DUC_CAI" && sex !== "SS002") continue; // chỉ con cái mang thai
    // FER × 1% mỗi nhịp × hệ số đủ ăn  → phần nghìn = FER(×100)/10 × fed/100
    let perMille = Math.floor((ind.stats[S.FER]! * fed) / 1000);
    if (w.stage === STAGE.ELDER) perMille = Math.floor((perMille * ELDER_FERTILITY) / 100); // già vẫn sinh nhưng kém dần
    perMille = Math.floor((perMille * (inBreedingSeason(season, isCarnivore(cfg, ind)) ? SEASON_IN : SEASON_OFF)) / 100);
    // Lãnh thổ thật (có lưới ô nhỏ): không có tổ của đàn thì sinh kém hơn.
    if (homeTile?.plots) perMille = Math.floor((perMille * NEST_BREED[nestLevel(homeTile, ind.speciesId)]!) / 100);
    if (!rng.chance(perMille)) continue;
    let mate: Individual | null = null;
    if (sp.sexMode !== "VO_TINH") {
      const adults = mates.get(sp.id) ?? [];
      const self = matePositions.get(w);
      const count = adults.length - (self === undefined ? 0 : 1);
      // Chọn bạn đời: thử 3 con ngẫu nhiên, bỏ họ hàng bậc 1, lấy con mạnh nhất (con đực ATK cao thắng quyền giao phối).
      // Loài còn quá ít trên ô (thắt cổ chai) thì đành giao phối họ hàng, nếu không sẽ tuyệt chủng.
      const bottleneck = (alive.get(sp.id) ?? 0) <= BOTTLENECK;
      let best = -1;
      for (let k = 0; k < 3 && count > 0; k++) {
        let at = rng.int(count);
        if (self !== undefined && at >= self) at++;
        const cand = adults[at]!.ind;
        if (!bottleneck && related(ind, cand)) continue;
        const score = cand.stats[S.ATK]! + cand.stats[S.DEF]! + cand.stats[S.SPD]! + cand.level * 100;
        if (score > best) { best = score; mate = cand; }
      }
      if (!mate && (count > 0 || sp.sexMode === "DUC_CAI")) continue;
    }
    const litter = litterSize(ind.stats[S.SIZ]!);
    let born = 0;
    for (let k = 0; k < litter; k++) {
      if (t.individuals.length + babies.length >= (t.populationLimit ?? Infinity)) break;
      if (food && !reserveChild(cfg, food, ind)) break; // ô hết thức ăn dư: không đẻ thêm
      const child = breed(cfg, t, sp, ind, mate, rng, total - used);
      if (!child) break;
      child.parents = [ind.id, mate?.id ?? ind.id];
      if (t.metrics) { t.metrics.birthsBySeason[season]!++; if (k === 0 && mate && related(ind, mate)) t.metrics.inbred++; }
      babies.push(child);
      used += child.stats[S.SIZ]!;
      ind.counters[C.offspring]!++;
      if (mate) mate.counters[C.offspring]!++;
      rep.births++;
      born++;
    }
    if (born) ind.nextBreedTick = t.tick + BIRTH_COOLDOWN;
  }

  // 5. già, đói, hồi máu
  for (const w of work) {
    if (w.dead) continue;
    const ind = w.ind;
    ind.age++;
    if (ind.age > Math.floor((ind.stats[S.LIF]! * TICKS_PER_QUARTER) / 100)) kill(w, "old");
    else if ((fedOf.get(ind) ?? 100) >= 100) ind.hp = Math.min(ind.stats[S.HP]!, ind.hp + ind.stats[S.REG]!); // đói thì không hồi máu
  }

  // 6. kinh nghiệm, lên cấp, anh hùng, gene ẩn, mốc
  const aliveIds = new Set<number>(), elders = new Set<number>();
  for (const w of work) if (!w.dead) { aliveIds.add(w.ind.id); if (w.stage === STAGE.ELDER) elders.add(w.ind.speciesId); }
  let heroes = t.individuals.filter((i) => i.flags & FLAG.HERO).length;
  for (const w of work) {
    if (w.dead) continue;
    const ind = w.ind;
    const sp = t.species.get(ind.speciesId)!;
    // T29: kinh nghiệm tính theo năm, nhận vào mỗi dịp tròn tuổi (cùng với kinh nghiệm chiến đấu ở trận).
    if (ind.age > 0 && ind.age % TICKS_PER_YEAR === 0) {
      const learn = [] as number[];
      if (w.stage <= STAGE.JUVENILE && ind.parents?.some((id) => id !== ind.id && aliveIds.has(id))) learn.push(PARENT_XP);
      if (w.stage <= STAGE.JUVENILE && elders.has(ind.speciesId)) learn.push(ELDER_XP);
      w.xp += yearlyXp(ind, w.stage, fedOf.get(ind) ?? 100, nestTile ? nestLevel(nestTile, ind.speciesId) : 0, learn);
    }
    ind.xp += Math.floor((w.xp * (10000 + ind.stats[S.INT]!)) / 10000);
    let leveled = false;
    while (ind.xp >= xpToNext(ind.level)) {
      ind.xp -= xpToNext(ind.level);
      ind.level++;
      leveled = true;
      rep.levelUps++;
      // gene ẩn kích hoạt: 1% + MUT × 0,5%
      const hidden = ind.genes.filter((g) => g.hidden && gene(cfg, g.code).role.startsWith("Ẩn"));
      if (hidden.length && rng.chance(10 + Math.floor((ind.stats[S.MUT]! * 5) / 100))) rng.pick(hidden).hidden = false;
      if (!(ind.flags & FLAG.HERO) && heroes < (t.heroLimit??t.playerLevel) && rng.chance(HERO_CHANCE)) {
        ind.flags |= FLAG.HERO;
        ind.genes.push({ code: HERO_GENE, tier: 1, hidden: false });
        heroes++;
        rep.heroes++;
      }
    }
    if (checkMilestones(cfg, w, rng, rep)) leveled = true;
    if (leveled) recalc(cfg, sp, ind);
  }

  // 7. xóa con chết, thêm con non, dọn xác cũ và để xác mới cho nhịp sau
  for (const w of work) {
    if (!w.dead) continue;
    t.species.get(w.ind.speciesId)!.deaths[w.dead]++;
    if (t.metrics) { const d = (t.metrics.deathAgePct[w.dead] ??= [0, 0]); d[0]! += Math.floor((w.ind.age * 100) / Math.max(1, lifespanTicks(w.ind.stats[S.LIF]!))); d[1]!++; }
    rep.deaths[w.dead]++;
    // trang bị của con chết: về kho (chết trong trận thì có thể vỡ)
    if (w.ind.equip.length) for (const c of dropEquipment(cfg, rng, w.ind.equip, w.dead === "battle").back) t.stash.set(c, (t.stash.get(c) ?? 0) + 1);
  }
  t.individuals = work.filter((w) => !w.dead).map((w) => w.ind).concat(babies);
  for (const tile of t.tiles) tile.res.XAC = hasBuilding(tile,"CT003") ? Math.floor(tile.res.XAC*3/4) : 0;
  const corpseFood = corpses.reduce((s, siz) => s + Math.floor((siz * CORPSE_FOOD_PER_SIZ) / 100), 0);
  if (t.tiles[0]) t.tiles[0].res.XAC += corpseFood;

  // 8. Điểm Tín Ngưỡng thụ động: 0,1 / con / năm game
  t.faithCarry += t.individuals.length * FAITH_PER_INDIVIDUAL_YEAR;
  t.faith += Math.floor(t.faithCarry / TICKS_PER_YEAR);
  t.faithCarry %= TICKS_PER_YEAR;

  t.tick++;
  return rep;
}


/** Mốc hành động: chạm mốc thì 20% nhận gene; trượt thì thử lại mỗi khi tăng thêm 25% mốc. */
let milestoneCache: { cfg: GameConfig; list: { code: string; counter: string; at: number }[] } | undefined;
function checkMilestones(cfg: GameConfig, w: Work, rng: Rng, rep: TickReport): boolean {
  if (milestoneCache?.cfg !== cfg) {
    milestoneCache = {
      cfg,
      list: [...cfg.genes.values()].filter((g) => g.milestone).map((g) => ({ code: g.code, ...g.milestone! })),
    };
  }
  const ind = w.ind;
  let got = false;
  for (const m of milestoneCache.list) {
    const isAge = m.counter === "age";
    const v = isAge ? ind.age : ind.counters[C[m.counter as keyof typeof C]]!;
    const prev = isAge ? w.ageBefore : w.before[C[m.counter as keyof typeof C]]!;
    if (v < m.at || v === prev || ind.genes.some((x) => x.code === m.code)) continue;
    // có điểm kiểm tra (mốc, mốc + 25%, mốc + 50%…) nằm trong (prev, v] không
    const step = Math.max(1, Math.ceil(m.at / 4));
    const lastCheckpoint = m.at + Math.floor((v - m.at) / step) * step;
    if (lastCheckpoint <= prev) continue;
    if (!rng.chance(MILESTONE_CHANCE)) continue;
    ind.genes.push({ code: m.code, tier: 1, hidden: false });
    rep.milestones.push(m.code);
    got = true;
  }
  return got;
}

export { hasEffective };

/** T28: tài nguyên ô nhận thêm từ địa hình người chơi tự vẽ (ô nước, thác, bậc nâng), cộng vào bảng loại ô. */
export function landBonus(t: Territory, tile: Tile): Partial<Record<ResourceKey, { max: number; regen: number }>> {
  const gain = landformGain(tile.terrain, tile.id, terrainLinks(t.tiles, tile), tile.edits);
  const out: Partial<Record<ResourceKey, { max: number; regen: number }>> = {};
  if (gain.water !== 0) out.NUOC = { max: gain.water * LAND_WATER_MAX, regen: gain.water * LAND_WATER_REGEN };
  if (gain.falls > 0) out.CO = { max: gain.falls * LAND_FALL_GRASS * 10, regen: gain.falls * LAND_FALL_GRASS };
  if (gain.raised > 0) out.DA = { max: gain.raised * LAND_STONE_MAX, regen: Math.floor(gain.raised / LAND_STONE_PER_REGEN) };
  return out;
}

/**
 * T29: kinh nghiệm một năm sống. Gốc YEAR_XP × mức no; con non học nhanh (×150%), già học chậm (×60%);
 * có cha mẹ còn sống +50%, có trưởng lão +10%; làm lao động +20%; tổ của đàn +10% mỗi cấp.
 */
export function yearlyXp(ind: Individual, stage: number, fed: number, nest: number, learn: readonly number[]): number {
  let xp = Math.floor((YEAR_XP * fed) / 100);
  xp = Math.floor((xp * YEAR_XP_STAGE[stage]!) / 100);
  let bonus = learn.reduce((a, b) => a + b, 0);
  if (ind.stats[S.WRK]! > 0 && stage !== STAGE.NEWBORN) bonus += YEAR_XP_WORK;
  bonus += YEAR_XP_NEST * nest;
  return Math.floor((xp * (100 + bonus)) / 100);
}

/** Họ hàng bậc 1: cha mẹ, con, anh chị em ruột (chung ít nhất một cha hoặc mẹ). */
export function related(a: Individual, b: Individual): boolean {
  if (a.parents?.includes(b.id) || b.parents?.includes(a.id)) return true;
  return !!a.parents && !!b.parents && a.parents.some((id) => b.parents!.includes(id));
}
