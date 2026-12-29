/**
 * Mọi con số của bộ lạc nằm ở đây để dễ sửa. ĐỀ XUẤT trừ chỗ ghi "Duc chốt".
 * Chỉ dùng số nguyên. Tiền, hàng, lương thực lưu ×100. Mảng năm phần tử là theo cấp công trình hoặc cấp bộ lạc.
 */
/** Bảng tốc độ tu Duc tự cân bằng: cau-hinh/tu-luyen.json. */
import TU from "../../../../cau-hinh/tu-luyen.json";
import CD from "../../../../cau-hinh/chien-dau.json";
const num = (x: unknown, name: string): number => { if (typeof x !== "number" || !Number.isInteger(x) || x < 0) throw new Error(`cau-hinh/tu-luyen.json: "${name}" cần là số nguyên không âm.`); return x; };
const pick = (key: "he_so_linh_can" | "he_so_he_tu", names: string[]): number[] => names.map((n) => num((TU[key] as Record<string, unknown>)[n], `${key}.${n}`));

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
/** Số thẻ mở đất (mỗi thẻ 25 ô) tặng khi lên cấp bộ lạc. */
export const TIER_LAND_CARDS = 2;
/** Phải thắng ải thứ 10 của chương mới lên cấp. Tắt đi thì chỉ cần đủ dân, người tu, gỗ đá. */
export const TIER_NEEDS_TRIAL = true;
/** Không dùng nữa: bộ lạc không chọn hệ tu, mỗi người tự chọn trong cả mười hệ (Duc chốt 25/12). */
export const PATHS_PER_TIER = 0;

// ── Khởi đầu ──
export const START_FAMILIES = 5, START_CHILDREN = 10;
export const START_FOOD = 60, START_WOOD = 100, START_STONE = 60, START_SILVER = 300;

// ── Gia đình (Duc chốt: không cưới trong 4 đời, 0–4 con, thọ 50–80) ──
export const WED_FROM = 18, WED_TO = 40, MOTHER_TO = 42;
/** Người có linh căn hoặc nhân vật từ tuổi này tự tìm người hợp; mỗi năm % đi tìm; điểm hợp tối thiểu (0–100); lệch tuổi tối đa; số người xem mỗi lần. */
export const MATCH_FROM = 30, MATCH_SEEK_PCT = 60, MATCH_MIN = 50, MATCH_AGE_GAP = 10, MATCH_LOOK = 200;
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
/** Xưởng binh khí giáp trụ: lính ra trận được cộng tối đa bấy nhiêu % công và thủ. */
export const ARMOURY_PCT = 30;
/** Công trình tu luyện phục vụ người tu, ít người hơn nhiều so với cả bộ lạc. */
export const TU_SERVE_DIV = 4;
export const FIRST_SLOTS = [6, 8, 10, 12, 15] as const, MAIN_SLOTS = [12, 18, 30, 45, 60] as const;
/** Chỗ tu (chùa, đạo quán…) không còn là điều kiện để tu: chỉ cộng tốc độ tu cho người cùng hệ, phục vụ đủ số chỗ ở trên. Đề xuất, cộng dồn với công trình tốc độ tu. */
export const SITE_SPEED_PCT = 30;
/** Duc 29/12: người vào tu trong công trình tốc độ tu hoặc chỗ tu được tu nhanh thêm bấy nhiêu % theo cấp 1–5 (cấp nào được bấy nhiêu người). Cộng thêm phần bế quan. */
export const HALL_PCT = [20, 25, 30, 40, 50] as const;
// ── Ra ngoài (Duc 29/12), đề xuất ──
/** Trẻ có linh căn tu từ 1 tuổi khi có trưởng bối, nhanh bằng KID_EXP_PCT người lớn. Không cha mẹ ông bà nào đã tu thì cần trưởng lão từ Trúc Cơ. */
export const KID_TU_FROM = 1, KID_EXP_PCT = 50, ELDER_KID_REALM = 2;
/** Lịch luyện: từ 16 tuổi, đi 1–2 năm. Mỗi năm ở ngoài thêm 100% kinh nghiệm của tầng đang tu. Rủi ro khi không có hộ đạo: 4% mất mạng, 30% bị thương (mất 30% máu). */
export const TRIP_FROM = 16, TRIP_YEARS = [1, 2] as const, TRIP_EXP_PCT = 100, TRIP_DEATH_PCT = 4, TRIP_HURT_PCT = 30, TRIP_WOUND_PCT = 30, TRIP_LUCK_PCT = 30, TRIP_LUCK_STONE_YEARS = 2;
/** Mỗi năm mỗi người rảnh có 1,5% xin lịch luyện, chờ duyệt tối đa 3 lời. Hộ đạo giả được 30% kinh nghiệm tầng của mình mỗi chuyến. */
export const ASK_PERMILLE = 15, MAX_ASKS = 3, GUARD_EXP_PCT = 30;
/** Bảng nhiệm vụ: 4 việc mỗi năm. Thành công = 70% + 15% mỗi cảnh giới hơn mức cần − 10% mỗi bậc nguy hiểm trên 1 + 15% nếu có hộ đạo, trong khoảng 20–95%. */
export const BOARD_SIZE = 4, MISSION_BASE_PCT = 70, MISSION_REALM_PCT = 15, MISSION_DANGER_PCT = 10, GUARD_SUCCESS_PCT = 15, MISSION_MIN_PCT = 20, MISSION_MAX_PCT = 95;
/** Theo bậc nguy hiểm 1–3: % mất mạng và % bị thương khi thành công; hỏng thì luôn bị thương mất 50% máu. */
export const MISSION_DEATH = [0, 2, 5, 8] as const, MISSION_HURT = [0, 15, 25, 40] as const, MISSION_FAIL_WOUND_PCT = 50;
/** Thưởng theo cảnh giới cần (×1, ×3, ×8, ×20…): bạc mỗi năm đi, linh phách, dược thảo, linh thạch, vàng. */
export const MISSION_SCALE = [0, 1, 3, 8, 20, 50] as const, MISSION_SILVER = 300, MISSION_ESSENCE = 3, MISSION_HERBS = 1, MISSION_STONES = 20, MISSION_GOLD = 5;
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

