/**
 * Một nhịp của một lãnh thổ (mục 1, 5, 6, 7, 9, 10, 13 trong bảng quy tắc).
 * Thứ tự: hồi ô → ăn (kể cả săn) → lao động → sinh sản → già/chết → kinh nghiệm/lên cấp → mốc → dọn xác.
 * Mọi ngẫu nhiên lấy từ Rng(seed lãnh thổ, số nhịp) nên chạy lại cho cùng kết quả.
 */
import {
  ADULT_AGE_TICKS, COUNTER_KEYS, Rng, STAT_INDEX as S, TICKS_PER_QUARTER, TICKS_PER_YEAR,
  dropEquipment, effectiveGenes, gene, type FoodSource, type GameConfig, type ResourceKey,
} from "@gameque/shared";
import { breed, hasEffective, recalc, sexOf } from "./genetics.js";
import {
  BREED_STORE_TICKS, CORPSE_FOOD_PER_SIZ, FAITH_PER_INDIVIDUAL_YEAR, HERO_CHANCE, HERO_GENE, HUNGRY_BREED_MIN, MILESTONE_CHANCE,
  PREY_FOOD_PER_SIZ, PREY_REFUGE, STARVE_TICKS, STORE_TICKS, XP, xpToNext,
} from "./rules.js";
import { FLAG, type DeathCause, type Individual, type Territory } from "./types.js";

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

function dietOf(cfg: GameConfig, ind: Individual): { source: FoodSource; eff: number }[] {
  const out: { source: FoodSource; eff: number }[] = [];
  for (const g of effectiveGenes(cfg, ind.genes)) out.push(...(cfg.sim.diets[g.code] ?? []));
  return out;
}

