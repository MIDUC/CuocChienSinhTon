import type { Clan } from "./clan.js";
import type { Fighter } from "./battle.js";
import { WORK_FROM, CENT } from "./rules.js";
import { GameError } from "../game/model.js";
import type { Person } from "./people.js";

// Mỗi ô có hai mã liên tiếp, 0 là chưa mặc. Chỉ thêm ô ở cuối để giữ bản lưu cũ.
export const SLOTS = [
  ["Binh phù", 24, "atk", 6], ["Mũ trụ", 7, "hp", 4], ["Giáp", 6, "def", 8],
  ["Hộ uyển", 8, "atk", 4], ["Đai lưng", 22, "hp", 5], ["Ủng", 9, "def", 4],
  ["Nhẫn", 20, "atk", 3], ["Ngọc bội", 21, "hp", 4], ["Áo choàng", 23, "def", 5],
] as const;
export const starter = () => SLOTS.flatMap((_, i) => [i < 3 ? 1 : 0, 0]);
export const slotOf = (code: number) => Math.floor((code - 1) / 2);
export function gearInfo(code: number) {
  const [label, image, stat, base] = SLOTS[slotOf(code)]!;
  const fine = code % 2 === 0;
  const pct = fine ? base * 2 : base;
  return { label, image, stat, pct, fine, price: fine ? 100 : 40, name: label + (fine ? " tinh luyện" : " thường"),
    text: "+" + pct + "% " + ({ hp: "máu", atk: "công", def: "thủ" })[stat] };
}

export type GearAction = { type: "gear"; op: "forge" | "equip" | "remove"; id: number; code: number };
export function changeGear(t: Clan, p: Person, { code, op }: GearAction) {
  if (!Number.isInteger(code) || code < 1 || code > SLOTS.length * 2) throw new GameError("Trang bị không hợp lệ.");
  if (t.year - p.born < WORK_FROM) throw new GameError("Chưa đủ tuổi mang trang bị.");
  const bag = t.gear, slot = slotOf(code), worn = t.worn.get(p.id) ?? SLOTS.map((): number => 0), old = worn[slot]!;
  if (op === "forge") {
    const { fine, price } = gearInfo(code);
    if (t.silver < price * CENT) throw new GameError("Không đủ bạc để rèn.");
    if (fine && bag[code-2]! < 2) throw new GameError("Cần hai món thường cùng loại trong kho.");
    t.silver -= price * CENT;
    if (fine) bag[code-2]! -= 2;
    bag[code-1]!++;
    return;
  }
  if (op === "equip") {
    if (old === code || !bag[code-1]) throw new GameError("Kho không có món này hoặc đã mặc.");
    bag[code-1]!--;
    worn[slot] = code;
  } else if (op === "remove" && old === code) worn[slot] = 0;
  else throw new GameError("Không thể tháo trang bị này.");
  if (old) bag[old-1]!++;
  if (worn.some(Boolean)) t.worn.set(p.id, worn);
  else t.worn.delete(p.id);
}
export function returnGear(t: Clan, id: number) {
  for (const code of t.worn.get(id) ?? []) if (code) t.gear[code-1]!++;
  t.worn.delete(id);
}
export function equipped(f: Fighter, worn?: readonly number[]) {
  if (!worn) return f;
  const bonus = { atk: 0, def: 0, hp: 0 };
  for (const code of worn) if (code) {
    const { stat, pct } = gearInfo(code);
    bonus[stat] += pct;
  }
  for (const k of ["atk","def","hp"] as const) f[k] += Math.ceil(f[k] * bonus[k] / 100);
  return f;
}