// ── Chợ đen (Duc chốt: chỉ bán hàng hóa, có khung giá, hạn mức, thương nhân; các con số là đề xuất) ──
export const MARKET_TIER = 1, MARKET_DAYS = 3; // cấp mở; số ngày chơi tối thiểu, cũng là hạn của một lệnh treo
/** Bạc mua bán tối đa mỗi ngày theo cấp, khoảng nửa thu nhập một ngày của máy chơi thử. */
export const MARKET_QUOTA = [0, 5000, 30000, 60000, 90000] as const;
/** % phí người bán chịu; công trình buôn bán giảm phí và cho treo thêm lệnh. */
export const MARKET_FEE = 5, MARKET_FEE_MIN = 2, MARKET_FEE_STEP = 10, MARKET_SLOTS = 5, MARKET_SLOT_STEP = 6;
// Bộ lạc máy: quá chừng này ngày thì giải tán, trừ nhóm mạnh nhất (%).
export const NPC_LIFE = 60, NPC_KEEP_PCT = 10;
export const MARKET_DEPTH = 100, MARKET_MAX_COUNT = 100000;
/** Thương nhân bán đắt hơn, mua rẻ hơn giá gốc bấy nhiêu %; mỗi ngày mỗi món trị giá từng này bạc; đủ MERCHANT_FADE bộ lạc đang chơi thì nghỉ. */
export const MERCHANT_GAP_PCT = 30, MERCHANT_VALUE = [0, 100, 300, 600, 1000] as const, MERCHANT_FADE = 500;

// ── Dân tâm ──
export const MORALE_START = 60, MORALE_STEP = 4;

