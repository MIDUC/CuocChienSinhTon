/** Tạo loài, sinh sản, di truyền, đột biến (mục 2, 3, 7 trong bảng quy tắc). */
import {
  COUNTER_KEYS, LOOK_KEYS, LOOK_RANGE, Rng, STAT_INDEX, calcStats, effectiveGenes, emptyStats, gene, toFixed,
  type GameConfig, type GeneDef, type GeneRef,
} from "@gameque/shared";
import { NO_MUTATE_ROLES, RECESSIVE, SPECIALTY_MAX, SPECIALTY_MIN } from "./rules.js";
import { FLAG, DEATH_CAUSES, type Individual, type SexMode, type Species, type Territory } from "./types.js";

const RARITY_WEIGHT: Record<GeneDef["rarity"], number> = { "Thường": 50, "Ít gặp": 30, "Hiếm": 15, "Sử thi": 4, "Huyền thoại": 1 };
const DEFECT_GROUP = "Gene lỗi - bệnh di truyền";
const SEX = { DUC: "SS001", CAI: "SS002", LUONG_TINH: "SS003", VO_TINH: "SS004" };

function pools(cfg: GameConfig) {
  const all = [...cfg.genes.values()];
  return {
    specialty: all.filter((g) => g.role === "Đặc trưng" && g.group !== DEFECT_GROUP && g.tier === 1),
    hidden: all.filter((g) => g.role === "Ẩn (chờ kích hoạt)"),
    defect: all.filter((g) => g.group === DEFECT_GROUP),
    any: all.filter((g) => g.role === "Đặc trưng" || g.role === "Ẩn (chờ kích hoạt)"),
  };
}
let poolCache: { cfg: GameConfig; p: ReturnType<typeof pools> } | undefined;
function pool(cfg: GameConfig) {
  if (poolCache?.cfg !== cfg) poolCache = { cfg, p: pools(cfg) };
  return poolCache.p;
}

function pickWeighted(rng: Rng, list: GeneDef[]): GeneDef {
  const total = list.reduce((s, g) => s + RARITY_WEIGHT[g.rarity], 0);
  let r = rng.int(total);
  for (const g of list) {
    r -= RARITY_WEIGHT[g.rarity];
    if (r < 0) return g;
  }
  return list[list.length - 1]!;
}

const slotCache = new WeakMap<GameConfig, Map<string, number>>();
export function slotOf(cfg: GameConfig, code: string): number {
  let slots = slotCache.get(cfg);
  if (!slots) {
    slots = new Map();
    cfg.sim.slots.forEach((s, i) => { for (const c of s.codes) if (!slots!.has(c)) slots!.set(c, i); });
    slotCache.set(cfg, slots);
  }
  return slots.get(code) ?? -1;
}

export interface SpeciesTemplate {
  base: Int32Array;
  sexMode: SexMode;
  slotGenes: string[]; // mỗi khe một mã (khe giới tính: mã của cá thể đầu tiên)
  specialty: string[];
  hidden: string[];
  look: Int16Array;
}

function clampLook(i: number, v: number): number {
  const r = LOOK_RANGE[LOOK_KEYS[i]!];
  return Math.max(r.min, Math.min(r.max, v));
}

/** Nét dáng: quanh giá trị gốc ± drift (founder) hoặc trung bình cha mẹ ± drift (con non). */
function lookAround(base: ArrayLike<number>, rng: Rng, other?: ArrayLike<number>): Int16Array {
  const out = new Int16Array(LOOK_KEYS.length);
  LOOK_KEYS.forEach((k, i) => {
    const mid = other ? Math.round((base[i]! + other[i]!) / 2) : base[i]!;
    const d = LOOK_RANGE[k].drift;
    out[i] = clampLook(i, mid + rng.range(-d, d));
  });
  return out;
}

