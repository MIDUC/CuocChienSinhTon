/**
 * Ra ngoài (Duc 29/12): lịch luyện, bảng nhiệm vụ gia tộc, hộ đạo giả; và trẻ tu sớm nhờ trưởng bối.
 * - Lịch luyện: tộc nhân đã vào Luyện Khí tự xin ra ngoài, người chơi duyệt. Đi 1–2 năm, về được tu vi, có khi gặp cơ duyên, có khi bị thương hay mất mạng.
 * - Nhiệm vụ: mỗi năm bảng có vài việc, người chơi chọn người đi. Đủ cảnh giới, thành công thì nhận thưởng.
 * - Hộ đạo giả: người cảnh giới cao hơn đi kèm, cùng vắng mặt. Có hộ đạo thì không chết, ít bị thương, nhiệm vụ dễ thành hơn.
 * Người đang đi xa không làm việc, không bế quan, không ra trận. Hàm thuần, chỉ dùng Rng theo seed.
 */
import type { Rng } from "@gameque/shared";
import { GameError } from "../game/model.js";
import { SPIRIT_STONE } from "./catalog.js";
import { actionRng, isAdult, person, stream, type Clan, type YearLog } from "./clan.js";
import { ageOf, climb, expNeed, heavy, wound, type Person } from "./people.js";
import * as R from "./rules.js";

/** kind 0 lịch luyện, 1 nhiệm vụ. job: mã nhiệm vụ (mẫu × 10 + cảnh giới cần), lịch luyện thì số năm đi. guard: mã hộ đạo giả, 0 là không có. */
export interface Trip { id: number; kind: number; job: number; left: number; guard: number }

/** Mẫu nhiệm vụ. realm: cảnh giới thấp nhất; years: số năm đi; danger: 1–3; gift: loại thưởng. */
export const MISSIONS = [
  { name: "Hộ tống thương đội", realm: 1, years: 1, danger: 1, gift: "silver" },
  { name: "Săn yêu thú quấy làng", realm: 1, years: 1, danger: 2, gift: "essence" },
  { name: "Thu hái linh dược trên núi", realm: 1, years: 1, danger: 1, gift: "herb" },
  { name: "Dẹp sơn tặc", realm: 2, years: 2, danger: 2, gift: "silver" },
  { name: "Thám hiểm bí cảnh", realm: 2, years: 2, danger: 3, gift: "stone" },
  { name: "Trừ ma đầu", realm: 3, years: 3, danger: 3, gift: "gold" },
] as const;
export const missionOf = (job: number) => ({ ...MISSIONS[Math.floor(job / 10)]!, need: job % 10 });
/** Thưởng của một nhiệm vụ, theo cảnh giới cần: [loại, số lượng]. Bạc, linh thạch tính theo đơn vị hiện cho người chơi. */
export function missionGift(job: number): { gift: (typeof MISSIONS)[number]["gift"]; n: number } {
  const m = missionOf(job), k = R.MISSION_SCALE[m.need]!;
  return { gift: m.gift, n: { silver: R.MISSION_SILVER * m.years, essence: R.MISSION_ESSENCE, herb: R.MISSION_HERBS, stone: R.MISSION_STONES, gold: R.MISSION_GOLD }[m.gift] * k };
}

const fail = (text: string): never => { throw new GameError(text); };
export const tripOf = (t: Clan, id: number): Trip | undefined => t.trips.find((x) => x.id === id || x.guard === id);
export const isAway = (t: Clan, id: number): boolean => t.trips.some((x) => x.id === id || x.guard === id);
const writing = (t: Clan, id: number) => t.writings.some((x) => x.id === id);