// ── Tu luyện ──
/** Thiên linh căn tu đúng hệ thì đột phá luôn thành công (Duc chốt). */
/** Hệ số tốc độ theo loại linh căn: thiên, dị, song, tam, tứ, ngũ. */
export const ROOT_SPEED: readonly number[] = pick("he_so_linh_can", ["Thiên linh căn", "Dị linh căn", "Song linh căn", "Tam linh căn", "Tứ linh căn", "Ngũ linh căn"]);
/** Hệ số tốc độ theo hệ tu đang chọn, %, theo thứ tự PATHS. */
export const PATH_SPEED: readonly number[] = pick("he_so_he_tu", ["Đạo", "Phật", "Kiếm", "Ma", "Nho", "Họa", "Thể", "Âm Luật", "Ngự Thú", "Vu"]);
/** Kinh nghiệm mỗi năm = BASE_EXP × tư chất ÷ APT_STD × linh căn % × hệ tu % × (100% + cộng thêm). */
export const BASE_EXP = num(TU.kinh_nghiem_co_ban, "kinh_nghiem_co_ban"), APT_STD = num(TU.tu_chat_chuan, "tu_chat_chuan");
/** Khai Linh: người mới tu cần bấy nhiêu kinh nghiệm để lên Luyện Khí tầng 1. */
export const KHAI_LINH_EXP = num(TU.khai_linh_can, "khai_linh_can");
export const ROOT_BREAK = [0, 10, 5, 0, -5, -10] as const;
/**
 * Kinh nghiệm tầng n cần n × mức này. Vị trí là cảnh giới. Duc chốt 24/12: người chỉ số trung bình tu bình thường đi hết Luyện Khí 20 năm,
 * Trúc Cơ 70 năm, Kim Đan 180 năm. Trung bình là tư chất 75, tứ linh căn, tâm pháp Phàm phẩm: 57 kinh nghiệm mỗi năm. Nguyên Anh 1.500 năm là đề xuất.
 */
export const LAYER_EXP: readonly (readonly number[])[] = [[], ...["Luyện Khí", "Trúc Cơ", "Kim Đan", "Nguyên Anh"].map((n) => { const row = (TU.kinh_nghiem_moi_tang as Record<string, number[]>)[n]; if (!Array.isArray(row) || row.length !== 10) throw new Error(`cau-hinh/tu-luyen.json: kinh_nghiem_moi_tang "${n}" cần đúng 10 số.`); return row.map((x, k) => num(x, `${n} tầng ${k + 1}`)); })];
/** Kinh nghiệm tầng 1 của từng cảnh giới; độ dài là số cảnh giới có tầng. */
export const EXP_UNIT: readonly number[] = LAYER_EXP.map((row) => row[0] ?? 0);
export const LAYERS = 10;
export const SECLUSION_SLOTS = 1, SECLUSION_PCT = 50; // cùng linh thạch thì nhanh gấp đôi, đề xuất
/** Bế quan tốn linh thạch mỗi năm theo cảnh giới, đủ thì cộng bấy nhiêu %. */
export const STONES = [0, 10, 20, 40, 80] as const, STONE_PCT = 50;
export const BREAK_PCT = [0, 60, 40, 30, 20] as const; // từ cảnh giới này lên cảnh giới sau
export const BREAK_REST = [0, 3, 18, 60, 180] as const; // số năm nghỉ khi hỏng
export const BREAK_FAIL_ADD = 10, BREAK_MAX = 95;
/** Thiên kiếp: từ cảnh giới này, mỗi lần đột phá hỏng có bấy nhiêu % chết. Duc muốn chết nhiều hơn một chút: 10 lên 15, đề xuất. */
export const TRIBULATION_FROM = 2, TRIBULATION_DEATH_PCT = 15;
export const WRONG_SPEED_PCT = num(TU.sai_he_pct, "sai_he_pct"), WRONG_BREAK = -20, WRONG_MAX_REALM = 2, BURN_PCT = 20, BURN_REST = 3, BURN_LOSS_PCT = 20;
/** Dân thường tự tu cao nhất tới Trúc Cơ, trừ thiên linh căn hoặc tư chất từ mức này. */
export const COMMON_MAX_REALM = 2, COMMON_FREE_APT = 100;
export const SIGN_FROM = 6, WAY_FROM = 12, WAY_AUTO = 16, WAY_GUESS_PCT = 40;
export const ELDER_REALM = 2, ELDER_FINDS = 3;
export const LATE_AGE = 30;

