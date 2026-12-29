/** Từng người dân: sinh ra, giống cha mẹ, họ hàng, tuổi thọ, thể chất. Hàm thuần, chỉ dùng số nguyên và Rng. */
import { Rng } from "@gameque/shared";
import { ATTRS, PATHS, REALMS, ROOTS, TRAITS, VOCATIONS, type TraitFx, type TraitRow } from "./catalog.js";
import * as R from "./rules.js";

/** Cờ lưu trong DB: chỉ thêm bit mới. */
export const FLAG = { PINNED: 1, HOLD: 2, MANUAL: 4, SUMMONED: 8, REBORN: 16, LATE: 32, SOLDIER: 64 } as const;
/** Điều người chơi đã biết: đã đo linh căn, đã biết hệ hợp. Từ bit 2 là các hệ đã tu thử mà không hợp. */
export const KNOWN = { MEASURED: 1, PATH: 2 } as const, TRIED_SHIFT = 2;

export interface Person {
  id: number;
  /** 0 nữ, 1 nam. */
  sex: number;
  born: number;
  /** Tuổi thọ lúc còn là người thường. */
  life: number;
  /** 14 tổ tiên: cha mẹ 2, ông bà 4, cụ 8; 0 là không rõ. */
  anc: number[];
  spouse: number;
  /** Mã gia đình đang ở, 0 là ở nhờ. */
  family: number;
  kids: number; kidGoal: number; nextKid: number;
  surname: number;
  /** Bit theo ROOTS; 0 là không có linh căn. */
  roots: number;
  apt: number;
  voc: number[];
  /** Hệ hợp bẩm sinh, ẩn với người chơi. */
  gift: number;
  /** Hệ đang tu, −1 là chưa chọn. */
  way: number;
  /** Mã thể chất × 2, cộng 1 nếu do thẻ ban (không truyền cho con). */
  traits: number[];
  realm: number; layer: number; exp: number;
  /** Số năm còn phải nghỉ. */
  rest: number;
  fails: number;
  /** 0 là dân thường, 1–4 là bậc nhân vật quay ra. */
  hero: number;
  known: number;
  flags: number;
  /** Bảy thuộc tính gốc theo ATTRS, chưa cộng phần của tầng tu và huấn luyện. */
  attrs: number[];
  /** Mức huấn luyện, và binh chủng theo ARMS. */
  drill: number; arm: number;
  /** Số năm còn phải dưỡng thương, chưa ra trận được. */
  hurt: number;
  /** Phần tư chất nhờ đan, không truyền cho con. */
  aptUp: number;
  /** Số Phá Cảnh Đan đã uống, dùng cho lần đột phá kế tiếp. */
  aid: number;
  /** Độ thuần thục: [mã chiêu, điểm, mã chiêu, điểm…], chỉ ghi chiêu đã dùng. */
  skills: number[];
  /** Cuốn công pháp đã được truyền (ngoài phẩm Phàm có sẵn), mỗi mã một lần. */
  arts: number[];
  /** Tâm pháp, bộ pháp người chơi chọn; 0 là tự lấy cuốn phẩm cao nhất. */
  heart: number; feet: number;
}

export const has = (p: Person, flag: number): boolean => (p.flags & flag) !== 0;
export const setFlag = (p: Person, flag: number, on: boolean): void => { p.flags = on ? p.flags | flag : p.flags & ~flag; };
export const ageOf = (p: Person, year: number): number => year - p.born;

