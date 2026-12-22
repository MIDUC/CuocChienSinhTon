/**
 * Hằng số của bộ lạc tu tiên (ĐỀ XUẤT, chỉnh bằng `pnpm sim:bo-lac quet`).
 * Tỉ lệ ghi theo phần triệu mỗi năm game để chỉ dùng số nguyên.
 */
export const TRIBE_TICKS_PER_YEAR = 24; // 1 nhịp = 5 phút thật, 1 năm game = 2 giờ thật
export const TRIBE_YEARS_PER_DAY = 12;
export const MILLION = 1_000_000;

// ── Nhóm dân: dải tuổi × phẩm linh căn × cảnh giới ──
export const BANDS = ["0–4", "5–14", "15–24", "25–39", "40–54", "55–69", "70–99", "100–149", "150–199"] as const;
export const BAND_YEARS = [5, 10, 10, 15, 15, 15, 30, 50, 50] as const;
export const WORK_BANDS = [2, 3, 4, 5] as const; // tuổi lao động 15–69
export const BIRTH_BANDS = [2, 3] as const; // tuổi sinh con 15–39
export const ROOTS = ["Không", "Hạ phẩm", "Trung phẩm", "Thượng phẩm", "Thiên phẩm"] as const;
export const ELEMENTS = ["Kim", "Mộc", "Thủy", "Hỏa", "Thổ"] as const;
export const REALMS = ["Phàm nhân", "Luyện Khí", "Trúc Cơ", "Kim Đan", "Nguyên Anh"] as const;
export const REALM = { MORTAL: 0, QI: 1, FOUNDATION: 2, CORE: 3, NASCENT: 4 } as const;
/** Cảnh giới tính theo nhóm: Phàm nhân, Luyện Khí, Trúc Cơ. Từ Kim Đan lưu riêng từng người. */
export const GROUP_REALMS = 3;

/** Tỉ lệ chết mỗi năm theo [cảnh giới][dải tuổi]. */
export const DEATH: readonly (readonly number[])[] = [
  [30000, 5000, 7000, 9000, 18000, 50000, 140000, MILLION, MILLION],
  [30000, 5000, 5000, 6000, 8000, 12000, 50000, 500000, MILLION],
  [30000, 5000, 4000, 4000, 5000, 6000, 8000, 12000, 60000],
];
/** Đói: tỉ lệ chết thêm khi hoàn toàn không có ăn, nhân theo phần thiếu. */
export const STARVE_DEATH = [300000, 150000, 100000, 100000, 120000, 200000, 300000, 300000, 300000] as const;
/** Sinh: mỗi người 15–39 tuổi mỗi năm, khi hết chỗ ở và khi còn rộng chỗ. */
export const BIRTH_CROWDED = 36000;
export const BIRTH_ROOMY = 111000;
/** Còn trống từ 20% chỗ ở trở lên là rộng chỗ. */
export const ROOMY_PCT = 20;
/** Dưới mức no này thì không sinh thêm. */
export const BIRTH_MIN_FED = 50;
/** Tỉ lệ trẻ sinh ra theo phẩm linh căn (phần tử 0 không dùng: phần còn lại không có linh căn). */
export const ROOT_BIRTH = [0, 40000, 9500, 900, 100] as const;

// ── Tu luyện: tỉ lệ lên cảnh giới mỗi năm theo phẩm linh căn ──
export const TO_QI = 200000; // có linh căn, từ 5 đến 54 tuổi, còn chỗ linh khí
export const TO_FOUNDATION = [0, 200, 2000, 20000, 80000] as const;
export const TO_CORE = [0, 0, 300, 3000, 15000] as const;
export const TO_NASCENT = [0, 0, 20, 200, 1000] as const;
/** Mỗi lần gặp thiên kiếp (lên Kim Đan, Nguyên Anh) mà hỏng: tỉ lệ chết, tính trên số lần thành công. */
export const TRIBULATION_DEATH_PCT = 15;
/** Cơ duyên: mỗi năm bộ lạc đủ dân lên cấp mà thiếu người đủ cảnh giới, tỉ lệ đột phá cần thiết tăng thêm bấy nhiêu %. */
export const FATE_PCT_PER_YEAR = 15;
/** Tuổi thọ và tỉ lệ chết mỗi năm của người có tên. */
export const LIFESPAN = [70, 120, 200, 500, 1000] as const;
export const NAMED_DEATH = [9000, 6000, 5000, 1000, 1000] as const;