// ── Luyện đan ──
/** Số đan sư, cũng là số lò chạy cùng lúc, theo cấp bộ lạc. */
export const ALCHEMISTS = [0, 1, 2, 3, 4] as const;
/** Tỉ lệ thành công theo cảnh giới đan sư; mỗi cấp lò và mỗi phẩm lò cộng thêm. */
export const BREW_PCT = [0, 70, 80, 90, 95, 95] as const, BREW_LEVEL_ADD = 3, BREW_GRADE_ADD = 2, BREW_MAX = 98;
export const BREW_REFUND_PCT = 50; // hỏng lò thì lấy lại nửa nguyên liệu
export const PILL_EXP_PCT = 1, PILL_APT = 5, PILL_LIFE = 30, PILL_BREAK = 10;
/** Khai Ngộ Đan: cộng Ngộ tính mãi mãi; % trong nhóm nguyên liệu đan của hũ ra viên đan này thay vì nguyên liệu (Duc 29/12). */
export const PILL_WIT = 5, WIT_PILL_PCT = 10;
export const MAX_PILLS = 1000;

// ── Công pháp ──
/** Điểm cần cho Tiểu thành, Đại thành, Viên mãn, và % sức của chiêu ở bốn bậc. */
export const SKILL_POINTS = [0, 100, 500, 1500] as const, SKILL_PCT = [100, 115, 130, 150] as const;
/** Mỗi trận có dùng chiêu thì được bấy nhiêu điểm, cộng Ngộ tính / SKILL_WIT, tối đa SKILL_MAX. */
export const SKILL_GAIN = 10, SKILL_WIT = 10, SKILL_MAX = 40, LIBRARY_SKILL_PCT = 20;
/** Viết sách: số người viết cùng lúc theo cấp bộ lạc, cảnh giới thấp nhất, số năm theo phẩm. */
export const WRITERS = [0, 1, 1, 2, 3] as const, WRITE_REALM = 2, WRITE_YEARS = [0, 12, 24, 48, 96] as const;

// ── Ghim ──
export const PINS = [5, 10, 15, 20, 25] as const;

// ── Quay chung (Duc chốt: không giới hạn lượt, 70% vật phẩm trắng, thẻ tăng tốc 1 và 5 năm) ──
/** Duc chốt 28/12: mỗi lượt quay 100 vàng ra đúng 1 phần thưởng (trước ra 5 món và 1 ô vòng quay). */
export const PULL_GOLD = 100, PULL_ITEMS = 1, MAX_PULLS = 10;
/** Bản lưu 13 trở về trước: lượt miễn phí còn dư nhân bấy nhiêu, để không ai bị trừ. */
export const PULL_SCALE = 5;
/**
 * Phần nghìn mỗi món: hàng, bạc, nguyên liệu đan, thẻ công trình, nhân vật, thẻ 1 năm, thẻ 5 năm, thẻ thể chất, công pháp, một ô vòng quay hũ (chìa bạc, thẻ vườn, bạc, linh phách).
 * Duc chốt 28/12: tài nguyên (hàng, bạc, nguyên liệu đan) 60%, thẻ công trình 20%, các món còn lại chia 20%. Không có mốc đảm bảo.
 * Món cuối là đồ trong túi, chia tiếp theo HU_ITEMS. Trong từng loại, phẩm càng cao càng hiếm: GRADE_PERMILLE, HERO_PERMILLE, BOOK_PERMILLE, thể chất theo weight trong bảng.
 */
// Duc 29/12: sách truyền là mất nên công pháp 3% → 5%, lấy 2% từ đồ trong túi (7% → 5%).
export const PULL_PERMILLE = [360, 140, 100, 200, 40, 35, 10, 15, 50, 50] as const;
/** Đồ trong túi ra từ hũ: [mã trong ITEMS của adventure.ts, số lượng, phần nghìn trên mỗi lượt quay]. Tổng bằng món cuối của PULL_PERMILLE. Chìa Tử Kim chỉ từ sự kiện. */
/**
 * Phần nghìn từng ô của vòng quay rương (theo thứ tự ô trong WHEELS ở adventure.ts). Duc 28/12: món càng quý càng hiếm.
 * Hàng 0 là vòng hũ cũ, không còn dùng. Rương bạc: chìa vàng, bạc, vườn. Rương vàng: thẻ mở đất, linh phách, lượt hũ, bạc. Tử Kim: lượt hũ, linh phách, bạc, chìa vàng.
 */