/** Loài ngẫu nhiên cho người chơi mới. `diet` ép chế độ ăn (mã gene TA…). */
export function randomSpeciesTemplate(cfg: GameConfig, rng: Rng, opts: { diet?: string; bodyPlan?: string } = {}): SpeciesTemplate {
  const base = emptyStats();
  for (const s of cfg.stats) base[s.index] = rng.range(toFixed(s.speciesBase[0]), toFixed(s.speciesBase[1]));
  const r = rng.int(100);
  const sexMode: SexMode = r < 80 ? "DUC_CAI" : r < 95 ? "LUONG_TINH" : "VO_TINH";
  const slotGenes = cfg.sim.slots.map((slot) => {
    if (slot.name === "Chế độ ăn") return opts.diet ?? rng.pick(["TA001", "TA001", "TA001", "TA006", "TA008", "TA005", "TA002", "TA007"]);
    if (slot.name === "Giới tính") return sexMode === "DUC_CAI" ? SEX.DUC : sexMode === "LUONG_TINH" ? SEX.LUONG_TINH : SEX.VO_TINH;
    if (slot.name === "Dáng cơ thể" && opts.bodyPlan) return opts.bodyPlan;
    // khe nhiều lựa chọn (dáng cơ thể, màu): chọn theo độ hiếm
    return slot.codes.length > 1 ? pickWeighted(rng, slot.codes.map((c) => gene(cfg, c))).code : slot.codes[0]!;
  });
  const p = pool(cfg);
  const n = rng.range(SPECIALTY_MIN, SPECIALTY_MAX);
  const specialty = new Set<string>();
  while (specialty.size < n) specialty.add(pickWeighted(rng, p.specialty).code);
  const hidden = new Set<string>();
  const nh = rng.range(1, 4);
  while (hidden.size < nh) hidden.add(rng.pick(p.hidden).code);
  const look = new Int16Array(LOOK_KEYS.length);
  LOOK_KEYS.forEach((k, i) => (look[i] = rng.range(LOOK_RANGE[k].min, LOOK_RANGE[k].max)));
  look[LOOK_KEYS.indexOf("backCurve")] = rng.range(0, 25); // phần lớn loài lưng khá thẳng
  return { base, sexMode, slotGenes, specialty: [...specialty], hidden: [...hidden], look };
}

export function addSpecies(t: Territory, name: string, tpl: SpeciesTemplate): Species {
  const sp: Species = {
    id: t.species.size + 1,
    name,
    base: tpl.base,
    sexMode: tpl.sexMode,
    look: tpl.look,
    born: 0,
    deaths: Object.fromEntries(DEATH_CAUSES.map((c) => [c, 0])) as Species["deaths"],
  };
  t.species.set(sp.id, sp);
  return sp;
}

export function makeIndividual(cfg: GameConfig, t: Territory, sp: Species, genes: GeneRef[], rng: Rng, look?: Int16Array): Individual {
  const ind = createIndividual(cfg, t.nextId, sp, genes, rng, look);
  t.nextId++;
  return ind;
}

/** Dựng cá thể trước khi xác nhận thêm vào lãnh thổ. */
function createIndividual(cfg: GameConfig, id: number, sp: Species, genes: GeneRef[], rng: Rng, look?: Int16Array): Individual {
  const ind: Individual = {
    id,
    speciesId: sp.id,
    seed: rng.nextU32(),
    age: 0,
    level: 1,
    xp: 0,
    hp: 0,
    hunger: 0,
    store: 0,
    flags: FLAG.BREED,
    lastMigrationTick:-1000,
    genes,
    stats: emptyStats(),
    counters: new Int32Array(COUNTER_KEYS.length),
    look: look ?? lookAround(sp.look, rng),
    equip: [],
  };
  recalc(cfg, sp, ind);
  ind.hp = ind.stats[STAT_INDEX.HP]!;
  return ind;
}

export function recalc(cfg: GameConfig, sp: Species, ind: Individual): void {
  ind.stats = calcStats(cfg, sp.base, ind.genes, ind.level, ind.seed, ind.equip);
}

