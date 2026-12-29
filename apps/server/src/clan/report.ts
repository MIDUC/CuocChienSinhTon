/** Báo cáo lúc vắng: cộng dồn từ lần bấm đã xem gần nhất. Chuyện của ai thì giữ mã, giới tính và họ để còn đọc được tên khi người đó đã mất. */
import { ARTS, HERO_GRADES, PATHS, REALMS, TIER_NAMES, TRAITS } from "./catalog.js";
import { EVENTS, type Clan, type YearLog } from "./clan.js";
import { ROOT_KINDS, nameOf } from "./people.js";
import { chapterRow, chapterOf, stageName } from "./stages.js";
import * as R from "./rules.js";
import { HERBS } from "./adventure.js";
import { missionGift, missionOf } from "./trip.js";
/** Câu thưởng của nhiệm vụ cho tin và màn hình. */
export function giftText(job: number): string { const { gift, n } = missionGift(job); return `nhận ${n} ${{ silver: "bạc", essence: "linh phách", herb: "cây dược thảo", stone: "linh thạch", gold: "vàng" }[gift]}`; }

/** Thứ tự lưu: chỉ thêm vào cuối. */
export const REPORT_FIELDS = ["fromYear", "toYear", "fromPop", "fromTier", "births", "deaths", "starved", "settlers", "weddings", "built", "hungryYears", "fromFood", "fromWood", "fromStone", "fromSilver", "fromGold", "pills", "burst", "market"] as const;
export interface ReportEvent { year: number; kind: number; id: number; sex: number; surname: number; n: number }
export interface Report { totals: Record<(typeof REPORT_FIELDS)[number], number>; events: ReportEvent[] }

export function startReport(t: Clan): Report {
  return { totals: { fromYear: t.year, toYear: t.year, fromPop: t.people.length, fromTier: t.tier, births: 0, deaths: 0, starved: 0, settlers: 0, weddings: 0, built: 0, hungryYears: 0, fromFood: t.goods[0]!, fromWood: t.goods[1]!, fromStone: t.goods[2]!, fromSilver: t.silver, fromGold: t.gold, pills: 0, burst: 0, market: 0 }, events: [] };
}
/** Nhiều chuyện quá thì bỏ chuyện nhỏ và cũ trước. */
const WEIGHT: Record<(typeof EVENTS)[number], number> = { tier: 9, realm: 5, death: 5, failed: 4, hunger: 6, drought: 1, raid: 3, wedding: 2, genius: 6, sign: 2, found: 4, lapse: 2, fallen: 6, stage: 8, book: 5, birth: 1, summon: 5, propose: 3, ask: 3, back: 3, fell: 6, luck: 4 };
const weight = (e: ReportEvent) => { const k = EVENTS[e.kind]!; return WEIGHT[k] + (k === "realm" || k === "death" ? e.n : 0); };
export function record(rep: Report, t: Clan, log: YearLog, years = 1): void {
  const x = rep.totals;
  x.toYear = t.year; x.births += log.births; x.deaths += log.deaths; x.starved += log.starved; x.settlers += log.settlers; x.weddings += log.weddings; x.built += log.built; x.pills += log.pills; x.burst += log.burst;
  if (log.fed < 100) x.hungryYears += years;
  for (const e of log.events) {
    const kind = EVENTS.indexOf(e.kind);
    // Đói nhiều năm liền là một chuyện: giữ mức tệ nhất.
    const same = e.kind === "hunger" ? rep.events.find((o) => o.kind === kind && t.year - o.year <= x.hungryYears) : undefined;
    if (same) { same.n = Math.min(same.n, e.n); continue; }
    rep.events.push({ year: t.year, kind, id: e.who?.id ?? 0, sex: e.who?.sex ?? 0, surname: e.who?.surname ?? 0, n: e.n });
  }
  while (rep.events.length > R.MAX_EVENTS) { let drop = 0; rep.events.forEach((e, i) => { if (weight(e) < weight(rep.events[drop]!)) drop = i; }); rep.events.splice(drop, 1); }
}
export function eventText(seed: number, e: ReportEvent): string {
  const who = e.id ? nameOf(seed, e.id, e.sex, e.surname) : "";
  switch (EVENTS[e.kind]!) {
    case "tier": return `Lên cấp ${TIER_NAMES[e.n]}, được ${R.TIER_LAND_CARDS} thẻ mở đất trong túi.`;
    case "realm": return `${who} lên ${REALMS[e.n]}.`;
    case "death": return `${who} qua đời${e.n ? ` ở ${REALMS[e.n]}` : ""}.`;
    case "failed": return `${who} đột phá hỏng, mất ${R.FAIL_EXP_PCT}% kinh nghiệm và ${R.FAIL_HP_PCT}% máu.`;
    case "hunger": return `Thiếu ăn, có năm chỉ đủ ${e.n}% khẩu phần.`;
    case "drought": return "Hạn hán, mùa màng mất một nửa.";
    case "raid": return `Bị cướp vì thiếu người canh gác, mất ${e.n}% lương thực, gỗ, đá.`;
    case "wedding": return `${who} thành gia lập thất.`;
    case "genius": return `Đo linh căn: ${who} có ${ROOT_KINDS[e.n]!.toLowerCase()}, đáng để ý.`;
    case "sign": return `${who}: ${TRAITS.get(e.n)!.sign.toLowerCase()}.`;
    case "found": return `Trưởng lão nhận ra ${who} hợp hệ ${PATHS[e.n]}.`;
    case "fallen": return `${who} hy sinh ở ải ${stageName(e.n)}.`;
    case "stage": return `Qua ải thăng cấp ${chapterRow(chapterOf(e.n)).name}.`;
    case "book": return `${who} viết xong ${ARTS.get(e.n)!.name}.`;
    case "lapse": return `${who} rời bộ lạc.`;
    case "birth": { const root = (e.n >> 1) - 1; return `${e.n & 1 ? "Bé trai" : "Bé gái"} ${who} ra đời${root < 0 ? ", không có linh căn" : `, mang ${ROOT_KINDS[root]!.toLowerCase()}`}.`; }
    case "propose": return `${who} đã tìm được người hợp ý và xin cưới, chờ bạn đồng ý ở mục Xin cưới.`;
    case "ask": return `${who} xin ra ngoài lịch luyện, chờ bạn duyệt ở Tu luyện › Ra ngoài.`;
    case "back": { const kind = e.n & 1, res = (e.n >> 1) & 3, m = kind ? missionOf(e.n >> 3).name.toLowerCase() : "";
      if (!kind) return `${who} lịch luyện trở về, tu vi tăng thêm${res === 2 ? ", nhưng bị thương" : ""}.`;
      return res === 1 ? `${who} làm hỏng nhiệm vụ ${m}, bị thương trở về.` : `${who} hoàn thành nhiệm vụ ${m}${res === 2 ? ", bị thương" : ""}, ${giftText(e.n >> 3)}.`; }
    case "fell": return `${who} gặp nạn khi ${e.n & 1 ? `làm nhiệm vụ ${missionOf(e.n >> 1).name.toLowerCase()}` : "lịch luyện"}, không trở về nữa.`;
    case "luck": return `${who} gặp cơ duyên khi lịch luyện, mang về ${e.n < 3 ? `một cây ${HERBS[e.n]!.toLowerCase()}` : "linh thạch"}.`;
    case "summon": return `${who} (${HERO_GRADES[e.n]}) gia nhập bộ lạc nhờ quay thưởng.`;
  }
}