// ── Linh căn ──
export const rootCount = (mask: number): number => { let n = 0; for (; mask; mask &= mask - 1) n++; return n; };
const ODD_FROM = 5, NORMAL_MASK = 31;
export const ROOT_KINDS = ["Thiên linh căn", "Dị linh căn", "Song linh căn", "Tam linh căn", "Tứ linh căn", "Ngũ linh căn"] as const;
/** 0 thiên, 1 dị, 2 song, 3 tam, 4 tứ, 5 ngũ; −1 không có. */
export function rootKind(mask: number): number {
  const n = rootCount(mask);
  return n === 0 ? -1 : n === 1 ? (mask & NORMAL_MASK ? 0 : 1) : Math.min(5, n);
}
/** Chọn vị trí theo trọng số. */
export function weighted(rng: Rng, weights: readonly number[]): number {
  let x = rng.int(weights.reduce((a, b) => a + b, 0));
  for (let i = 0; i < weights.length; i++) if ((x -= weights[i]!) < 0) return i;
  return weights.length - 1;
}
export function rollRoots(rng: Rng, kind = weighted(rng, R.ROOT_KIND_PERMILLE)): number {
  if (kind === 0) return 1 << rng.int(ODD_FROM);
  if (kind === 1) return 1 << (ODD_FROM + rng.int(ROOTS.length - ODD_FROM));
  let mask = 0;
  while (rootCount(mask) < kind) mask |= 1 << addRoot(rng);
  return mask;
}
const addRoot = (rng: Rng): number => rng.int(100) < R.ROOT_ODD_PCT ? ODD_FROM + rng.int(ROOTS.length - ODD_FROM) : rng.int(ODD_FROM);
function childRoots(rng: Rng, a: number, b: number): number {
  if (rng.int(1000) >= R.ROOT_CHILD_PERMILLE[(a ? 1 : 0) + (b ? 1 : 0)]!) return 0;
  if (!a && !b) return rollRoots(rng);
  let mask = 0;
  for (let i = 0; i < ROOTS.length; i++) for (const parent of [a, b]) if (parent & (1 << i) && rng.int(2)) mask |= 1 << i;
  const all = a | b, pick = () => { const own = ROOTS.map((_, i) => i).filter((i) => all & (1 << i)); return 1 << rng.pick(own); };
  if (!mask) mask = pick();
  if (rng.int(100) < R.ROOT_MUTATE_PCT) { if (rng.int(2) && rootCount(mask) > 1) mask &= mask - 1; else mask |= 1 << addRoot(rng); }
  const single = rootCount(a) === 1 || rootCount(b) === 1;
  if (rootCount(mask) === 1 && !single && rng.int(100) >= R.ROOT_SINGLE_PCT) while (rootCount(mask) < 2) mask |= rootCount(all) > 1 ? pick() : 1 << addRoot(rng);
  while (rootCount(mask) > 5) mask &= mask - 1;
  return mask;
}

// ── Tư chất, tư chất nghề ──
/** Lệch quanh 0, độ lệch chuẩn khoảng 11: tổng ba con xúc xắc 22 mặt. */
const bell = (rng: Rng): number => rng.int(22) + rng.int(22) + rng.int(22) - 31;
function genius(rng: Rng): number {
  if (rng.int(100) >= R.APT_GENIUS_PCT) return 0;
  let n = 1; while (rng.int(R.APT_GENIUS_MEAN) && n < 1000) n++;
  return n;
}
export const rollApt = (rng: Rng, mean: number = R.APT_MEAN): number => Math.max(10, mean + bell(rng) + genius(rng));
export const childApt = (rng: Rng, a: number, b: number): number => rollApt(rng, R.APT_MEAN + Math.trunc(((a + b - 2 * R.APT_MEAN) * R.APT_KEEP_PCT) / 200));
const childVoc = (rng: Rng, a: number, b: number): number => Math.max(1, ((a + b) >> 1) + rng.range(-R.VOC_DRIFT, R.VOC_DRIFT) + (rng.int(100) < R.VOC_GIFT_PCT ? rng.range(...R.VOC_GIFT) : 0));