/** Vì sao người này chưa đi xa được; undefined là đi được. */
export function cannotGo(t: Clan, p: Person): string | undefined {
  if (!p.roots || p.realm < 1) return "Chỉ người đã vào Luyện Khí mới ra ngoài được.";
  if (ageOf(p, t.year) < R.TRIP_FROM) return `Từ ${R.TRIP_FROM} tuổi mới ra ngoài được.`;
  if (isAway(t, p.id)) return "Người này đang đi xa.";
  if (heavy(p)) return "Người này đang bị thương nặng.";
  if (writing(t, p.id)) return "Người này đang viết sách.";
  return undefined;
}
/** Hộ đạo giả: cảnh giới cao hơn người được hộ, đang ở nhà và đủ sức. */
export function cannotGuard(t: Clan, g: Person, p: Person): string | undefined {
  if (g.id === p.id) return "Không tự hộ đạo cho mình được.";
  if (g.realm <= p.realm) return "Hộ đạo giả phải có cảnh giới cao hơn người đi.";
  if (!isAdult(g, t.year)) return "Hộ đạo giả phải là người lớn.";
  return cannotGo(t, g);
}
/** Rời làng: thôi bế quan, rời chỗ tu, thôi quản lý, ra khỏi đội. */
function leaveHome(t: Clan, id: number): void {
  t.secluded = t.secluded.filter((x) => x !== id);
  t.halls = t.halls.filter((_, k, a) => (k % 2 ? a[k]! : a[k + 1]!) !== id);
  if (t.keepers.includes(id)) t.keepers = t.keepers.map((x) => (x === id ? 0 : x));
  t.team = t.team.filter((s) => s.id !== id);
}
function depart(t: Clan, trip: Trip): void {
  const p = person(t, trip.id) ?? fail("Không tìm thấy người này."), why = cannotGo(t, p); if (why) fail(why);
  if (trip.guard) { const g = person(t, trip.guard) ?? fail("Không tìm thấy hộ đạo giả."), no = cannotGuard(t, g, p); if (no) fail(no); leaveHome(t, g.id); }
  leaveHome(t, p.id); t.asks = t.asks.filter((x) => x !== p.id && x !== trip.guard);
  t.trips = [...t.trips, trip];
}
/** Duyệt hay từ chối lời xin lịch luyện. */
export function answerAsk(t: Clan, id: number, accept: boolean, guard: number): void {
  if (!t.asks.includes(id)) fail("Lời xin này không còn nữa.");
  if (!accept) { t.asks = t.asks.filter((x) => x !== id); return; }
  const years = R.TRIP_YEARS[0] + actionRng(t).int(R.TRIP_YEARS[1] - R.TRIP_YEARS[0] + 1);
  depart(t, { id, kind: 0, job: years, left: years, guard });
}
/** Nhận một việc trên bảng nhiệm vụ. */
export function takeMission(t: Clan, slot: number, id: number, guard: number): void {
  const job = t.board[slot] ?? fail("Nhiệm vụ này không còn nữa."), m = missionOf(job), p = person(t, id) ?? fail("Không tìm thấy người này.");
  if (p.realm < m.need) fail(`Nhiệm vụ này cần người từ cảnh giới ${m.need} trở lên.`);
  depart(t, { id, kind: 1, job, left: m.years, guard });
  t.board = t.board.filter((_, k) => k !== slot);
}

/** % nhiệm vụ thành công: hơn cảnh giới cần thì dễ hơn, có hộ đạo cũng dễ hơn. */
export const missionChance = (p: Person, job: number, guarded: boolean): number => chanceOf(p.realm, job, guarded);
export function chanceOf(realm: number, job: number, guarded: boolean): number {
  const m = missionOf(job);
  return Math.max(R.MISSION_MIN_PCT, Math.min(R.MISSION_MAX_PCT, R.MISSION_BASE_PCT + R.MISSION_REALM_PCT * (realm - m.need) - R.MISSION_DANGER_PCT * (m.danger - 1) + (guarded ? R.GUARD_SUCCESS_PCT : 0)));
}
/** Phần trăm rủi ro: [chết, bị thương]. Hộ đạo giả cao hơn thì không chết và nửa phần bị thương. */
export function tripRisk(kind: number, job: number, guarded: boolean): [number, number] {
  const danger = kind ? missionOf(job).danger : 1, death = kind ? R.MISSION_DEATH[danger]! : R.TRIP_DEATH_PCT, hurt = kind ? R.MISSION_HURT[danger]! : R.TRIP_HURT_PCT;
  return guarded ? [0, Math.floor(hurt / 2)] : [death, hurt];
}

function giveMission(t: Clan, rng: Rng, job: number): void {
  const { gift, n } = missionGift(job);
  if (gift === "silver") t.silver += n * R.CENT;
  else if (gift === "essence") t.essence += n;
  else if (gift === "herb") for (let k = 0; k < n; k++) { const h = 7 + rng.int(3); t.extra.items[h] = t.extra.items[h]! + 1; }
  else if (gift === "stone") t.goods[SPIRIT_STONE] = t.goods[SPIRIT_STONE]! + n * R.CENT;
  else t.gold += n;
}
/** Cơ duyên lúc lịch luyện: 0–2 một cây dược thảo (Linh chi, Nhân sâm, Tuyết liên), 3 linh thạch. */
function luck(t: Clan, rng: Rng, p: Person): number {
  const n = rng.int(4);
  if (n < 3) t.extra.items[7 + n] = t.extra.items[7 + n]! + 1;
  else t.goods[SPIRIT_STONE] = t.goods[SPIRIT_STONE]! + R.STONES[Math.min(p.realm, R.STONES.length - 1)]! * R.TRIP_LUCK_STONE_YEARS * R.CENT;
  return n;
}
/** Tin về: n = kind + 2 × kết quả (0 thành, 1 hỏng, 2 thành mà bị thương) + 8 × mã nhiệm vụ. */
export const backCode = (kind: number, result: number, job: number) => kind + 2 * result + 8 * job;

