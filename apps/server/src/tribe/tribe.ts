/**
 * Mô phỏng bộ lạc tu tiên: dân thường tính theo nhóm, chỉ người có tên mới lưu riêng.
 * Hàm thuần, chỉ dùng số nguyên và Rng theo (seed, năm) nên cùng seed cho cùng kết quả.
 * Khối lượng tính không phụ thuộc số dân.
 */
import { Rng } from "@gameque/shared";
import * as R from "./rules.js";

const B = R.BANDS.length, Q = R.ROOTS.length, C = R.GROUP_REALMS;
export const GROUPS = B * Q * C;
/** Vị trí của nhóm trong mảng `people`. Thứ tự này là định dạng lưu, không được đổi. */
export const groupIndex = (band: number, root: number, realm: number): number => (realm * Q + root) * B + band;

export interface Named { id: number; root: number; element: number; realm: number; born: number }
/** Tỉ lệ nghề của người lao động, tổng 100. */
export interface Jobs { farm: number; gather: number; build: number; guard: number }

export interface Tribe {
  seed: number;
  year: number;
  tickCarry: number;
  tier: number;
  people: Int32Array;
  named: Named[];
  nextId: number;
  homes: number;
  food: number; // ×100
  wood: number; // ×100
  stone: number; // ×100
  /** Bỏ trống: quản sự tự chia nghề theo nhu cầu. */
  jobs?: Jobs;
  /** Số năm chờ cơ duyên để lên cấp. */
  fate: number;
  /** Cấp từng loại công trình, theo thứ tự R.BUILDINGS. */
  buildings: number[];
}

export interface YearReport {
  births: number; died: number; starved: number; wanderers: number;
  /** Mức no trong năm, %. */
  fed: number;
  drought: boolean;
  /** Bị cướp vì thiếu người canh gác. */
  raid: boolean;
  /** Số người lên từng cảnh giới trong năm. */
  ascended: number[];
  tierUp: boolean;
  /** Người có tên mới xuất hiện, vừa lên cảnh giới, vừa qua đời trong năm. */
  born: Named[]; risen: Named[]; lost: Named[];
}

export function newTribe(seed: number): Tribe {
  const people = new Int32Array(GROUPS);
  [22, 40, 38, 48, 28, 14, 5].forEach((n, band) => { people[groupIndex(band, 0, 0)] = n; });
  people[groupIndex(2, 1, 0)] = 4;
  people[groupIndex(2, 2, 0)] = 1;
  return { seed: seed >>> 0, year: 0, tickCarry: 0, tier: 0, people, named: [], nextId: 1, homes: 300, food: 20000, wood: 10000, stone: 5000, fate: 0, buildings: R.BUILDINGS.map(() => 0) };
}

/** n × phần triệu, phần lẻ thành một lần gieo: trung bình đúng tỉ lệ, không bao giờ vượt n. */
export function portion(rng: Rng, n: number, ppm: number): number {
  if (n <= 0 || ppm <= 0) return 0;
  if (ppm >= R.MILLION) return n;
  const x = n * ppm, whole = Math.floor(x / R.MILLION);
  return whole + (rng.int(R.MILLION) < x % R.MILLION ? 1 : 0);
}

export function population(t: Tribe): number {
  let n = t.named.length;
  for (const k of t.people) n += k;
  return n;
}
/** Số người theo từng cảnh giới, gồm cả người có tên. */
export function realmCounts(t: Tribe): number[] {
  const out = R.REALMS.map(() => 0);
  t.people.forEach((n, i) => { out[Math.floor(i / (B * Q))]! += n; });
  for (const p of t.named) out[p.realm]!++;
  return out;
}
/** Phàm nhân trong tuổi lao động. Người tu luyện không làm ruộng. */
export function workers(t: Tribe): number {
  let n = 0;
  for (let q = 0; q < Q; q++) for (const b of R.WORK_BANDS) n += t.people[groupIndex(b, q, 0)]!;
  return n;
}
export function foodNeed(t: Tribe): number {
  let need = t.named.length * R.FOOD_PER_PERSON;
  t.people.forEach((n, i) => { need += n * (i % B === 0 ? R.FOOD_PER_CHILD : R.FOOD_PER_PERSON); });
  return need;
}

const share = (n: number, pct: number) => Math.floor((n * pct) / 100);
/** 100% cộng phần thưởng của công trình. */
export const bonusPct = (t: Tribe, kind: number): number => 100 + t.buildings[kind]! * R.BUILDINGS[kind]!.perLevel;
export const spiritSlots = (t: Tribe): number => share(R.TIERS[t.tier]!.spirit, bonusPct(t, R.BUILDING.SPIRIT));
export const farmYield = (t: Tribe): number => share(R.FARM_YIELD, bonusPct(t, R.BUILDING.FIELD));
export const gatherYield = (t: Tribe): number => share(R.GATHER_YIELD, bonusPct(t, R.BUILDING.WORKSHOP));
export const buildYield = (t: Tribe): number => share(R.BUILD_YIELD, bonusPct(t, R.BUILDING.CARPENTER));
export const raidPct = (guard: number): number => Math.max(0, R.GUARD_SAFE - guard) * R.RAID_PCT_PER_MISSING;