export const WHEEL_PERMILLE: readonly (readonly number[])[] = [
  [125, 125, 125, 125, 125, 125, 125, 125],
  [100, 250, 180, 100, 120, 100, 100, 50],
  [150, 80, 150, 150, 90, 80, 150, 150],
  [200, 200, 200, 120, 100, 80, 50, 50],
];
export const HU_ITEMS: readonly (readonly [number, number, number])[] = [[0, 1, 16], [1, 1, 4], [4, 1, 10], [5, 1, 7], [6, 1, 3], [11, 2, 10]];
/** Công pháp quay ra theo phẩm (Phàm ai cũng có sẵn nên không ra). */
// Duc 29/12: tăng Hoàng, Huyền; Địa, Thiên giữ đúng tỉ lệ trên mỗi lượt như cũ (0,135% và 0,015%).
export const BOOK_PERMILLE = [0, 780, 190, 27, 3] as const;
export const WHITE_VALUE = [30, 75, 150, 250, 350] as const;
export const GRADE_PERMILLE = [600, 250, 110, 35, 5] as const;
export const HERO_PERMILLE = [700, 245, 50, 5] as const;
export const HERO_APT = [0, 10, 25, 45] as const;
/** Linh căn của nhân vật theo bậc: thiên, dị, song, tam, tứ, ngũ. */
export const HERO_ROOTS = [[0, 0, 10, 40, 35, 15], [0, 5, 40, 45, 10, 0], [0, 35, 55, 10, 0, 0], [1, 0, 0, 0, 0, 0]] as const;
/** Đã tu sẵn bấy nhiêu % quãng đường Luyện Khí. */
export const HERO_EXP_PCT = [0, 20, 50, 90] as const;
/** Bộ đếm mốc đảm bảo cũ (nhân vật, thẻ Thiên phẩm, thẻ tăng tốc, thẻ Thần phẩm). Duc bỏ mốc đảm bảo 28/12; chỉ còn để bản lưu đọc đúng chỗ. */
export const PITY = [5, 10, 10, 40] as const;
export const SPEED_YEARS = [1, 5] as const;

// ── Rương miễn phí ──
export const HOME_CHEST_YEARS = 4, HOME_CHEST_CARDS = 6, HOME_CHEST_MAX = 21;
export const TRADE_CHEST_YEARS = 12, TRADE_CHEST_CARDS = 10, TRADE_CHEST_CHAIN = 4, TRADE_CHEST_MAX = 7;
export const FUSE_CARDS = 3;

export const MAX_QUEUE = 200, MAX_PROPOSALS = 20, MAX_EVENTS = 60;
export const DAILY_GOLD = 50;

// ── Thuộc tính ──
export const ATTR_NEWCOMER = [20, 70] as const, ATTR_DRIFT = 8;
/** Nhân vật quay ra được cộng vào mọi thuộc tính theo bậc. */
export const HERO_ATTR = [0, 5, 10, 20] as const;
/** Mỗi tầng cộng cho thuộc tính chính, phụ, còn lại; dòng cuối là cộng một lần khi lên Hóa Thần. */
export const LAYER_ATTR = [[0, 0, 0], [5, 3, 1], [10, 6, 2], [15, 9, 3], [20, 12, 4], [250, 150, 50]] as const;