// ── Thể chất ──
const POOL = [...TRAITS.values()], WEIGHTS = POOL.map((t) => t.weight);
export function rollTrait(rng: Rng, own: readonly number[], ok: (t: TraitRow) => boolean = () => true): number | undefined {
  for (let tries = 0; tries < 60; tries++) { const t = POOL[weighted(rng, WEIGHTS)]!; if (ok(t) && !own.some((x) => x >> 1 === t.id)) return t.id; }
  return undefined;
}
function rollTraits(rng: Rng): number[] {
  const k = weighted(rng, R.TRAIT_COUNT_PERMILLE), n = k < 5 ? k : k === 5 ? rng.range(5, 9) : rng.range(10, 12), out: number[] = [];
  while (out.length < n) { const id = rollTrait(rng, out); if (id === undefined) break; out.push(id * 2); }
  return out;
}
/** Thẻ chỉ ra loại tốt hoặc được và mất. */
export const rollCardTrait = (rng: Rng): number => rollTrait(rng, [], (t) => t.kind !== 2)!;

/** Hệ này có hợp với người đó không: hệ bẩm sinh, hệ của một thể chất đang có, hoặc Hỗn Độn Thể. */
export const suits = (p: Person, way: number): boolean => way >= 0 && (way === p.gift || p.traits.some((x) => { const t = TRAITS.get(x >> 1)!; return t.path === way || !!t.fx.anyPath; }));
/** Thể chất đang có tác dụng: loại chung luôn có, loại của hệ thì phải đang tu đúng hệ đó. */
export const activeFx = (p: Person): TraitFx[] => p.traits.map((x) => TRAITS.get(x >> 1)!).filter((t) => t.path < 0 || t.path === p.way).map((t) => t.fx);
export const sumFx = (fx: readonly TraitFx[], key: "apt" | "exp" | "expLow" | "expHigh" | "break" | "breakHigh" | "life" | "stone" | "leak" | "spouseExp" | "inherit" | "dmg" | "hp" | "def" | "eva" | "haste"): number => fx.reduce((n, f) => n + (f[key] ?? 0), 0);
export const hasFx = (p: Person, key: "noMarry" | "noRest" | "noBurn" | "anyPath" | "wrongOk" | "late" | "rebirth"): boolean => p.traits.length > 0 && activeFx(p).some((f) => f[key]);

// ── Tuổi thọ ──
export function lifeOf(p: Person): number {
  if (p.realm > R.LIFE_BONUS.length - 1) return R.IMMORTAL;
  let n = p.life;
  for (let r = 1; r <= p.realm; r++) n += R.LIFE_BONUS[r]!;
  return p.traits.length ? Math.max(1, Math.floor((n * Math.max(10, 100 + sumFx(activeFx(p), "life"))) / 100)) : n;
}

// ── Sinh ra ──
const SURNAMES = ["Lạc", "Hùng", "Âu", "Thục", "Đinh", "Lý", "Trần", "Lê", "Mạc", "Phùng", "Khúc", "Ngô", "Dương", "Vũ", "Đoàn", "Tạ", "Hồ", "Đỗ", "Cao", "Kiều", "Bùi", "Đặng", "Tô", "Lưu"] as const;
const GIVEN = [
  ["Nguyệt", "Hạ", "Trúc", "Mai", "Lan", "Diệp", "Tuyết", "Liên", "Yến", "Quỳnh", "Sương", "Hà", "Vân", "Ngân", "Thảo", "An"],
  ["Sơn", "Long", "Hạc", "Tùng", "Hải", "Thạch", "Phong", "Dũng", "Khang", "Bách", "Lâm", "Kiên", "Hổ", "Vũ", "Quân", "Minh"],
] as const;
const MIDDLE = [["Thanh", "Ngọc", "Bạch", "Tử", "Linh", "Thu", "Gia", "Hàn"], ["Thanh", "Minh", "Huyền", "Thiên", "Hàn", "Tử", "Gia", "Đại"]] as const;
/** Tên suy ra từ seed bộ lạc và mã người nên chỉ cần lưu họ. */
export function nameOf(seed: number, id: number, sex: number, surname: number): string {
  const rng = new Rng((seed ^ Math.imul(id, 0x5bd1e995)) >>> 0), s = sex ? 1 : 0;
  return `${SURNAMES[surname % SURNAMES.length]} ${rng.pick(MIDDLE[s])} ${rng.pick(GIVEN[s])}`;
}

