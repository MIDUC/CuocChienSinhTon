/** Luyện đan: lò, đan sư, mẻ đan, và uống đan. Công thức ở `PILLS` (catalog.ts), con số ở rules.ts. */
import { GameError } from "../game/model.js";
import { B, FURNACES, GOODS, PILLS, REALMS, type PillRow } from "./catalog.js";
import { count, gain, person, storeCap, stream, type Clan, type YearLog } from "./clan.js";
import { breakChance, realmCap } from "./cultivate.js";
import { cellGrade, cellId, cellLevel } from "./land.js";
import { KNOWN, climb, expToFill, isMaxed, type Person } from "./people.js";
import * as R from "./rules.js";

const fail = (why: string): never => { throw new GameError(why); };
/** Mỗi lò đang dùng cần một đan sư; số chỗ tăng theo cấp bộ lạc. */
export const brewSlots = (t: Clan): number => R.ALCHEMISTS[t.tier]!;
/** Đan sư là người quản lý lò, phải bước vào tu luyện rồi. */
export const alchemistOf = (t: Clan, cell: number): Person | undefined => { const p = t.keepers[cell] ? person(t, t.keepers[cell]!) : undefined; return p && p.realm > 0 ? p : undefined; };
const shielded = (t: Clan): boolean => t.cells.some((c, at) => c && cellId(c) === B.pillShield && t.runs[at]! > 0);
/** Tỉ lệ thành công một mẻ, %. */
export function brewChance(t: Clan, cell: number, p: Person, shield = shielded(t)): number {
  const at = t.cells[cell]!, base = Math.min(R.BREW_MAX, R.BREW_PCT[p.realm]! + (cellLevel(at) - 1) * R.BREW_LEVEL_ADD + cellGrade(at) * R.BREW_GRADE_ADD);
  return shield ? 100 - Math.floor((100 - base) / 2) : base;
}
/** Nguyên liệu mẻ sau của các lò: xưởng khác không được dùng vào phần này. */
export function reserved(t: Clan): number[] {
  const out = GOODS.map(() => 0);
  for (const b of t.brews) if (alchemistOf(t, b.cell)) for (const [g, n] of PILLS[b.pill]!.needs) out[g] = out[g]! + n * R.CENT;
  return out;
}
export const lacking = (t: Clan, pill: PillRow): [good: number, n: number][] => pill.needs.flatMap(([g, n]): [number, number][] => { const short = n * R.CENT - t.goods[g]!; return short > 0 ? [[g, Math.ceil(short / R.CENT)]] : []; });

/** Chọn loại đan cho một lò, −1 là tắt lò. Lò cứ luyện tiếp loại đó tới khi đổi. */
export function setBrew(t: Clan, cell: number, pill: number): void {
  const id = cellId(t.cells[cell] || fail("Ô này chưa có công trình.")); if (!FURNACES.has(id)) fail("Công trình này không luyện đan được.");
  const at = t.brews.findIndex((b) => b.cell === cell), old = t.brews[at];
  if (pill >= 0) {
    const x = PILLS[pill] ?? fail("Không có loại đan này."); if (x.at !== id) fail(`Lò này không luyện được ${x.name}.`);
    if (old?.pill === pill) return;
    if (!old && t.brews.length >= brewSlots(t)) fail(`Cấp này chỉ có ${brewSlots(t)} đan sư. Tắt một lò khác trước.`);
  }
  // Đổi giữa chừng thì lấy lại nguyên liệu, chỉ mất thời gian.
  if (old && old.left >= 0) for (const [g, n] of PILLS[old.pill]!.needs) gain(t, g, n * R.CENT);
  t.brews = pill < 0 ? t.brews.filter((b) => b !== old) : old ? t.brews.map((b) => b === old ? { cell, pill, left: -1 } : b) : [...t.brews, { cell, pill, left: -1 }];
}
/** Một năm của các lò. Chạy trước xưởng nên lò được lấy nguyên liệu trước. */
export function brewYear(t: Clan, log: YearLog): void {
  if (!t.brews.length) return;
  const rng = stream(t, 0x7ed55d16), shield = shielded(t), cap = storeCap(t, 1);
  for (const b of t.brews) {
    const p = alchemistOf(t, b.cell), x = PILLS[b.pill]!; t.runs[b.cell] = 0;
    if (!p) continue;
    if (b.left < 0) {
      if (lacking(t, x).length) continue;
      for (const [g, n] of x.needs) t.goods[g] = t.goods[g]! - n * R.CENT;
      b.left = x.years;
    }
    t.runs[b.cell] = 100;
    if (--b.left > 0) continue;
    b.left = -1;
    if (rng.int(100) < brewChance(t, b.cell, p, shield)) { t.pills[b.pill] = t.pills[b.pill]! + 1; log.pills++; count(t, "pills"); }
    else { log.burst++; for (const [g, n] of x.needs) gain(t, g, Math.floor((n * R.CENT * R.BREW_REFUND_PCT) / 100), cap); }
  }
}

/** Kinh nghiệm một viên: 1% cả cảnh giới của loại đan đó. */
export const pillExp = (x: PillRow): number => Math.floor((expToFill(x.realm!) * R.PILL_EXP_PCT) / 100);
/** Vì sao người này chưa uống được viên đan; undefined là uống được. */
export function cannotTake(p: Person, x: PillRow): string | undefined {
  switch (x.kind) {
    case "exp":
      if (!p.realm || p.way < 0) return "Người này chưa bước vào con đường tu luyện.";
      if (p.realm < x.realm!) return `Đan này dành cho người từ ${REALMS[x.realm!]} trở lên.`;
      if (p.realm >= R.EXP_UNIT.length || isMaxed(p)) return "Người này đã đầy tầng 10, uống thêm không có ích.";
      return undefined;
    case "apt": return p.roots ? undefined : "Người này không có linh căn nên tăng tư chất không có ích.";
    case "life": return p.realm >= R.LIFE_BONUS.length ? "Người này không chết già." : undefined;
    case "break":
      if (!p.realm || p.way < 0 || p.realm >= R.EXP_UNIT.length) return "Người này không có gì để đột phá.";
      // Đã biết hệ hợp mới nói được tỉ lệ, chưa biết thì câu báo sẽ làm lộ.
      if (p.known & KNOWN.PATH && (p.realm >= realmCap(p) || breakChance(p, 0) >= R.BREAK_MAX)) return "Uống thêm không có ích: tỉ lệ đã cao nhất hoặc không lên được nữa.";
      return undefined;
    case "heal": return p.hurt ? undefined : "Người này không bị thương.";
    case "wit": return undefined;
  }
}
/** Uống `n` viên. Uống thừa thì chỉ trừ số viên thật sự có ích. */
export function takePills(t: Clan, p: Person, pill: number, n: number): number {
  const x = PILLS[pill] ?? fail("Không có loại đan này."); if (t.pills[pill]! < n) fail(`Trong kho không đủ ${x.name}.`);
  const why = cannotTake(p, x); if (why) fail(why);
  let used = 0;
  while (used < n && !cannotTake(p, x)) {
    used++;
    if (x.kind === "exp") { p.exp += pillExp(x); climb(p); } else if (x.kind === "apt") { p.apt += R.PILL_APT; p.aptUp += R.PILL_APT; }
    else if (x.kind === "life") p.life += R.PILL_LIFE; else if (x.kind === "break") p.aid++; else if (x.kind === "wit") p.attrs[4] = p.attrs[4]! + R.PILL_WIT; else p.hurt = 0;
  }
  t.pills[pill] = t.pills[pill]! - used;
  return used;
}