// ── Chỉ số trong trận ──
/** ĐỀ XUẤT, Duc chưa duyệt: máu mỗi điểm Thể phách. Mức cũ là 10, khi đó cao thủ đánh nhau chỉ 2–4 giây. */
export const HP_PER_BODY = 30;
/** Công, ×100: Căn cốt × 2; Họa, Vu dùng Nhãn lực × 1,5, Âm Luật × 1,2; Nho, Ngự Thú dùng Tâm cảnh × 1,5; Phật dùng Thể phách × 1; lấy số cao hơn. */
export const ATK_BONE = 200, ATK_OTHER = 150, ATK_BODY = 100, ATK_SOUND = 120;
export const SUIT_ROOT_PCT = 10;
export const HIT_MIN = 5; // trúng = chính xác / né (Duc chốt)
/** Thân pháp n thì nhanh thêm n / (n + 500). */
export const HASTE_HALF = 500;
/** Tâm cảnh n thì bị khống chế ngắn đi n / (n + 550). */
export const CALM_HALF = 550;
/** Tầm đánh theo hệ, 100 là một bước chân. */
export const MELEE = 120, PATH_RANGE = [600, 120, 120, 120, 500, 800, 120, 600, 500, 600] as const;
/** Mỗi đòn của cao thủ trúng bấy nhiêu người theo cảnh giới, nhưng chỉ lan sang người thấp cảnh giới hơn: cao thủ bên kia thì cản được. */
export const SPLASH = [1, 1, 2, 4, 8, 16] as const, SPLASH_REACH = 300;
/** Đạo ra đòn chậm bằng một nửa. */
export const ATTACK_MS = [2000, 1000, 1000, 1000, 1000, 1000, 1000, 1000, 1000, 1000] as const;
/** Hệ Thể: mất hết máu thì đánh đau thêm bấy nhiêu %. */
export const RAGE_PCT = 50;
/** Đòn thường của Vu: % công, bỏ qua thủ. */
export const POISON_PCT = 40;
/** Ma dựng xác: số xác điều khiển cùng lúc theo cảnh giới, bao lâu dựng một xác, sức của xác so với lúc sống. */
export const CORPSES = [0, 1, 2, 3, 5, 8] as const, CORPSE_MS = 3000, CORPSE_PCT = 70;
/** Thú đi cùng Ngự Thú: % công, thủ, máu của chủ. Chủ có thú thì tự đánh yếu hơn. */
export const PET = [100, 100, 80] as const, PET_OWNER_PCT = 60;
/** Vật gọi ra bằng chiêu: % công, thủ, máu của người gọi. */
export const CALLED = [60, 80, 40] as const;
/** Đốt, độc: cả thời gian mất thêm bấy nhiêu % công, bỏ qua thủ. */
export const BURN_ATK_PCT = 40;
/** Chiêu đánh nhiều người trúng tối đa bấy nhiêu người; chiêu phủ sân thì tới MANY_ALL. */
export const MANY = 4, MANY_ALL = 40;
/** Dưới bấy nhiêu % máu thì tự lui (Duc chốt 30). Người chơi đổi được mức này khi đi ải. */
export const RETREAT_PCT = 30, RETREATS = [0, 30, 50] as const;
/** Đi ải để sẵn mức 50. ĐỀ XUẤT. */
export const RETREAT_DEFAULT = 50;
export const BATTLE_MS = 180000, STEP_MS = 200;
/** Bước chân mỗi giây, ×100. */
export const WALK = 250;
/** Kết trận: tối đa bấy nhiêu người cùng đánh một mục tiêu thì cộng công lại rồi mới trừ thủ một lần. Chỉ lính luyện đủ mức này mới biết. */
export const RANK_MAX = 20, RANK_DRILL = 10;
export const SNEAK_TIMES = 2; // sát thủ: đòn đầu gấp đôi, ẩn thân tới lúc đó

// ── Lính ──
/** Huấn luyện thêm tối đa 20 Thể phách và 10 Căn cốt. */
export const DRILL_MAX = 20, DRILL_STEP = 4, DRILL_VOC = 25;
export const TRAIN_SLOTS = [4, 6, 10, 14, 20] as const;
export const SOLDIER_FROM = 16, SOLDIER_TO = 45, SOLDIER_END = 55, SOLDIER_MAX_PCT = 20;
/** Theo ARMS: cộng công, cộng thủ, tầm đánh, chạy nhanh thêm %. */
export const ARM_STATS = [[5, 0, 120, 0], [25, 0, 120, 0], [15, 5, 180, 0], [0, 25, 120, 0], [5, 0, 700, 0], [15, 5, 120, 60]] as const;
export const ARM_BEATS_PCT = 50;