/** Mỗi năm: người đi xa về, người mới xin đi, bảng nhiệm vụ mới. Trả về những người mất ngoài đường. */
export function tripYear(t: Clan, log: YearLog): Set<number> {
  const rng = stream(t, 0x7a3d9c11), dead = new Set<number>(), still: Trip[] = [];
  for (const x of t.trips) {
    const p = person(t, x.id);
    if (!p) continue;
    if (--x.left > 0) { still.push(x); continue; }
    const g = x.guard ? person(t, x.guard) : undefined, guarded = !!g && g.realm > p.realm, [death, hurt] = tripRisk(x.kind, x.job, guarded);
    if (g) { g.exp += Math.floor((expNeed(g) * R.GUARD_EXP_PCT) / 100); climb(g); }
    if (rng.int(100) < death) { dead.add(p.id); log.events.push({ kind: "fell", who: p, n: x.kind + 2 * x.job }); continue; }
    const won = x.kind === 0 || rng.int(100) < missionChance(p, x.job, guarded), hit = !won || rng.int(100) < hurt;
    if (hit) wound(p, won ? R.TRIP_WOUND_PCT : R.MISSION_FAIL_WOUND_PCT);
    if (x.kind === 0) {
      // Lịch luyện: mỗi năm ở ngoài được thêm một phần kinh nghiệm của tầng đang tu, ngoài phần tu bình thường.
      p.exp += Math.floor((expNeed(p) * R.TRIP_EXP_PCT * Math.max(1, x.job)) / 100); climb(p);
      if (rng.int(100) < R.TRIP_LUCK_PCT) log.events.push({ kind: "luck", who: p, n: luck(t, rng, p) });
    } else if (won) giveMission(t, rng, x.job);
    log.events.push({ kind: "back", who: p, n: backCode(x.kind, won ? (hit ? 2 : 0) : 1, x.job) });
  }
  t.trips = still;
  // Lời xin mới: người Luyện Khí trở lên đang rảnh, mỗi năm vài phần trăm xin ra ngoài.
  t.asks = t.asks.filter((id) => { const p = person(t, id); return !!p && !cannotGo(t, p); });
  for (const p of t.people) {
    if (t.asks.length >= R.MAX_ASKS) break;
    if (p.realm >= 1 && !t.asks.includes(p.id) && !cannotGo(t, p) && rng.int(1000) < R.ASK_PERMILLE) { t.asks.push(p.id); log.events.push({ kind: "ask", who: p, n: 0 }); }
  }
  t.board = newBoard(t, rng);
  return dead;
}
/** Bảng nhiệm vụ mỗi năm: BOARD_SIZE việc, cảnh giới cần không quá cảnh giới cao nhất trong làng. */
export function newBoard(t: Clan, rng: Rng): number[] {
  const top = Math.max(1, ...t.people.map((p) => p.realm)), open = MISSIONS.flatMap((m, k) => (m.realm <= top ? [k] : []));
  return Array.from({ length: R.BOARD_SIZE }, () => { const k = rng.pick(open), m = MISSIONS[k]!; return k * 10 + Math.min(top, R.MISSION_SCALE.length - 1, m.realm + rng.int(2)); });
}
/** Người đi xa hoặc hộ đạo đã mất. */
export function tidyTrips(t: Clan, gone: ReadonlySet<number>): void {
  t.trips = t.trips.filter((x) => !gone.has(x.id)).map((x) => (gone.has(x.guard) ? { ...x, guard: 0 } : x));
  t.asks = t.asks.filter((id) => !gone.has(id));
}

// ── Trẻ tu sớm ──
/** Trưởng bối hỗ trợ đứa trẻ tu: cha mẹ, ông bà đã tu và cảnh giới cao hơn. Không có thì trưởng lão trong làng (từ cảnh giới ELDER_KID_REALM). */
export function elderOf(t: Clan, p: Person): Person | undefined {
  let best: Person | undefined;
  for (const id of p.anc.slice(0, 6)) { const o = id ? person(t, id) : undefined; if (o && o.realm > Math.max(0, p.realm) && (!best || o.realm > best.realm)) best = o; }
  if (best) return best;
  for (const o of t.people) if (o.realm >= R.ELDER_KID_REALM && o.realm > p.realm && (!best || o.realm > best.realm || (o.realm === best.realm && o.id < best.id))) best = o;
  return best;
}
/** Đứa trẻ có linh căn từ KID_TU_FROM tuổi, chưa tới tuổi chọn hệ, có trưởng bối thì tu được. */
export const kidCultivates = (t: Clan, p: Person): boolean => p.roots > 0 && p.way < 0 && ageOf(p, t.year) >= R.KID_TU_FROM && ageOf(p, t.year) < R.WAY_AUTO && !!elderOf(t, p);
