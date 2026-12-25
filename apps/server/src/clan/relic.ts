import type { Clan } from "./clan.js";
import type { Fighter } from "./battle.js";
import type { Person } from "./people.js";
import { CENT, WORK_FROM } from "./rules.js";
import { GameError } from "../game/model.js";

// Mã bảo vật trùng thứ tự hệ tu. Giữ nguyên mã trong bản lưu.
export const RELICS = [
  ["Thái Cực Ngọc", "def", "hp"],
  ["Liên Hoa Châu", "hp", "def"],
  ["Thanh Vân Kiếm", "atk", "atk"],
  ["Huyết Nguyệt Liêm", "atk", "hp"],
  ["Thiên Thư", "def", "def"],
  ["Sơn Hà Bút", "atk", "def"],
  ["Kim Cang Quyền", "hp", "hp"],
  ["Cửu Tiêu Cầm", "def", "atk"],
  ["Bạch Hổ Ấn", "hp", "atk"],
  ["Linh Vũ Diện", "atk", "hp"],
] as const;
export const MAX_STAR = 5;
export const initialRelics = () => RELICS.map((_, i) => i === 0 ? 1 : 0);
export const emptyOwners = () => RELICS.map(() => 0);
export const essenceReward = (first: boolean, boss: boolean) => first ? (boss ? 12 : 4) : 1;
export const relicCost = (level: number) => ({ essence: 4 * (level + 1), silver: 50 * (level + 1) });
export function blessing(code: number, level: number, p: { way: number; realm: number }) {
  const [, main, secondary] = RELICS[code]!;
  const values = { atk: 0, def: 0, hp: 0 };
  values[main] += 4 + 2 * level;
  values[secondary] += 1 + level;
  if (p.realm > 0 && p.way === code) values[main] += 2 + level;
  return values;
}
export function bless(t: Clan, p: Person, f: Fighter) {
  const code = t.owners.indexOf(p.id);
  if (code < 0) return f;
  const bonus = blessing(code, t.relics[code]!, p);
  for (const k of ["atk","def","hp"] as const) f[k] += Math.ceil(f[k] * bonus[k] / 100);
  return f;
}
export type RelicAction = { type: "relic"; op: "bind" | "release" | "upgrade"; id: number; code: number; level: number; owner: number };
export function changeRelic(t: Clan, p: Person, a: RelicAction) {
  const { code, level, owner, op } = a;
  if (!Number.isInteger(code) || code < 0 || code >= RELICS.length || level !== t.relics[code] || owner !== t.owners[code])
    throw new GameError("Bảo vật đã thay đổi, hãy mở lại hồ sơ.");
  if (op === "upgrade") {
    if (level >= MAX_STAR) throw new GameError("Bảo vật đã đạt tối đa.");
    const cost = relicCost(level);
    if (t.essence < cost.essence || t.silver < cost.silver * CENT) throw new GameError("Thiếu linh phách hoặc bạc.");
    t.essence -= cost.essence;
    t.silver -= cost.silver * CENT;
    t.relics[code] = level + 1;
    return;
  }
  if (!level) throw new GameError("Chưa mở bảo vật.");
  if (op === "release" && owner === p.id) { t.owners[code] = 0; return; }
  if (op !== "bind" || owner === p.id || t.year - p.born < WORK_FROM) throw new GameError("Không thể nhận bảo vật.");
  // Chuyển chủ và trả món cũ về kho trong cùng một thao tác.
  const prev = t.owners.indexOf(p.id);
  if (prev >= 0) t.owners[prev] = 0;
  t.owners[code] = p.id;
}
