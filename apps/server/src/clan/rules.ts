/**
 * Mọi con số của bộ lạc nằm ở đây để dễ sửa. ĐỀ XUẤT trừ chỗ ghi "Duc chốt".
 * Chỉ dùng số nguyên. Tiền, hàng, lương thực lưu ×100. Mảng năm phần tử là theo cấp công trình hoặc cấp bộ lạc.
 */
export const CENT = 100;

// ── Thời gian: 1 nhịp = 5 phút thật, 1 năm game = 2 giờ thật ──
export const TICKS_PER_YEAR = 24;
export const YEARS_PER_DAY = 12;

// ── Cấp bộ lạc ──
/** cap: trần dân; parcels: số mảnh đất; realm, need: phải có `need` người từ cảnh giới `realm` để lên cấp này; cost: gỗ và đá mỗi loại. */
export const TIERS = [
  { cap: 60, parcels: 1, realm: 0, need: 0, cost: 0 },
  { cap: 250, parcels: 2, realm: 1, need: 1, cost: 100 },
  { cap: 800, parcels: 4, realm: 2, need: 1, cost: 500 },
  { cap: 2000, parcels: 7, realm: 2, need: 3, cost: 2500 },
  { cap: 5000, parcels: 10, realm: 3, need: 1, cost: 8000 },
] as const;
export const TIER_POP_PCT = 80;
/** Bật khi có trận đánh: phải thắng ải thăng cấp. Hiện đủ ba điều kiện kia thì tự lên cấp. */
export const TIER_NEEDS_TRIAL = false;
export const PATHS_PER_TIER = 2;

// ── Khởi đầu ──
export const START_FAMILIES = 5, START_CHILDREN = 10;
export const START_FOOD = 60, START_WOOD = 100, START_STONE = 60, START_SILVER = 300;

// ── Gia đình (Duc chốt: không cưới trong 4 đời, 0–4 con, thọ 50–80) ──
export const WED_FROM = 18, WED_TO = 40, MOTHER_TO = 42;
export const KID_GOAL_PCT = [5, 10, 30, 35, 20] as const;
export const KID_GAP = [2, 3] as const;
export const LIFE_MIN = 50, LIFE_MAX = 80;
/** % trẻ sinh ra yếu, mất trước 10 tuổi. Công trình y dược giảm số này. */
export const FRAIL_PCT = 10;
/** Tuổi thọ cộng thêm khi lên từng cảnh giới; Hóa Thần không chết già. */
export const LIFE_BONUS = [0, 50, 100, 500, 2000] as const;
export const IMMORTAL = 1_000_000_000;
/** Cả nhà chỉ còn người đơn lẻ từ tuổi này thì trả nhà, ở nhờ. */
export const LONE_FROM = 45;

// ── Di truyền ──
/** % con có linh căn khi 0, 1, 2 cha mẹ có linh căn; ×10. */
export const ROOT_CHILD_PERMILLE = [35, 150, 350] as const;
/** Loại linh căn: thiên, dị, song, tam, tứ, ngũ; phần nghìn trong những người có linh căn. */
export const ROOT_KIND_PERMILLE = [5, 15, 110, 270, 300, 300] as const;
export const ROOT_MUTATE_PCT = 5, ROOT_ODD_PCT = 10;
/** Cha mẹ nhiều linh căn thì hiếm khi có con chỉ một linh căn, để thiên linh căn vẫn quý. */
export const ROOT_SINGLE_PCT = 5;
export const APT_MEAN = 75, APT_KEEP_PCT = 80; // Duc chốt giữ 80%
/** Thiên tài: % người được cộng một khoản lớn, trung bình bấy nhiêu điểm, không có trần. */
export const APT_GENIUS_PCT = 1, APT_GENIUS_MEAN = 25;
export const VOC_NEWCOMER = [20, 70] as const, VOC_DRIFT = 10, VOC_GIFT_PCT = 3, VOC_GIFT = [5, 20] as const;
/** Số thể chất lúc sinh ra, phần nghìn: 0, 1, 2, 3, 4, 5–9, từ 10. */
export const TRAIT_COUNT_PERMILLE = [300, 380, 200, 90, 20, 9, 1] as const;
export const TRAIT_INHERIT_PCT = 10, HOLY_INHERIT_PCT = 2;

// ── Người mới ──
export const SETTLERS_PER_DAY = 6;
export const SETTLER_ROOT_PCT = 20;
/** Ít người hơn mức này thì năm nào cũng có người tìm đến, để bộ lạc không tàn. */
export const RESCUE_BELOW = 14;

