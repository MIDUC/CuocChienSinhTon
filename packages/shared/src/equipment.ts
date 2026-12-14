/**
 * Trang bị cho từng cá thể (mục 19). Dữ liệu: config/equipment.json (nguồn design/nguon/extra.py).
 * Mỗi ô (vũ khí, giáp, mũ, bùa, yên) một món. Cộng thẳng trước, rồi cộng % trên tổng sau gene.
 */
import type { EquipDef, GameConfig } from "./config.js";
import type { Rng } from "./rng.js";
import { BODY_PLANS, HUMAN_UPPER } from "./visual.js";
import { STAT_INDEX, toFixed, type StatArray, type StatKey } from "./stats.js";

/** Dáng không có tay rảnh để cầm vũ khí hay cưỡi thú. */
export const NO_HANDS_PLANS = ["HT038", "HT051", "HT055", "HT053", "HT054"];
/** Dáng không đội mũ, mặc giáp được (khối nhớt). */
export const NO_ARMOR_PLANS = ["HT053"];

/** Có tay rảnh: có Tay que và dáng không dùng tay làm chân, hoặc có Thân trên người (dáng ghép: nhện người, rắn người…). */
export function hasHands(codes: Iterable<string>, bodyPlan: string): boolean {
  const has = new Set(codes);
  return has.has("CB001") && (!NO_HANDS_PLANS.includes(bodyPlan) || has.has(HUMAN_UPPER));
}

/** Dáng cưỡi được: bảng mountPlans, hoặc có cánh mà không phải dáng đứng thẳng/giọt nhớt. */
export function isMountable(cfg: GameConfig, codes: Iterable<string>, bodyPlan: string): boolean {
  const list = [...codes];
  if (list.includes(HUMAN_UPPER)) return false; // có thân người thì là người cưỡi, không làm thú cưỡi
  if ((cfg.sim.mountPlans ?? []).includes(bodyPlan)) return true;
  const fly = list.some((c) => (cfg.sim.flight?.[c] ?? 0) >= 1);
  return fly && bodyPlan !== "HT039" && bodyPlan !== "HT053";
}

export interface EquipTarget {
  /** Gene hiệu lực. */
  codes: string[];
  bodyPlan: string;
  level: number;
  /** Đồ đang đeo (để kiểm tra trùng ô). */
  equipped?: string[];
}

/** Đeo được không? Trả về lý do (tiếng Việt) nếu không, null nếu được. */
export function canEquip(cfg: GameConfig, code: string, t: EquipTarget): string | null {
  const it = cfg.equipment.get(code);
  if (!it) return `Không có trang bị ${code}`;
  const need = cfg.equipRules.levelByRarity[it.rarity] ?? 1;
  if (t.level < need) return `Cần cấp ${need}`;
  if (it.needs === "hands" && !hasHands(t.codes, t.bodyPlan)) return "Không có tay rảnh để cầm vũ khí";
  if (it.needs === "legs" && (BODY_PLANS[t.bodyPlan]?.noLegs ?? false)) return "Không có chân để gắn";
  if (Array.isArray(it.needs) && !it.needs.some((c) => t.codes.includes(c)))
    return `Cần bộ phận để gắn: ${it.needs.map((c) => cfg.genes.get(c)?.name ?? c).join(" hoặc ")}`;
  if ((it.slot === "giap" || it.slot === "mu") && NO_ARMOR_PLANS.includes(t.bodyPlan) && !t.codes.includes(HUMAN_UPPER)) return "Dáng này không mặc giáp, đội mũ được";
  if (it.slot === "yen" && !isMountable(cfg, t.codes, t.bodyPlan)) return "Chỉ thú cưỡi được mới đeo yên";
  const clash = (t.equipped ?? []).filter((c) => c !== code).map((c) => cfg.equipment.get(c)).find((e) => e?.slot === it.slot);
  if (clash) return `Ô ${it.slot} đã có ${clash.name}`;
  return null;
}

/** Cộng chỉ số trang bị vào stats (đã có gene). Bỏ qua mã không có trong cấu hình. */
export function applyEquipment(cfg: GameConfig, stats: StatArray, equip: string[]): void {
  const items = equip.map((c) => cfg.equipment.get(c)).filter((x): x is EquipDef => !!x);
  for (const it of items) for (const [k, v] of Object.entries(it.flat) as [StatKey, number][]) stats[STAT_INDEX[k]]! += toFixed(v);
  const pct = new Map<number, number>();
  for (const it of items) for (const [k, v] of Object.entries(it.pct) as [StatKey, number][]) pct.set(STAT_INDEX[k], (pct.get(STAT_INDEX[k]) ?? 0) + v);
  for (const [i, p] of pct) stats[i] = Math.trunc((stats[i]! * (100 + p)) / 100);
}

/** Khi con đeo chết: chết trong trận thì mỗi món có breakChance ‰ bị vỡ; còn lại về kho người chơi. */
export function dropEquipment(cfg: GameConfig, rng: Rng, equip: string[], diedInBattle: boolean): { back: string[]; broken: string[] } {
  const back: string[] = [], broken: string[] = [];
  for (const c of equip) (diedInBattle && rng.int(1000) < cfg.equipRules.breakChance ? broken : back).push(c);
  return { back, broken };
}
