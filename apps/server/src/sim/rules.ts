/** Hằng số cân bằng của mô phỏng (ĐỀ XUẤT, chỉnh khi chơi thử). */
export const STARVE_TICKS = 12; // đói quá 12 nhịp (1 giờ thật) thì chết
export const STORE_TICKS = 48; // bụng chứa tối đa 48 nhịp ăn (4 giờ thật)
export const CORPSE_FOOD_PER_SIZ = 500; // ×100: mỗi 1 SIZ xác = 5 đơn vị thức ăn
export const PREY_FOOD_PER_SIZ = 4800; // ×100: săn được 1 SIZ mồi = 48 đơn vị
export const HUNGRY_BREED_MIN = 50; // % đủ ăn tối thiểu để sinh sản
export const BREED_STORE_TICKS = 36; // cần dự trữ trong bụng ≥ 36 nhịp ăn mới sinh sản
export const HUNT_STORE_TICKS = 24; // kẻ săn đi săn khi dự trữ trong bụng dưới 24 nhịp ăn
export const PREY_PER_PREDATOR = 1; // kẻ săn chỉ sinh sản khi mồi săn được trên ô ≥ 1 × số con cùng loài
export const PREY_REFUGE = 8; // mồi ít thì khó săn: tỉ lệ × n / (n + 8)
export const SPECIALTY_MIN = 10;
export const SPECIALTY_MAX = 30;
export const MILESTONE_CHANCE = 200; // phần nghìn
export const HERO_CHANCE = 10; // phần nghìn mỗi lần lên cấp
export const FAITH_PER_INDIVIDUAL_YEAR = 10; // ×100: 0,1 điểm / con / năm game
export const HERO_GENE = "HY038";
export const RECESSIVE = new Set(["SS017", "GL021", "NH050", "NH051", "NH052"]); // Vô sinh, Vô sinh di truyền; Bạch tạng, Hắc tố, Ánh kim (T34). Khớp cột "Di truyền được" = "Có (gene lặn)"
/** Vai trò không được đột biến đổi bậc lên (Năm đầu chỉ qua mốc/vật phẩm, Chín đầu chỉ boss). */
export const NO_MUTATE_ROLES = new Set(["Chỉ qua tiêm", "Chỉ boss"]);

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

// ── T27: xã hội sinh vật như thật ──
/** Sơ sinh ăn 50% suất; mẹ nuôi con ăn +30% trong NURSE_TICKS nhịp sau khi sinh. */
export const NEWBORN_FOOD = 50;
export const NURSE_FOOD = 130;
export const NURSE_TICKS = 12;
/** Nghỉ giữa hai lứa của con mẹ (hoặc con lưỡng tính/vô tính). */
export const BIRTH_COOLDOWN = 36;
/** Hệ số sinh (%) trong và ngoài mùa sinh sản của loài. */
export const SEASON_IN = 120;
export const SEASON_OFF = 80;
/** Lứa đẻ theo SIZ (×100): nhỏ đẻ nhiều. */
export const litterSize = (siz: number): number => siz < 100 ? 3 : siz < 200 ? 2 : 1;
/** Săn theo bầy: +8% (phần nghìn 80) mỗi con cùng loài thêm trên ô, tối đa 4 con thêm. */
export const PACK_BONUS = 50;
export const PACK_MAX = 4;
/** Săn hụt: mất 2 nhịp ăn trong bụng, 3% bị thương mất 20% máu. */
export const HUNT_FAIL_STORE_TICKS = 2;
export const HUNT_INJURY = 30;
/** Ban đêm: có gene nhìn đêm/sống về đêm +15%, không có −15% (phần nghìn). */
export const NIGHT_HUNT = 150;
export const NIGHT_LINES = ["GQ001", "TN035", "HY009"];
/** Con già vẫn sinh được nhưng chỉ còn 40% khả năng (ô chật lâu năm thì cả đàn già cùng lúc, không được sinh là tuyệt chủng). */
export const ELDER_FERTILITY = 70;
/** Loài còn ≤ bấy nhiêu con trên ô thì được giao phối họ hàng (thắt cổ chai). */
export const BOTTLENECK = 6;
/** Học từ cha mẹ cùng ô: non +50% kinh nghiệm; đàn có trưởng lão: non +10%. */
export const PARENT_XP = 50;
export const ELDER_XP = 10;

// T28 — địa hình tự vẽ: chi phí mỗi ô nhỏ và tài nguyên ô nhận thêm (đơn vị như bảng loại ô, chưa ×100).
export const SCULPT_FAITH = { water: 1, land: 1, spring: 20 } as const; // tín ngưỡng mỗi ô nhỏ
export const SCULPT_STONE_RAISE = 2; // đá mỗi bậc nâng
export const SCULPT_STONE_LOWER = 1; // đá thu lại mỗi bậc hạ
export const LAND_WATER_MAX = 5, LAND_WATER_REGEN = 1; // mỗi ô nước làm thêm
export const LAND_FALL_GRASS = 2; // mỗi thác nước: cỏ hồi thêm (tưới ẩm)
export const LAND_STONE_MAX = 3, LAND_STONE_PER_REGEN = 4; // mỗi bậc nâng: +3 đá tối đa; mỗi 4 bậc: +1 đá hồi

// T29 — kinh nghiệm theo năm (thay cho kinh nghiệm từng nhịp khi ăn, làm, sống).
export const YEAR_XP = 100;
export const YEAR_XP_STAGE = [150, 150, 100, 60]; // theo STAGE: sơ sinh, non, trưởng thành, già
export const YEAR_XP_WORK = 20; // % thêm nếu làm lao động
export const YEAR_XP_NEST = 10; // % thêm mỗi cấp tổ
export const BATTLE_XP_WIN = 40, BATTLE_XP_LOSE = 20, BATTLE_XP_KILL = 10; // kinh nghiệm mỗi trận cho con sống sót

// Sản lượng năm tính theo ×100. Khi thả, kho nhận trực tiếp số đơn vị nguyên.
export const MATERIAL_PER_YEAR = 100;
export const MATERIAL_HUNGRY = 50;
export const MATERIAL_ON_RELEASE = 2;
export const MINER_ORE = 50;
// T30: vật liệu rơi khi thắng ải = (gốc + ải/bước) mỗi loại theo gene của địch, trùm nhân thêm.
export const PVE_LOOT_BASE = 1, PVE_LOOT_STEP = 3, PVE_LOOT_BOSS = 3;

export const SACRED_FAITH_PCT = 20; // Thưởng tín ngưỡng thụ động của Đất Thiêng