// ── Lao động ──
export const WORK_FROM = 15, WORK_TO = 65;
export const FOOD_CHILD_TO = 5; // dưới tuổi này ăn nửa phần
/** Ruộng, trại gỗ, mỏ đá: làm ra mỗi năm khi đủ người, và số người cần. */
export const FIELD_OUT = [10, 16, 28, 40, 56] as const, FIELD_CREW = [2, 3, 5, 7, 10] as const;
export const CAMP_OUT = [20, 32, 60, 90, 120] as const, CAMP_CREW = [2, 3, 5, 8, 10] as const;
/** Người thừa không có ruộng, trại: tự hái lượm. */
export const FORAGE = 1;
export const BUILD_OUT = 5; // công mỗi thợ mỗi năm
export const HARVEST = [85, 115] as const, DROUGHT_PCT = 4, DROUGHT_YIELD = 50;
export const GUARD_SAFE = 10, RAID_PCT_PER_MISSING = 3, RAID_LOSS_PCT = 15;
export const STARVE_DEATH_PCT = 15;
export const FOOD_STORE_YEARS = 3;
export const STORE_BASE = 200, STORE_PER_CAP = 4, STORE_PER_SERVED = 5;

// ── Công trình ──
export const PARCEL_CELLS = 100, MAX_LEVEL = 5;
/** Gỗ, đá, công cho từng cấp (cấp 1 là xây mới). Nhà không tốn đá. */
export const COST = [[12, 8, 15], [40, 30, 40], [160, 120, 160], [400, 300, 400], [900, 700, 900]] as const;
export const HOME_COST = [12, 0, 15] as const, APARTMENT_COST_TIMES = 5;
export const REFUND_PCT = 50;
/** Số người một công trình phục vụ theo cấp. */
export const SERVE = [40, 64, 120, 180, 240] as const;
export const GRADE_PCT = [100, 110, 125, 150, 150] as const;
export const SAME_KIND_FULL = 5, SAME_KIND_PCT = 50, NEAR_SAME_PCT = 5, NEAR_CLASH_PCT = 25;
/** Đủ 5 loại khác nhau của một ngành trong cùng mảnh thì ngành đó ở mảnh ấy mạnh thêm. */
export const SET_KINDS = 5, SET_PCT = 10;
/** Mức thưởng tối đa khi phục vụ đủ người, %. */
export const MAX_BONUS = { dan_tam: 20, tu_vong: 50, sinh: 20, phong_thu: 80, xay: 40, san_luong: 40, che_bien: 30, buon_ban: 30, dot_pha: 10, toc_do_tu: 60 } as const;
/** Công trình tu luyện phục vụ người tu, ít người hơn nhiều so với cả bộ lạc. */
export const TU_SERVE_DIV = 4;
export const FIRST_SLOTS = [6, 8, 10, 12, 15] as const, MAIN_SLOTS = [12, 18, 30, 45, 60] as const;
export const VEIN_TIMES = 2; // ô linh mạch
/** Hệ số quy mô theo cấp công trình, ×10: cho hàng làm ra và bạc. */
export const SCALE = [10, 16, 30, 45, 60] as const;

// ── Chuỗi sản xuất: tính theo giá trị bạc mỗi năm ở cấp 1 ──
export const RAW_VALUE = 60, INPUT_VALUE = 60, MADE_VALUE = 90;
export const RAW_SILVER = 5, CRAFT_SILVER = 10, SHOP_SILVER = 90, IDLE_SHOP_SILVER = 45;
export const TAX_PER_HEAD = 50; // ×100: 2 dân nộp 1 bạc mỗi năm
export const MANSION_TAX_PCT = 2, MANSION_TAX_MAX = 30;
export const GOLD_LUCK_PCT = 5, GOLD_LUCK = [1, 3] as const;
export const STORE_BUY_PCT = 200, STORE_SELL_PCT = 20; // cửa hàng chung (Duc chốt 20 và 2 bạc cho món giá 10)
/** Dân ăn trước: xưởng chỉ dùng phần lúa vượt số năm ăn này. */
export const RICE_KEEP_YEARS = 1;

// ── Tiền ──
export const GOLD_PER_DAY = 100; // số vàng tối đa mua bằng bạc mỗi ngày
export const SILVER_PER_GOLD = [5, 40, 120, 240, 400] as const;

// ── Dân tâm ──
export const MORALE_START = 60, MORALE_STEP = 4;

