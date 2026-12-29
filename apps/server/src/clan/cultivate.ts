/** Tu luyện: chỗ tu, kinh nghiệm mỗi năm, đột phá, phát hiện hệ hợp. */
import type { Rng } from "@gameque/shared";
import { heartExp } from "./books.js";
import { GOODS, PATHS, SPIRIT_STONE, TRAITS } from "./catalog.js";
import { actionRng, count, person, remove, byId, share, stream, type Clan, type YearLog } from "./clan.js";
import type { Tally } from "./land.js";
import { FLAG, KNOWN, TRIED_SHIFT, activeFx, ageOf, climb, expNeed, has, hasFx, healOne, heavy, isMaxed, wound, lifeOf, rollTrait, rootKind, setFlag, suits, sumFx, type Person } from "./people.js";
import * as R from "./rules.js";
import { hallBonus, isClosed } from "./hall.js";
import { kidCultivates } from "./trip.js";

/** Cảnh giới cao nhất người này lên được lúc này. */
export function realmCap(p: Person): number {
  if (!suits(p, p.way) && !hasFx(p, "wrongOk")) return R.WRONG_MAX_REALM;
  return has(p, FLAG.PINNED) || p.hero || rootKind(p.roots) === 0 || p.apt >= R.COMMON_FREE_APT ? R.EXP_UNIT.length : R.COMMON_MAX_REALM;
}
/** Tỉ lệ đột phá, %. `place` là phần công trình cộng thêm. */
export function breakChance(p: Person, place: number): number {
  const kind = rootKind(p.roots), right = suits(p, p.way) || hasFx(p, "wrongOk");
  if (kind === 0 && right) return 100;
  const fx = activeFx(p);
  return Math.max(5, Math.min(R.BREAK_MAX, R.BREAK_PCT[p.realm]! + R.ROOT_BREAK[kind]! + p.fails * R.BREAK_FAIL_ADD + sumFx(fx, "break") + (p.realm >= 2 ? sumFx(fx, "breakHigh") : 0) + place + p.aid * R.PILL_BREAK + (right ? 0 : R.WRONG_BREAK)));
}
/** Công trình của hệ cộng thêm bao nhiêu %, theo số người tu hệ đó. `slots` là chỗ tu (chùa, đạo quán…), chỉ còn cộng tốc độ. */
export function placeBonus(sum: Tally, key: "speed" | "breaks" | "slots", way: number, tuPeople: readonly number[]): number {
  const all = tuPeople.reduce((a, b) => a + b, 0), own = tuPeople[way] ?? 0;
  if (!own) return 0;
  const max = key === "slots" ? R.SITE_SPEED_PCT : R.MAX_BONUS[key === "speed" ? "toc_do_tu" : "dot_pha"], shared = Math.floor((sum[key][PATHS.length]! * own) / all);
  return Math.floor((max * Math.min(own, sum[key][way]! + shared)) / own);
}
/** Tốc độ tu công trình cộng cho một hệ: công trình tốc độ tu cộng chỗ tu của hệ đó. */
/** Cách cũ: công trình tốc độ tu chia đều cho mọi người tu. Từ 29/12 chỉ người ngồi tu mới được (hallBonus), giữ hàm cho bản lưu cũ và kiểm thử. */
export const speedBonus = (sum: Tally, way: number, tuPeople: readonly number[]): number => placeBonus(sum, "speed", way, tuPeople) + placeBonus(sum, "slots", way, tuPeople);
export function peopleByWay(t: Clan): number[] { const n = PATHS.map(() => 0); for (const p of t.people) if (p.realm > 0 && p.way >= 0) n[p.way]!++; return n; }