// ── Ải ──
export const CHAPTERS = 5, STAGES_PER_CHAPTER = 10;
/** Duc 29/12: tổng số ải, không chặn theo cấp làng, đủ sức thì cứ vượt. Năm chương đầu viết tay, từ chương 6 sinh theo công thức. */
export const MAX_STAGES = 1000;
/** Số người tối đa đi ải theo chương. */
export const TEAM_MAX = [5, 8, 10, 12, 15] as const;
/** Số lần đánh lại ải đã thắng để lấy thưởng, mỗi ngày thật. */
/** Người chơi đánh lại ải không giới hạn; con số này chỉ còn là số lần bộ lạc máy tự đánh lại mỗi ngày. */
export const REPLAYS_PER_DAY = 3;
/** Thưởng lần đầu theo chương; ải thứ 10 gấp ba. Đánh lại được một phần tư, không có vàng. */
export const STAGE_GOLD = [20, 30, 40, 50, 60] as const, STAGE_STONES = [10, 25, 50, 100, 200] as const, STAGE_HERBS = [10, 20, 40, 60, 100] as const, STAGE_SILVER = [50, 150, 400, 1000, 2500] as const;
export const BOSS_TIMES = 3, REPLAY_DIV = 4, REPLAY_BOOK_PCT = 25;
/** Phẩm sách theo chương; ải thứ 10 cao hơn một phẩm. */
export const STAGE_BOOK = [1, 1, 2, 2, 3] as const;
/** Gục trong ải: % chết thật, còn lại dưỡng thương. Nhân vật quay ra không chết. Duc muốn chết nhiều hơn một chút: 30 lên 40, đề xuất. */
export const FALL_DEATH_PCT = 40;
/** Số năm dưỡng thương khi phải lui, khi gục, và khi nhân vật quay ra gục. */
export const HURT_YEARS = 1, FALL_YEARS = 3, HERO_FALL_YEARS = 1;
/** Máu tộc nhân (cau-hinh/chien-dau.json, mục "mau"): Person.hurt là % máu tối đa đang mất. */
export const HEAL_PCT = CD.mau.hoi_moi_nam_pct, HEAVY_PCT = CD.mau.nang_khi_mat_tren_pct, FAIL_EXP_PCT = CD.mau.dot_pha_hong_mat_kinh_nghiem_pct, FAIL_HP_PCT = CD.mau.dot_pha_hong_mat_mau_pct, DOWN_LEFT_PCT = CD.mau["gục_con_lai_pct"], HURT_MAX = CD.mau.mat_toi_da_pct;

/** Bảng cau-hinh/chien-dau.json: cộng chỉ số mỗi lần đột phá theo căn cốt, và hệ số lực chiến. */
const cd = (x: unknown, name: string): number => { if (typeof x !== "number" || !(x >= 0)) throw new Error(`cau-hinh/chien-dau.json: "${name}" cần là số không âm.`); return x; };
export const BONE_STD = Math.max(1, cd(CD.can_cot_chuan, "can_cot_chuan")), BONE_MIN_PCT = cd(CD.can_cot_toi_thieu_pct, "can_cot_toi_thieu_pct");
const LC = CD.luc_chien as Record<string, unknown>;
/** Lực chiến = Máu × mau + Công × cong + Thủ × thu + Kỹ năng × ky_nang. */
export const POWER_HP = cd(LC.mau, "luc_chien.mau"), POWER_ATK = cd(LC.cong, "luc_chien.cong"), POWER_DEF = cd(LC.thu, "luc_chien.thu"), POWER_ART = cd(LC.ky_nang, "luc_chien.ky_nang");
/** Cộng một lần khi từ Khai Linh lên Luyện Khí 1. */
export const FIRST_STATS: readonly [number, number, number] = (() => { const x = CD.cong_khi_vao_luyen_khi as Record<string, unknown>; return [cd(x.mau, "cong_khi_vao_luyen_khi.mau"), cd(x.cong, "cong_khi_vao_luyen_khi.cong"), cd(x.thu, "cong_khi_vao_luyen_khi.thu")] as const; })();
/** Theo cảnh giới (1 là Luyện Khí): máu, công, thủ cộng thêm mỗi tầng khi căn cốt đúng chuẩn. */
export const LAYER_STATS: readonly (readonly [number, number, number])[] = [[0, 0, 0], ...["Luyện Khí", "Trúc Cơ", "Kim Đan", "Nguyên Anh", "Hóa Thần"].map((n): [number, number, number] => { const x = (CD.cong_moi_tang as Record<string, Record<string, unknown> | undefined>)[n]; if (!x) throw new Error(`cau-hinh/chien-dau.json: thiếu cong_moi_tang "${n}".`); return [cd(x.mau, `${n}.mau`), cd(x.cong, `${n}.cong`), cd(x.thu, `${n}.thu`)]; })];