/** Bảy thuộc tính của người mới. */
export const rollAttrs = (rng: Rng): number[] => ATTRS.map(() => rng.range(...R.ATTR_NEWCOMER));
/** Con ở khoảng giữa cha mẹ. */
const childAttr = (rng: Rng, a: number, b: number): number => Math.max(1, ((a + b) >> 1) + rng.range(-R.ATTR_DRIFT, R.ATTR_DRIFT));

const blank = (id: number, born: number, sex: number): Person => ({ id, sex, born, life: 60, anc: Array<number>(14).fill(0), spouse: 0, family: 0, kids: 0, kidGoal: 0, nextKid: 0, surname: 0, roots: 0, apt: R.APT_MEAN, voc: [], gift: 0, way: -1, traits: [], realm: 0, layer: 0, exp: 0, rest: 0, fails: 0, hero: 0, known: 0, flags: 0, attrs: [], drill: 0, arm: 0, hurt: 0, aptUp: 0, aid: 0, skills: [], heart: 0, feet: 0, arts: [] });
/** Một nửa số người nghiêng về các hệ bộ lạc đã chọn, để công trình không bị bỏ không. */
const rollGift = (rng: Rng, chosen: readonly number[]): number => chosen.length && rng.int(2) ? rng.pick(chosen) : rng.int(PATHS.length);

export function newcomer(rng: Rng, id: number, year: number, chosen: readonly number[], opt: { age?: number; sex?: number; rootPct?: number } = {}): Person {
  const p = blank(id, year - (opt.age ?? rng.range(16, 28)), opt.sex ?? rng.int(2));
  p.life = rng.range(R.LIFE_MIN, R.LIFE_MAX); p.surname = rng.int(SURNAMES.length);
  p.apt = rollApt(rng); p.voc = VOCATIONS.map(() => rng.range(...R.VOC_NEWCOMER));
  if (rng.int(100) < (opt.rootPct ?? R.SETTLER_ROOT_PCT)) { p.roots = rollRoots(rng); p.traits = rollTraits(rng); }
  p.gift = rollGift(rng, chosen); p.attrs = rollAttrs(rng);
  return p;
}
/** Nhân vật quay ra: bậc 0–3 theo HERO_GRADES. Luôn có linh căn và đã ở Luyện Khí, nhưng chưa chọn hệ. */
export function newHero(rng: Rng, id: number, year: number, chosen: readonly number[], grade: number): Person {
  const p = newcomer(rng, id, year, chosen, { rootPct: 0 });
  p.roots = rollRoots(rng, weighted(rng, R.HERO_ROOTS[grade]!)); p.traits = rollTraits(rng);
  p.apt += R.HERO_APT[grade]!; p.attrs = p.attrs.map((n) => n + R.HERO_ATTR[grade]!); p.hero = grade + 1; p.known = KNOWN.MEASURED; setFlag(p, FLAG.SUMMONED, true);
  p.realm = 1; p.layer = 1; p.exp = Math.floor((expToFill(1) * R.HERO_EXP_PCT[grade]!) / 100); climb(p);
  return p;
}
export function child(rng: Rng, id: number, year: number, f: Person, m: Person, chosen: readonly number[], frailPct: number): Person {
  const p = blank(id, year, rng.int(2));
  p.anc = [f.id, m.id, f.anc[0]!, f.anc[1]!, m.anc[0]!, m.anc[1]!, ...f.anc.slice(2, 6), ...m.anc.slice(2, 6)];
  p.life = rng.int(100) < frailPct ? rng.int(R.FRAIL_PCT) : rng.range(R.LIFE_MIN, R.LIFE_MAX);
  p.surname = f.surname; p.family = m.family;
  p.apt = childApt(rng, f.apt - f.aptUp, m.apt - m.aptUp); p.voc = VOCATIONS.map((_, k) => childVoc(rng, f.voc[k]!, m.voc[k]!));
  p.roots = childRoots(rng, f.roots, m.roots); p.gift = rollGift(rng, chosen);
  p.attrs = ATTRS.map((_, k) => childAttr(rng, f.attrs[k]!, m.attrs[k]!));
  if (p.roots) p.traits = childTraits(rng, f, m);
  return p;
}
/** Xét riêng từng thể chất bẩm sinh của cha mẹ, rồi thêm phần ngẫu nhiên của riêng đứa trẻ khi cha mẹ không truyền gì. */
function childTraits(rng: Rng, f: Person, m: Person): number[] {
  const out: number[] = [];
  for (const parent of [f, m]) {
    const extra = parent.traits.length ? sumFx(activeFx(parent), "inherit") : 0;
    for (const x of parent.traits) {
      if (x & 1 || out.includes(x)) continue;
      const base = TRAITS.get(x >> 1)!.holy ? R.HOLY_INHERIT_PCT : R.TRAIT_INHERIT_PCT;
      if (rng.int(100) < (extra === 100 ? base * 2 : base + extra)) out.push(x);
    }
  }
  return out.length ? out : rollTraits(rng);
}

