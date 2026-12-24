/** Kiểu dữ liệu và danh sách tĩnh của bộ lạc. Công trình và thể chất là dữ liệu sinh từ bảng của Duc bằng `pnpm bo-lac`. */
import buildingRows from "../../../../config/clan-buildings.json" with { type: "json" };
import traitRows from "../../../../config/clan-traits.json" with { type: "json" };

export const TIER_NAMES = ["Thôn trại", "Bộ lạc", "Đại bộ lạc", "Tông tộc", "Tiên triều"] as const;
/** Mã hệ là vị trí trong mảng, được lưu trong DB: chỉ thêm vào cuối. */
export const PATHS = ["Đạo", "Phật", "Kiếm", "Ma", "Nho", "Họa", "Thể", "Âm Luật", "Ngự Thú", "Vu"] as const;
/** Bit của từng linh căn, lưu trong DB: chỉ thêm vào cuối. Bốn loại cuối là dị linh căn. */
export const ROOTS = ["Kim", "Mộc", "Thủy", "Hỏa", "Thổ", "Lôi", "Băng", "Âm", "Dương"] as const;
export const REALMS = ["Phàm nhân", "Luyện Khí", "Trúc Cơ", "Kim Đan", "Nguyên Anh", "Hóa Thần"] as const;
export const VOCATIONS = ["Nông nghiệp", "Khai thác", "Thủ công", "Kinh doanh", "Y dược", "Võ nghệ"] as const;
export const TERRAINS = ["Đồng bằng", "Nước", "Núi"] as const;
export const GRADES = ["Phàm phẩm", "Linh phẩm", "Địa phẩm", "Thiên phẩm", "Thần phẩm"] as const;
export const HERO_GRADES = ["Dị Nhân", "Tinh Anh", "Truyền Thuyết", "Thần Thoại"] as const;

/** Hàng hóa, giá bằng bạc (đề xuất). Vị trí được lưu trong DB: chỉ thêm vào cuối. Ba món đầu dùng chung kho với lương thực, gỗ, đá. */
export const GOODS = ([
  ["Lúa", 10], ["Gỗ", 10], ["Đá", 10], ["Rau quả", 10], ["Thịt cá", 10], ["Chè", 12], ["Bông, len", 12], ["Kén tằm", 20], ["Da sống", 12], ["Da thuộc", 30], ["Đất sét", 10], ["Than", 10], ["Quặng", 12], ["Tre", 10],
  ["Dược liệu", 10], ["Linh dược", 60], ["Linh thạch", 10], ["Châu báu", 100], ["Bột", 25], ["Rượu", 30], ["Món ăn", 30], ["Gia vị, hương liệu", 20], ["Vải", 35], ["Lụa", 60], ["Gạch ngói", 30], ["Gốm", 30], ["Thép", 40],
  ["Binh khí", 90], ["Đồ thủ công", 45], ["Giấy", 30], ["Sách", 80], ["Thuốc", 30], ["Đan", 150], ["Pháp khí, bùa", 120],
] as const).map(([name, price]) => ({ name, price }));
export const RICE = 0, WOOD = 1, STONE = 2, SPIRIT_STONE = 16;
/** Nguyên liệu luyện đan thường, ra từ quay chung. */
export const ALCHEMY_GOODS = [14, 15, 16] as const;

export const EFFECTS = {
  cho_o: "Chỗ ở", dan_tam: "Dân tâm", buon_ban: "Buôn bán", san_luong: "Sản lượng", kho: "Sức chứa kho", tu_vong: "Giảm tử vong", huan_luyen: "Huấn luyện lính", tai_hoa: "Phòng tai họa", che_bien: "Chế biến", tham_hiem: "Thám hiểm",
  xay: "Tốc độ xây", di_lai: "Đi lại", chi_so_linh: "Chỉ số lính", nhan_vat: "Nhân vật", trang_tri: "Trang trí", toc_do_tu: "Tốc độ tu", cho_tu: "Chỗ tu", trieu_hoi: "Triệu hồi", tin_nguong: "Tín Ngưỡng", sinh: "Tăng sinh",
  dot_pha: "Tỉ lệ đột phá", tu_chat: "Tư chất", phong_thu: "Phòng thủ", do_tham: "Do thám",
} as const;
export type EffectKey = keyof typeof EFFECTS;
/** path: các hệ được lợi, "all" là mọi hệ. needs, makes: vị trí trong GOODS. site: 1 đồng bằng, 2 nước, 3 núi, bỏ trống là mọi nơi. */
export interface BuildingRow { id: number; name: string; group: string; tier: number; effect: EffectKey; path?: "all" | number[]; needs?: number[]; makes?: number; silver?: true; site?: 1 | 2 | 3; note: string }