/** Cá thể sáng lập: gene nền theo khe + mỗi gene đặc trưng của loài có 80% + gene ẩn. */
export function founder(cfg: GameConfig, t: Territory, sp: Species, tpl: SpeciesTemplate, rng: Rng): Individual {
  const genes: GeneRef[] = tpl.slotGenes.map((code) => {
    if (tpl.sexMode === "DUC_CAI" && (code === SEX.DUC || code === SEX.CAI)) code = rng.int(2) ? SEX.DUC : SEX.CAI;
    return { code, tier: 1, hidden: false };
  });
  for (const c of tpl.specialty) if (rng.chance(800)) genes.push({ code: c, tier: 1, hidden: false });
  for (const c of tpl.hidden) genes.push({ code: c, tier: 1, hidden: true });
  return makeIndividual(cfg, t, sp, genes, rng);
}

export function hasEffective(cfg: GameConfig, ind: Individual, code: string): boolean {
  return effectiveGenes(cfg, ind.genes).some((g) => g.code === code);
}

export function sexOf(cfg: GameConfig, ind: Individual): string | undefined {
  return ind.genes.find((g) => g.code.startsWith("SS0") && Object.values(SEX).includes(g.code))?.code;
}

/** Sinh con. `b` = null nghĩa là tự sinh sản (lưỡng tính tự thụ, vô tính phân đôi): con giống hệt, đột biến bằng nửa.
 * Có giới hạn kích thước thì kiểm tra sau di truyền/đột biến; không đủ chỗ sẽ trả null, không tăng mã hay bộ đếm.
 */
export function breed(cfg: GameConfig, t: Territory, sp: Species, a: Individual, b: Individual | null, rng: Rng): Individual;
export function breed(cfg: GameConfig, t: Territory, sp: Species, a: Individual, b: Individual | null, rng: Rng, maxSize: number): Individual | null;
export function breed(cfg: GameConfig, t: Territory, sp: Species, a: Individual, b: Individual | null, rng: Rng, maxSize = Infinity): Individual | null {
  let genes: GeneRef[];
  if (!b) {
    genes = a.genes.filter((g) => g.code !== "HY038").map((g) => ({ ...g }));
  } else {
    genes = [];
    // gene nền: mỗi khe lấy từ cha hoặc mẹ
    cfg.sim.slots.forEach((slot, i) => {
      if (slot.name === "Giới tính") {
        const code = sp.sexMode === "DUC_CAI" ? (rng.int(2) ? SEX.DUC : SEX.CAI) : (sexOf(cfg, a) ?? SEX.LUONG_TINH);
        genes.push({ code, tier: 1, hidden: false });
        return;
      }
      const from = rng.int(2) ? a : b;
      const g = from.genes.find((x) => slotOf(cfg, x.code) === i) ?? a.genes.find((x) => slotOf(cfg, x.code) === i);
      if (g) genes.push({ ...g });
    });
    // gene khác: mỗi gene của mỗi bên 50%; gene lặn chỉ hiệu lực khi nhận từ cả hai bên
    const codes = [...new Set([...a.genes, ...b.genes].map((g) => g.code))];
    for (const code of codes) {
      if (slotOf(cfg, code) >= 0 || code === "HY038" || gene(cfg, code).heritable === "Không") continue;
      const ga = a.genes.find((g) => g.code === code);
      const gb = b.genes.find((g) => g.code === code);
      const fromA = ga !== undefined && rng.chance(500);
      const fromB = gb !== undefined && rng.chance(500);
      if (!fromA && !fromB) continue;
      const hidden = RECESSIVE.has(code)
        ? !(fromA && fromB)
        : (!fromA || ga!.hidden) && (!fromB || gb!.hidden);
      genes.push({ code, tier: (ga ?? gb)!.tier, hidden });
    }
    trimSpecialty(cfg, genes, rng, a.lockedGene??b.lockedGene);
  }
  const lockedGene=a.lockedGene??b?.lockedGene;
  const restoreLock=()=>{
    if(!lockedGene)return;
    const ref=[...a.genes,...(b?.genes??[])].find((r)=>r.code===lockedGene);if(!ref)return;
    const line=gene(cfg,lockedGene).line,slot=slotOf(cfg,lockedGene);
    genes=genes.filter((r)=>gene(cfg,r.code).line!==line&&(slot<0||slotOf(cfg,r.code)!==slot));
    genes.push({...ref});
  };
  restoreLock();
  const mutPerMille = Math.floor(((a.stats[STAT_INDEX.MUT]! + (b ?? a).stats[STAT_INDEX.MUT]!) / 2) / 10) / (b ? 1 : 2);
  if (rng.chance(Math.floor(mutPerMille))) mutate(cfg, genes, rng);
  if(lockedGene){restoreLock();trimSpecialty(cfg,genes,rng,lockedGene);}
  const child = createIndividual(cfg, t.nextId, sp, genes, rng, lookAround(a.look, rng, (b ?? a).look));
  if(lockedGene)child.lockedGene=lockedGene;
  if (child.stats[STAT_INDEX.SIZ]! > maxSize) return null;
  t.nextId++;
  sp.born++;
  return child;
}

