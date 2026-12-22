/** Phần chơi không đụng DB hay Node: tính bù, thao tác và dữ liệu màn hình. Máy chủ và bản chơi thử trong trình duyệt dùng chung. */
import { MAX_CATCHUP_TICKS, TICK_MS } from "@gameque/shared";
import { GameError } from "../game/model.js";
import { EFFECTS, RESOURCES, type EffectKey, type ResourceKey } from "./catalog.js";
import { parcelAt, type ServiceKey } from "./land.js";
import { personName } from "./names.js";
import * as R from "./rules.js";
import { recordYear, startReport, type AbsenceReport } from "./report.js";
import { appoint, autoJobs, changeLand, foodNeed, foodStore, goodsStore, groupIndex, landSum, population, realmCounts, serviceBonus, serviceNeed, setJobs, spiritSlots, stepYear, workStore, workers, type Jobs, type LandAction, type Named, type Tribe } from "./tribe.js";

export const YEAR_MS = R.TRIBE_TICKS_PER_YEAR * TICK_MS;
export const MAX_CATCHUP_YEARS = Math.floor(MAX_CATCHUP_TICKS / R.TRIBE_TICKS_PER_YEAR);

/** Trạng thái lưu được bằng JSON, cho bản chơi thử trong trình duyệt. */
export const freeze = (s: StoredTribe): string => JSON.stringify({ ...s, tribe: { ...s.tribe, people: [...s.tribe.people] } });
export function thaw(text: string): StoredTribe { const s = JSON.parse(text) as StoredTribe; s.tribe.people = Int32Array.from(s.tribe.people); return s; }
export interface StoredTribe { accountId: string; name: string; tribe: Tribe; lastYearAt: number; report: AbsenceReport; version: number }

/** Tính những năm đã trôi; vắng quá 7 ngày thật thì phần dư bị bỏ. Trả về số năm vừa tính. */
export function catchUp(s: StoredTribe, now: number): number {
  const passed = Math.max(0, Math.floor((now - s.lastYearAt) / YEAR_MS)), years = Math.min(passed, MAX_CATCHUP_YEARS);
  for (let k = 0; k < years; k++) recordYear(s.report, s.tribe, stepYear(s.tribe));
  s.lastYearAt += passed * YEAR_MS;
  return years;
}

export function tribeView(s: StoredTribe, now: number) {
  const t = s.tribe, tier = R.TIERS[t.tier]!, next = R.TIERS[t.tier + 1], x = s.report.totals, units = (n: number) => Math.floor(n / 100);
  const bands = R.BANDS.map((label) => ({ label, count: 0 })), roots = R.ROOTS.map((label) => ({ label, count: 0 }));
  for (let c = 0; c < R.GROUP_REALMS; c++) for (let q = 0; q < R.ROOTS.length; q++) for (let b = 0; b < R.BANDS.length; b++) {
    const n = t.people[groupIndex(b, q, c)]!;
    bands[b]!.count += n; roots[q]!.count += n;
  }
  for (const p of t.named) roots[p.root]!.count++;
  const realms = realmCounts(t);
  return {
    name: s.name, version: s.version, year: t.year, now, nextYearAt: s.lastYearAt + YEAR_MS,
    tier: { index: t.tier, name: tier.name, cap: tier.cap, named: tier.named, spirit: spiritSlots(t) },
    next: next && { name: next.name, population: Math.ceil((tier.cap * R.TIER_POP_PCT) / 100), realm: R.REALMS[next.realm]!, hasRealm: realms.some((n, c) => c >= next.realm && n > 0), wood: next.cost, stone: next.cost, waitedYears: t.fate },
    population: population(t), workers: workers(t), homes: t.homes, food: units(t.food), wood: units(t.wood), stone: units(t.stone),
    jobs: t.jobs ?? autoJobs(t), autoJobs: !t.jobs,
    plan: plan(t),
    work: { now: t.work, max: workStore(t) }, steward: t.steward,
    store: { food: units(foodStore(t)), wood: units(goodsStore(t, "go")), stone: units(goodsStore(t, "da")) },
    /** Mỗi ô một số: 0 trống, còn lại mã × 8 + cấp; `parcels` là tọa độ từng mảnh 10×10. */
    land: { cells: t.cells, parcels: Array.from({ length: t.cells.length / R.PARCEL_CELLS }, (_, n) => parcelAt(n)) },
    services: services(t),
    candidates: candidates(t),
    bands, roots, realms: R.REALMS.map((label, c) => ({ label, count: realms[c]! })),
    named: t.named.map((p) => ({ id: p.id, name: personName(t.seed, p.id), age: t.year - p.born, root: R.ROOTS[p.root]!, element: p.root ? R.ELEMENTS[p.element]! : null, realm: R.REALMS[p.realm]! })),
    report: x.toYear > x.fromYear ? {
      years: x.toYear - x.fromYear, fromYear: x.fromYear, toYear: x.toYear, population: { from: x.fromPop, to: x.toPop },
      births: x.births, died: x.died, starved: x.starved, wanderers: x.wanderers, hungryYears: x.hungryYears, droughts: x.droughts, raids: x.raids,
      tier: { from: R.TIERS[x.fromTier]!.name, to: tier.name },
      ascended: R.REALMS.slice(1).map((label, i) => ({ label, count: [x.qi, x.foundation, x.core, x.nascent][i]! })),
      change: { food: units(t.food) - units(x.fromFood), wood: units(t.wood) - units(x.fromWood), stone: units(t.stone) - units(x.fromStone), homes: t.homes - x.fromHomes },
      events: s.report.events.map((e) => ({ year: e.year, kind: e.kind, text: eventText(t.seed, e) })),
    } : null,
  };
}
export type TribeView = ReturnType<typeof tribeView>;

