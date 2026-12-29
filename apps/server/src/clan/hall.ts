/**
 * Chỗ tu trong công trình (Duc 29/12). Công trình tốc độ tu và chỗ tu không còn người quản lý:
 * người chơi chọn người vào tu, cấp 1 được 1 chỗ, mỗi cấp thêm 1 chỗ. Công trình gắn hệ chỉ nhận người đúng hệ.
 * Người vào tu là đang bế quan: không làm việc, vẫn ra trận được, tu nhanh thêm HALL_PCT theo cấp.
 */
import { BUILDINGS, PATHS, type BuildingRow } from "./catalog.js";
import type { Clan } from "./clan.js";
import { cellId, cellLevel } from "./land.js";
import { ageOf, isMaxed, type Person } from "./people.js";
import * as R from "./rules.js";
import { realmCap } from "./cultivate.js";
import { GameError } from "../game/model.js";

const b0 = (t: Clan, at: number): BuildingRow => BUILDINGS.get(cellId(t.cells[at]!))!;
export const isHall = (b: BuildingRow | undefined): boolean => !!b && (b.effect === "toc_do_tu" || b.effect === "cho_tu");
export const hallAt = (t: Clan, at: number): BuildingRow | undefined => { const c = t.cells[at]; const b = c ? BUILDINGS.get(cellId(c)) : undefined; return isHall(b) ? b : undefined; };
/** Số chỗ tu của công trình ở ô `at`: bằng cấp. */
export const hallSeats = (t: Clan, at: number): number => hallAt(t, at) ? cellLevel(t.cells[at]!) : 0;
/** % tu nhanh thêm cho người ngồi trong công trình cấp `level`. */
export const hallPct = (level: number): number => R.HALL_PCT[Math.max(0, Math.min(R.HALL_PCT.length, level) - 1)]!;
/** Ai đang ngồi ở ô `at`. */
export const sitters = (t: Clan, at: number): number[] => { const out: number[] = []; for (let k = 0; k < t.halls.length; k += 2) if (t.halls[k] === at) out.push(t.halls[k + 1]!); return out; };
/** Ô công trình người này đang ngồi tu, −1 là không ngồi đâu. */
export const seatOfId = (t: Clan, id: number): number => { for (let k = 1; k < t.halls.length; k += 2) if (t.halls[k] === id) return t.halls[k - 1]!; return -1; };
/** Đang bế quan: ở chỗ bế quan chung hoặc ngồi tu trong một công trình. */
export const isClosed = (t: Clan, id: number): boolean => t.secluded.includes(id) || seatOfId(t, id) >= 0;
export const fitsHall = (b: BuildingRow, p: Person): boolean => b.path === "all" || (Array.isArray(b.path) && b.path.includes(p.way));

export function cannotSit(t: Clan, p: Person, at: number): string | undefined {
  const b = hallAt(t, at);
  if (!b) return "Công trình này không có chỗ tu.";
  if (!p.roots || p.way < 0) return "Người này chưa bước vào con đường tu luyện.";
  if (ageOf(p, t.year) < R.WAY_FROM) return `Từ ${R.WAY_FROM} tuổi mới tu được.`;
  if (!fitsHall(b, p)) return `${b.name} chỉ nhận người tu hệ ${Array.isArray(b.path) ? b.path.map((x) => PATHS[x]).join(", ") : ""}.`;
  if (t.writings.some((x) => x.id === p.id)) return "Người này đang viết sách. Cho dừng viết trước.";
  if (p.realm >= R.EXP_UNIT.length || (isMaxed(p) && p.realm >= realmCap(p))) return "Người này không lên cao hơn được nữa.";
  return undefined;
}
/** Cho người vào tu hoặc rút ra. Vào tu thì thôi quản lý công trình và ra khỏi chỗ bế quan chung. */
export function sit(t: Clan, at: number, p: Person, on: boolean): void {
  const drop = () => { const out: number[] = []; for (let k = 0; k < t.halls.length; k += 2) if (t.halls[k + 1] !== p.id) out.push(t.halls[k]!, t.halls[k + 1]!); t.halls = out; };
  if (!on) { drop(); if (!sitters(t, at).length) { t.runs = t.runs.slice(); t.runs[at] = 0; } return; }
  const why = cannotSit(t, p, at); if (why) throw new GameError(why);
  if (seatOfId(t, p.id) === at) return;
  if (sitters(t, at).length >= hallSeats(t, at)) throw new GameError(`Hết chỗ: cấp ${cellLevel(t.cells[at]!)} được ${hallSeats(t, at)} người. Nâng cấp để thêm chỗ.`);
  drop(); t.halls = [...t.halls, at, p.id];
  // Chạy ngay khi có người vào: không cần hàng thì 100%, cần hàng thì phải có sẵn trong kho; cuối năm tính lại đúng lượng.
  t.runs = t.runs.slice(); t.runs[at] = (b0(t, at).needs ?? []).every((g) => t.goods[g]! > 0) ? 100 : 0;
  t.secluded = t.secluded.filter((id) => id !== p.id); t.keepers = t.keepers.map((id) => id === p.id ? 0 : id);
}
/** % tu nhanh thêm của người này nhờ công trình đang ngồi, theo cấp và % công trình đang chạy. */
export function hallBonus(t: Clan, p: Person): number {
  const at = seatOfId(t, p.id); if (at < 0 || !hallAt(t, at)) return 0;
  return Math.floor((hallPct(cellLevel(t.cells[at]!)) * (t.runs[at] ?? 0)) / 100);
}
/** Dọn chỗ ngồi: công trình đã dỡ, người đã mất, đổi hệ không còn hợp, hoặc quá số chỗ. */
export function tidyHalls(t: Clan, alive: ReadonlyMap<number, Person>): void {
  const used = new Map<number, number>(), out: number[] = [];
  for (let k = 0; k < t.halls.length; k += 2) {
    const at = t.halls[k]!, id = t.halls[k + 1]!, p = alive.get(id), b = hallAt(t, at), n = used.get(at) ?? 0;
    if (!p || !b || n >= hallSeats(t, at) || cannotSit(t, p, at)) continue;
    used.set(at, n + 1); out.push(at, id);
  }
  t.halls = out;
}
