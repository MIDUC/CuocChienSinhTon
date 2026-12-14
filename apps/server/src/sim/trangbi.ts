/** Đeo / tháo trang bị cho một cá thể, lấy từ kho lãnh thổ (stash). */
import { BODY_PLANS, DEFAULT_BODY_PLAN, canEquip, effectiveGenes, type GameConfig } from "@gameque/shared";
import { recalc } from "./genetics.js";
import type { Individual, Territory } from "./types.js";

function bodyPlanOf(codes: string[]): string {
  return codes.find((c) => BODY_PLANS[c]) ?? DEFAULT_BODY_PLAN;
}

/** Đeo món `code` từ kho. Món cùng ô đang đeo được tháo về kho. Trả về lý do nếu không đeo được. */
export function equipItem(cfg: GameConfig, t: Territory, ind: Individual, code: string): string | null {
  if ((t.stash.get(code) ?? 0) <= 0) return "Kho không có món này";
  const codes = effectiveGenes(cfg, ind.genes).map((g) => g.code);
  const it = cfg.equipment.get(code);
  const others = ind.equip.filter((c) => cfg.equipment.get(c)?.slot !== it?.slot);
  const why = canEquip(cfg, code, { codes, bodyPlan: bodyPlanOf(codes), level: ind.level, equipped: others });
  if (why) return why;
  for (const old of ind.equip.filter((c) => !others.includes(c))) t.stash.set(old, (t.stash.get(old) ?? 0) + 1);
  t.stash.set(code, t.stash.get(code)! - 1);
  ind.equip = [...others, code];
  recalc(cfg, t.species.get(ind.speciesId)!, ind);
  return null;
}

/** Tháo món `code` về kho. */
export function unequipItem(cfg: GameConfig, t: Territory, ind: Individual, code: string): boolean {
  if (!ind.equip.includes(code)) return false;
  ind.equip = ind.equip.filter((c) => c !== code);
  t.stash.set(code, (t.stash.get(code) ?? 0) + 1);
  recalc(cfg, t.species.get(ind.speciesId)!, ind);
  return true;
}