/** Lấy tối đa `want` (×100) tài nguyên `r` từ các ô của lãnh thổ. */
function take(t: Territory, r: ResourceKey, want: number): number {
  let got = 0;
  for (const tile of t.tiles) {
    const k = Math.min(tile.res[r] ?? 0, want - got);
    if (k > 0) {
      tile.res[r] -= k;
      got += k;
    }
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
    for (const [r, v] of Object.entries(def.resources) as [ResourceKey, { max: number; regen: number }][]) {
      tile.res[r] = Math.min(v.max * 100, (tile.res[r] ?? 0) + v.regen * 100);
    }
  }

  const work: Work[] = t.individuals.map((ind) => ({
    ind, eaten: 0, need: ind.stats[S.FOOD]!, xp: 0, before: Int32Array.from(ind.counters), ageBefore: ind.age,
  }));
  const byId = new Map(work.map((w) => [w.ind.id, w]));
  const kill = (w: Work, cause: DeathCause) => {
    if (w.dead) return;
    w.dead = cause;
    corpses.push(w.ind.stats[S.SIZ]!);
  };

  // 2. ăn: ưu tiên dự trữ trong bụng, rồi tài nguyên ô, rồi săn
  for (const w of shuffle(rng, [...work])) {
    if (w.dead) continue;
    const ind = w.ind;
    const fromStore = Math.min(ind.store, w.need);
    ind.store -= fromStore;
    const cap = w.need * STORE_TICKS;
    const target = w.need + (cap - ind.store); // ăn cho đủ nhịp này rồi tích vào bụng
    let got = fromStore;
    for (const { source, eff } of dietOf(cfg, ind)) {
      if (got >= target) break;
      if (source === "THIT") {
        if (got >= w.need) continue; // chỉ săn khi còn đói
        got += Math.floor((hunt(cfg, t, rng, w, work, rep, kill) * eff) / 100);
      } else {
        const raw = take(t, source, Math.ceil(((target - got) * 100) / eff));
        got += Math.floor((raw * eff) / 100);
      }
    }
    w.eaten = Math.min(got, w.need);
    ind.store = Math.min(cap, ind.store + got - w.eaten);
    w.xp += Math.floor((XP.perFoodUnit * (got - fromStore)) / 100);
    if (w.eaten >= w.need) ind.hunger = 0;
    else {
      ind.hunger++;
      ind.counters[C.hungerSurvived]!++;
    }
  }

  // 3. lao động
  for (const w of work) {
    if (w.dead || w.ind.stats[S.WRK]! <= 0) continue;
    w.ind.counters[C.workTicks]!++;
    w.xp += XP.work;
  }

  // 4. sinh sản
  let used = capacityUsed(t);
  const total = capacityTotal(t);
  const babies: Individual[] = [];
  for (const w of shuffle(rng, [...work])) {
    const ind = w.ind;
    if (w.dead || used >= total) continue;
    if (ind.age < ADULT_AGE_TICKS || !(ind.flags & FLAG.BREED) || ind.stats[S.FER]! <= 0) continue;
    const fed = w.need > 0 ? Math.floor((w.eaten * 100) / w.need) : 100;
    if (fed < HUNGRY_BREED_MIN) continue;
    if (ind.store < w.need * BREED_STORE_TICKS) continue; // phải dư dả mới sinh con
    const sp = t.species.get(ind.speciesId)!;
    const sex = sexOf(cfg, ind);
    if (sp.sexMode === "DUC_CAI" && sex !== "SS002") continue; // chỉ con cái mang thai
    // FER × 1% mỗi nhịp × hệ số đủ ăn  → phần nghìn = FER(×100)/10 × fed/100
    const perMille = Math.floor((ind.stats[S.FER]! * fed) / 1000);
    if (!rng.chance(perMille)) continue;
    let mate: Individual | null = null;
    if (sp.sexMode !== "VO_TINH") {
      const adults = work.filter(
        (x) => !x.dead && x.ind !== ind && x.ind.speciesId === sp.id && x.ind.age >= ADULT_AGE_TICKS &&
          x.ind.stats[S.FER]! > 0 && (sp.sexMode === "LUONG_TINH" || sexOf(cfg, x.ind) === "SS001"),
      );
      if (adults.length > 0) mate = rng.pick(adults).ind;
      else if (sp.sexMode === "DUC_CAI") continue;
    }
    const child = breed(cfg, t, sp, ind, mate, rng);
    babies.push(child);
    used += child.stats[S.SIZ]!;
    ind.counters[C.offspring]!++;
    if (mate) mate.counters[C.offspring]!++;
    rep.births++;
  }

  // 5. già, đói, hồi máu
  for (const w of work) {
    if (w.dead) continue;
    const ind = w.ind;
    ind.age++;
    if (ind.age > Math.floor((ind.stats[S.LIF]! * TICKS_PER_QUARTER) / 100)) kill(w, "old");
    else if (ind.hunger > STARVE_TICKS) kill(w, "starve");
    else ind.hp = Math.min(ind.stats[S.HP]!, ind.hp + ind.stats[S.REG]!);
  }

  // 6. kinh nghiệm, lên cấp, anh hùng, gene ẩn, mốc
  let heroes = t.individuals.filter((i) => i.flags & FLAG.HERO).length;
  for (const w of work) {
    if (w.dead) continue;
    const ind = w.ind;
    const sp = t.species.get(ind.speciesId)!;
    w.xp += XP.alive;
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
      if (!(ind.flags & FLAG.HERO) && heroes < t.playerLevel && rng.chance(HERO_CHANCE)) {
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
    rep.deaths[w.dead]++;
    // trang bị của con chết: về kho (chết trong trận thì có thể vỡ)
    if (w.ind.equip.length) for (const c of dropEquipment(cfg, rng, w.ind.equip, w.dead === "battle").back) t.stash.set(c, (t.stash.get(c) ?? 0) + 1);
  }
  t.individuals = work.filter((w) => !w.dead).map((w) => w.ind).concat(babies);
  for (const tile of t.tiles) tile.res.XAC = 0;
  const corpseFood = corpses.reduce((s, siz) => s + Math.floor((siz * CORPSE_FOOD_PER_SIZ) / 100), 0);
  if (t.tiles[0]) t.tiles[0].res.XAC = corpseFood;

  // 8. Điểm Tín Ngưỡng thụ động: 0,1 / con / năm game
  t.faithCarry += t.individuals.length * FAITH_PER_INDIVIDUAL_YEAR;
  t.faith += Math.floor(t.faithCarry / TICKS_PER_YEAR);
  t.faithCarry %= TICKS_PER_YEAR;

  t.tick++;
  return rep;
}

/** Săn một con mồi khác loài. Trả về lượng thức ăn (×100). */
function hunt(
  cfg: GameConfig, t: Territory, rng: Rng, hunter: Work, work: Work[], rep: TickReport,
  kill: (w: Work, c: DeathCause) => void,
): number {
  const prey = work.filter(
    (x) => !x.dead && x.ind.speciesId !== hunter.ind.speciesId && !(x.ind.flags & (FLAG.HERO | FLAG.PROTECTED)),
  );
  if (prey.length === 0) return 0;
  rep.hunts++;
  // ưu tiên con yếu/già: lấy 3 con ngẫu nhiên, chọn con máu thấp nhất (hòa thì con già hơn)
  const sample = [rng.pick(prey), rng.pick(prey), rng.pick(prey)];
  sample.sort((a, b) => a.ind.hp - b.ind.hp || b.ind.age - a.ind.age);
  const target = sample[0]!;
  const h = hunter.ind.stats;
  const p = target.ind.stats;
  const atk = h[S.ATK]! + h[S.SPD]! + h[S.PER]!;
  const def = p[S.DEF]! + p[S.SPD]! + p[S.EVA]! + p[S.STL]!;
  // mồi càng hiếm càng khó tìm: × số mồi / (số mồi + PREY_REFUGE)
  const perMille = Math.floor((atk * 1000 * prey.length) / (Math.max(1, atk + def) * (prey.length + PREY_REFUGE)));
  if (!rng.chance(perMille)) {
    target.ind.counters[C.nearDeathSurvived]!++;
    target.xp += 3; // sống sót sau một trận trong lãnh thổ
    return 0;
  }
  rep.huntsOk++;
  kill(target, "hunted");
  hunter.ind.counters[C.kills]!++;
  hunter.ind.counters[C.preyEaten]!++;
  hunter.xp += XP.huntBase + XP.huntPerPreyLevel * target.ind.level;
  return Math.floor((p[S.SIZ]! * PREY_FOOD_PER_SIZ) / 100);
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
