/** Báo cáo lúc vắng: cộng dồn từ lần người chơi xem gần nhất tới khi họ bấm đã xem. */
import { REALM } from "./rules.js";
import { population, type Named, type Tribe, type YearReport } from "./tribe.js";

/** Mã sự kiện được lưu trong DB: chỉ thêm vào cuối. */
export const EVENTS = ["tier", "rise", "death", "prodigy", "hunger", "drought", "raid"] as const;
export type EventKind = (typeof EVENTS)[number];
/** a, b theo loại: tier (cấp, 0); rise, death, prodigy (mã người, cảnh giới); hunger (% no, số chết đói); drought (% no, 0); raid (0, 0). */
export interface TribeEvent { year: number; kind: EventKind; a: number; b: number }

/** Thứ tự lưu trong cột `report`: chỉ thêm vào cuối. */
const FIELDS = ["fromYear", "toYear", "fromPop", "toPop", "fromTier", "births", "died", "starved", "wanderers", "hungryYears", "droughts",
  "fromFood", "fromWood", "fromStone", "fromHomes", "qi", "foundation", "core", "nascent", "lastHungry", "raids"] as const;
export type ReportTotals = Record<(typeof FIELDS)[number], number>;
export interface AbsenceReport { totals: ReportTotals; events: TribeEvent[] }

export const MAX_EVENTS = 12;
/** Nhiều chuyện quá thì giữ chuyện quan trọng: lên cấp, Nguyên Anh, đói, thiên tài, Kim Đan, rồi hạn hán. */
function weight(e: TribeEvent): number {
  if (e.kind === "tier") return 6;
  if ((e.kind === "rise" || e.kind === "death") && e.b === REALM.NASCENT) return 5;
  if (e.kind === "hunger") return 4;
  if (e.kind === "prodigy") return 3;
  return e.kind === "drought" || e.kind === "raid" ? 1 : 2;
}

export function startReport(t: Tribe): AbsenceReport {
  const totals = Object.fromEntries(FIELDS.map((k) => [k, 0])) as ReportTotals;
  Object.assign(totals, { fromYear: t.year, toYear: t.year, fromPop: population(t), toPop: population(t), fromTier: t.tier,
    fromFood: t.food, fromWood: t.wood, fromStone: t.stone, fromHomes: t.homes, lastHungry: -1 });
  return { totals, events: [] };
}

export function recordYear(report: AbsenceReport, t: Tribe, r: YearReport): void {
  const x = report.totals, year = t.year;
  x.toYear = year; x.toPop = population(t);
  x.births += r.births; x.died += r.died; x.starved += r.starved; x.wanderers += r.wanderers;
  if (r.fed < 100) x.hungryYears++;
  if (r.drought) x.droughts++;
  if (r.raid) x.raids++;
  x.qi += r.ascended[REALM.QI]!; x.foundation += r.ascended[REALM.FOUNDATION]!;
  x.core += r.ascended[REALM.CORE]!; x.nascent += r.ascended[REALM.NASCENT]!;
  const add = (kind: EventKind, a: number, b = 0) => report.events.push({ year, kind, a, b });
  const person = (kind: EventKind) => (p: Named) => add(kind, p.id, p.realm);
  if (r.tierUp) add("tier", t.tier);
  r.born.forEach(person("prodigy"));
  r.risen.filter((p) => p.realm >= REALM.CORE).forEach(person("rise"));
  r.lost.forEach(person("death"));
  // Nhiều năm đói liền nhau chỉ là một chuyện: gộp vào năm bắt đầu.
  if (r.fed < 100) {
    const last = report.events.filter((e) => e.kind === "hunger").at(-1);
    if (last && x.lastHungry === year - 1) { last.a = Math.min(last.a, r.fed); last.b += r.starved; }
    else add("hunger", r.fed, r.starved);
    x.lastHungry = year;
  }
  if (r.drought) add("drought", r.fed);
  if (r.raid) add("raid", 0);
  while (report.events.length > MAX_EVENTS) {
    let drop = 0;
    report.events.forEach((e, i) => { if (weight(e) < weight(report.events[drop]!)) drop = i; });
    report.events.splice(drop, 1);
  }
}

export const packTotals = (x: ReportTotals): number[] => FIELDS.map((k) => x[k]);
export const packEvents = (events: TribeEvent[]): number[] => events.flatMap((e) => [e.year, EVENTS.indexOf(e.kind), e.a, e.b]);
export function unpackReport(totals: number[], events: number[]): AbsenceReport {
  const out: AbsenceReport = { totals: Object.fromEntries(FIELDS.map((k, i) => [k, totals[i] ?? 0])) as ReportTotals, events: [] };
  for (let i = 0; i + 3 < events.length; i += 4) out.events.push({ year: events[i]!, kind: EVENTS[events[i + 1]!]!, a: events[i + 2]!, b: events[i + 3]! });
  return out;
}
