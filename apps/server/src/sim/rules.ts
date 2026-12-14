/** Hằng số cân bằng của mô phỏng (ĐỀ XUẤT, chỉnh khi chơi thử). */
export const STARVE_TICKS = 12; // đói quá 12 nhịp (1 giờ thật) thì chết
export const STORE_TICKS = 48; // bụng chứa tối đa 48 nhịp ăn (4 giờ thật)
export const CORPSE_FOOD_PER_SIZ = 500; // ×100: mỗi 1 SIZ xác = 5 đơn vị thức ăn
export const PREY_FOOD_PER_SIZ = 4800; // ×100: săn được 1 SIZ mồi = 48 đơn vị
export const HUNGRY_BREED_MIN = 50; // % đủ ăn tối thiểu để sinh sản
export const BREED_STORE_TICKS = 36; // cần dự trữ trong bụng ≥ 36 nhịp ăn mới sinh sản
export const PREY_REFUGE = 15; // mồi ít thì khó săn: tỉ lệ × n / (n + 15)
export const SPECIALTY_MIN = 10;
export const SPECIALTY_MAX = 30;
export const MILESTONE_CHANCE = 200; // phần nghìn
export const HERO_CHANCE = 10; // phần nghìn mỗi lần lên cấp
export const FAITH_PER_INDIVIDUAL_YEAR = 10; // ×100: 0,1 điểm / con / năm game
export const HERO_GENE = "HY038";
export const RECESSIVE = new Set(["SS017", "GL021"]); // Vô sinh, Vô sinh di truyền

export const XP = {
  alive: 1,
  perFoodUnit: 2,
  huntBase: 5,
  huntPerPreyLevel: 2,
  work: 1,
};

/** Kinh nghiệm cần để lên cấp tiếp theo: 50 × Cấp^1.5. */
export function xpToNext(level: number): number {
  return Math.round(50 * level * Math.sqrt(level));
}