// ── Tu luyện ──
/** Thiên linh căn tu đúng hệ thì đột phá luôn thành công (Duc chốt). */
/** Hệ số tốc độ theo loại linh căn: thiên, dị, song, tam, tứ, ngũ. */
export const ROOT_SPEED = [120, 115, 105, 90, 75, 60] as const;
export const ROOT_BREAK = [0, 10, 5, 0, -5, -10] as const;
/** Kinh nghiệm tầng n cần n × mức này. Vị trí là cảnh giới. */
export const EXP_UNIT = [0, 250, 1500, 6000, 30000] as const;
export const LAYERS = 10;
export const SECLUSION_SLOTS = 1, SECLUSION_PCT = 300;
/** Tạm bù khi bế quan vì chưa có đan. Có luyện đan thì đưa về 0. */
export const NO_PILL_PCT = 200;
/** Bế quan tốn linh thạch mỗi năm theo cảnh giới, đủ thì cộng bấy nhiêu %. */
export const STONES = [0, 10, 20, 40, 80] as const, STONE_PCT = 200;
export const BREAK_PCT = [0, 60, 40, 30, 20] as const; // từ cảnh giới này lên cảnh giới sau
export const BREAK_REST = [0, 3, 18, 60, 180] as const; // số năm nghỉ khi hỏng
export const BREAK_FAIL_ADD = 10, BREAK_MAX = 95;
export const TRIBULATION_FROM = 2, TRIBULATION_DEATH_PCT = 10;
export const WRONG_SPEED_PCT = 50, WRONG_BREAK = -20, WRONG_MAX_REALM = 2, BURN_PCT = 20, BURN_REST = 3, BURN_LOSS_PCT = 20;
/** Dân thường tự tu cao nhất tới Trúc Cơ, trừ thiên linh căn hoặc tư chất từ mức này. */
export const COMMON_MAX_REALM = 2, COMMON_FREE_APT = 100;
export const SIGN_FROM = 6, WAY_FROM = 12, WAY_AUTO = 16, WAY_GUESS_PCT = 40;
export const ELDER_REALM = 2, ELDER_FINDS = 3;
export const LATE_AGE = 30;

// ── Ghim ──
export const PINS = [5, 10, 15, 20, 25] as const;

// ── Quay chung (Duc chốt: không giới hạn lượt, 70% vật phẩm trắng, thẻ tăng tốc 1 và 5 năm) ──
export const PULL_GOLD = 100, PULL_ITEMS = 5, MAX_PULLS = 10;
/** Phần nghìn mỗi món: hàng, bạc, nguyên liệu đan, thẻ công trình, nhân vật, thẻ 1 năm, thẻ 5 năm, thẻ thể chất. Trang bị (40) tạm gộp vào thẻ công trình tới khi có trận đánh. */
export const PULL_PERMILLE = [450, 150, 100, 190, 50, 40, 10, 10] as const;
export const WHITE_VALUE = [30, 75, 150, 250, 350] as const;
export const GRADE_PERMILLE = [600, 250, 110, 35, 5] as const;
export const HERO_PERMILLE = [700, 245, 50, 5] as const;
export const HERO_APT = [0, 10, 25, 45] as const;
/** Linh căn của nhân vật theo bậc: thiên, dị, song, tam, tứ, ngũ. */
export const HERO_ROOTS = [[0, 0, 10, 40, 35, 15], [0, 5, 40, 45, 10, 0], [0, 35, 55, 10, 0, 0], [1, 0, 0, 0, 0, 0]] as const;
/** Đã tu sẵn bấy nhiêu % quãng đường Luyện Khí. */
export const HERO_EXP_PCT = [0, 20, 50, 90] as const;
/** Số lượt chắc chắn có: nhân vật, thẻ Thiên phẩm, thẻ tăng tốc, thẻ Thần phẩm. */
export const PITY = [5, 10, 10, 40] as const;
export const SPEED_YEARS = [1, 5] as const;

// ── Rương miễn phí ──
export const HOME_CHEST_YEARS = 4, HOME_CHEST_CARDS = 6, HOME_CHEST_MAX = 21;
export const TRADE_CHEST_YEARS = 12, TRADE_CHEST_CARDS = 10, TRADE_CHEST_CHAIN = 4, TRADE_CHEST_MAX = 7;
export const FUSE_CARDS = 3;

export const MAX_QUEUE = 200, MAX_PROPOSALS = 20, MAX_EVENTS = 30;
export const DAILY_GOLD = 50;