/** Phần thể chất có tác dụng ngoài trận đánh. Số là %, riêng apt là điểm tư chất và maxKids là số con. */
export interface TraitFx {
  apt?: number; exp?: number; expLow?: number; expHigh?: number; break?: number; breakHigh?: number; life?: number; stone?: number; leak?: number;
  spouseExp?: number; inherit?: number; maxKids?: number; noMarry?: true; noRest?: true; noBurn?: true; anyPath?: true; wrongOk?: true; late?: true; rebirth?: true;
}
/** path −1 là loại chung; kind: 0 tốt, 1 được và mất, 2 xấu; weight: phần vạn mỗi lần ra một thể chất. */
export interface TraitRow { id: number; name: string; path: number; kind: 0 | 1 | 2; holy?: true; weight: number; fx: TraitFx; note: string; sign: string }

export const BUILDINGS: ReadonlyMap<number, BuildingRow> = new Map((buildingRows as BuildingRow[]).map((b) => [b.id, b]));
export const TRAITS: ReadonlyMap<number, TraitRow> = new Map((traitRows as TraitRow[]).map((t) => [t.id, t]));

/** Các công trình code gọi thẳng theo mã. */
export const B = { house: 6, stoneHouse: 7, floatHouse: 11, garden: 23, mansion: 28, apartment: 29, field: 39, terrace: 46, logging: 145, quarry: 182, store: 469, chief: 577, meter: 571 } as const;
/** Nhà ở: số gia đình mỗi cái. */
export const HOMES: ReadonlyMap<number, number> = new Map([...BUILDINGS.values()].filter((b) => b.effect === "cho_o" || b.id === B.garden || b.id === B.mansion).map((b) => [b.id, b.id === B.apartment ? 8 : 1]));
/** Tác dụng đã có trong game. Công trình làm ra hàng hoặc bạc thì luôn mở; còn lại chờ hệ thống của nó. */
const LIVE = new Set<EffectKey>(["cho_o", "dan_tam", "buon_ban", "san_luong", "kho", "tu_vong", "xay", "toc_do_tu", "cho_tu", "sinh", "dot_pha", "phong_thu", "che_bien"]);
export const isOpen = (b: BuildingRow): boolean => LIVE.has(b.effect) || b.makes !== undefined || !!b.silver || b.id === B.meter;
export const isHome = (b: BuildingRow): boolean => HOMES.has(b.id);
/** Chỗ tu đầu tiên của từng hệ. */
export const FIRST_SITE: readonly number[] = PATHS.map((_, p) => [...BUILDINGS.values()].find((b) => b.effect === "cho_tu" && b.tier === 0 && Array.isArray(b.path) && b.path.length === 1 && b.path[0] === p)?.id ?? 0);

const GROUP_VOC: Record<string, number> = {
  "Trồng trọt": 0, "Chăn nuôi": 0, "Săn bắt, thủy sản, hái lượm": 1, "Lâm nghiệp và nghề mộc": 1, "Khai đá và mỏ": 1, "Luyện kim và rèn": 2, "Gốm, gạch, vật liệu": 2, "Dệt may và da": 2, "Chế biến thực phẩm": 2, "Thủ công và nghề lạ": 2,
  "Quán xá và vui chơi": 3, "Chợ và buôn bán": 3, "Kho bãi, giao thông, thủy lợi": 3, "Y dược và vệ sinh": 4, "Đan, khí, phù, trận, linh khí": 4, "Quân sự và luyện lính": 5, "Phòng thủ": 5,
};
/** Tư chất nghề hợp với công trình; −1 là nghề nào cũng được, chạy đúng mức thường. */
export const vocationOf = (b: BuildingRow): number => GROUP_VOC[b.group] ?? -1;