function eventText(seed: number, e: AbsenceReport["events"][number]): string {
  const who = () => personName(seed, e.a);
  switch (e.kind) {
    case "tier": return `Lên cấp ${R.TIERS[e.a]!.name}.`;
    case "rise": return `${who()} đột phá ${R.REALMS[e.b]!}.`;
    case "death": return `${who()} (${R.REALMS[e.b]!}) qua đời.`;
    case "prodigy": return `${who()} ra đời với thiên linh căn.`;
    case "hunger": return `Thiếu ăn, có lúc chỉ đủ ${e.a}% khẩu phần${e.b ? `, ${e.b} người chết đói` : ""}.`;
    case "drought": return "Hạn hán, mùa màng mất một nửa.";
    case "raid": return `Bị cướp vì thiếu người canh gác, mất ${R.RAID_LOSS_PCT}% kho.`;
  }
}


/** Những nhóm đáng bổ nhiệm nhất: cảnh giới cao, rồi linh căn tốt, rồi tuổi trẻ. */
function candidates(t: Tribe) {
  const out: { band: number; root: number; realm: number; age: string; rootName: string; realmName: string; count: number }[] = [];
  for (let c = R.GROUP_REALMS - 1; c >= 0; c--) for (let q = R.ROOTS.length - 1; q >= 0; q--) for (let b = 2; b < R.BANDS.length && out.length < 6; b++) {
    const count = t.people[groupIndex(b, q, c)]!;
    if (count) out.push({ band: b, root: q, realm: c, age: R.BANDS[b]!, rootName: R.ROOTS[q]!, realmName: R.REALMS[c]!, count });
  }
  return out;
}

export function changeJobs(s: StoredTribe, jobs: Jobs | undefined): void {
  if (jobs && jobs.farm + jobs.gather + jobs.build + jobs.guard !== 100) throw new GameError("Tổng tỉ lệ nghề phải bằng 100%.");
  setJobs(s.tribe, jobs);
}
export function appointOne(s: StoredTribe, band: number, root: number, realm: number): Named {
  if (s.tribe.named.length >= R.TIERS[s.tribe.tier]!.named) throw new GameError("Đã hết suất người có tên ở cấp bộ lạc này.");
  const p = appoint(s.tribe, band, root, realm);
  if (!p) throw new GameError("Không còn ai thuộc nhóm này.");
  return p;
}
export function landAction(s: StoredTribe, a: LandAction): void {
  const why = changeLand(s.tribe, a);
  if (why) throw new GameError(why);
}
/** Đã xem báo cáo tới năm `year`. Vừa có năm mới thì giữ lại để không mất tin. */
export function markSeen(s: StoredTribe, year: number): boolean {
  if (s.report.totals.toYear !== year) return false;
  s.report = startReport(s.tribe);
  return true;
}
/** Chỉ để chơi thử: cho `years` năm trôi ngay, năm đang chạy dở giữ nguyên. */
export function skipYears(s: StoredTribe, years: number): void {
  for (let k = 0; k < years; k++) recordYear(s.report, s.tribe, stepYear(s.tribe));
}

/** Đủ số để màn hình tự tính kết quả khi kéo thanh nghề, bằng cùng công thức với mô phỏng. */
function plan(t: Tribe) {
  const served = landSum(t).served, of = (base: number, key: ServiceKey) => ({ base, served: served[key] ?? 0 });
  return { workers: workers(t), eat: Math.ceil(foodNeed(t) / 100), farm: of(R.FARM_YIELD, "san_luong:luong_thuc"), wood: of(R.GATHER_YIELD, "san_luong:go"), stone: of(R.GATHER_YIELD, "san_luong:da"), build: of(R.BUILD_YIELD, "xay"), defended: serviceBonus(t, "phong_thu") };
}
export type Plan = ReturnType<typeof plan>;
/** Dự tính một năm được mùa bình thường nếu chia nghề như `jobs`. */
export function forecast(p: Plan, jobs: Jobs) {
  const pct = (n: number, k: number) => Math.floor((n * k) / 100);
  const make = (job: number, x: Plan["farm"], max: number) => { const n = pct(p.workers, job), bonus = n > 0 ? Math.floor((max * Math.min(n, x.served)) / n) : 0; return n * pct(x.base, 100 + bonus); };
  return {
    food: Math.floor(make(jobs.farm, p.farm, EFFECTS.san_luong.max) / 100), wood: Math.floor(make(jobs.gather, p.wood, EFFECTS.san_luong.max) / 100), stone: Math.floor(make(jobs.gather, p.stone, EFFECTS.san_luong.max) / 100),
    work: Math.floor(make(jobs.build, p.build, EFFECTS.xay.max) / 100), raid: pct(Math.max(0, R.GUARD_SAFE - jobs.guard) * R.RAID_PCT_PER_MISSING, 100 - p.defended),
  };
}
/** Các tác dụng đã có công trình: phục vụ được bao nhiêu người, cần bao nhiêu, đang thưởng mấy %. */
function services(t: Tribe) {
  return Object.entries(landSum(t).served).map(([key, served]) => {
    const [effect, res] = key.split(":") as [EffectKey, ResourceKey | undefined], k = key as ServiceKey;
    return { key, label: EFFECTS[effect].label + (res ? ` ${RESOURCES[res]}` : ""), served, need: serviceNeed(t, k), bonus: serviceBonus(t, k) };
  }).sort((a, b) => a.key < b.key ? -1 : 1);
}