export interface Pace { speed: number; closed: boolean; stonePct: number; /** % của tâm pháp đang vận. */ art?: number }
/** Kinh nghiệm một năm. Đúng công thức Duc chốt: tư chất × hệ số linh căn × (100% + bonus) × (100% + thể chất). */
export function yearExp(p: Person, pace: Pace, spousePct = 0): number {
  const fx = activeFx(p), low = p.realm <= 1, apt = Math.max(5, p.apt + sumFx(fx, "apt"));
  const own = 100 + sumFx(fx, "exp") + sumFx(fx, low ? "expLow" : "expHigh") + spousePct, bonus = 100 + pace.speed + (pace.art ?? 0) + (pace.closed ? R.SECLUSION_PCT + pace.stonePct : 0);
  const path = p.way >= 0 ? R.PATH_SPEED[p.way]! : 100;
  const base = Math.floor((R.BASE_EXP * apt * R.ROOT_SPEED[rootKind(p.roots)]! * path * bonus) / (Math.max(1, R.APT_STD) * 1000000)), right = suits(p, p.way) || hasFx(p, "wrongOk");
  return share(share(base, Math.max(10, own)), right ? 100 : R.WRONG_SPEED_PCT);
}
/** Trả linh thạch cho một năm bế quan; thiếu thì cộng ít đi. Trả về % được cộng. */
export function payStones(t: Clan, p: Person): number {
  const want = share(R.STONES[p.realm]! * R.CENT, Math.max(10, 100 + sumFx(activeFx(p), "stone")));
  if (!want) return 0;
  const price = GOODS[SPIRIT_STONE]!.price, short = want - t.goods[SPIRIT_STONE]!;
  if (short > 0 && t.autoStone) { const n = Math.min(short, Math.floor(t.silver / price)); t.silver -= n * price; t.goods[SPIRIT_STONE] = t.goods[SPIRIT_STONE]! + n; }
  const paid = Math.min(want, t.goods[SPIRIT_STONE]!); t.goods[SPIRIT_STONE] = t.goods[SPIRIT_STONE]! - paid;
  return Math.floor((R.STONE_PCT * paid) / want);
}
const spouseBonus = (t: Clan, p: Person): number => { const s = p.spouse ? person(t, p.spouse) : undefined; return s && s.traits.length ? sumFx(activeFx(s), "spouseExp") : 0; };

/** Một năm tu của đứa trẻ chưa có hệ: KID_EXP_PCT của người lớn đúng hệ (không bị trừ phần sai hệ). */
export const kidExp = (p: Person): number => Math.floor((yearExp(p, { speed: 0, closed: false, stonePct: 0 }) * R.KID_EXP_PCT) / Math.max(1, R.WRONG_SPEED_PCT));
export type BreakResult = "up" | "fail" | "death";
/** Thử đột phá một lần. Hỏng thì mất 20% kinh nghiệm và 20% máu, không phải nghỉ (Duc chốt 25/12). */
export function tryBreak(rng: Rng, p: Person, place: number): BreakResult {
  const chance = breakChance(p, place); p.aid = 0;
  if (rng.int(100) < chance) { p.realm++; p.layer = 1; p.exp = 0; p.fails = 0; return "up"; }
  p.fails++;
  if (p.realm >= R.TRIBULATION_FROM && !has(p, FLAG.SUMMONED) && rng.int(100) < R.TRIBULATION_DEATH_PCT) return "death";
  const need = expNeed(p); p.exp = Math.max(0, Math.min(p.exp, need) - share(need, R.FAIL_EXP_PCT)); wound(p, R.FAIL_HP_PCT); // trừ 20% kinh nghiệm của tầng 10 và 20% máu
  return "fail";
}
/** Một năm tu của một người. Trả về kết quả đột phá nếu có thử. */
export function cultivateOne(t: Clan, rng: Rng, p: Person, speed: number, place: number): BreakResult | undefined {
  if (p.rest > 0) { p.rest--; return undefined; }
  if (p.realm >= R.EXP_UNIT.length) return undefined;
  if (heavy(p)) return undefined; // bị thương nặng: chờ hồi trên 50% máu
  if (p.way < 0) { // Trẻ chưa chọn hệ tu nhờ trưởng bối (Duc 29/12): chậm hơn, chỉ tới bình cảnh Luyện Khí, chọn hệ rồi mới đột phá.
    p.exp += kidExp(p); if (p.realm === 0 && p.exp >= R.KHAI_LINH_EXP) { p.realm = 1; p.layer = 1; p.exp = 0; } else climb(p);
    return undefined;
  }
  if (p.realm === 0) { // Khai Linh: đủ kinh nghiệm thì vào Luyện Khí tầng 1.
    p.exp += yearExp(p, { speed, closed: false, stonePct: 0 }, spouseBonus(t, p));
    if (p.exp < R.KHAI_LINH_EXP) return undefined;
    p.realm = 1; p.layer = 1; p.exp = 0; return undefined;
  }
  if (!isMaxed(p)) {
    const closed = isClosed(t, p.id), leak = p.traits.length ? sumFx(activeFx(p), "leak") : 0;
    // Ngồi tu trong công trình cũng là bế quan nhưng không đốt linh thạch; chỉ chỗ bế quan chung mới dùng linh thạch.
    p.exp += yearExp(p, { speed, closed, stonePct: t.secluded.includes(p.id) ? payStones(t, p) : 0, art: heartExp(p) }, spouseBonus(t, p)) - share(p.exp, leak);
    climb(p);
  }
  if (!isMaxed(p) || p.realm >= realmCap(p) || has(p, FLAG.MANUAL) || p.hurt) return undefined; // chờ đầy máu mới đột phá
  return tryBreak(rng, p, place);
}