function specialtyIdx(cfg: GameConfig, genes: GeneRef[]): number[] {
  return genes.map((g, i) => (slotOf(cfg, g.code) < 0 && !g.hidden ? i : -1)).filter((i) => i >= 0);
}

function trimSpecialty(cfg: GameConfig, genes: GeneRef[], rng: Rng, lockedGene?:string): void {
  let idx = specialtyIdx(cfg, genes);
  while (idx.length > SPECIALTY_MAX) {
    const removable=idx.filter((i)=>genes[i]!.code!==lockedGene);
    genes.splice(removable[rng.int(removable.length)]!, 1);
    idx = specialtyIdx(cfg, genes);
  }
  while (idx.length < SPECIALTY_MIN) {
    const g = pickWeighted(rng, pool(cfg).specialty);
    if (!genes.some((x) => x.code === g.code)) genes.push({ code: g.code, tier: 1, hidden: false });
    idx = specialtyIdx(cfg, genes);
  }
}

export type Mutation = "add" | "defect" | "remove" | "tier" | "slot";

/** Đột biến: thêm gene (đôi khi gene lỗi), mất gene, đổi bậc trong dòng, hoặc đổi gene nền trong khe (màu, dáng…). */
export function mutate(cfg: GameConfig, genes: GeneRef[], rng: Rng): Mutation {
  const p = pool(cfg);
  const r = rng.int(100);
  if (r >= 90) {
    // đổi gene trong một khe có nhiều lựa chọn (không đổi giới tính)
    const slots = cfg.sim.slots
      .map((s, i) => ({ s, i }))
      .filter(({ s }) => s.codes.length > 1 && s.name !== "Giới tính");
    const { s, i } = rng.pick(slots);
    const at = genes.findIndex((g) => slotOf(cfg, g.code) === i);
    const code = pickWeighted(rng, s.codes.map((c) => gene(cfg, c))).code;
    if (at >= 0) genes[at] = { code, tier: 1, hidden: false };
    return "slot";
  }
  if (r < 40) {
    const defect = rng.chance(200);
    const g = defect ? rng.pick(p.defect) : pickWeighted(rng, p.any);
    if (!genes.some((x) => x.code === g.code)) genes.push({ code: g.code, tier: 1, hidden: g.role.startsWith("Ẩn") });
    return defect ? "defect" : "add";
  }
  if (r < 70) {
    const idx = specialtyIdx(cfg, genes);
    if (idx.length > SPECIALTY_MIN) genes.splice(idx[rng.int(idx.length)]!, 1);
    return "remove";
  }
  const tiered = genes.map((g, i) => ({ g, i })).filter(({ g }) => (cfg.lines.get(gene(cfg, g.code).line)?.length ?? 1) > 1);
  if (tiered.length > 0) {
    const { g, i } = rng.pick(tiered);
    const line = cfg.lines.get(gene(cfg, g.code).line)!;
    const pos = line.indexOf(g.code);
    const next = Math.max(0, Math.min(line.length - 1, pos + (rng.int(2) ? 1 : -1)));
    if (!NO_MUTATE_ROLES.has(gene(cfg, line[next]!).role)) genes[i] = { ...g, code: line[next]! };
  }
  return "tier";
}