/** Có chung cha mẹ, ông bà hoặc cụ, hoặc người này là tổ tiên của người kia. */
export function related(a: Person, b: Person): boolean {
  if (a.anc.includes(b.id) || b.anc.includes(a.id)) return true;
  for (const x of a.anc) if (x && b.anc.includes(x)) return true;
  return false;
}

// ── Tầng ──
/** Kinh nghiệm của cả 10 tầng một cảnh giới. */
export const expToFill = (realm: number): number => (R.LAYER_EXP[realm] ?? []).reduce((a, b) => a + b, 0);
/** Kinh nghiệm để qua tầng đang ở. Cảnh giới 0 là Khai Linh: đủ thì lên Luyện Khí tầng 1. */
export const expNeed = (p: Person): number => p.realm === 0 ? R.KHAI_LINH_EXP : R.LAYER_EXP[p.realm]?.[p.layer - 1] ?? 0;
/** Một năm hồi máu. */
export const healOne = (p: Person): void => { if (p.hurt) p.hurt = Math.max(0, p.hurt - R.HEAL_PCT); };
/** Mất máu, tính theo % máu tối đa. */
export const wound = (p: Person, pct: number): void => { p.hurt = Math.min(R.HURT_MAX, p.hurt + pct); };
/** Mất trên 50% máu: bị thương nặng. */
export const heavy = (p: Person): boolean => p.hurt > R.HEAVY_PCT;
export const isMaxed = (p: Person): boolean => p.realm > 0 && p.realm < R.EXP_UNIT.length && p.layer === R.LAYERS && p.exp >= expNeed(p);
/** Đủ kinh nghiệm thì lên tầng; đầy tầng 10 thì dừng ở bình cảnh. */
export function climb(p: Person): void {
  if (p.realm < 1 || p.realm >= R.EXP_UNIT.length) return;
  while (p.layer < R.LAYERS && p.exp >= expNeed(p)) { p.exp -= expNeed(p); p.layer++; }
  if (p.layer === R.LAYERS) p.exp = Math.min(p.exp, expNeed(p));
}
export const realmText = (p: Person): string => p.realm === 0 ? (p.roots && (p.way >= 0 || p.exp > 0) ? "Khai Linh" : REALMS[0]) : p.realm === REALMS.length - 1 ? REALMS[p.realm]! : `${REALMS[p.realm]} tầng ${p.layer}`;