// ── Cấp bộ lạc ──
export interface TierDef { name: string; cap: number; named: number; spirit: number; realm: number; cost: number }
/** cap: trần dân; named: số người có tên; spirit: chỗ tu luyện; realm: cảnh giới cần để lên cấp này; cost: gỗ và đá mỗi loại. */
export const TIERS: readonly TierDef[] = [
  { name: "Thôn trại", cap: 500, named: 20, spirit: 30, realm: 0, cost: 0 },
  { name: "Bộ lạc", cap: 2000, named: 50, spirit: 120, realm: REALM.QI, cost: 300 },
  { name: "Đại bộ lạc", cap: 8000, named: 100, spirit: 480, realm: REALM.FOUNDATION, cost: 1200 },
  { name: "Tông tộc", cap: 20000, named: 150, spirit: 1200, realm: REALM.CORE, cost: 5000 },
  { name: "Tiên triều", cap: 50000, named: 200, spirit: 3000, realm: REALM.NASCENT, cost: 12000 },
];
export const TIER_POP_PCT = 80; // cần dân đạt 80% trần

// ── Lao động và tài nguyên (×100) ──
export const FOOD_PER_PERSON = 100;
export const FOOD_PER_CHILD = 50; // 0–4 tuổi
export const FARM_YIELD = 300;
export const HARVEST_MIN = 85, HARVEST_MAX = 115; // % mùa màng thường
export const DROUGHT_PCT = 4, DROUGHT_YIELD = 50; // % năm hạn, % sản lượng năm hạn
export const FOOD_STORE_YEARS = 3;
export const GATHER_YIELD = 150; // mỗi thợ mỗi năm, cho cả gỗ lẫn đá
export const BUILD_YIELD = 80; // chỗ ở mỗi thợ xây mỗi năm
export const HOME_WOOD = 100; // gỗ cho một chỗ ở
export const STORE_PER_CAP = 200; // kho gỗ, đá tối đa trên mỗi người của trần dân

// ── Lưu dân: bộ lạc quá ít người thì có người tìm đến, để không tuyệt chủng ──
export const WANDERER_BELOW = 120;
export const WANDERER_MIN = 3, WANDERER_MAX = 8;

// ── Cướp: chỉ đến khi canh gác dưới mức an toàn ──
export const GUARD_SAFE = 10; // % người lao động canh gác để không ai dám cướp
export const RAID_PCT_PER_MISSING = 3; // mỗi 1% canh gác còn thiếu thêm bấy nhiêu % khả năng bị cướp một năm
export const RAID_LOSS_PCT = 15; // % lương thực, gỗ, đá mất mỗi lần

// ── Đất và công trình 1 ô ──
export const PARCEL_CELLS = 100;
/** Số mảnh đất theo cấp bộ lạc. */
export const PARCELS = [1, 3, 8, 16, 30] as const;
/** Số người ở một ô nhà theo cấp nhà; cấp công trình cao nhất bằng cấp bộ lạc. */
export const HOME_CAP = [10, 16, 30, 45, 60] as const;
/** Số người một công trình khác phục vụ theo cấp, trước khi nhân `serve` của tác dụng. */
export const BUILDING_SERVE = [40, 64, 120, 180, 240] as const;
/** Gỗ, đá và công xây (mỗi loại) cộng dồn tới từng cấp. Nhà chỉ tốn gỗ và công: 1 cho mỗi chỗ ở. */
export const BUILDING_COST = [20, 32, 60, 90, 120] as const;
/** Loại mở muộn hơn thì mạnh hơn: thêm % cho mỗi cấp mở. */
export const TIER_BONUS_PCT = 10;
/** Cùng một loại từ cái thứ sáu chỉ còn một nửa tác dụng, để xây nhiều loại khác nhau có lợi. Nhà ở không bị giảm. */
export const SAME_KIND_FULL = 5, SAME_KIND_PCT = 50;
/** Mỗi ô kề (4 hướng) cùng ngành được cộng; Ma kề Phật hoặc Nho bị trừ. */
export const NEAR_SAME_PCT = 5, NEAR_CLASH_PCT = 25;
/** Công trình lo mọi tài nguyên: sức cho từng loại, % so với công trình chuyên một loại. */
export const ALL_RES_PCT = 50;
export const REFUND_PCT = 50;
/** Công xây để dành được nhiều nhất, theo % trần dân. */
export const WORK_STORE_PCT = 20;
/** Kho: mỗi người được phục vụ thêm bấy nhiêu lương thực, gỗ hoặc đá (×100). */
export const STORE_PER_SERVED = 500;
/** Chỗ tu: mỗi chỗ thêm cần phục vụ bấy nhiêu người. */
export const SERVED_PER_SPIRIT = 8;
export const START_HOMES = 30;
