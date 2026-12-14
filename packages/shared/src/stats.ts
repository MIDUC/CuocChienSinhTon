/**
 * Thứ tự chỉ số CỐ ĐỊNH. Vị trí trong mảng = cột "Vị trí" trang Chỉ số = chỉ mục trong
 * cột int[] của DB. Chỉ được THÊM VÀO CUỐI, không chèn giữa, không xóa.
 */
export const STAT_KEYS = [
  "HP", "ATK", "DEF", "SPD", "EVA", "CRT", "RNG", "PER", "INT", "MAG", "MRS", "REG",
  "RES", "FER", "LIF", "FOOD", "SIZ", "WRK", "SOC", "STL", "HEAT", "COLD", "TOX", "MUT",
] as const;
export type StatKey = (typeof STAT_KEYS)[number];
export const STAT_INDEX: Record<StatKey, number> = Object.fromEntries(
  STAT_KEYS.map((k, i) => [k, i]),
) as Record<StatKey, number>;

/** Chỉ số lưu dạng số nguyên ×100 (vd FOOD 1.25 → 125) để tính toán xác định. */
export const STAT_SCALE = 100;
export type StatArray = Int32Array;

export function emptyStats(): StatArray {
  return new Int32Array(STAT_KEYS.length);
}

export function toFixed(v: number): number {
  return Math.round(v * STAT_SCALE);
}

export function getStat(s: StatArray, k: StatKey): number {
  return s[STAT_INDEX[k]]! / STAT_SCALE;
}

/** Bộ đếm hành động, thứ tự cố định, chỉ thêm vào cuối (cột int[] trong DB). */
export const COUNTER_KEYS = [
  "kills", "battlesSurvived", "preyEaten", "workTicks", "tilesVisited",
  "hungerSurvived", "offspring", "nearDeathSurvived",
] as const;
export type CounterKey = (typeof COUNTER_KEYS)[number];