/** Ai đang tu: mọi người có linh căn, đã chọn hệ và đủ tuổi. Không cần chỗ tu (Duc chốt 25/12). */
function seated(t: Clan): Set<number> {
  const out = new Set<number>();
  for (const p of t.people) if (p.roots && (p.way >= 0 ? ageOf(p, t.year) >= R.WAY_FROM : kidCultivates(t, p))) out.add(p.id);
  return out;
}
export function cultivateYear(t: Clan, sum: Tally, log: YearLog): void {
  const rng = stream(t, 0x3c6ef372), seats = seated(t), ways = peopleByWay(t), breaks = PATHS.map((_, w) => placeBonus(sum, "breaks", w, ways));
  const dead = new Set<number>(), pens = new Set(t.writings.map((x) => x.id));
  for (const p of t.people) {
    if (!p.roots) continue;
    if (p.traits.length && !has(p, FLAG.LATE) && ageOf(p, t.year) >= R.LATE_AGE && hasFx(p, "late")) {
      setFlag(p, FLAG.LATE, true); const id = rollTrait(rng, p.traits, (x) => x.path === p.gift && x.kind === 0); if (id) p.traits.push(id * 2);
    }
    if (pens.has(p.id)) continue; // đang viết sách
    if (!seats.has(p.id)) { if (p.rest > 0) p.rest--; continue; }
    const was = p.realm, r = cultivateOne(t, rng, p, hallBonus(t, p), breaks[p.way] ?? 0);
    if (!was && p.realm === 1 && has(p, FLAG.PINNED)) log.events.push({ kind: "realm", who: p, n: 1 });
    if (r) report(t, p, r, log);
    if (r === "death") dead.add(p.id);
  }
  if (dead.size) remove(t, dead, byId(t), log);
}
export function report(t: Clan, p: Person, r: BreakResult, log: YearLog): void {
  if (r === "up") { count(t, "breakthroughs"); log.events.push({ kind: "realm", who: p, n: p.realm }); }
  else if (r !== "death" && has(p, FLAG.PINNED)) log.events.push({ kind: "failed", who: p, n: 0 });
}

