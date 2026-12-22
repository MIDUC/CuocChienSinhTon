/** Phần chơi không đụng DB hay Node: tính bù, thao tác và dữ liệu màn hình. Máy chủ và bản chơi thử trong trình duyệt dùng chung. */
import { MAX_CATCHUP_TICKS, TICK_MS } from "@gameque/shared";
import { GameError } from "../game/model.js";
import { personName } from "./names.js";
import * as R from "./rules.js";
import { recordYear, startReport, type AbsenceReport } from "./report.js";
import { appoint, autoJobs, buildBlocked, buildYield, farmYield, foodNeed, gatherYield, groupIndex, population, realmCounts, setJobs, spiritSlots, stepYear, upgrade, workers, type Jobs, type Named, type Tribe } from "./tribe.js";

export const YEAR_MS = R.TRIBE_TICKS_PER_YEAR * TICK_MS;
export const MAX_CATCHUP_YEARS = Math.floor(MAX_CATCHUP_TICKS / R.TRIBE_TICKS_PER_YEAR);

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
    /** Đủ số để màn hình tính trước kết quả khi kéo thanh nghề; sản lượng mỗi người mỗi năm, ×100. */
    outlook: { need: foodNeed(t), farm: farmYield(t), gather: gatherYield(t), build: buildYield(t), guardSafe: R.GUARD_SAFE, raidPerMissing: R.RAID_PCT_PER_MISSING },
    buildings: R.BUILDINGS.map((b, kind) => {
      const level = t.buildings[kind]!;
      return { kind, name: b.name, effect: b.effect, level, perLevel: b.perLevel, percent: kind !== R.BUILDING.GRANARY, cost: R.BUILDING_COST[level] ?? null, blocked: buildBlocked(t, kind) ?? null };
    }),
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
export function build(s: StoredTribe, kind: number): void {
  const why = buildBlocked(s.tribe, kind);
  if (why) throw new GameError(why);
  upgrade(s.tribe, kind);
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