/** Lý do chưa nâng được công trình, hoặc undefined nếu nâng được. */
export function buildBlocked(t: Tribe, kind: number): string | undefined {
  const level = t.buildings[kind];
  if (level === undefined) return "Không có công trình này.";
  if (level >= R.BUILDING_COST.length) return "Đã đạt cấp tối đa.";
  if (level > t.tier) return `Cần lên ${R.TIERS[level]!.name} để nâng tiếp.`;
  const cost = R.BUILDING_COST[level]! * 100;
  if (t.wood < cost || t.stone < cost) return "Chưa đủ gỗ và đá.";
  return undefined;
}
/** Xây hoặc nâng một cấp, có hiệu lực từ năm sau. */
export function upgrade(t: Tribe, kind: number): boolean {
  if (buildBlocked(t, kind)) return false;
  const cost = R.BUILDING_COST[t.buildings[kind]!]! * 100;
  t.wood -= cost; t.stone -= cost; t.buildings[kind]!++;
  return true;
}

/** Quản sự chia nghề: lo đủ ăn trước, 10% canh gác, còn lại xây nhà và khai thác. */
export function autoJobs(t: Tribe): Jobs {
  const w = Math.max(1, workers(t)), need = foodNeed(t);
  const goal = t.food < need ? 130 : t.food < need * 2 ? 110 : 85;
  const farm = Math.min(90, Math.ceil((need * goal) / (w * farmYield(t))));
  const guard = Math.min(R.GUARD_SAFE, 100 - farm);
  const rest = 100 - farm - guard;
  const wantHomes = t.homes < R.TIERS[t.tier]!.cap && t.wood >= R.HOME_WOOD;
  const build = wantHomes ? Math.floor(rest / 2) : 0;
  return { farm, guard, build, gather: rest - build };
}

export function setJobs(t: Tribe, jobs: Jobs | undefined): void {
  if (jobs) {
    const all = [jobs.farm, jobs.gather, jobs.build, jobs.guard];
    if (all.some((x) => !Number.isInteger(x) || x < 0) || all.reduce((a, b) => a + b, 0) !== 100) throw new Error("Tỉ lệ nghề phải là số nguyên không âm, tổng bằng 100.");
  }
  t.jobs = jobs && { ...jobs };
}

/** Đưa một người ra khỏi nhóm thành người có tên. Trả về undefined nếu hết suất. */
function addNamed(t: Tribe, rng: Rng, root: number, realm: number, born: number): Named | undefined {
  if (t.named.length >= R.TIERS[t.tier]!.named) return undefined;
  const p: Named = { id: t.nextId++, root, element: rng.int(R.ELEMENTS.length), realm, born };
  t.named.push(p);
  return p;
}
const bandStart = (band: number): number => R.BAND_YEARS.slice(0, band).reduce<number>((a, b) => a + b, 0);

/** Người chơi bổ nhiệm một người dân trong nhóm thành người có tên. */
export function appoint(t: Tribe, band: number, root: number, realm: number): Named | undefined {
  const valid = (x: number, n: number) => Number.isInteger(x) && x >= 0 && x < n;
  if (!valid(band, B) || !valid(root, Q) || !valid(realm, C)) return undefined;
  const i = groupIndex(band, root, realm);
  if (!t.people[i]) return undefined;
  const rng = new Rng((t.seed ^ Math.imul(t.nextId, 0x85ebca6b)) >>> 0);
  const p = addNamed(t, rng, root, realm, t.year - bandStart(band) - rng.int(R.BAND_YEARS[band]!));
  if (p) t.people[i]!--;
  return p;
}