const markFound = (p: Person): void => { p.known |= KNOWN.MEASURED | KNOWN.PATH; };
export const tried = (p: Person, way: number): boolean => ((p.known >> TRIED_SHIFT) & (1 << way)) !== 0;
/** Trắc Linh Đài đo linh căn; người Trúc Cơ trở lên nhận ra ai hợp hệ của mình; tới 16 tuổi chưa ai chỉ thì tự chọn. */
export function discover(t: Clan, sum: Tally, log: YearLog): void {
  const rng = stream(t, 0x4cf5ad43), open = PATHS.map((_, k) => k), kids: Person[] = [], elders = PATHS.map(() => 0);
  // Duc chốt 25/12: không cần đo linh căn hay tìm hệ hợp, ai có linh căn cũng biết luôn linh căn và thể chất.
  for (const p of t.people) if (p.roots) markFound(p);
  for (const p of t.people) {
    if (p.realm >= R.ELDER_REALM && p.way >= 0 && suits(p, p.way)) elders[p.way]! += R.ELDER_FINDS;
    if (p.roots && ageOf(p, t.year) >= R.SIGN_FROM && !(p.known & KNOWN.PATH)) kids.push(p);
  }
  kids.sort((a, b) => Number(has(b, FLAG.PINNED)) - Number(has(a, FLAG.PINNED)) || a.id - b.id);
  let measure = sum.meters;
  for (const p of kids) {
    if (measure > 0 && !(p.known & KNOWN.MEASURED)) { measure--; p.known |= KNOWN.MEASURED; if (rootKind(p.roots) <= 1 || p.apt >= 100) log.events.push({ kind: "genius", who: p, n: rootKind(p.roots) }); }
    if (elders[p.gift]) { elders[p.gift]!--; markFound(p); if (has(p, FLAG.PINNED)) log.events.push({ kind: "found", who: p, n: p.gift }); }
    else if (ageOf(p, t.year) === R.SIGN_FROM && has(p, FLAG.PINNED) && p.traits.length) log.events.push({ kind: "sign", who: p, n: rng.pick(p.traits) >> 1 });
  }
  if (open.length) for (const p of t.people) if (p.roots && p.way < 0 && !has(p, FLAG.HOLD) && ageOf(p, t.year) >= R.WAY_AUTO) {
    const sure = !!(p.known & KNOWN.PATH) || rng.int(100) < R.WAY_GUESS_PCT;
    if (sure && open.includes(p.gift)) p.way = p.gift; else if (!(p.known & KNOWN.PATH)) p.way = rng.pick(open);
  }
}
/** Người bế quan đã tới đỉnh hoặc không lên được nữa thì trả chỗ. */
export function afterCultivate(t: Clan): void {
  t.secluded = t.secluded.filter((id) => { const p = person(t, id); return !!p && p.realm < R.EXP_UNIT.length && !(isMaxed(p) && p.realm >= realmCap(p)); });
}

/** Cho tu thử một năm ở công trình của một hệ. Trả về có hợp hay không. */
export function trial(p: Person, way: number): boolean {
  p.rest++;
  if (suits(p, way)) { markFound(p); return true; }
  p.known |= 1 << (way + TRIED_SHIFT);
  return false;
}
/** Dùng thẻ tăng tốc: tua `years` năm tu cho một người, người đó già đi đúng bấy nhiêu tuổi. */
export function speedUp(t: Clan, p: Person, years: number, sum: Tally, log: YearLog): void {
  const rng = actionRng(t), ways = peopleByWay(t), speed = hallBonus(t, p), place = placeBonus(sum, "breaks", p.way, ways);
  for (let k = 0; k < years; k++) {
    p.born--; healOne(p);
    const r = cultivateOne(t, rng, p, speed, place);
    if (r) report(t, p, r, log);
    if (r === "death") { remove(t, new Set([p.id]), byId(t), log); return; }
  }
}
export const yearsLeft = (t: Clan, p: Person): number => lifeOf(p) - ageOf(p, t.year);
export const signsOf = (p: Person): string[] => p.traits.slice(0, 3).map((x) => TRAITS.get(x >> 1)!.sign);
export { expNeed };