export function stepYear(t: Tribe): YearReport {
  const rng = new Rng((t.seed ^ Math.imul(t.year + 1, 0x9e3779b1)) >>> 0);
  const g = t.people, tier = R.TIERS[t.tier]!;
  const rep: YearReport = { births: 0, died: 0, starved: 0, wanderers: 0, fed: 100, drought: false, raid: false, ascended: R.REALMS.map(() => 0), tierUp: false, born: [], risen: [], lost: [] };

  // 1. lao động
  const w = workers(t), jobs = t.jobs ?? autoJobs(t);
  rep.drought = rng.int(100) < R.DROUGHT_PCT;
  const harvest = rep.drought ? R.DROUGHT_YIELD : rng.range(R.HARVEST_MIN, R.HARVEST_MAX);
  t.food += share(share(w, jobs.farm) * farmYield(t), harvest);
  const gathered = share(w, jobs.gather) * gatherYield(t), store = tier.cap * R.STORE_PER_CAP;
  t.wood = Math.min(store, t.wood + gathered);
  t.stone = Math.min(store, t.stone + gathered);
  t.homes -= portion(rng, t.homes, R.HOME_DECAY);
  const built = Math.max(0, Math.min(share(share(w, jobs.build), buildYield(t)), Math.floor(t.wood / R.HOME_WOOD), tier.cap - t.homes));
  t.homes += built;
  t.wood -= built * R.HOME_WOOD;
  // Gieo bằng dãy số riêng để đổi mức canh gác không làm lệch các lượt gieo khác trong năm.
  if (new Rng((t.seed ^ Math.imul(t.year + 1, 0x27d4eb2f)) >>> 0).int(100) < raidPct(jobs.guard)) {
    rep.raid = true;
    t.food -= share(t.food, R.RAID_LOSS_PCT); t.wood -= share(t.wood, R.RAID_LOSS_PCT); t.stone -= share(t.stone, R.RAID_LOSS_PCT);
  }

  // 2. ăn
  const need = foodNeed(t), eaten = Math.min(need, t.food);
  rep.fed = need ? Math.floor((eaten * 100) / need) : 100;
  t.food = Math.min(t.food - eaten, need * (R.FOOD_STORE_YEARS + t.buildings[R.BUILDING.GRANARY]!));

  // 3. sinh: tính theo dân đầu năm, thêm vào nhóm ở cuối bước 4
  const pop = population(t), cap = Math.min(t.homes, tier.cap);
  let fertile = 0;
  for (let i = 0; i < GROUPS; i++) if ((R.BIRTH_BANDS as readonly number[]).includes(i % B)) fertile += g[i]!;
  const roomPct = cap > 0 ? Math.max(0, Math.min(R.ROOMY_PCT, Math.floor(((cap - pop) * 100) / cap))) : 0;
  const rate = R.BIRTH_CROWDED + Math.floor(((R.BIRTH_ROOMY - R.BIRTH_CROWDED) * roomPct) / R.ROOMY_PCT);
  if (rep.fed >= R.BIRTH_MIN_FED) rep.births = portion(rng, fertile, Math.floor((rate * rep.fed) / 100));

  // 4. chết và thêm tuổi: đi từ dải già về dải trẻ để không ai già hai lần
  for (let c = 0; c < C; c++) for (let q = 0; q < Q; q++) for (let b = B - 1; b >= 0; b--) {
    const i = groupIndex(b, q, c);
    if (!g[i]) continue;
    const old = portion(rng, g[i]!, deathRate(t, R.DEATH[c]![b]!));
    g[i]! -= old; rep.died += old;
    const hungry = portion(rng, g[i]!, Math.floor((R.STARVE_DEATH[b]! * (100 - rep.fed)) / 100));
    g[i]! -= hungry; rep.starved += hungry;
    if (b === B - 1) continue;
    const up = portion(rng, g[i]!, Math.floor(R.MILLION / R.BAND_YEARS[b]!));
    g[i]! -= up; g[i + 1]! += up;
  }
  let plain = rep.births;
  for (let q = Q - 1; q >= 1; q--) {
    let n = Math.min(plain, portion(rng, rep.births, R.ROOT_BIRTH[q]!));
    plain -= n;
    // Thiên linh căn được cả bộ lạc biết mặt đặt tên ngay khi sinh.
    if (q === Q - 1) while (n > 0) {
      const p = addNamed(t, rng, q, R.REALM.MORTAL, t.year);
      if (!p) break;
      rep.born.push(p); n--;
    }
    g[groupIndex(0, q, 0)]! += n;
  }
  g[groupIndex(0, 0, 0)]! += plain;

  // 5. tu luyện
  cultivate(t, rng, rep);

  // 6. lưu dân
  if (population(t) < R.WANDERER_BELOW) {
    rep.wanderers = rng.range(R.WANDERER_MIN, R.WANDERER_MAX);
    for (let k = 0; k < rep.wanderers; k++) g[groupIndex(k % 2 ? 3 : 2, 0, 0)]!++;
  }

  t.year++;
  // 7. lên cấp
  const next = R.TIERS[t.tier + 1];
  if (next && population(t) * 100 >= tier.cap * R.TIER_POP_PCT) {
    if (!hasRealm(t, next.realm)) t.fate++;
    else if (t.wood >= next.cost * 100 && t.stone >= next.cost * 100) {
      t.wood -= next.cost * 100; t.stone -= next.cost * 100;
      t.tier++; t.fate = 0; rep.tierUp = true;
    }
  }
  return rep;
}

/** Y quán giảm tỉ lệ chết thường; hết tuổi thọ thì không cứu được. */
const deathRate = (t: Tribe, ppm: number) => ppm >= R.MILLION ? ppm : share(ppm, bonusPct(t, R.BUILDING.CLINIC));
const hasRealm = (t: Tribe, realm: number): boolean => realmCounts(t).some((n, c) => c >= realm && n > 0);

function cultivate(t: Tribe, rng: Rng, rep: YearReport): void {
  const g = t.people, goal = R.TIERS[t.tier + 1]?.realm;
  /** Cơ duyên chỉ giúp đúng cảnh giới đang thiếu để lên cấp. */
  const chance = (base: number, realm: number) => Math.min(R.MILLION, realm === goal ? Math.floor((base * (100 + t.fate * R.FATE_PCT_PER_YEAR)) / 100) : base);
  const tribulation = (base: number) => Math.floor((base * R.TRIBULATION_DEATH_PCT) / 100);

  // Người có tên: đột phá, gặp thiên kiếp, qua đời.
  const steps = [undefined, R.TO_FOUNDATION, R.TO_CORE, R.TO_NASCENT];
  t.named = t.named.filter((p) => {
    const age = t.year - p.born;
    if (age >= R.LIFESPAN[p.realm]! || rng.int(R.MILLION) < R.NAMED_DEATH[p.realm]!) { rep.died++; rep.lost.push(p); return false; }
    if (!p.root || p.realm >= R.REALM.NASCENT || age < 5 || (p.realm > 0 && age < 15)) return true;
    const base = p.realm === 0 ? R.TO_QI : steps[p.realm]![p.root]!;
    if (rng.int(R.MILLION) < chance(base, p.realm + 1)) { p.realm++; rep.ascended[p.realm]!++; rep.risen.push(p); return true; }
    if (p.realm >= R.REALM.FOUNDATION && rng.int(R.MILLION) < tribulation(base)) { rep.died++; rep.lost.push(p); return false; }
    return true;
  });

  // Dân trong nhóm: xét từ cảnh giới cao xuống để một người chỉ lên một bậc mỗi năm.
  for (let q = Q - 1; q >= 1; q--) for (let b = B - 1; b >= 2; b--) {
    const i = groupIndex(b, q, R.REALM.FOUNDATION);
    let n = portion(rng, g[i]!, chance(R.TO_CORE[q]!, R.REALM.CORE));
    while (n-- > 0) {
      const p = addNamed(t, rng, q, R.REALM.CORE, t.year - bandStart(b) - rng.int(R.BAND_YEARS[b]!));
      if (!p) break;
      g[i]!--; rep.ascended[R.REALM.CORE]!++; rep.risen.push(p);
    }
    const dead = portion(rng, g[i]!, tribulation(R.TO_CORE[q]!));
    g[i]! -= dead; rep.died += dead;
  }
  for (let q = Q - 1; q >= 1; q--) for (let b = B - 1; b >= 2; b--) {
    const i = groupIndex(b, q, R.REALM.QI), n = portion(rng, g[i]!, chance(R.TO_FOUNDATION[q]!, R.REALM.FOUNDATION));
    g[i]! -= n; g[groupIndex(b, q, R.REALM.FOUNDATION)]! += n; rep.ascended[R.REALM.FOUNDATION]! += n;
  }
  // Vào Luyện Khí: phẩm cao và tuổi trẻ được nhận trước, dừng khi hết chỗ linh khí.
  let slots = spiritSlots(t);
  realmCounts(t).forEach((n, c) => { if (c > 0) slots -= n; });
  for (let q = Q - 1; q >= 1; q--) for (let b = 1; b <= 4 && slots > 0; b++) {
    const i = groupIndex(b, q, 0), n = Math.min(slots, portion(rng, g[i]!, chance(R.TO_QI, R.REALM.QI)));
    g[i]! -= n; g[groupIndex(b, q, R.REALM.QI)]! += n; rep.ascended[R.REALM.QI]! += n; slots -= n;
  }
}

/** Chạy tiếp theo số nhịp thật đã trôi; phần lẻ chưa tròn năm được giữ lại. */
export function advanceTribe(t: Tribe, ticks: number, onYear?: (r: YearReport) => void): number {
  t.tickCarry += ticks;
  const years = Math.floor(t.tickCarry / R.TRIBE_TICKS_PER_YEAR);
  t.tickCarry %= R.TRIBE_TICKS_PER_YEAR;
  for (let k = 0; k < years; k++) { const r = stepYear(t); onYear?.(r); }
  return years;
}
